import { createHash, randomUUID } from "node:crypto";
import { Transform, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { spawn } from "node:child_process";
import path from "node:path";
import postgres from "postgres";
import dotenv from "dotenv";
import {
  assertBackupSourceIsApproved,
  sanitizeBackupError,
} from "../lib/backup-safety.mjs";
import { sendBackupFailureAlert } from "../lib/backup-notify.mjs";
import { getPgEnvironment } from "../lib/backup-pg-env.mjs";
import {
  createBackupCipher,
} from "../lib/backup-encryption.mjs";
import { getBackupEncryptionKeyById } from "../lib/backup-key-store.mjs";
import { appendBackupLog } from "../lib/backup-logger.mjs";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const CHUNK_BYTES = 2 * 1024 * 1024;
const LOCK_NAMESPACE = 1095983937;
const LOCK_KEY = 1112235344;

async function logEvent(event) {
  const line = JSON.stringify(event);
  console.log(line);
  try {
    await appendBackupLog(event);
  } catch (error) {
    console.error(JSON.stringify({
      event: "backup_log_write_failed",
      error: sanitizeBackupError(error),
    }));
  }
}

function getRunType() {
  const typeIndex = process.argv.indexOf("--type");
  const runType = typeIndex < 0 ? "manual" : process.argv[typeIndex + 1];
  if (runType !== "manual" && runType !== "scheduled") {
    throw new Error("Run type must be either manual or scheduled.");
  }
  return runType;
}

async function archiveAndStore(database, runId, sourceUrl, encryptionKey) {
  const { nonce, cipher } = createBackupCipher(encryptionKey);
  const hash = createHash("sha256");
  let bytes = 0;
  let chunkIndex = 0;
  let pendingBytes = 0;
  let pendingChunks = [];

  const child = spawn(
    "pg_dump",
    ["--format=custom", "--no-owner", "--no-acl"],
    {
      env: getPgEnvironment(sourceUrl),
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk) => {
    stderr = (stderr + chunk).slice(-8000);
  });
  const childExit = new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (code) => resolve(code));
  });
  void childExit.catch(() => {});

  const hashTransform = new Transform({
    transform(chunk, _encoding, callback) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      hash.update(buffer);
      bytes += buffer.length;
      callback(null, buffer);
    },
  });

  const flushChunk = () => {
    const content = Buffer.concat(pendingChunks, pendingBytes);
    const index = chunkIndex;
    pendingChunks = [];
    pendingBytes = 0;
    return database`
      INSERT INTO backup_artifact_chunks (run_id, chunk_index, content)
      VALUES (${runId}, ${index}, ${content})
    `.then(() => {
      chunkIndex += 1;
    });
  };

  const chunkSink = new Writable({
    write(chunk, _encoding, callback) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      let offset = 0;

      const append = () => {
        while (offset < buffer.length) {
          const length = Math.min(CHUNK_BYTES - pendingBytes, buffer.length - offset);
          pendingChunks.push(buffer.subarray(offset, offset + length));
          pendingBytes += length;
          offset += length;
          if (pendingBytes === CHUNK_BYTES) {
            flushChunk().then(append, callback);
            return;
          }
        }
        callback();
      };

      append();
    },
    final(callback) {
      if (pendingBytes === 0) {
        callback();
        return;
      }
      flushChunk().then(() => callback(), callback);
    },
  });

  try {
    await pipeline(child.stdout, hashTransform, cipher, chunkSink);
    const exitCode = await childExit;
    if (exitCode !== 0) {
      throw new Error(stderr.trim() || `pg_dump exited with code ${exitCode}.`);
    }
    if (bytes === 0) {
      throw new Error("pg_dump produced an empty archive.");
    }

    return {
      bytes,
      chunks: chunkIndex,
      sha256: hash.digest("hex"),
      nonce,
      tag: cipher.getAuthTag(),
    };
  } catch (error) {
    child.kill();
    await childExit.catch(() => {});
    throw error;
  }
}

async function runWithRetries(database, sourceProjectId, runType, maxAttempts, encryptionKey) {
  let finalError;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
  const runId = randomUUID();
  const startedAt = Date.now();
  const keyId = process.env.BACKUP_ENCRYPTION_KEY_ID || "default";
  await database`
    INSERT INTO backup_runs (id, run_type, status, source_project, encryption_key_id)
    VALUES (${runId}, ${runType}, 'running', ${sourceProjectId}, ${keyId})
  `;

    try {
      const result = await archiveAndStore(
        database,
        runId,
        process.env.BACKUP_SOURCE_DATABASE_URL,
        encryptionKey,
      );
      const duration = Date.now() - startedAt;

      await database`
        UPDATE backup_runs
        SET status = 'succeeded',
            finished_at = now(),
            duration_ms = ${duration},
            archive_bytes = ${result.bytes},
            chunks_count = ${result.chunks},
            sha256 = ${result.sha256},
            encryption_nonce = ${result.nonce},
            encryption_tag = ${result.tag},
            encryption_key_id = ${keyId}
        WHERE id = ${runId}
      `;

      await logEvent({
        event: "backup_succeeded",
        runId,
        runType,
        durationMs: duration,
        archiveBytes: result.bytes,
        chunks: result.chunks,
        sha256: result.sha256,
      });
      return;
    } catch (error) {
      finalError = sanitizeBackupError(error, [
        process.env.BACKUP_SOURCE_DATABASE_URL,
        process.env.BACKUP_DATABASE_URL,
        process.env.BACKUP_ENCRYPTION_KEY,
      ]);
      const duration = Date.now() - startedAt;
      await database`
        UPDATE backup_runs
        SET status = 'failed',
            finished_at = now(),
            duration_ms = ${duration},
            failure_reason = ${finalError}
        WHERE id = ${runId}
      `;

      await logEvent({
        event: "backup_attempt_failed",
        runId,
        attempt,
        maxAttempts,
        error: finalError,
      });
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 5000 * 2 ** (attempt - 1)));
      }
    }
  }

  throw new Error(finalError || "Backup failed without a reported error.");
}

async function main() {
  const runType = getRunType();
  const { sourceProjectId } = assertBackupSourceIsApproved(process.env);
  const keyId = process.env.BACKUP_ENCRYPTION_KEY_ID || "default";
  const encryptionKey = getBackupEncryptionKeyById(keyId);
  const maxAttempts = Number.parseInt(process.env.BACKUP_MAX_ATTEMPTS || "3", 10);
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 5) {
    throw new Error("BACKUP_MAX_ATTEMPTS must be an integer from 1 to 5.");
  }

  const database = postgres(process.env.BACKUP_DATABASE_URL, {
    max: 2,
    ssl: "require",
    connect_timeout: 15,
  });
  let lock;
  try {
    lock = await database.reserve();
    const [lockResult] = await lock`
      SELECT pg_try_advisory_lock(${LOCK_NAMESPACE}, ${LOCK_KEY}) AS acquired
    `;
    if (!lockResult?.acquired) {
      throw new Error("Another backup job is already running.");
    }

    await runWithRetries(database, sourceProjectId, runType, maxAttempts, encryptionKey);
  } finally {
    if (lock) {
      try {
        await lock`
          SELECT pg_advisory_unlock(${LOCK_NAMESPACE}, ${LOCK_KEY})
        `;
      } finally {
        lock.release();
      }
    }
    await database.end({ timeout: 5 });
  }
}

main().catch(async (error) => {
  const message = sanitizeBackupError(error, [
    process.env.BACKUP_SOURCE_DATABASE_URL,
    process.env.BACKUP_DATABASE_URL,
    process.env.BACKUP_ENCRYPTION_KEY,
  ]);
  await logEvent({ event: "backup_job_failed", error: message });
  try {
    await sendBackupFailureAlert(message, [
      process.env.BACKUP_ALERT_WEBHOOK_URL,
    ]);
  } catch (notificationError) {
    console.error(JSON.stringify({
      event: "backup_notification_failed",
      error: sanitizeBackupError(notificationError, [
        process.env.BACKUP_ALERT_WEBHOOK_URL,
      ]),
    }));
  }
  process.exitCode = 1;
});

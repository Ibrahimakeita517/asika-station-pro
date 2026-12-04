import { createHash, randomUUID } from "node:crypto";
import { Readable, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { spawn } from "node:child_process";
import path from "node:path";
import postgres from "postgres";
import dotenv from "dotenv";
import {
  assertRestoreTargetIsSeparate,
  sanitizeBackupError,
} from "../lib/backup-safety.mjs";
import { sendBackupFailureAlert } from "../lib/backup-notify.mjs";
import { getPgEnvironment } from "../lib/backup-pg-env.mjs";
import {
  createBackupDecipher,
  getBackupEncryptionKey,
} from "../lib/backup-encryption.mjs";
import { appendBackupLog } from "../lib/backup-logger.mjs";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const CONFIRMATION = "RESTORE_TO_EMPTY_ISOLATED_DATABASE";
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

function getArguments() {
  const runIdIndex = process.argv.indexOf("--run-id");
  const confirmationIndex = process.argv.indexOf("--confirm");
  const runId = runIdIndex >= 0 ? process.argv[runIdIndex + 1] : "";
  const confirmation = confirmationIndex >= 0 ? process.argv[confirmationIndex + 1] : "";

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(runId)) {
    throw new Error("A valid backup run ID is required.");
  }
  if (confirmation !== CONFIRMATION) {
    throw new Error(`Restore requires the exact confirmation: ${CONFIRMATION}`);
  }

  return runId;
}

async function* getEncryptedChunks(database, sourceRun) {
  let chunkIndex = 0;
  const rows = database`
    SELECT chunk_index, content
    FROM backup_artifact_chunks
    WHERE run_id = ${sourceRun.id}
    ORDER BY chunk_index
  `.cursor(10);

  for await (const batch of rows) {
    for (const row of batch) {
      if (Number(row.chunk_index) !== chunkIndex) {
        throw new Error("Backup archive is missing a chunk.");
      }
      chunkIndex += 1;
      yield Buffer.from(row.content);
    }
  }
  if (chunkIndex !== Number(sourceRun.chunks_count)) {
    throw new Error("Backup archive chunk count verification failed.");
  }
}

function createArchiveDecipher(sourceRun, encryptionKey) {
  return createBackupDecipher(
    encryptionKey,
    sourceRun.encryption_nonce,
    sourceRun.encryption_tag,
  );
}

async function verifyArchiveIntegrity(database, sourceRun, encryptionKey) {
  const hash = createHash("sha256");
  let bytes = 0;
  const checksumSink = new Writable({
    write(chunk, _encoding, callback) {
      hash.update(chunk);
      bytes += chunk.length;
      callback();
    },
  });

  await pipeline(
    Readable.from(getEncryptedChunks(database, sourceRun)),
    createArchiveDecipher(sourceRun, encryptionKey),
    checksumSink,
  );

  if (!bytes || BigInt(bytes) !== BigInt(sourceRun.archive_bytes)) {
    throw new Error("Backup archive size verification failed.");
  }
  if (hash.digest("hex") !== sourceRun.sha256) {
    throw new Error("Backup archive checksum verification failed.");
  }
}

async function runPgRestore(database, sourceRun, encryptionKey, targetUrl) {
  const child = spawn(
    "pg_restore",
    ["--exit-on-error", "--single-transaction", "--no-owner", "--no-acl", "-"],
    {
      env: getPgEnvironment(targetUrl),
      windowsHide: true,
      stdio: ["pipe", "ignore", "pipe"],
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

  try {
    await pipeline(
      Readable.from(getEncryptedChunks(database, sourceRun)),
      createArchiveDecipher(sourceRun, encryptionKey),
      child.stdin,
    );
    const exitCode = await childExit;
    if (exitCode !== 0) {
      throw new Error(stderr.trim() || `pg_restore exited with code ${exitCode}.`);
    }
  } catch (error) {
    child.kill();
    await childExit.catch(() => {});
    throw error;
  }
}

async function assertRestoreDatabaseIsEmpty(targetDatabase) {
  const [result] = await targetDatabase`
    SELECT count(*)::integer AS object_count
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
      AND n.nspname NOT LIKE 'pg_toast%'
      AND c.relkind IN ('r', 'p', 'v', 'm', 'S', 'f')
  `;
  if (Number(result.object_count) > 0) {
    throw new Error("Restore refused: the isolated restore database is not empty.");
  }
}

async function main() {
  if (process.env.BACKUP_SYSTEM_ENABLED !== "true") {
    throw new Error("Backups are disabled.");
  }
  const sourceRunId = getArguments();
  assertRestoreTargetIsSeparate(process.env);
  const encryptionKey = getBackupEncryptionKey(process.env.BACKUP_ENCRYPTION_KEY);

  const backupDatabase = postgres(process.env.BACKUP_DATABASE_URL, {
    max: 2,
    ssl: "require",
    connect_timeout: 15,
  });
  const restoreDatabase = postgres(process.env.BACKUP_RESTORE_DATABASE_URL, {
    max: 1,
    ssl: "require",
    connect_timeout: 15,
  });

  let lock;
  let restoreRunId;
  try {
    lock = await backupDatabase.reserve();
    const [lockResult] = await lock`
      SELECT pg_try_advisory_lock(${LOCK_NAMESPACE}, ${LOCK_KEY}) AS acquired
    `;
    if (!lockResult?.acquired) {
      throw new Error("Another backup or restore job is already running.");
    }

    const [sourceRun] = await backupDatabase`
      SELECT id, status, archive_bytes, chunks_count, sha256,
             encryption_nonce, encryption_tag
      FROM backup_runs
      WHERE id = ${sourceRunId} AND run_type IN ('scheduled', 'manual')
      LIMIT 1
    `;
    if (!sourceRun || sourceRun.status !== "succeeded") {
      throw new Error("The selected backup does not exist or did not complete successfully.");
    }

    restoreRunId = randomUUID();
    await backupDatabase`
      INSERT INTO backup_runs (id, run_type, status, source_run_id)
      VALUES (${restoreRunId}, 'restore', 'restoring', ${sourceRunId})
    `;
    const startedAt = Date.now();

    try {
      await assertRestoreDatabaseIsEmpty(restoreDatabase);
      await verifyArchiveIntegrity(backupDatabase, sourceRun, encryptionKey);
      await runPgRestore(
        backupDatabase,
        sourceRun,
        encryptionKey,
        process.env.BACKUP_RESTORE_DATABASE_URL,
      );

      await backupDatabase`
        UPDATE backup_runs
        SET status = 'restored',
            finished_at = now(),
            duration_ms = ${Date.now() - startedAt}
        WHERE id = ${restoreRunId}
      `;
      await logEvent({
        event: "restore_succeeded",
        runId: restoreRunId,
        sourceRunId,
        target: "isolated",
      });
    } catch (error) {
      const message = sanitizeBackupError(error, [
        process.env.BACKUP_DATABASE_URL,
        process.env.BACKUP_RESTORE_DATABASE_URL,
        process.env.BACKUP_ENCRYPTION_KEY,
      ]);
      await backupDatabase`
        UPDATE backup_runs
        SET status = 'restore_failed',
            finished_at = now(),
            duration_ms = ${Date.now() - startedAt},
            failure_reason = ${message}
        WHERE id = ${restoreRunId}
      `;
      throw new Error(message);
    }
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
    await Promise.all([
      backupDatabase.end({ timeout: 5 }),
      restoreDatabase.end({ timeout: 5 }),
    ]);
  }
}

main().catch(async (error) => {
  const message = sanitizeBackupError(error, [
    process.env.BACKUP_DATABASE_URL,
    process.env.BACKUP_RESTORE_DATABASE_URL,
    process.env.BACKUP_ENCRYPTION_KEY,
  ]);
  await logEvent({ event: "restore_failed", error: message });
  try {
    await sendBackupFailureAlert(message, [
      process.env.BACKUP_ALERT_WEBHOOK_URL,
    ]);
  } catch (notificationError) {
    console.error(JSON.stringify({
      event: "restore_notification_failed",
      error: sanitizeBackupError(notificationError, [
        process.env.BACKUP_ALERT_WEBHOOK_URL,
      ]),
    }));
  }
  process.exitCode = 1;
});

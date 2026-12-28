"use server";

import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import postgres from "postgres";
import {
  assertBackupSourceIsApproved,
  assertBackupTargetIsSeparate,
  assertRestoreTargetIsSeparate,
  sanitizeBackupError,
} from "@/lib/backup-safety.mjs";
import { getBackupEncryptionKey } from "@/lib/backup-encryption.mjs";
import { requirePlatformAdmin } from "@/lib/tenant-security";
import { safeJSON } from "@/lib/utils";

const execFileAsync = promisify(execFile);
const RESTORE_CONFIRMATION = "RESTORE_TO_EMPTY_ISOLATED_DATABASE";
const BACKUP_RUN_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type BackupRunRecord = {
  id: string;
  run_type: string;
  status: string;
  started_at: Date;
  finished_at: Date | null;
  duration_ms: string | number | null;
  archive_bytes: string | number | null;
  chunks_count: number | null;
  sha256: string | null;
  encryption_key_id: string | null;
  source_run_id: string | null;
  failure_reason: string | null;
};

function isBackupAlertConfigured() {
  try {
    return new URL(process.env.BACKUP_ALERT_WEBHOOK_URL || "").protocol === "https:";
  } catch {
    return false;
  }
}

function getBackupReadiness() {
  if (process.env.BACKUP_SYSTEM_ENABLED !== "true") {
    return {
      ready: false as const,
      message: "Le système de sauvegarde est désactivé. Aucune base n’a été contactée.",
    };
  }
  if (!process.env.BACKUP_DATABASE_URL) {
    return {
      ready: false as const,
      message: "La base Neon indépendante de sauvegarde n’est pas encore configurée.",
    };
  }
  if (process.env.BACKUP_ADMIN_AUTH_READ_APPROVED !== "true") {
    return {
      ready: false as const,
      message: "La vérification du rôle Super Admin sur la base principale est désactivée jusqu’à votre autorisation explicite.",
    };
  }

  try {
    assertBackupTargetIsSeparate(process.env);
  } catch (error) {
    const secrets = [
      process.env.DATABASE_URL,
      process.env.BACKUP_DATABASE_URL,
    ].filter((secret): secret is string => Boolean(secret));
    return {
      ready: false as const,
      message: sanitizeBackupError(error, secrets),
    };
  }

  return { ready: true as const, message: "" };
}

function getBackupRunReadiness() {
  try {
    assertBackupSourceIsApproved(process.env);
    getBackupEncryptionKey(process.env.BACKUP_ENCRYPTION_KEY);
    return { ready: true as const, message: "" };
  } catch (error) {
    const secrets = [
      process.env.BACKUP_SOURCE_DATABASE_URL,
      process.env.BACKUP_DATABASE_URL,
      process.env.BACKUP_ENCRYPTION_KEY,
    ].filter((secret): secret is string => Boolean(secret));
    return {
      ready: false as const,
      message: sanitizeBackupError(error, secrets),
    };
  }
}

async function withBackupDatabase<T>(
  operation: (database: ReturnType<typeof postgres>) => Promise<T>,
) {
  const connectionString = process.env.BACKUP_DATABASE_URL;
  if (!connectionString) {
    return { success: false, error: "La connexion à la base secondaire n'est pas configurée." } as any;
  }
  const database = postgres(connectionString, {
    max: 1,
    ssl: "require",
    connect_timeout: 15,
  });
  try {
    return await operation(database);
  } finally {
    await database.end({ timeout: 5 });
  }
}

async function executeBackupScript(script: string, args: string[] = []) {
  try {
    const result = await execFileAsync(
      process.execPath,
      [path.join(process.cwd(), "scripts", script), ...args],
      {
        cwd: process.cwd(),
        timeout: 2 * 60 * 60 * 1000,
        maxBuffer: 1024 * 1024,
        windowsHide: true,
      },
    );
    return result.stdout.trim();
  } catch (error) {
    const stderr = error && typeof error === "object" && "stderr" in error &&
      typeof error.stderr === "string"
      ? error.stderr.trim()
      : "";
    const message = stderr || (error instanceof Error ? error.message : String(error));
    const secrets = [
      process.env.BACKUP_SOURCE_DATABASE_URL,
      process.env.BACKUP_DATABASE_URL,
      process.env.BACKUP_RESTORE_DATABASE_URL,
      process.env.BACKUP_ALERT_WEBHOOK_URL,
      process.env.BACKUP_ENCRYPTION_KEY,
    ].filter((secret): secret is string => Boolean(secret));
    throw new Error(sanitizeBackupError(message, secrets));
  }
}

export async function getBackupDashboard() {
  const readiness = getBackupReadiness();
  if (!readiness.ready) {
    return safeJSON({
      configured: false,
      message: readiness.message,
      canRunBackup: false,
      backupRunReadinessMessage: readiness.message,
      canRestore: false,
      restoreReadinessMessage: "Le projet de restauration isolé n’est pas configuré.",
      alertConfigured: isBackupAlertConfigured(),
      runs: [],
    });
  }

  await requirePlatformAdmin();
  const runs = await withBackupDatabase(async (database) => database<BackupRunRecord[]>`
    SELECT id, run_type, status, started_at, finished_at, duration_ms,
           archive_bytes, chunks_count, sha256, encryption_key_id, source_run_id, failure_reason
    FROM backup_runs
    ORDER BY started_at DESC
    LIMIT 100
  `);
  const backupRunReadiness = getBackupRunReadiness();
  let restoreReadinessMessage = "";
  try {
    assertRestoreTargetIsSeparate(process.env);
    getBackupEncryptionKey(process.env.BACKUP_ENCRYPTION_KEY);
  } catch (error) {
    const secrets = [
      process.env.BACKUP_DATABASE_URL,
      process.env.BACKUP_RESTORE_DATABASE_URL,
      process.env.BACKUP_ENCRYPTION_KEY,
    ].filter((secret): secret is string => Boolean(secret));
    restoreReadinessMessage = sanitizeBackupError(error, secrets);
  }

  return safeJSON({
    configured: true,
    message: "",
    canRunBackup: backupRunReadiness.ready,
    backupRunReadinessMessage: backupRunReadiness.message,
    canRestore: !restoreReadinessMessage,
    restoreReadinessMessage,
    alertConfigured: isBackupAlertConfigured(),
    runs: runs.map((run) => ({
      ...run,
      started_at: run.started_at.toISOString(),
      finished_at: run.finished_at?.toISOString() ?? null,
      archive_bytes: run.archive_bytes?.toString() ?? null,
      duration_ms: run.duration_ms?.toString() ?? null,
    })),
  });
}

export async function runBackupNow() {
  if (process.env.BACKUP_ADMIN_AUTH_READ_APPROVED !== "true") {
    return safeJSON({ success: false, error: "La vérification Super Admin sur la base principale n'est pas autorisée." });
  }
  const backupReadiness = getBackupRunReadiness();
  if (!backupReadiness.ready) {
    return safeJSON({ success: false, error: backupReadiness.message });
  }
  await requirePlatformAdmin();
  try {
    const result = await executeBackupScript("backup-db.mjs", ["--type", "manual"]);
    return safeJSON({ success: true, data: result });
  } catch (error: any) {
    return safeJSON({ success: false, error: error.message });
  }
}

export async function restoreBackupToIsolatedDatabase(
  runId: string,
  confirmation: string,
) {
  if (!BACKUP_RUN_ID_PATTERN.test(runId)) {
    return safeJSON({ success: false, error: "Identifiant de sauvegarde invalide." });
  }
  if (confirmation !== RESTORE_CONFIRMATION) {
    return safeJSON({ success: false, error: "La confirmation de restauration ne correspond pas." });
  }
  if (process.env.BACKUP_SYSTEM_ENABLED !== "true") {
    return safeJSON({ success: false, error: "Le système de sauvegarde est désactivé." });
  }
  if (process.env.BACKUP_ADMIN_AUTH_READ_APPROVED !== "true") {
    return safeJSON({ success: false, error: "La vérification Super Admin sur la base principale n'est pas autorisée." });
  }

  try {
    assertRestoreTargetIsSeparate(process.env);
    getBackupEncryptionKey(process.env.BACKUP_ENCRYPTION_KEY);
    await requirePlatformAdmin();
    const result = await executeBackupScript("restore-db.mjs", [
      "--run-id",
      runId,
      "--confirm",
      RESTORE_CONFIRMATION,
    ]);
    return safeJSON({ success: true, data: result });
  } catch (error: any) {
    return safeJSON({ success: false, error: error.message });
  }
}

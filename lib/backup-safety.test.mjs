import test from "node:test";
import assert from "node:assert/strict";
import {
  assertBackupSourceIsApproved,
  assertBackupTargetIsSeparate,
  assertRestoreTargetIsSeparate,
  sanitizeBackupError,
} from "./backup-safety.mjs";

const primary = "postgresql://app:secret@ep-primary-pooler.us-east-2.aws.neon.tech/app?sslmode=require";
const directPrimary = "postgresql://readonly:secret@ep-primary.us-east-2.aws.neon.tech/app?sslmode=require";
const secondary = "postgresql://backup:secret@ep-backup.us-east-2.aws.neon.tech/app?sslmode=require";

test("backup target must be a direct endpoint in a different Neon project", () => {
  assert.equal(
    assertBackupTargetIsSeparate({
      DATABASE_URL: primary,
      BACKUP_DATABASE_URL: secondary,
      BACKUP_SOURCE_PROJECT_ID: "project-primary",
      BACKUP_PROJECT_ID: "project-backup",
    }),
    "ep-backup.us-east-2.aws.neon.tech",
  );
  assert.throws(
    () => assertBackupTargetIsSeparate({
      DATABASE_URL: primary,
      BACKUP_DATABASE_URL: directPrimary,
      BACKUP_SOURCE_PROJECT_ID: "project-primary",
      BACKUP_PROJECT_ID: "project-backup",
    }),
    /different Neon project/,
  );
  assert.throws(
    () => assertBackupTargetIsSeparate({
      DATABASE_URL: primary,
      BACKUP_DATABASE_URL: "postgresql://backup:secret@ep-backup-pooler.us-east-2.aws.neon.tech/app",
      BACKUP_SOURCE_PROJECT_ID: "project-primary",
      BACKUP_PROJECT_ID: "project-backup",
    }),
    /direct, unpooled/,
  );
  assert.throws(
    () => assertBackupTargetIsSeparate({
      DATABASE_URL: primary,
      BACKUP_DATABASE_URL: "postgresql://backup:secret@ep-other-endpoint.us-east-2.aws.neon.tech/app",
      BACKUP_SOURCE_PROJECT_ID: "same-project",
      BACKUP_PROJECT_ID: "same-project",
    }),
    /project IDs must be different/,
  );
});

test("source dump requires explicit approval and must identify the configured primary", () => {
  assert.throws(
    () => assertBackupSourceIsApproved({
      DATABASE_URL: primary,
      BACKUP_DATABASE_URL: secondary,
      BACKUP_SOURCE_DATABASE_URL: directPrimary,
      BACKUP_SOURCE_PROJECT_ID: "project-primary",
      BACKUP_PROJECT_ID: "project-backup",
    }),
    /Backups are disabled/,
  );

  assert.deepEqual(
    assertBackupSourceIsApproved({
      DATABASE_URL: primary,
      BACKUP_DATABASE_URL: secondary,
      BACKUP_SOURCE_DATABASE_URL: directPrimary,
      BACKUP_SOURCE_PROJECT_ID: "project-primary",
      BACKUP_PROJECT_ID: "project-backup",
      BACKUP_SYSTEM_ENABLED: "true",
      BACKUP_SOURCE_READ_APPROVED: "true",
    }),
    {
      sourceHost: "ep-primary.us-east-2.aws.neon.tech",
      targetHost: "ep-backup.us-east-2.aws.neon.tech",
      sourceProjectId: "project-primary",
    },
  );
  assert.throws(
    () => assertBackupSourceIsApproved({
      DATABASE_URL: primary,
      BACKUP_DATABASE_URL: secondary,
      BACKUP_SOURCE_DATABASE_URL: primary,
      BACKUP_SOURCE_PROJECT_ID: "project-primary",
      BACKUP_PROJECT_ID: "project-backup",
      BACKUP_SYSTEM_ENABLED: "true",
      BACKUP_SOURCE_READ_APPROVED: "true",
    }),
    /direct, unpooled/,
  );
});

test("restore target must be a third Neon project", () => {
  assert.equal(
    assertRestoreTargetIsSeparate({
      DATABASE_URL: primary,
      BACKUP_DATABASE_URL: secondary,
      BACKUP_RESTORE_DATABASE_URL: "postgresql://restore:secret@ep-restore.us-east-2.aws.neon.tech/app",
      BACKUP_SOURCE_PROJECT_ID: "project-primary",
      BACKUP_PROJECT_ID: "project-backup",
      BACKUP_RESTORE_PROJECT_ID: "project-restore",
      BACKUP_RESTORE_TARGET_APPROVED: "true",
    }),
    "ep-restore.us-east-2.aws.neon.tech",
  );
  assert.throws(
    () => assertRestoreTargetIsSeparate({
      DATABASE_URL: primary,
      BACKUP_DATABASE_URL: secondary,
      BACKUP_RESTORE_DATABASE_URL: directPrimary,
      BACKUP_SOURCE_PROJECT_ID: "project-primary",
      BACKUP_PROJECT_ID: "project-backup",
      BACKUP_RESTORE_PROJECT_ID: "project-restore",
      BACKUP_RESTORE_TARGET_APPROVED: "true",
    }),
    /third, isolated/,
  );
  assert.throws(
    () => assertRestoreTargetIsSeparate({
      DATABASE_URL: primary,
      BACKUP_DATABASE_URL: secondary,
      BACKUP_RESTORE_DATABASE_URL: "postgresql://restore:secret@ep-other.us-east-2.aws.neon.tech/app",
      BACKUP_SOURCE_PROJECT_ID: "project-primary",
      BACKUP_PROJECT_ID: "project-backup",
      BACKUP_RESTORE_PROJECT_ID: "project-backup",
      BACKUP_RESTORE_TARGET_APPROVED: "true",
    }),
    /project IDs must all be different/,
  );
});

test("connection URLs are redacted from errors", () => {
  assert.equal(
    sanitizeBackupError(new Error(`Could not connect to ${secondary}`)),
    "Could not connect to [redacted connection URL]",
  );
});

import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

test("loadBackupKeys falls back to BACKUP_ENCRYPTION_KEY as default", async () => {
  const { loadBackupKeys } = await import("./backup-key-store.mjs");
  const previous = process.env.BACKUP_ENCRYPTION_KEY;
  const previousJson = process.env.BACKUP_ENCRYPTION_KEYS;
  delete process.env.BACKUP_ENCRYPTION_KEYS;
  process.env.BACKUP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  try {
    const keys = loadBackupKeys();
    assert.equal(keys.size, 1);
    assert.ok(keys.has("default"));
    assert.equal(keys.get("default").length, 32);
  } finally {
    if (previous === undefined) delete process.env.BACKUP_ENCRYPTION_KEY;
    else process.env.BACKUP_ENCRYPTION_KEY = previous;
    if (previousJson === undefined) delete process.env.BACKUP_ENCRYPTION_KEYS;
    else process.env.BACKUP_ENCRYPTION_KEYS = previousJson;
  }
});

test("loadBackupKeys parses BACKUP_ENCRYPTION_KEYS JSON", async () => {
  const { loadBackupKeys } = await import("./backup-key-store.mjs");
  const previous = process.env.BACKUP_ENCRYPTION_KEY;
  const previousJson = process.env.BACKUP_ENCRYPTION_KEYS;
  delete process.env.BACKUP_ENCRYPTION_KEY;
  const keyA = randomBytes(32).toString("base64");
  const keyB = randomBytes(32).toString("base64");
  process.env.BACKUP_ENCRYPTION_KEYS = JSON.stringify({ v1: keyA, v2: keyB });
  try {
    const keys = loadBackupKeys();
    assert.equal(keys.size, 2);
    assert.ok(keys.has("v1"));
    assert.ok(keys.has("v2"));
  } finally {
    if (previous === undefined) delete process.env.BACKUP_ENCRYPTION_KEY;
    else process.env.BACKUP_ENCRYPTION_KEY = previous;
    if (previousJson === undefined) delete process.env.BACKUP_ENCRYPTION_KEYS;
    else process.env.BACKUP_ENCRYPTION_KEYS = previousJson;
  }
});

test("getBackupEncryptionKeyById throws for unknown key id", async () => {
  const { getBackupEncryptionKeyById } = await import("./backup-key-store.mjs");
  const previous = process.env.BACKUP_ENCRYPTION_KEY;
  process.env.BACKUP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  try {
    assert.throws(() => getBackupEncryptionKeyById("missing"), /not found/);
  } finally {
    if (previous === undefined) delete process.env.BACKUP_ENCRYPTION_KEY;
    else process.env.BACKUP_ENCRYPTION_KEY = previous;
  }
});
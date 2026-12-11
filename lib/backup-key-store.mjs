import { getBackupEncryptionKey } from "./backup-encryption.mjs";

export function loadBackupKeys() {
  const keys = new Map();

  const json = process.env.BACKUP_ENCRYPTION_KEYS;
  if (json) {
    let parsed;
    try {
      parsed = JSON.parse(json);
    } catch {
      throw new Error("BACKUP_ENCRYPTION_KEYS must be valid JSON.");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("BACKUP_ENCRYPTION_KEYS must be a JSON object.");
    }
    for (const [id, value] of Object.entries(parsed)) {
      if (!id || typeof value !== "string") {
        throw new Error("BACKUP_ENCRYPTION_KEYS entries must be non-empty key IDs with string values.");
      }
      keys.set(id, getBackupEncryptionKey(value));
    }
  }

  const legacy = process.env.BACKUP_ENCRYPTION_KEY;
  if (legacy && !keys.has("default")) {
    keys.set("default", getBackupEncryptionKey(legacy));
  }

  if (keys.size === 0) {
    throw new Error("No backup encryption keys are configured.");
  }

  return keys;
}

export function getBackupEncryptionKeyById(keyId) {
  const id = keyId || "default";
  const keys = loadBackupKeys();
  const key = keys.get(id);
  if (!key) {
    throw new Error(`Backup encryption key not found for key ID: ${id}`);
  }
  return key;
}

export function listBackupKeyIds() {
  return [...loadBackupKeys().keys()];
}

export function verifyBackupKeys() {
  const keys = loadBackupKeys();
  return [...keys.keys()];
}
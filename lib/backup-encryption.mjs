import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export const BACKUP_DEFAULT_KEY_ID = "default";

export function getBackupEncryptionKey(value) {
  if (!value) {
    throw new Error("BACKUP_ENCRYPTION_KEY is required for encrypted backup archives.");
  }

  const key = Buffer.from(value, "base64");
  if (key.length !== 32 || key.toString("base64") !== value) {
    throw new Error("BACKUP_ENCRYPTION_KEY must be a canonical base64-encoded 32-byte key.");
  }
  return key;
}

export function createBackupCipher(key) {
  const nonce = randomBytes(12);
  return {
    nonce,
    cipher: createCipheriv("aes-256-gcm", key, nonce),
  };
}

export function createBackupDecipher(key, nonceValue, tagValue) {
  const nonce = Buffer.from(nonceValue || []);
  const tag = Buffer.from(tagValue || []);
  if (nonce.length !== 12 || tag.length !== 16) {
    throw new Error("Backup encryption metadata is missing or invalid.");
  }
  const decipher = createDecipheriv("aes-256-gcm", key, nonce);
  decipher.setAuthTag(tag);
  return decipher;
}

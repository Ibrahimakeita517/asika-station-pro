export function getBackupEncryptionKey(value: string | undefined): Buffer;
export function createBackupCipher(key: Buffer): {
  nonce: Buffer;
  cipher: import("node:crypto").CipherGCM;
};
export function createBackupDecipher(
  key: Buffer,
  nonce: Uint8Array | null,
  tag: Uint8Array | null,
): import("node:crypto").DecipherGCM;

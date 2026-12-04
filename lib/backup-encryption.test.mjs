import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import {
  createBackupCipher,
  createBackupDecipher,
  getBackupEncryptionKey,
} from "./backup-encryption.mjs";

test("backup encryption key must be canonical base64 for exactly 32 bytes", () => {
  const encoded = randomBytes(32).toString("base64");
  assert.equal(getBackupEncryptionKey(encoded).length, 32);
  assert.throws(() => getBackupEncryptionKey("not-a-key"), /32-byte key/);
  assert.throws(() => getBackupEncryptionKey(""), /required/);
});

test("backup archives are authenticated and corrupted ciphertext is rejected", () => {
  const key = randomBytes(32);
  const plaintext = Buffer.from("archive fixture");
  const { nonce, cipher } = createBackupCipher(key);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const decipher = createBackupDecipher(key, nonce, cipher.getAuthTag());
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  assert.deepEqual(decrypted, plaintext);

  const corrupted = Buffer.from(ciphertext);
  corrupted[0] ^= 0xff;
  const rejectingDecipher = createBackupDecipher(key, nonce, cipher.getAuthTag());
  assert.throws(() => {
    rejectingDecipher.update(corrupted);
    rejectingDecipher.final();
  });
});

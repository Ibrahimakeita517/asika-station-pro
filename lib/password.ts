import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, KEY_LENGTH).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, storedPassword: string): boolean {
  const [scheme, salt, hash] = storedPassword.split("$");

  if (scheme === "scrypt" && salt && hash) {
    const expected = Buffer.from(hash, "hex");
    if (expected.length !== KEY_LENGTH) return false;
    return timingSafeEqual(scryptSync(password, salt, KEY_LENGTH), expected);
  }

  const expected = Buffer.from(storedPassword);
  const provided = Buffer.from(password);
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}

export function isHashedPassword(password: string): boolean {
  return password.startsWith("scrypt$");
}

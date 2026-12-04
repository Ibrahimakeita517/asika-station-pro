import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";

process.env.AUTH_SESSION_SECRET = "test-session-secret-with-more-than-32-bytes";
const { createSessionToken, verifySessionToken } = await import("./session.ts");

test("accepts a signed, unexpired application session", () => {
  const { token } = createSessionToken("user-a");
  assert.equal(verifySessionToken(token)?.userId, "user-a");
  assert.equal(verifySessionToken(token)?.sessionVersion, 0);
});

test("includes the server-side revocation version in the signed session", () => {
  const { token } = createSessionToken("user-a", 4);
  assert.equal(verifySessionToken(token)?.sessionVersion, 4);
});

test("rejects a modified or malformed application session", () => {
  const { token } = createSessionToken("user-a");
  const [payload, signature] = token.split(".");
  assert.equal(verifySessionToken(`${payload}x.${signature}`), null);
  assert.equal(verifySessionToken("not-a-session"), null);
});

test("rejects an expired signed application session", () => {
  const payload = Buffer.from(JSON.stringify({
    userId: "user-a",
    expiresAt: Math.floor(Date.now() / 1000) - 1,
  })).toString("base64url");
  const signature = createHmac("sha256", process.env.AUTH_SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  assert.equal(verifySessionToken(`${payload}.${signature}`), null);
});

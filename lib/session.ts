import { createHmac, timingSafeEqual } from "node:crypto";

export const APP_SESSION_COOKIE = "asika_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function getSessionSecret() {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("AUTH_SESSION_SECRET must be configured with at least 32 bytes.");
  }
  return secret;
}

export function createSessionToken(userId: string, sessionVersion = 0) {
  if (!Number.isInteger(sessionVersion) || sessionVersion < 0) {
    throw new Error("sessionVersion must be a non-negative integer.");
  }
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = Buffer.from(JSON.stringify({ userId, expiresAt, sessionVersion })).toString("base64url");
  const signature = createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  return { token: `${payload}.${signature}`, expiresAt };
}

export function verifySessionToken(token?: string) {
  if (!token || token.length > 4096) return null;

  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;

  const expectedSignature = createHmac("sha256", getSessionSecret()).update(payload).digest();
  let actualSignature: Buffer;
  try {
    actualSignature = Buffer.from(signature, "base64url");
  } catch {
    return null;
  }
  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    return null;
  }

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const sessionVersion = session.sessionVersion ?? 0;
    if (
      typeof session.userId !== "string" ||
      !session.userId ||
      !Number.isInteger(session.expiresAt) ||
      session.expiresAt <= Math.floor(Date.now() / 1000) ||
      !Number.isInteger(sessionVersion) ||
      sessionVersion < 0
    ) {
      return null;
    }
    return {
      userId: session.userId as string,
      expiresAt: session.expiresAt as number,
      sessionVersion: sessionVersion as number,
    };
  } catch {
    return null;
  }
}

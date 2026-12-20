import "server-only";

import crypto from "node:crypto";

export function hashReceiptToken(token: string): string {
  return crypto.createHash("sha256").update(token, "utf8").digest("hex");
}

/**
 * Generates an unguessable 256-bit guest receipt token alongside its SHA-256 digest.
 * Only the digest should ever be persisted; the raw token is returned once at checkout.
 */
export function generateReceiptToken(): { token: string; tokenHash: string } {
  const token = crypto.randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: hashReceiptToken(token)
  };
}

export function verifyReceiptToken(
  providedToken: string | null | undefined,
  storedHash: string | null | undefined
): boolean {
  if (!providedToken || !storedHash) return false;
  const trimmed = providedToken.trim();
  if (!trimmed) return false;

  const candidateBuf = Buffer.from(hashReceiptToken(trimmed), "hex");
  const storedBuf = Buffer.from(storedHash, "hex");
  if (candidateBuf.length === 0 || candidateBuf.length !== storedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(candidateBuf, storedBuf);
}

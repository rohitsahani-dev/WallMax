import "server-only";

import crypto from "node:crypto";

import type { CheckoutInput } from "@/lib/validations";

export function hashReceiptToken(token: string): string {
  return crypto.createHash("sha256").update(token, "utf8").digest("hex");
}

/**
 * Computes a canonical SHA-256 fingerprint for a checkout payload + optional authenticated user.
 * Used to verify whether a retried idempotencyKey matches the original order request.
 */
export function computeCheckoutRequestHash(
  input: {
    userId?: string | null;
    customerName: string;
    phone: string;
    address: string;
    landmark?: string | null;
    notes?: string | null;
    items: CheckoutInput["items"];
  }
): string {
  const canonical = {
    userId: input.userId ?? null,
    customerName: input.customerName.trim(),
    phone: input.phone.trim(),
    address: input.address.trim(),
    city: "Biratnagar",
    landmark: input.landmark?.trim() || null,
    notes: input.notes?.trim() || null,
    items: input.items.map((item) => ({
      wallpaperId: item.wallpaperId,
      quantity: item.quantity,
      installationSelected: Boolean(item.installationSelected),
      walls: (item.walls ?? []).map((wall) => ({
        widthFt: Number(wall.widthFt),
        heightFt: Number(wall.heightFt),
        deductionSqFt: Number(wall.deductionSqFt ?? 0)
      }))
    }))
  };

  return crypto.createHash("sha256").update(JSON.stringify(canonical), "utf8").digest("hex");
}

export function extractCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const prefix = `${name}=`;
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      const raw = trimmed.slice(prefix.length);
      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    }
  }
  return null;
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

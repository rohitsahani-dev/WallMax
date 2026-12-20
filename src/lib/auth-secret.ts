const DEV_ONLY_FALLBACK_SECRET = "wallmax-local-dev-auth-secret-only";

export function isLocalDevFallbackAllowed(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    !process.env.VERCEL &&
    !process.env.DATABASE_URL
  );
}

/**
 * Resolves the NextAuth signing/encryption secret shared across Edge middleware
 * and server auth handlers. Never returns a hardcoded fallback in production.
 */
export function getAuthSecret(): string | undefined {
  const raw = process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim();
  if (raw) {
    if (process.env.NODE_ENV === "production" && raw.length < 16) {
      return undefined;
    }
    return raw;
  }

  return isLocalDevFallbackAllowed() ? DEV_ONLY_FALLBACK_SECRET : undefined;
}

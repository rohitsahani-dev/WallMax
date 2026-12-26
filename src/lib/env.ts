import "server-only";

export class DatabaseUnavailableError extends Error {
  readonly statusCode: number;

  constructor(message = "Database service is temporarily unavailable. Please try again later.", statusCode = 503) {
    super(message);
    this.name = "DatabaseUnavailableError";
    this.statusCode = statusCode;
  }
}

export function isProductionBuildPhase(): boolean {
  return process.env.NEXT_PHASE === "phase-production-build";
}

export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === "production" && !isProductionBuildPhase();
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function assertDatabaseConfigured(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new DatabaseUnavailableError(
      "Database is not configured for this environment (DATABASE_URL is missing).",
      503
    );
  }
  return url;
}

export function isPrismaConnectionError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { name?: string; code?: string; message?: string };
  if (err.name === "DatabaseUnavailableError") return true;
  if (err.name === "PrismaClientInitializationError") return true;
  if (typeof err.code === "string" && ["P1001", "P1002", "P1003", "P1008", "P1017"].includes(err.code)) {
    return true;
  }
  const msg = (err.message ?? "").toLowerCase();
  return (
    msg.includes("can't reach database server") ||
    msg.includes("econnrefused") ||
    msg.includes("enotfound") ||
    msg.includes("etimedout") ||
    msg.includes("connection refused")
  );
}

/**
 * Returns non-sensitive presence flags for production readiness audits.
 * Never returns or logs actual secret values.
 */
export function getEnvironmentAudit() {
  return {
    requiredProduction: {
      DATABASE_URL: Boolean(process.env.DATABASE_URL?.trim()),
      AUTH_SECRET: Boolean(
        process.env.AUTH_SECRET?.trim() && process.env.AUTH_SECRET.trim().length >= 16
      ),
      ADMIN_EMAIL: Boolean(process.env.ADMIN_EMAIL?.trim()),
      ADMIN_PASSWORD: Boolean(process.env.ADMIN_PASSWORD?.trim()),
      NEXT_PUBLIC_SITE_URL: Boolean(process.env.NEXT_PUBLIC_SITE_URL?.trim())
    },
    optionalIntegrations: {
      CLOUDINARY_CONFIGURED: Boolean(
        process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
          process.env.CLOUDINARY_API_KEY?.trim() &&
          process.env.CLOUDINARY_API_SECRET?.trim()
      ),
      GEMINI_API_KEY: Boolean(process.env.GEMINI_API_KEY?.trim()),
      UPSTASH_REDIS_CONFIGURED: Boolean(
        process.env.UPSTASH_REDIS_REST_URL?.trim() &&
          process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
      )
    },
    publicBusinessConfig: {
      NEXT_PUBLIC_BUSINESS_NAME: Boolean(process.env.NEXT_PUBLIC_BUSINESS_NAME?.trim()),
      NEXT_PUBLIC_BUSINESS_PHONE: Boolean(process.env.NEXT_PUBLIC_BUSINESS_PHONE?.trim()),
      NEXT_PUBLIC_WHATSAPP_NUMBER: Boolean(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim()),
      NEXT_PUBLIC_BUSINESS_EMAIL: Boolean(process.env.NEXT_PUBLIC_BUSINESS_EMAIL?.trim())
    }
  };
}

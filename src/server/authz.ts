import "server-only";

import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { getAuthSecret } from "@/lib/auth-secret";

export async function requireAdmin() {
  if (!getAuthSecret()) return null;
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return null;
  return session;
}

/**
 * Enforces an authenticated ADMIN session at the Server Component boundary.
 * Redirects unauthenticated visitors to login and rejects non-admin sessions.
 */
export async function requireAdminPage(callbackPath = "/admin") {
  const safeCallback =
    callbackPath.startsWith("/admin") && !callbackPath.startsWith("/admin/login")
      ? callbackPath
      : "/admin";

  if (!getAuthSecret()) {
    redirect(`/admin/login?callbackUrl=${encodeURIComponent(safeCallback)}&error=AuthConfig`);
  }

  const session = await auth();
  if (!session?.user) {
    redirect(`/admin/login?callbackUrl=${encodeURIComponent(safeCallback)}`);
  }

  if (session.user.role !== "ADMIN") {
    redirect("/admin/login?error=AccessDenied");
  }

  return session;
}

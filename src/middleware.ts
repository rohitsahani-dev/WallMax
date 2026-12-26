import { NextResponse, type NextRequest } from "next/server";

import { getAuthSecret } from "@/lib/auth-secret";

function applyAdminHeaders(response: NextResponse) {
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "no-store, private");
  return response;
}

const SESSION_COOKIE_NAMES = [
  "__Secure-authjs.session-token",
  "authjs.session-token",
  "__Secure-next-auth.session-token",
  "next-auth.session-token"
];

function hasSessionCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some((cookie) =>
    SESSION_COOKIE_NAMES.some(
      (name) => cookie.name === name || cookie.name.startsWith(`${name}.`)
    )
  );
}

/**
 * Lightweight Edge middleware for admin routes.
 * Applies strict no-store/noindex headers and redirects visitors without an Auth.js
 * session cookie. Full cryptographic JWT + ADMIN role verification runs in Node.js
 * runtime inside requireAdminPage() / requireAdmin() to avoid Edge Runtime warnings
 * from jose's CompressionStream / DecompressionStream usage.
 */
export default function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isAdminLogin = pathname === "/admin/login";
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

  if (!isAdminRoute) {
    return NextResponse.next();
  }

  if (!isAdminLogin) {
    if (!getAuthSecret()) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
      loginUrl.searchParams.set("error", "AuthConfig");
      return applyAdminHeaders(NextResponse.redirect(loginUrl));
    }

    if (!hasSessionCookie(request)) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
      return applyAdminHeaders(NextResponse.redirect(loginUrl));
    }
  }

  return applyAdminHeaders(NextResponse.next());
}

export const config = {
  matcher: ["/admin", "/admin/:path*"]
};

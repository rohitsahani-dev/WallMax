import NextAuth, { type NextAuthRequest } from "next-auth";
import { NextResponse, type NextFetchEvent, type NextMiddleware, type NextRequest } from "next/server";

import { edgeAuthConfig } from "@/auth.config";
import { getAuthSecret } from "@/lib/auth-secret";

const { auth } = NextAuth(edgeAuthConfig);

function applyAdminHeaders(response: NextResponse) {
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "no-store, private");
  return response;
}

const handleProtectedAdmin = (
  request: NextAuthRequest,
  _event: NextFetchEvent
): ReturnType<NextMiddleware> => {
  void _event;
  const { pathname, search } = request.nextUrl;
  const isAdminLogin = pathname === "/admin/login";
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

  if (isAdminRoute && !isAdminLogin) {
    const user = request.auth?.user;
    if (!user) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
      return applyAdminHeaders(NextResponse.redirect(loginUrl));
    }

    if (user.role !== "ADMIN") {
      return applyAdminHeaders(
        new NextResponse("Forbidden: Administrator privileges required.", {
          status: 403,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        })
      );
    }
  }

  const response = NextResponse.next();
  return isAdminRoute ? applyAdminHeaders(response) : response;
};

const protectedAdminMiddleware: NextMiddleware = auth(handleProtectedAdmin);

export default function middleware(request: NextRequest, event: NextFetchEvent) {
  const { pathname, search } = request.nextUrl;
  const isAdminLogin = pathname === "/admin/login";
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

  if (!getAuthSecret()) {
    if (isAdminRoute && !isAdminLogin) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
      loginUrl.searchParams.set("error", "AuthConfig");
      return applyAdminHeaders(NextResponse.redirect(loginUrl));
    }

    const response = NextResponse.next();
    return isAdminRoute ? applyAdminHeaders(response) : response;
  }

  return protectedAdminMiddleware(request, event);
}

export const config = {
  matcher: ["/admin", "/admin/:path*"]
};

import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminLogin = pathname === "/admin/login";
  const isAdminRoute = pathname.startsWith("/admin");
  const authSecret =
    process.env.AUTH_SECRET ??
    (!process.env.DATABASE_URL && !process.env.VERCEL
      ? "local-development-auth-secret-for-ss-interiors-only"
      : undefined);

  if (isAdminRoute && !isAdminLogin) {
    const token = await getToken({
      req: request,
      secret: authSecret
    });

    if (token?.role !== "ADMIN") {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", pathname.startsWith("/admin") ? "noindex, nofollow" : "index");
  return response;
}

export const config = {
  matcher: ["/admin/:path*"]
};

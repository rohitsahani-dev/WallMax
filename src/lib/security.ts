import { NextResponse } from "next/server";

import { getClientIp } from "@/lib/utils";

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  if (!origin || !host) return;

  try {
    const originHost = new URL(origin).host;
    if (originHost !== host) {
      throw new Error("Cross-origin request blocked.");
    }
  } catch {
    throw new Error("Invalid request origin.");
  }
}

export function adminJsonError() {
  return NextResponse.json({ error: "Admin access required." }, { status: 403 });
}

export function requestIdentity(request: Request, scope: string) {
  return `${scope}:${getClientIp(request)}`;
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}


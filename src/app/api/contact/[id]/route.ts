import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

import { DatabaseUnavailableError, assertDatabaseConfigured, isPrismaConnectionError } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, jsonError } from "@/lib/security";
import { contactMessageStatusSchema } from "@/lib/validations";
import { requireAdmin } from "@/server/authz";
import {
  OrderTransitionError,
  localStoreEnabled,
  updateLocalContactMessageStatus
} from "@/server/local-store";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const session = await requireAdmin();
  if (!session) return jsonError("Admin access required.", 403);

  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const json = await request.json();
    const parsed = contactMessageStatusSchema.safeParse(json);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid inquiry update.");
    }

    if (localStoreEnabled()) {
      const inquiry = await updateLocalContactMessageStatus(id, parsed.data);
      return NextResponse.json({ inquiry });
    }

    assertDatabaseConfigured();
    const nextData: { isRead?: boolean; isResolved?: boolean } = {};
    if (parsed.data.isRead !== undefined) nextData.isRead = parsed.data.isRead;
    if (parsed.data.isResolved !== undefined) {
      nextData.isResolved = parsed.data.isResolved;
      if (parsed.data.isResolved && parsed.data.isRead === undefined) {
        nextData.isRead = true;
      }
    }

    const inquiry = await prisma.contactMessage.update({
      where: { id },
      data: nextData
    });
    return NextResponse.json({ inquiry });
  } catch (error) {
    if (error instanceof OrderTransitionError) {
      return jsonError(error.message, error.statusCode);
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return jsonError("Inquiry not found.", 404);
    }
    if (error instanceof DatabaseUnavailableError || isPrismaConnectionError(error)) {
      return jsonError("Database service is temporarily unavailable.", 503);
    }
    return jsonError("Unable to update inquiry.", 400);
  }
}

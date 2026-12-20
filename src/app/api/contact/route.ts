import { NextResponse } from "next/server";

import { DatabaseUnavailableError, assertDatabaseConfigured, isPrismaConnectionError } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, jsonError, requestIdentity } from "@/lib/security";
import { sanitizeText } from "@/lib/sanitize";
import { contactSchema } from "@/lib/validations";
import { requireAdmin } from "@/server/authz";
import {
  createLocalContactMessage,
  deleteLocalContactMessage,
  getLocalContactMessages,
  localStoreEnabled
} from "@/server/local-store";

export async function GET() {
  const session = await requireAdmin();
  if (!session) return jsonError("Admin access required.", 403);

  if (localStoreEnabled()) {
    return NextResponse.json({ messages: await getLocalContactMessages() });
  }

  try {
    assertDatabaseConfigured();
    const messages = await prisma.contactMessage.findMany({
      orderBy: { createdAt: "desc" }
    });
    return NextResponse.json({ messages });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError || isPrismaConnectionError(error)) {
      return jsonError("Database service is temporarily unavailable.", 503);
    }
    return jsonError("Unable to load inquiries.", 500);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const limited = await rateLimit(requestIdentity(request, "contact"), { limit: 5, windowMs: 60_000 });
    if (!limited.success) return jsonError("Too many messages. Please try again later.", 429);

    const json = await request.json();
    const parsed = contactSchema.safeParse(json);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid message.");

    const data = {
      name: sanitizeText(parsed.data.name),
      phone: sanitizeText(parsed.data.phone),
      message: sanitizeText(parsed.data.message)
    };

    if (localStoreEnabled()) {
      await createLocalContactMessage(data);
    } else {
      assertDatabaseConfigured();
      await prisma.contactMessage.create({ data });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError || isPrismaConnectionError(error)) {
      return jsonError("Database service is temporarily unavailable. Message was not saved.", 503);
    }
    return jsonError(error instanceof Error ? error.message : "Unable to send message.", 400);
  }
}

export async function DELETE(request: Request) {
  const session = await requireAdmin();
  if (!session) return jsonError("Admin access required.", 403);

  try {
    assertSameOrigin(request);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return jsonError("Missing inquiry id.");

    if (localStoreEnabled()) {
      await deleteLocalContactMessage(id);
    } else {
      assertDatabaseConfigured();
      await prisma.contactMessage.delete({ where: { id } });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError || isPrismaConnectionError(error)) {
      return jsonError("Database service is temporarily unavailable.", 503);
    }
    return jsonError("Unable to delete inquiry.", 400);
  }
}

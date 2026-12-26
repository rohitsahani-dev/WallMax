import "server-only";

import { cache } from "react";
import { cookies, headers } from "next/headers";

import { auth } from "@/auth";
import { getAuthSecret } from "@/lib/auth-secret";
import { DatabaseUnavailableError, assertDatabaseConfigured, isPrismaConnectionError } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { verifyReceiptToken } from "@/lib/receipt-security";
import { getLocalOrderById, localStoreEnabled } from "@/server/local-store";

export const getAuthorizedOrderReceipt = cache(async (id: string, queryToken?: string) => {
  const session = getAuthSecret() ? await auth().catch(() => null) : null;

  let order;
  if (localStoreEnabled()) {
    order = await getLocalOrderById(id);
  } else {
    assertDatabaseConfigured();
    try {
      order = await prisma.order.findUnique({
        where: { id },
        include: {
          items: {
            include: {
              wallpaper: { select: { name: true } }
            }
          }
        }
      });
    } catch (error) {
      if (isPrismaConnectionError(error)) {
        throw new DatabaseUnavailableError("Unable to verify order receipt because PostgreSQL is unavailable.");
      }
      throw error;
    }
  }

  if (!order) return null;

  const isAdmin = session?.user?.role === "ADMIN";
  const isOwner = Boolean(
    order.userId &&
    session?.user?.id &&
    session.user.id === order.userId
  );

  let hasValidGuestToken = false;
  if (!isAdmin && !isOwner) {
    const cookieStore = await cookies();
    const headerStore = await headers();
    const headerToken = headerStore.get("x-receipt-token") ?? undefined;
    const cookieToken = cookieStore.get(`wallmax_receipt_${id}`)?.value;
    const candidateToken = queryToken ?? headerToken ?? cookieToken;
    hasValidGuestToken = verifyReceiptToken(candidateToken, order.receiptTokenHash);
  }

  if (!isAdmin && !isOwner && !hasValidGuestToken) {
    return null;
  }

  const {
    receiptTokenHash: _omitted,
    idempotencyRequestHash: _omittedHash,
    idempotencyKey: _omittedKey,
    ...safeOrder
  } = order;
  void _omitted;
  void _omittedHash;
  void _omittedKey;
  return safeOrder;
});

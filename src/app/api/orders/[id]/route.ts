import { NextResponse } from "next/server";

import { DatabaseUnavailableError, assertDatabaseConfigured, isPrismaConnectionError } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, jsonError } from "@/lib/security";
import { orderStatusSchema } from "@/lib/validations";
import { requireAdmin } from "@/server/authz";
import {
  OrderTransitionError,
  deleteLocalOrder,
  localStoreEnabled,
  updateLocalOrderStatus,
  validateOrderTransition
} from "@/server/local-store";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const CANCELLABLE_STATUSES = ["PENDING", "CONFIRMED"] as const;

export async function PATCH(request: Request, context: RouteContext) {
  const session = await requireAdmin();
  if (!session) return jsonError("Admin access required.", 403);

  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const json = await request.json();
    const parsed = orderStatusSchema.safeParse(json);
    if (!parsed.success) return jsonError("Invalid order status.");

    const nextStatus = parsed.data.status;

    if (localStoreEnabled()) {
      const order = await updateLocalOrderStatus(id, nextStatus);
      const {
        receiptTokenHash: _omitted,
        idempotencyRequestHash: _omittedHash,
        idempotencyKey: _omittedKey,
        ...safeLocalOrder
      } = order;
      void _omitted;
      void _omittedHash;
      void _omittedKey;
      return NextResponse.json({ order: safeLocalOrder });
    }

    assertDatabaseConfigured();
    const order = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id },
        include: {
          items: {
            select: { wallpaperId: true, quantity: true }
          }
        }
      });

      if (!existing) {
        throw new OrderTransitionError("Order not found.", 404);
      }

      validateOrderTransition(existing.status, nextStatus);

      if (existing.status === nextStatus) {
        return tx.order.findUniqueOrThrow({ where: { id } });
      }

      if (nextStatus === "CANCELLED") {
        // Conditional transition ensures concurrent cancel requests restore stock at most once.
        const transitioned = await tx.order.updateMany({
          where: {
            id,
            status: { in: [...CANCELLABLE_STATUSES] }
          },
          data: { status: "CANCELLED" }
        });

        if (transitioned.count === 1) {
          for (const item of existing.items) {
            await tx.wallpaper.update({
              where: { id: item.wallpaperId },
              data: { stock: { increment: item.quantity } }
            });
          }
        }

        return tx.order.findUniqueOrThrow({ where: { id } });
      }

      return tx.order.update({
        where: { id },
        data: { status: nextStatus }
      });
    });

    const {
      receiptTokenHash: _omitted,
      idempotencyRequestHash: _omittedHash,
      idempotencyKey: _omittedKey,
      ...safeOrder
    } = order;
    void _omitted;
    void _omittedHash;
    void _omittedKey;
    return NextResponse.json({ order: safeOrder });
  } catch (error) {
    if (error instanceof OrderTransitionError) {
      return jsonError(error.message, error.statusCode);
    }
    if (error instanceof DatabaseUnavailableError || isPrismaConnectionError(error)) {
      return jsonError("Database service is temporarily unavailable.", 503);
    }
    return jsonError("Unable to update order.", 400);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const session = await requireAdmin();
  if (!session) return jsonError("Admin access required.", 403);

  try {
    assertSameOrigin(request);
    const { id } = await context.params;

    if (localStoreEnabled()) {
      await deleteLocalOrder(id);
    } else {
      assertDatabaseConfigured();
      await prisma.$transaction(async (tx) => {
        const existing = await tx.order.findUnique({
          where: { id },
          include: {
            items: {
              select: { wallpaperId: true, quantity: true }
            }
          }
        });

        if (!existing) {
          throw new OrderTransitionError("Order not found.", 404);
        }

        if (existing.status === "IN_PROGRESS" || existing.status === "COMPLETED") {
          throw new OrderTransitionError(
            "In-progress and completed orders cannot be deleted.",
            409
          );
        }

        if (
          CANCELLABLE_STATUSES.includes(
            existing.status as (typeof CANCELLABLE_STATUSES)[number]
          )
        ) {
          const transitioned = await tx.order.updateMany({
            where: {
              id,
              status: { in: [...CANCELLABLE_STATUSES] }
            },
            data: { status: "CANCELLED" }
          });

          if (transitioned.count === 1) {
            for (const item of existing.items) {
              await tx.wallpaper.update({
                where: { id: item.wallpaperId },
                data: { stock: { increment: item.quantity } }
              });
            }
          }
        }

        await tx.order.delete({ where: { id } });
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof OrderTransitionError) {
      return jsonError(error.message, error.statusCode);
    }
    if (error instanceof DatabaseUnavailableError || isPrismaConnectionError(error)) {
      return jsonError("Database service is temporarily unavailable.", 503);
    }
    return jsonError("Unable to delete order.", 400);
  }
}

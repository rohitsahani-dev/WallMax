import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { assertSameOrigin, jsonError } from "@/lib/security";
import { orderStatusSchema } from "@/lib/validations";
import { requireAdmin } from "@/server/authz";
import { deleteLocalOrder, localStoreEnabled, updateLocalOrderStatus } from "@/server/local-store";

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
    const parsed = orderStatusSchema.safeParse(json);
    if (!parsed.success) return jsonError("Invalid order status.");

    if (localStoreEnabled()) {
      const order = await updateLocalOrderStatus(id, parsed.data.status);
      return NextResponse.json({ order });
    }

    const order = await prisma.order.update({
      where: { id },
      data: { status: parsed.data.status }
    });

    return NextResponse.json({ order });
  } catch {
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
      await prisma.order.delete({ where: { id } });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Unable to delete order.", 400);
  }
}

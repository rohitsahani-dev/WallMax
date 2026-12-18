import { NextResponse } from "next/server";

import { INSTALLATION_PRICE_PER_ROLL } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { sanitizeOptionalText, sanitizeText } from "@/lib/sanitize";
import { assertSameOrigin, jsonError, requestIdentity } from "@/lib/security";
import { checkoutSchema } from "@/lib/validations";
import { requireAdmin } from "@/server/authz";
import { createLocalOrder, getLocalOrders, localStoreEnabled } from "@/server/local-store";

export async function GET() {
  const session = await requireAdmin();
  if (!session) return jsonError("Admin access required.", 403);

  if (localStoreEnabled()) {
    return NextResponse.json({ orders: await getLocalOrders() });
  }

  const orders = await prisma.order.findMany({
    include: {
      items: {
        include: {
          wallpaper: {
            include: { images: true }
          }
        }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const limited = await rateLimit(requestIdentity(request, "orders"), { limit: 8, windowMs: 60_000 });
    if (!limited.success) return jsonError("Too many order attempts. Please try again later.", 429);

    const json = await request.json();
    const parsed = checkoutSchema.safeParse(json);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid order.");

    if (localStoreEnabled()) {
      const order = await createLocalOrder({
        ...parsed.data,
        customerName: sanitizeText(parsed.data.customerName),
        phone: sanitizeText(parsed.data.phone),
        address: sanitizeText(parsed.data.address),
        landmark: sanitizeOptionalText(parsed.data.landmark),
        notes: sanitizeOptionalText(parsed.data.notes)
      });
      return NextResponse.json({ orderId: order.id }, { status: 201 });
    }

    const wallpaperIds = [...new Set(parsed.data.items.map((item) => item.wallpaperId))];
    const wallpapers = await prisma.wallpaper.findMany({
      where: { id: { in: wallpaperIds } },
      select: { id: true, price: true, stock: true, name: true }
    });
    const byId = new Map(wallpapers.map((wallpaper) => [wallpaper.id, wallpaper]));

    const items = parsed.data.items.map((item) => {
      const wallpaper = byId.get(item.wallpaperId);
      if (!wallpaper) throw new Error("One or more wallpapers are unavailable.");
      if (item.quantity > wallpaper.stock) {
        throw new Error(`${wallpaper.name} has only ${wallpaper.stock} rolls in stock.`);
      }

      const wallpaperSubtotal = wallpaper.price * item.quantity;
      const installationCost = item.installationSelected ? INSTALLATION_PRICE_PER_ROLL * item.quantity : 0;
      return {
        wallpaperId: item.wallpaperId,
        quantity: item.quantity,
        price: wallpaper.price,
        installationSelected: item.installationSelected,
        installationCost,
        lineTotal: wallpaperSubtotal + installationCost
      };
    });

    const total = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const installationSelected = items.some((item) => item.installationSelected);

    const order = await prisma.$transaction(async (tx) => {
      for (const item of items) {
        const updated = await tx.wallpaper.updateMany({
          where: { id: item.wallpaperId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } }
        });
        if (updated.count !== 1) throw new Error("Stock changed while placing the order.");
      }

      return tx.order.create({
        data: {
          customerName: sanitizeText(parsed.data.customerName),
          phone: sanitizeText(parsed.data.phone),
          address: sanitizeText(parsed.data.address),
          city: "Biratnagar",
          landmark: sanitizeOptionalText(parsed.data.landmark),
          notes: sanitizeOptionalText(parsed.data.notes),
          total,
          installationSelected,
          items: {
            create: items
          }
        }
      });
    });

    return NextResponse.json({ orderId: order.id }, { status: 201 });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to place order.", 400);
  }
}

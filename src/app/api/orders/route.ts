import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { getAuthSecret } from "@/lib/auth-secret";
import { DatabaseUnavailableError, assertDatabaseConfigured, isPrismaConnectionError } from "@/lib/env";
import { calculateLineTotal, calculateMultiWallEstimate } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { generateReceiptToken } from "@/lib/receipt-security";
import { sanitizeOptionalText, sanitizeText } from "@/lib/sanitize";
import { assertSameOrigin, jsonError, requestIdentity } from "@/lib/security";
import { checkoutSchema } from "@/lib/validations";
import { requireAdmin } from "@/server/authz";
import { createLocalOrder, getLocalOrders, localStoreEnabled } from "@/server/local-store";

function isHttpsRequest(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0]?.trim() === "https";
  }
  return request.url.startsWith("https://");
}

export async function GET() {
  const session = await requireAdmin();
  if (!session) return jsonError("Admin access required.", 403);

  if (localStoreEnabled()) {
    const orders = (await getLocalOrders()).map(({ receiptTokenHash: _omitted, ...rest }) => {
      void _omitted;
      return rest;
    });
    return NextResponse.json({ orders });
  }

  try {
    assertDatabaseConfigured();
    const rawOrders = await prisma.order.findMany({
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
    const orders = rawOrders.map(({ receiptTokenHash: _omitted, ...rest }) => {
      void _omitted;
      return rest;
    });

    return NextResponse.json({ orders });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError || isPrismaConnectionError(error)) {
      return jsonError("Database service is temporarily unavailable.", 503);
    }
    return jsonError("Unable to load orders.", 500);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const limited = await rateLimit(requestIdentity(request, "orders"), { limit: 8, windowMs: 60_000 });
    if (!limited.success) return jsonError("Too many order attempts. Please try again later.", 429);

    const json = await request.json();
    const parsed = checkoutSchema.safeParse(json);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid order.");

    const session = getAuthSecret() ? await auth().catch(() => null) : null;
    const authenticatedUserId = session?.user?.id || null;
    const { token: receiptToken, tokenHash: receiptTokenHash } = generateReceiptToken();

    if (localStoreEnabled()) {
      const order = await createLocalOrder({
        ...parsed.data,
        userId: authenticatedUserId,
        receiptTokenHash,
        customerName: sanitizeText(parsed.data.customerName),
        phone: sanitizeText(parsed.data.phone),
        address: sanitizeText(parsed.data.address),
        landmark: sanitizeOptionalText(parsed.data.landmark),
        notes: sanitizeOptionalText(parsed.data.notes)
      });
      const response = NextResponse.json({ orderId: order.id, receiptToken }, { status: 201 });
      response.cookies.set(`wallmax_receipt_${order.id}`, receiptToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production" && isHttpsRequest(request),
        path: `/order-success/${order.id}`,
        maxAge: 60 * 60 * 24 * 7
      });
      return response;
    }

    assertDatabaseConfigured();

    const wallpaperIds = [...new Set(parsed.data.items.map((item) => item.wallpaperId))];
    const wallpapers = await prisma.wallpaper.findMany({
      where: { id: { in: wallpaperIds } },
      select: { id: true, price: true, stock: true, name: true }
    });
    const byId = new Map(wallpapers.map((wallpaper) => [wallpaper.id, wallpaper]));

    const wallBreakdowns: string[] = [];
    const items = parsed.data.items.map((item) => {
      const wallpaper = byId.get(item.wallpaperId);
      if (!wallpaper) throw new Error("One or more wallpapers are unavailable.");

      let authoritativeQty = item.quantity;
      if (item.walls && item.walls.length > 0) {
        const estimate = calculateMultiWallEstimate({
          walls: item.walls,
          pricePerRoll: wallpaper.price,
          includeInstallation: item.installationSelected
        });
        if (!estimate.allValid) {
          throw new Error("Invalid wall dimensions supplied.");
        }
        authoritativeQty = Math.max(item.quantity, estimate.rollsNeeded);
        const wallSummary = estimate.walls
          .map(
            (w) =>
              `${w.label}: ${w.widthFt}×${w.heightFt}ft` +
              (w.deductionSqFt > 0 ? ` (-${w.deductionSqFt}sq.ft)` : "")
          )
          .join(", ");
        wallBreakdowns.push(
          `${wallpaper.name} [${wallSummary} = ${estimate.netSqFt} sq.ft net, ${estimate.rollsNeeded} rolls]`
        );
      }

      if (authoritativeQty > wallpaper.stock) {
        throw new Error(`${wallpaper.name} has only ${wallpaper.stock} rolls in stock.`);
      }

      const linePricing = calculateLineTotal({
        price: wallpaper.price,
        quantity: authoritativeQty,
        installationSelected: item.installationSelected
      });
      return {
        wallpaperId: item.wallpaperId,
        quantity: authoritativeQty,
        price: wallpaper.price,
        installationSelected: item.installationSelected,
        installationCost: linePricing.installationSubtotal,
        lineTotal: linePricing.grandTotal
      };
    });

    const total = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const installationSelected = items.some((item) => item.installationSelected);
    const combinedNotes = [
      sanitizeOptionalText(parsed.data.notes),
      wallBreakdowns.length ? `Wall Measurements: ${wallBreakdowns.join(" | ")}` : undefined
    ]
      .filter(Boolean)
      .join("\n\n");

    const verifiedUser = authenticatedUserId
      ? await prisma.user.findUnique({
          where: { id: authenticatedUserId },
          select: { id: true }
        })
      : null;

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
          userId: verifiedUser?.id ?? null,
          receiptTokenHash,
          customerName: sanitizeText(parsed.data.customerName),
          phone: sanitizeText(parsed.data.phone),
          address: sanitizeText(parsed.data.address),
          city: "Biratnagar",
          landmark: sanitizeOptionalText(parsed.data.landmark),
          notes: combinedNotes || null,
          total,
          installationSelected,
          items: {
            create: items
          }
        }
      });
    });

    const response = NextResponse.json({ orderId: order.id, receiptToken }, { status: 201 });
    response.cookies.set(`wallmax_receipt_${order.id}`, receiptToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production" && isHttpsRequest(request),
      path: `/order-success/${order.id}`,
      maxAge: 60 * 60 * 24 * 7
    });
    return response;
  } catch (error) {
    if (error instanceof DatabaseUnavailableError || isPrismaConnectionError(error)) {
      return jsonError("Database service is temporarily unavailable. Order was not placed.", 503);
    }
    return jsonError(error instanceof Error ? error.message : "Unable to place order.", 400);
  }
}

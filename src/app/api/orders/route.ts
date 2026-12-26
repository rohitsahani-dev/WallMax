import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { getAuthSecret } from "@/lib/auth-secret";
import { DatabaseUnavailableError, assertDatabaseConfigured, isPrismaConnectionError } from "@/lib/env";
import { calculateLineTotal, calculateMultiWallEstimate } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import {
  computeCheckoutRequestHash,
  extractCookieValue,
  generateReceiptToken,
  verifyReceiptToken
} from "@/lib/receipt-security";
import { sanitizeOptionalText, sanitizeText } from "@/lib/sanitize";
import { assertSameOrigin, jsonError, requestIdentity } from "@/lib/security";
import { checkoutSchema } from "@/lib/validations";
import { requireAdmin } from "@/server/authz";
import {
  OrderTransitionError,
  createLocalOrder,
  getLocalOrders,
  localStoreEnabled
} from "@/server/local-store";

function isHttpsRequest(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0]?.trim() === "https";
  }
  return request.url.startsWith("https://");
}

function setReceiptCookie(
  response: NextResponse,
  orderId: string,
  receiptToken: string,
  request: Request
) {
  response.cookies.set(`wallmax_receipt_${orderId}`, receiptToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && isHttpsRequest(request),
    path: `/order-success/${orderId}`,
    maxAge: 60 * 60 * 24 * 7
  });
}

export async function GET() {
  const session = await requireAdmin();
  if (!session) return jsonError("Admin access required.", 403);

  if (localStoreEnabled()) {
    const orders = (await getLocalOrders()).map(
      ({
        receiptTokenHash: _omitted,
        idempotencyRequestHash: _omittedHash,
        idempotencyKey: _omittedKey,
        ...rest
      }) => {
        void _omitted;
        void _omittedHash;
        void _omittedKey;
        return rest;
      }
    );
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
    const orders = rawOrders.map(
      ({
        receiptTokenHash: _omitted,
        idempotencyRequestHash: _omittedHash,
        idempotencyKey: _omittedKey,
        ...rest
      }) => {
        void _omitted;
        void _omittedHash;
        void _omittedKey;
        return rest;
      }
    );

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

    const sanitizedCustomerName = sanitizeText(parsed.data.customerName);
    const sanitizedPhone = sanitizeText(parsed.data.phone);
    const sanitizedAddress = sanitizeText(parsed.data.address);
    const sanitizedLandmark = sanitizeOptionalText(parsed.data.landmark);
    const sanitizedNotes = sanitizeOptionalText(parsed.data.notes);
    const idempotencyKey = parsed.data.idempotencyKey ?? null;

    const session = getAuthSecret() ? await auth().catch(() => null) : null;
    const authenticatedUserId = session?.user?.id || null;
    const cookieHeader = request.headers.get("cookie");
    const { token: receiptToken, tokenHash: receiptTokenHash } = generateReceiptToken();

    if (localStoreEnabled()) {
      const requestHash = idempotencyKey
        ? computeCheckoutRequestHash({
            userId: authenticatedUserId,
            customerName: sanitizedCustomerName,
            phone: sanitizedPhone,
            address: sanitizedAddress,
            landmark: sanitizedLandmark,
            notes: sanitizedNotes,
            items: parsed.data.items
          })
        : null;

      const result = await createLocalOrder({
        ...parsed.data,
        idempotencyKey: idempotencyKey ?? undefined,
        userId: authenticatedUserId,
        receiptTokenHash,
        receiptToken,
        idempotencyRequestHash: requestHash,
        cookieHeader,
        customerName: sanitizedCustomerName,
        phone: sanitizedPhone,
        address: sanitizedAddress,
        landmark: sanitizedLandmark,
        notes: sanitizedNotes
      });

      const response = NextResponse.json(
        {
          orderId: result.order.id,
          idempotentReplay: result.replayed,
          ...(result.receiptToken ? { receiptToken: result.receiptToken } : {})
        },
        { status: result.replayed ? 200 : 201 }
      );
      if (result.receiptToken) {
        setReceiptCookie(response, result.order.id, result.receiptToken, request);
      }
      return response;
    }

    assertDatabaseConfigured();

    const verifiedUser = authenticatedUserId
      ? await prisma.user.findUnique({
          where: { id: authenticatedUserId },
          select: { id: true }
        })
      : null;
    const verifiedUserId = verifiedUser?.id ?? null;

    const requestHash = idempotencyKey
      ? computeCheckoutRequestHash({
          userId: verifiedUserId,
          customerName: sanitizedCustomerName,
          phone: sanitizedPhone,
          address: sanitizedAddress,
          landmark: sanitizedLandmark,
          notes: sanitizedNotes,
          items: parsed.data.items
        })
      : null;

    async function handleExistingIdempotentOrder(existing: {
      id: string;
      userId: string | null;
      receiptTokenHash: string | null;
      idempotencyRequestHash: string | null;
    }) {
      if (existing.idempotencyRequestHash !== requestHash) {
        return jsonError(
          "Checkout idempotency key cannot be reused with different order details.",
          409
        );
      }

      const providedCookie = extractCookieValue(cookieHeader, `wallmax_receipt_${existing.id}`);
      const hasValidCookie = verifyReceiptToken(providedCookie, existing.receiptTokenHash);

      let refreshedToken: string | null = null;
      if (!existing.userId && !hasValidCookie) {
        const refreshed = generateReceiptToken();
        await prisma.order.update({
          where: { id: existing.id },
          data: { receiptTokenHash: refreshed.tokenHash }
        });
        refreshedToken = refreshed.token;
      }

      const replayResponse = NextResponse.json(
        {
          orderId: existing.id,
          idempotentReplay: true,
          ...(refreshedToken ? { receiptToken: refreshedToken } : {})
        },
        { status: 200 }
      );
      if (refreshedToken) {
        setReceiptCookie(replayResponse, existing.id, refreshedToken, request);
      }
      return replayResponse;
    }

    if (idempotencyKey) {
      const existing = await prisma.order.findUnique({
        where: { idempotencyKey },
        select: {
          id: true,
          userId: true,
          receiptTokenHash: true,
          idempotencyRequestHash: true
        }
      });
      if (existing) {
        return handleExistingIdempotentOrder(existing);
      }
    }

    const wallpaperIds = [...new Set(parsed.data.items.map((item) => item.wallpaperId))];
    const wallpapers = await prisma.wallpaper.findMany({
      where: { id: { in: wallpaperIds } },
      select: { id: true, price: true, stock: true, name: true, isAvailable: true }
    });
    const byId = new Map(wallpapers.map((wallpaper) => [wallpaper.id, wallpaper]));

    const wallBreakdowns: string[] = [];
    const pendingDeductions = new Map<string, number>();

    const items = parsed.data.items.map((item) => {
      const wallpaper = byId.get(item.wallpaperId);
      if (!wallpaper) {
        throw new OrderTransitionError("One or more wallpapers are unavailable.", 400);
      }
      if (!wallpaper.isAvailable) {
        throw new OrderTransitionError(`${wallpaper.name} is currently unavailable.`, 400);
      }

      let authoritativeQty = item.quantity;
      if (item.walls && item.walls.length > 0) {
        const estimate = calculateMultiWallEstimate({
          walls: item.walls,
          pricePerRoll: wallpaper.price,
          includeInstallation: item.installationSelected
        });
        if (!estimate.allValid) {
          throw new OrderTransitionError("Invalid wall dimensions supplied.", 400);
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

      const alreadyReserved = pendingDeductions.get(wallpaper.id) ?? 0;
      const availableStock = wallpaper.stock - alreadyReserved;
      if (authoritativeQty > availableStock) {
        throw new OrderTransitionError(
          `${wallpaper.name} has only ${Math.max(0, availableStock)} rolls in stock.`,
          409
        );
      }
      pendingDeductions.set(wallpaper.id, alreadyReserved + authoritativeQty);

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
      sanitizedNotes,
      wallBreakdowns.length ? `Wall Measurements: ${wallBreakdowns.join(" | ")}` : undefined
    ]
      .filter(Boolean)
      .join("\n\n");

    let order;
    try {
      order = await prisma.$transaction(async (tx) => {
        for (const item of items) {
          const updated = await tx.wallpaper.updateMany({
            where: { id: item.wallpaperId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } }
          });
          if (updated.count !== 1) {
            throw new OrderTransitionError("Stock changed while placing the order.", 409);
          }
        }

        return tx.order.create({
          data: {
            userId: verifiedUserId,
            receiptTokenHash,
            idempotencyKey,
            idempotencyRequestHash: requestHash,
            customerName: sanitizedCustomerName,
            phone: sanitizedPhone,
            address: sanitizedAddress,
            city: "Biratnagar",
            landmark: sanitizedLandmark,
            notes: combinedNotes || null,
            total,
            installationSelected,
            items: {
              create: items
            }
          }
        });
      });
    } catch (txError) {
      if (
        idempotencyKey &&
        txError instanceof Prisma.PrismaClientKnownRequestError &&
        txError.code === "P2002"
      ) {
        const existing = await prisma.order.findUnique({
          where: { idempotencyKey },
          select: {
            id: true,
            userId: true,
            receiptTokenHash: true,
            idempotencyRequestHash: true
          }
        });
        if (existing) {
          return handleExistingIdempotentOrder(existing);
        }
      }
      throw txError;
    }

    const response = NextResponse.json(
      { orderId: order.id, idempotentReplay: false, receiptToken },
      { status: 201 }
    );
    setReceiptCookie(response, order.id, receiptToken, request);
    return response;
  } catch (error) {
    if (error instanceof OrderTransitionError) {
      return jsonError(error.message, error.statusCode);
    }
    if (error instanceof DatabaseUnavailableError || isPrismaConnectionError(error)) {
      return jsonError("Database service is temporarily unavailable. Order was not placed.", 503);
    }
    return jsonError(error instanceof Error ? error.message : "Unable to place order.", 400);
  }
}

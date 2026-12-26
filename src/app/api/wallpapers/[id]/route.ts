import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

import { DatabaseUnavailableError, assertDatabaseConfigured, isPrismaConnectionError } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { sanitizeText } from "@/lib/sanitize";
import { assertSameOrigin, jsonError } from "@/lib/security";
import { wallpaperInputSchema, wallpaperOperationalPatchSchema } from "@/lib/validations";
import { makeUniqueSlug } from "@/server/wallpapers";
import { requireAdmin } from "@/server/authz";
import {
  OrderTransitionError,
  deleteLocalWallpaper,
  getLocalWallpaperById,
  localStoreEnabled,
  patchLocalWallpaperOperations,
  updateLocalWallpaper
} from "@/server/local-store";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (localStoreEnabled()) {
    const wallpaper = await getLocalWallpaperById(id);
    if (!wallpaper) return jsonError("Wallpaper not found.", 404);
    return NextResponse.json({ wallpaper });
  }

  try {
    assertDatabaseConfigured();
    const wallpaper = await prisma.wallpaper.findUnique({
      where: { id },
      include: { images: true }
    });
    if (!wallpaper) return jsonError("Wallpaper not found.", 404);
    return NextResponse.json({ wallpaper });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError || isPrismaConnectionError(error)) {
      return jsonError("Database service is temporarily unavailable.", 503);
    }
    return jsonError("Unable to load wallpaper.", 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await requireAdmin();
  if (!session) return jsonError("Admin access required.", 403);

  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const json = await request.json();

    // Partial operational patch (stock, price, featured, isAvailable)
    const isFullPayload =
      json && typeof json === "object" && ("name" in json || "images" in json || "description" in json);

    if (!isFullPayload) {
      const opParsed = wallpaperOperationalPatchSchema.safeParse(json);
      if (!opParsed.success) {
        return jsonError(opParsed.error.issues[0]?.message ?? "Invalid stock or product update.");
      }

      if (localStoreEnabled()) {
        const wallpaper = await patchLocalWallpaperOperations(id, opParsed.data);
        return NextResponse.json({ wallpaper });
      }

      assertDatabaseConfigured();
      const wallpaper = await prisma.wallpaper.update({
        where: { id },
        data: opParsed.data,
        include: { images: true }
      });
      return NextResponse.json({ wallpaper });
    }

    const parsed = wallpaperInputSchema.safeParse(json);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid wallpaper.");
    if (!parsed.data.images.some((image) => image.type === "MAIN")) {
      return jsonError("Add one main image.");
    }

    if (localStoreEnabled()) {
      const wallpaper = await updateLocalWallpaper(id, {
        ...parsed.data,
        name: sanitizeText(parsed.data.name),
        description: sanitizeText(parsed.data.description),
        images: parsed.data.images.map((image) => ({
          ...image,
          alt: image.alt ? sanitizeText(image.alt) : parsed.data.name
        }))
      });
      return NextResponse.json({ wallpaper });
    }

    assertDatabaseConfigured();
    const slug = await makeUniqueSlug(parsed.data.name, parsed.data.slug, id);
    const wallpaper = await prisma.$transaction(async (tx) => {
      await tx.wallpaperImage.deleteMany({ where: { wallpaperId: id } });
      return tx.wallpaper.update({
        where: { id },
        data: {
          name: sanitizeText(parsed.data.name),
          slug,
          description: sanitizeText(parsed.data.description),
          price: parsed.data.price,
          stock: parsed.data.stock,
          category: parsed.data.category,
          featured: parsed.data.featured,
          isAvailable: parsed.data.isAvailable,
          images: {
            create: parsed.data.images.map((image) => ({
              imageUrl: image.imageUrl,
              alt: image.alt ? sanitizeText(image.alt) : parsed.data.name,
              type: image.type
            }))
          }
        },
        include: { images: true }
      });
    });

    return NextResponse.json({ wallpaper });
  } catch (error) {
    if (error instanceof OrderTransitionError) {
      return jsonError(error.message, error.statusCode);
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return jsonError("Wallpaper not found.", 404);
    }
    if (error instanceof DatabaseUnavailableError || isPrismaConnectionError(error)) {
      return jsonError("Database service is temporarily unavailable.", 503);
    }
    return jsonError(error instanceof Error ? error.message : "Unable to update wallpaper.", 400);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const session = await requireAdmin();
  if (!session) return jsonError("Admin access required.", 403);

  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    if (localStoreEnabled()) {
      await deleteLocalWallpaper(id);
    } else {
      assertDatabaseConfigured();
      await prisma.wallpaper.delete({ where: { id } });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof OrderTransitionError) {
      return jsonError(error.message, error.statusCode);
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") return jsonError("Wallpaper not found.", 404);
      if (error.code === "P2003") {
        return jsonError(
          "Cannot delete a wallpaper referenced by existing orders. Mark it unavailable instead.",
          409
        );
      }
    }
    if (error instanceof DatabaseUnavailableError || isPrismaConnectionError(error)) {
      return jsonError("Database service is temporarily unavailable.", 503);
    }
    return jsonError("Unable to delete wallpaper. Existing orders may reference it.", 400);
  }
}

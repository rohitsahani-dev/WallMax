import { NextResponse } from "next/server";

import { DatabaseUnavailableError, assertDatabaseConfigured, isPrismaConnectionError } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { sanitizeText } from "@/lib/sanitize";
import { assertSameOrigin, jsonError, requestIdentity } from "@/lib/security";
import { wallpaperInputSchema, wallpaperSearchSchema } from "@/lib/validations";
import { makeUniqueSlug, getWallpapers } from "@/server/wallpapers";
import { requireAdmin } from "@/server/authz";
import { createLocalWallpaper, localStoreEnabled } from "@/server/local-store";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const parsed = wallpaperSearchSchema.parse({
      q: url.searchParams.get("q") ?? undefined,
      category: url.searchParams.get("category") ?? undefined,
      sort: url.searchParams.get("sort") ?? undefined,
      page: url.searchParams.get("page") ?? undefined
    });
    const result = await getWallpapers(parsed);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof DatabaseUnavailableError || isPrismaConnectionError(error)) {
      return jsonError("Database service is temporarily unavailable.", 503);
    }
    return jsonError("Unable to load wallpapers.", 400);
  }
}

export async function POST(request: Request) {
  const session = await requireAdmin();
  if (!session) return jsonError("Admin access required.", 403);

  try {
    assertSameOrigin(request);
    const limited = await rateLimit(requestIdentity(request, "wallpaper-write"), { limit: 30, windowMs: 60_000 });
    if (!limited.success) return jsonError("Too many admin writes. Please wait.", 429);

    const json = await request.json();
    const parsed = wallpaperInputSchema.safeParse(json);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid wallpaper.");
    if (!parsed.data.images.some((image) => image.type === "MAIN")) {
      return jsonError("Add one main image.");
    }

    if (localStoreEnabled()) {
      const wallpaper = await createLocalWallpaper({
        ...parsed.data,
        name: sanitizeText(parsed.data.name),
        description: sanitizeText(parsed.data.description),
        images: parsed.data.images.map((image) => ({
          ...image,
          alt: image.alt ? sanitizeText(image.alt) : parsed.data.name
        }))
      });
      return NextResponse.json({ wallpaper }, { status: 201 });
    }

    assertDatabaseConfigured();
    const slug = await makeUniqueSlug(parsed.data.name, parsed.data.slug);
    const wallpaper = await prisma.wallpaper.create({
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

    return NextResponse.json({ wallpaper }, { status: 201 });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError || isPrismaConnectionError(error)) {
      return jsonError("Database service is temporarily unavailable.", 503);
    }
    return jsonError(error instanceof Error ? error.message : "Unable to create wallpaper.", 400);
  }
}

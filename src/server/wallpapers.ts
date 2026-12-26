import "server-only";

import { cache } from "react";
import type { Wallpaper, WallpaperImage } from "@prisma/client";

import { demoWallpapers } from "@/lib/demo-data";
import {
  DatabaseUnavailableError,
  assertDatabaseConfigured,
  isProductionBuildPhase,
  isPrismaConnectionError
} from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import {
  databaseConfigured,
  getLocalFeaturedWallpapers,
  getLocalRelatedWallpapers,
  getLocalWallpaperBySlug,
  getLocalWallpaperSlugs,
  getLocalWallpapers,
  localStoreEnabled
} from "@/server/local-store";
import type { PaginatedWallpapers, WallpaperView } from "@/types/domain";

type WallpaperWithImages = Wallpaper & { images: WallpaperImage[] };

function serializeWallpaper(wallpaper: WallpaperWithImages): WallpaperView {
  const images = wallpaper.images.map((image) => ({
    id: image.id,
    imageUrl: image.imageUrl,
    alt: image.alt,
    type: image.type
  }));
  const mainImage =
    images.find((image) => image.type === "MAIN")?.imageUrl ?? images[0]?.imageUrl ?? "";
  const galleryImages = images.filter((image) => image.type === "MAIN" || image.type === "GALLERY");
  const interiorPreviewImages = images.filter((image) => image.type === "INTERIOR_PREVIEW");

  return {
    id: wallpaper.id,
    name: wallpaper.name,
    slug: wallpaper.slug,
    description: wallpaper.description,
    price: wallpaper.price,
    stock: wallpaper.stock,
    category: wallpaper.category,
    featured: wallpaper.featured,
    isAvailable: wallpaper.isAvailable,
    views: wallpaper.views,
    createdAt: wallpaper.createdAt.toISOString(),
    images,
    mainImage,
    galleryImages,
    interiorPreviewImages
  };
}

function handlePrismaReadError(error: unknown): never {
  if (isPrismaConnectionError(error)) {
    throw new DatabaseUnavailableError("Unable to load wallpapers from PostgreSQL right now.");
  }
  throw error;
}

export const getFeaturedWallpapers = cache(async () => {
  if (localStoreEnabled()) {
    return getLocalFeaturedWallpapers();
  }

  if (!databaseConfigured() && isProductionBuildPhase()) {
    return demoWallpapers.filter((item) => item.featured).slice(0, 6);
  }

  assertDatabaseConfigured();

  try {
    const wallpapers = await prisma.wallpaper.findMany({
      where: { featured: true, isAvailable: true },
      include: { images: true },
      orderBy: [{ views: "desc" }, { createdAt: "desc" }],
      take: 6
    });
    return wallpapers.map(serializeWallpaper);
  } catch (error) {
    if (isProductionBuildPhase()) {
      return demoWallpapers.filter((item) => item.featured).slice(0, 6);
    }
    handlePrismaReadError(error);
  }
});

export async function getWallpapers({
  q,
  category,
  sort = "latest",
  page = 1,
  pageSize = 9
}: {
  q?: string;
  category?: string;
  sort?: "latest" | "price-asc" | "price-desc" | "popular";
  page?: number;
  pageSize?: number;
}): Promise<PaginatedWallpapers> {
  if (localStoreEnabled()) {
    return getLocalWallpapers({ q, category, sort, page, pageSize });
  }

  assertDatabaseConfigured();

  const skip = (page - 1) * pageSize;
  const orderBy =
    sort === "price-asc"
      ? { price: "asc" as const }
      : sort === "price-desc"
        ? { price: "desc" as const }
        : sort === "popular"
          ? { views: "desc" as const }
          : { createdAt: "desc" as const };

  try {
    const where = {
      isAvailable: true,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" as const } },
              { description: { contains: q, mode: "insensitive" as const } }
            ]
          }
        : {}),
      ...(category && category !== "All" ? { category } : {})
    };
    const [items, total] = await Promise.all([
      prisma.wallpaper.findMany({
        where,
        include: { images: true },
        orderBy,
        skip,
        take: pageSize
      }),
      prisma.wallpaper.count({ where })
    ]);

    return {
      items: items.map(serializeWallpaper),
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      page
    };
  } catch (error) {
    handlePrismaReadError(error);
  }
}

export const getWallpaperBySlug = cache(async (slug: string) => {
  if (localStoreEnabled()) {
    return getLocalWallpaperBySlug(slug);
  }

  assertDatabaseConfigured();

  try {
    const wallpaper = await prisma.wallpaper.findUnique({
      where: { slug },
      include: { images: true }
    });

    if (!wallpaper || !wallpaper.isAvailable) return null;

    await prisma.wallpaper
      .update({ where: { id: wallpaper.id }, data: { views: { increment: 1 } } })
      .catch(() => null);

    return serializeWallpaper(wallpaper);
  } catch (error) {
    handlePrismaReadError(error);
  }
});

export async function getRelatedWallpapers(wallpaper: WallpaperView) {
  if (localStoreEnabled()) {
    return getLocalRelatedWallpapers(wallpaper);
  }

  assertDatabaseConfigured();

  try {
    const related = await prisma.wallpaper.findMany({
      where: {
        isAvailable: true,
        category: wallpaper.category,
        NOT: { id: wallpaper.id }
      },
      include: { images: true },
      orderBy: { views: "desc" },
      take: 3
    });
    return related.map(serializeWallpaper);
  } catch (error) {
    handlePrismaReadError(error);
  }
}

export async function getAllWallpaperSlugs() {
  if (localStoreEnabled()) {
    return getLocalWallpaperSlugs();
  }

  if (!databaseConfigured() && isProductionBuildPhase()) {
    return demoWallpapers.map((wallpaper) => wallpaper.slug);
  }

  assertDatabaseConfigured();

  try {
    const wallpapers = await prisma.wallpaper.findMany({
      where: { isAvailable: true },
      select: { slug: true }
    });
    return wallpapers.map((wallpaper) => wallpaper.slug);
  } catch (error) {
    if (isProductionBuildPhase()) {
      return demoWallpapers.map((wallpaper) => wallpaper.slug);
    }
    handlePrismaReadError(error);
  }
}

export async function makeUniqueSlug(name: string, preferredSlug?: string, existingId?: string) {
  assertDatabaseConfigured();

  const base = slugify(preferredSlug || name);
  let slug = base;
  let suffix = 1;

  while (true) {
    const existing = await prisma.wallpaper.findUnique({ where: { slug } });
    if (!existing || existing.id === existingId) return slug;
    suffix += 1;
    slug = `${base}-${suffix}`;
  }
}

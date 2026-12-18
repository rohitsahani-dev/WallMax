import "server-only";

import { cache } from "react";
import type { Wallpaper, WallpaperImage } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import {
  databaseConfigured,
  getLocalFeaturedWallpapers,
  getLocalRelatedWallpapers,
  getLocalWallpaperBySlug,
  getLocalWallpaperSlugs,
  getLocalWallpapers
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
    views: wallpaper.views,
    createdAt: wallpaper.createdAt.toISOString(),
    images,
    mainImage,
    galleryImages,
    interiorPreviewImages
  };
}

export const getFeaturedWallpapers = cache(async () => {
  if (!databaseConfigured()) {
    return getLocalFeaturedWallpapers();
  }

  try {
    const wallpapers = await prisma.wallpaper.findMany({
      where: { featured: true },
      include: { images: true },
      orderBy: [{ views: "desc" }, { createdAt: "desc" }],
      take: 6
    });
    return wallpapers.map(serializeWallpaper);
  } catch {
    return getLocalFeaturedWallpapers();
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
    if (!databaseConfigured()) {
      return getLocalWallpapers({ q, category, sort, page, pageSize });
    }

    const where = {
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
  } catch {
    return getLocalWallpapers({ q, category, sort, page, pageSize });
  }
}

export const getWallpaperBySlug = cache(async (slug: string) => {
  if (!databaseConfigured()) {
    return getLocalWallpaperBySlug(slug);
  }

  try {
    const wallpaper = await prisma.wallpaper.findUnique({
      where: { slug },
      include: { images: true }
    });

    if (!wallpaper) return null;

    await prisma.wallpaper
      .update({ where: { id: wallpaper.id }, data: { views: { increment: 1 } } })
      .catch(() => null);

    return serializeWallpaper(wallpaper);
  } catch {
    return getLocalWallpaperBySlug(slug);
  }
});

export async function getRelatedWallpapers(wallpaper: WallpaperView) {
  if (!databaseConfigured()) {
    return getLocalRelatedWallpapers(wallpaper);
  }

  try {
    const related = await prisma.wallpaper.findMany({
      where: {
        category: wallpaper.category,
        NOT: { id: wallpaper.id }
      },
      include: { images: true },
      orderBy: { views: "desc" },
      take: 3
    });
    return related.map(serializeWallpaper);
  } catch {
    return getLocalRelatedWallpapers(wallpaper);
  }
}

export async function getAllWallpaperSlugs() {
  if (!databaseConfigured()) {
    return getLocalWallpaperSlugs();
  }

  try {
    const wallpapers = await prisma.wallpaper.findMany({ select: { slug: true } });
    return wallpapers.map((wallpaper) => wallpaper.slug);
  } catch {
    return getLocalWallpaperSlugs();
  }
}

export async function makeUniqueSlug(name: string, preferredSlug?: string, existingId?: string) {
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

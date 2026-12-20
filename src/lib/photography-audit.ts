export const LEGACY_SHARED_STOCK_URLS = new Set([
  "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1600607688969-a5bfcd646154?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1616046229478-9901c5536a45?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1602872030490-4a484a7b3ba6?auto=format&fit=crop&w=1200&q=85"
]);

export type PhotographyAuditStatus = {
  hasSwatch: boolean;
  genuineGalleryCount: number;
  genuineInstalledCount: number;
  missing: string[];
  photographyRequired: boolean;
};

export function isGenericStockUrl(url: string): boolean {
  return LEGACY_SHARED_STOCK_URLS.has(url);
}

export function auditWallpaperPhotography(wallpaper: {
  mainImage?: string | null;
  images: Array<{ imageUrl: string; type: string }>;
}): PhotographyAuditStatus {
  const images = wallpaper.images ?? [];
  const mainUrl =
    wallpaper.mainImage ??
    images.find((img) => img.type === "MAIN")?.imageUrl ??
    images[0]?.imageUrl ??
    "";
  const hasSwatch = Boolean(mainUrl) && !isGenericStockUrl(mainUrl);

  const genuineGalleryCount = images.filter(
    (img) => img.type === "GALLERY" && !isGenericStockUrl(img.imageUrl)
  ).length;

  const genuineInstalledCount = images.filter(
    (img) => img.type === "INTERIOR_PREVIEW" && !isGenericStockUrl(img.imageUrl)
  ).length;

  const missing: string[] = [];
  if (!hasSwatch) missing.push("Primary swatch photograph");
  if (genuineGalleryCount === 0) missing.push("Close-up texture detail gallery");
  if (genuineInstalledCount === 0) missing.push("Genuine SKU installed-room photograph");

  return {
    hasSwatch,
    genuineGalleryCount,
    genuineInstalledCount,
    missing,
    photographyRequired: missing.length > 0
  };
}

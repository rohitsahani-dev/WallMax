import type { MetadataRoute } from "next";

import { BUSINESS } from "@/lib/constants";
import { getAllWallpaperSlugs } from "@/server/wallpapers";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await getAllWallpaperSlugs();
  const base = BUSINESS.siteUrl.replace(/\/$/, "");

  return [
    "",
    "/wallpapers",
    "/ai-visualizer",
    "/about",
    "/contact",
    ...slugs.map((slug) => `/wallpapers/${slug}`)
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency: path.startsWith("/wallpapers/") ? "weekly" : "monthly",
    priority: path === "" ? 1 : path === "/wallpapers" ? 0.9 : 0.7
  }));
}

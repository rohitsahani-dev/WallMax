import type { Metadata } from "next";

import { WishlistPageClient } from "@/components/wallpaper/wishlist-page-client";
import { getWallpapers } from "@/server/wallpapers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Saved wallpapers for comparison."
};

export default async function WishlistPage() {
  const wallpapers = await getWallpapers({ pageSize: 100 });
  return <WishlistPageClient wallpapers={wallpapers.items} />;
}

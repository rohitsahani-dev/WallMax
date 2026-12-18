"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { WallpaperCard } from "@/components/wallpaper/wallpaper-card";
import { useWishlistStore } from "@/hooks/use-wishlist-store";
import type { WallpaperView } from "@/types/domain";

export function WishlistPageClient({ wallpapers }: { wallpapers: WallpaperView[] }) {
  const ids = useWishlistStore((state) => state.ids);
  const saved = wallpapers.filter((wallpaper) => ids.includes(wallpaper.id));

  if (!saved.length) {
    return (
      <div className="container flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-3xl font-black">No saved wallpapers yet</h1>
        <p className="mt-3 max-w-md text-muted-foreground">
          Save wallpapers while browsing to compare them later on this device.
        </p>
        <Button asChild className="mt-6">
          <Link href="/wallpapers">Browse wallpapers</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container section-padding">
      <div className="mb-8">
        <p className="eyebrow">Wishlist</p>
        <h1 className="mt-3 text-3xl font-black md:text-5xl">Saved wallpapers</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {saved.map((wallpaper) => (
          <WallpaperCard key={wallpaper.id} wallpaper={wallpaper} />
        ))}
      </div>
    </div>
  );
}


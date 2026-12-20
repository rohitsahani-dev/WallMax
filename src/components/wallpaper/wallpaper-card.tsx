import Image from "next/image";
import Link from "next/link";
import { Box, Camera, Eye, ShoppingBag } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { WishlistButton } from "@/components/wallpaper/wishlist-button";
import { formatNpr } from "@/lib/format";
import type { WallpaperView } from "@/types/domain";

export function WallpaperCard({ wallpaper }: { wallpaper: WallpaperView }) {
  return (
    <Card className="group flex flex-col overflow-hidden rounded-xl border-border bg-card transition duration-300 hover:-translate-y-0.5 hover:border-[#A47755]/60 hover:shadow-premium active:scale-[0.995]">
      <div className="relative aspect-[4/3] overflow-hidden border-b border-border/70 bg-muted">
        <Link href={`/wallpapers/${wallpaper.slug}`} className="block h-full w-full">
          <Image
            src={wallpaper.mainImage}
            alt={`${wallpaper.name} — ${wallpaper.category} wallpaper texture`}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        </Link>
        <div className="absolute left-3 top-3">
          <Link
            href={`/wallpapers/${wallpaper.slug}?view=3d`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#252622]/85 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-[#F5F3EE] backdrop-blur-md transition hover:bg-[#252622]"
            title="Inspect in interactive 3D room"
          >
            <Box className="h-3 w-3 text-[#C4A48A]" />
            <span>3D Studio</span>
          </Link>
        </div>
        <div className="absolute right-3 top-3">
          <WishlistButton wallpaperId={wallpaper.id} />
        </div>
        <div className="absolute inset-x-3 bottom-3 hidden translate-y-2 gap-2 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:flex">
          <Link
            href={`/wallpapers/${wallpaper.slug}?view=3d`}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[#252622]/90 px-3 py-2 text-xs font-semibold text-[#F5F3EE] backdrop-blur transition hover:bg-[#252622]"
          >
            <Box className="h-3.5 w-3.5 text-[#C4A48A]" />
            3D &amp; Room
          </Link>
          <Link
            href={`/ai-visualizer?wallpaper=${encodeURIComponent(wallpaper.slug)}`}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[#F5F3EE]/95 px-3 py-2 text-xs font-semibold text-[#252622] shadow transition hover:bg-white"
          >
            <Camera className="h-3.5 w-3.5 text-[#A47755]" />
            AI Try Room
          </Link>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {wallpaper.category} · 50 sq.ft/roll
          </span>
          <Badge variant={wallpaper.stock > 0 ? "outline" : "muted"} className="shrink-0 text-[10px]">
            {wallpaper.stock > 0 ? `${wallpaper.stock} in stock` : "Out"}
          </Badge>
        </div>

        <div className="mt-2 flex items-baseline justify-between gap-3">
          <Link
            href={`/wallpapers/${wallpaper.slug}`}
            className="font-display text-lg font-semibold leading-snug text-foreground transition hover:text-[#7E583B] dark:hover:text-[#C4A48A]"
          >
            {wallpaper.name}
          </Link>
        </div>

        <p className="mt-1 text-sm font-semibold text-foreground">
          {formatNpr(wallpaper.price)}{" "}
          <span className="text-xs font-normal text-muted-foreground">/ roll</span>
        </p>

        <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted-foreground">
          {wallpaper.description}
        </p>

        <div className="mt-auto pt-4">
          <div className="mb-3 flex items-center justify-between border-t border-border/70 pt-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5 text-[#A47755]" />
              {wallpaper.views.toLocaleString()} views
            </span>
            <span>NPR 600 pasting / roll</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button asChild variant="outline" size="sm" className="h-10 sm:h-9">
              <Link href={`/wallpapers/${wallpaper.slug}`}>
                <ShoppingBag className="h-3.5 w-3.5" />
                3D &amp; Details
              </Link>
            </Button>
            <Button asChild size="sm" className="h-10 sm:h-9">
              <Link href={`/ai-visualizer?wallpaper=${encodeURIComponent(wallpaper.slug)}`}>
                <Camera className="h-3.5 w-3.5" />
                AI Room
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

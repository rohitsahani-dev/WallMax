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
    <Card className="group flex flex-col overflow-hidden rounded-2xl border-border/80 transition duration-300 hover:-translate-y-1 hover:border-gold-300/70 hover:shadow-premium">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <Link href={`/wallpapers/${wallpaper.slug}`} className="block h-full w-full">
          <Image
            src={wallpaper.mainImage}
            alt={wallpaper.name}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <Badge variant="gold">{wallpaper.category}</Badge>
          <Link
            href={`/wallpapers/${wallpaper.slug}?view=3d`}
            className="inline-flex items-center gap-1 rounded-full bg-black/80 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur transition hover:bg-gold-500"
            title="Inspect in interactive 3D room"
          >
            <Box className="h-3 w-3" />
            3D
          </Link>
        </div>
        <div className="absolute right-3 top-3">
          <WishlistButton wallpaperId={wallpaper.id} />
        </div>
        <div className="hidden sm:flex absolute inset-x-3 bottom-3 translate-y-3 gap-2 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <Link
            href={`/wallpapers/${wallpaper.slug}?view=3d`}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-black/80 px-3 py-2 text-xs font-semibold text-white backdrop-blur transition hover:bg-black"
          >
            <Box className="h-3.5 w-3.5 text-gold-300" />
            3D &amp; Room
          </Link>
          <Link
            href={`/ai-visualizer?wallpaper=${encodeURIComponent(wallpaper.slug)}`}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-gold-500 px-3 py-2 text-xs font-semibold text-white shadow transition hover:bg-gold-700"
          >
            <Camera className="h-3.5 w-3.5" />
            AI Try Room
          </Link>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/wallpapers/${wallpaper.slug}`}
              className="font-bold leading-snug hover:text-gold-700 dark:hover:text-gold-300"
            >
              {wallpaper.name}
            </Link>
            <p className="mt-1 text-sm font-semibold text-foreground">
              {formatNpr(wallpaper.price)} <span className="font-normal text-muted-foreground">/ roll</span>
            </p>
          </div>
          <Badge variant={wallpaper.stock > 0 ? "outline" : "muted"} className="shrink-0">
            {wallpaper.stock > 0 ? `${wallpaper.stock} rolls` : "Out"}
          </Badge>
        </div>
        <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted-foreground">
          {wallpaper.description}
        </p>
        <div className="mt-auto pt-4">
          <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5 text-gold-500" />
              {wallpaper.views.toLocaleString()} views
            </span>
            <span>50 sq.ft/roll</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button asChild variant="outline" size="sm" className="h-10 sm:h-9">
              <Link href={`/wallpapers/${wallpaper.slug}`}>
                <ShoppingBag className="h-3.5 w-3.5" />
                3D &amp; Details
              </Link>
            </Button>
            <Button asChild variant="gold" size="sm" className="h-10 sm:h-9">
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

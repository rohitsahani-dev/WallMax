"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Box, Camera } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatNpr } from "@/lib/format";
import type { WallpaperView } from "@/types/domain";

const Wallpaper3DViewer = dynamic(
  () => import("@/components/wallpaper/wallpaper-3d-viewer").then((m) => m.Wallpaper3DViewer),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[480px] items-center justify-center rounded-2xl border bg-muted/40">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-gold-500 border-t-transparent" />
          <p className="mt-3 text-xs font-semibold text-muted-foreground">
            Loading 3D Architectural Wall Studio...
          </p>
        </div>
      </div>
    )
  }
);

export function Home3DShowcase({ wallpapers }: { wallpapers: WallpaperView[] }) {
  const [selectedId, setSelectedId] = useState(wallpapers[0]?.id ?? "");
  const [studioVisible, setStudioVisible] = useState(false);
  const studioHostRef = useRef<HTMLDivElement | null>(null);
  const active = wallpapers.find((w) => w.id === selectedId) ?? wallpapers[0];

  useEffect(() => {
    const el = studioHostRef.current;
    if (!el || studioVisible) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setStudioVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "260px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [studioVisible]);

  if (!active) return null;

  return (
    <section className="section-padding studio-surface border-y">
      <div className="container space-y-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="eyebrow">
              <Box className="h-3.5 w-3.5" />
              Live 3D Wall Studio
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold md:text-4xl">
              Rotate, light &amp; test our 3D walls right here
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
              Pick a signature design below, toggle LED cove wash, switch between 1, 2, or 3-wall
              wraps, or expand fullscreen before ordering.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href={`/ai-visualizer?wallpaper=${encodeURIComponent(active.slug)}`}>
                <Camera className="h-4 w-4" />
                Try in Your Room
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/wallpapers/${active.slug}`}>
                View Details
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        {/* Swatch selector strip */}
        <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar sm:grid sm:grid-cols-2 md:grid-cols-4 sm:overflow-visible sm:pb-0">
          {wallpapers.map((item) => {
            const selected = item.id === active.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedId(item.id);
                  setStudioVisible(true);
                }}
                className={`flex min-w-[210px] shrink-0 items-center gap-3 rounded-xl border p-2.5 text-left transition sm:min-w-0 sm:shrink ${
                  selected
                    ? "border-gold-500 bg-card shadow-gold ring-2 ring-gold-500/20"
                    : "bg-card/70 hover:border-pine-300 hover:bg-card"
                }`}
              >
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                  <Image src={item.mainImage} alt={item.name} fill sizes="64px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Badge variant="gold" className="px-1.5 py-0 text-[9px]">
                      {item.category}
                    </Badge>
                    <span className="text-[11px] font-bold text-muted-foreground">
                      {formatNpr(item.price)}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs font-extrabold">{item.name}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div ref={studioHostRef}>
          {studioVisible ? (
            <Wallpaper3DViewer
              textureUrl={active.mainImage}
              wallpaperName={active.name}
              category={active.category}
              large
            />
          ) : (
            <div className="flex h-[360px] items-center justify-center rounded-2xl border bg-muted/40 sm:h-[490px] lg:h-[580px]">
              <div className="text-center">
                <Box className="mx-auto h-7 w-7 text-gold-500" />
                <p className="mt-2.5 text-xs font-semibold text-muted-foreground">
                  3D Architectural Wall Studio ready on scroll
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

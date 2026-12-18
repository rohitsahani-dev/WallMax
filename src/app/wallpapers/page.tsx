import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Camera } from "lucide-react";

import { Button } from "@/components/ui/button";
import { WallpaperCard } from "@/components/wallpaper/wallpaper-card";
import { WallpaperFilters } from "@/components/wallpaper/wallpaper-filters";
import { BUSINESS } from "@/lib/constants";
import { wallpaperSearchSchema } from "@/lib/validations";
import { getWallpapers } from "@/server/wallpapers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Wallpapers in Biratnagar",
  description:
    "Browse modern, luxury, minimal, floral, 3D, kids, marble, and wooden texture wallpapers with installation service in Biratnagar."
};

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function WallpapersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const parsed = wallpaperSearchSchema.parse({
    q: typeof params.q === "string" ? params.q : undefined,
    category: typeof params.category === "string" ? params.category : undefined,
    sort: typeof params.sort === "string" ? params.sort : undefined,
    page: typeof params.page === "string" ? params.page : undefined
  });
  const wallpapers = await getWallpapers({ ...parsed, pageSize: 12 });

  return (
    <div className="section-padding">
      <div className="container">
        <div className="studio-surface mb-8 flex flex-col justify-between gap-4 rounded-3xl border p-6 sm:p-8 md:flex-row md:items-end">
          <div className="max-w-3xl">
            <p className="eyebrow">Wallpaper collection</p>
            <h1 className="mt-2 text-3xl font-black md:text-5xl">Wallpaper in Biratnagar</h1>
            <p className="mt-3 leading-7 text-muted-foreground sm:leading-8">
              Browse {wallpapers.total} curated designs from {BUSINESS.name} across 3D sculpted,
              luxury, marble, modern, minimal, floral, wooden, and kids styles.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-semibold text-muted-foreground">
              Showing {wallpapers.items.length} of {wallpapers.total} designs
            </p>
            <Button asChild variant="gold" size="sm">
              <Link href="/ai-visualizer">
                <Camera className="h-3.5 w-3.5" />
                AI Room Studio
              </Link>
            </Button>
          </div>
        </div>

        <Suspense fallback={<div className="h-24 animate-pulse rounded-xl bg-muted" />}>
          <WallpaperFilters />
        </Suspense>

        {wallpapers.items.length ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {wallpapers.items.map((wallpaper) => (
              <WallpaperCard key={wallpaper.id} wallpaper={wallpaper} />
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-lg border bg-muted/35 p-10 text-center">
            <h2 className="text-2xl font-black">No wallpapers found</h2>
            <p className="mt-3 text-muted-foreground">Try another search term or category.</p>
            <Button asChild className="mt-6" variant="outline">
              <Link href="/wallpapers">Reset filters</Link>
            </Button>
          </div>
        )}

        <div className="mt-10 flex items-center justify-center gap-3">
          {Array.from({ length: wallpapers.totalPages }).map((_, index) => {
            const page = index + 1;
            const query = new URLSearchParams();
            if (parsed.q) query.set("q", parsed.q);
            if (parsed.category) query.set("category", parsed.category);
            if (parsed.sort !== "latest") query.set("sort", parsed.sort);
            query.set("page", String(page));
            return (
              <Button key={page} asChild variant={page === wallpapers.page ? "default" : "outline"} size="sm">
                <Link href={`/wallpapers?${query.toString()}`}>{page}</Link>
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}


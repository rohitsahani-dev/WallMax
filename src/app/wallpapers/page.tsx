import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Camera } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/sections/page-hero";
import { BreadcrumbJsonLd } from "@/components/seo/breadcrumb-json-ld";
import { WallpaperCard } from "@/components/wallpaper/wallpaper-card";
import { WallpaperFilters } from "@/components/wallpaper/wallpaper-filters";
import { BUSINESS } from "@/lib/constants";
import { wallpaperSearchSchema } from "@/lib/validations";
import { getWallpapers } from "@/server/wallpapers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Wallpapers in Biratnagar — 3D, Luxury, Marble & Modern Collection",
  description:
    "Browse 24 designer wallpapers in Biratnagar across 3D sculpted relief, luxury damask, marble, wooden slat, modern linen, floral, and kids collections with NPR 600/roll installation.",
  alternates: {
    canonical: "/wallpapers"
  }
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
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Wallpapers", path: "/wallpapers" }
        ]}
      />
      <PageHero
        imageSrc="/images/rooms/tv-wall.jpg"
        imageAlt="Modern TV feature lounge interior in Biratnagar"
        eyebrow="wallMax Wallpaper Collection"
        title="Designer Wallpapers in Biratnagar"
        description={`Explore ${wallpapers.total} curated designs from ${BUSINESS.name} across 3D sculpted relief, luxury damask, marble veining, wooden textures, modern linen, floral, minimal, and kids styles.`}
        actions={
          <>
            <span className="rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur">
              Showing {wallpapers.items.length} of {wallpapers.total} designs
            </span>
            <Button
              asChild
              size="sm"
              className="min-h-10 bg-[#F5F3EE] text-[#252622] hover:bg-[#D8D3C9] dark:bg-[#F5F3EE] dark:text-[#252622] dark:hover:bg-[#D8D3C9]"
            >
              <Link href="/ai-visualizer">
                <Camera className="h-3.5 w-3.5" />
                AI Room Studio
              </Link>
            </Button>
          </>
        }
      />

      <div className="section-padding">
        <div className="container">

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
    </>
  );
}


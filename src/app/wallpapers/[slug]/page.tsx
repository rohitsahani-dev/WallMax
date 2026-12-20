import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BreadcrumbJsonLd } from "@/components/seo/breadcrumb-json-ld";
import { ProductJsonLd } from "@/components/seo/product-json-ld";
import { WallpaperCard } from "@/components/wallpaper/wallpaper-card";
import { WallpaperDetailClient } from "@/components/wallpaper/wallpaper-detail-client";
import { RecentlyViewed } from "@/components/wallpaper/recently-viewed";
import { BUSINESS } from "@/lib/constants";
import { absoluteUrl } from "@/lib/utils";
import { getRelatedWallpapers, getWallpaperBySlug } from "@/server/wallpapers";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const wallpaper = await getWallpaperBySlug(slug);

  if (!wallpaper) {
    return {
      title: "Wallpaper not found"
    };
  }

  return {
    title: `${wallpaper.name} Wallpaper (${wallpaper.category})`,
    description: `${wallpaper.description.slice(0, 145)}...`,
    alternates: {
      canonical: absoluteUrl(`/wallpapers/${wallpaper.slug}`)
    },
    openGraph: {
      title: `${wallpaper.name} | ${BUSINESS.name}`,
      description: wallpaper.description,
      images: [{ url: wallpaper.mainImage, alt: wallpaper.name }],
      type: "website"
    },
    twitter: {
      card: "summary_large_image",
      title: `${wallpaper.name} | ${BUSINESS.name}`,
      description: wallpaper.description.slice(0, 150),
      images: [wallpaper.mainImage]
    }
  };
}

export default async function WallpaperDetailsPage({ params }: PageProps) {
  const { slug } = await params;
  const wallpaper = await getWallpaperBySlug(slug);

  if (!wallpaper) notFound();

  const related = await getRelatedWallpapers(wallpaper);

  return (
    <>
      <ProductJsonLd wallpaper={wallpaper} />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Wallpapers", path: "/wallpapers" },
          { name: wallpaper.category, path: `/wallpapers?category=${encodeURIComponent(wallpaper.category)}` },
          { name: wallpaper.name, path: `/wallpapers/${wallpaper.slug}` }
        ]}
      />
      <div className="container section-padding">
        <Suspense fallback={<div className="h-[520px] animate-pulse rounded-xl bg-muted" />}>
          <WallpaperDetailClient wallpaper={wallpaper} />
        </Suspense>
      </div>
      {related.length ? (
        <section className="section-padding bg-muted/35">
          <div className="container">
            <div className="mb-8">
              <p className="eyebrow">Related wallpapers</p>
              <h2 className="mt-3 text-3xl font-black">More from {wallpaper.category}</h2>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {related.map((item) => (
                <WallpaperCard key={item.id} wallpaper={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
      <RecentlyViewed currentId={wallpaper.id} />
    </>
  );
}


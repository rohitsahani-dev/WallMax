import type { Metadata } from "next";

import { PageHero } from "@/components/sections/page-hero";
import { BreadcrumbJsonLd } from "@/components/seo/breadcrumb-json-ld";
import { AIRoomVisualizer } from "@/components/wallpaper/ai-room-visualizer";
import { getWallpapers } from "@/server/wallpapers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AI Room Wallpaper Visualizer Studio",
  description:
    "Upload or capture a photo of your room wall to automatically attach wallpapers, inspect lighting and foreground object separation, and calculate multi-wall roll and Biratnagar installation pricing.",
  alternates: {
    canonical: "/ai-visualizer"
  },
  openGraph: {
    title: "AI Room Wallpaper Visualizer | wallMax",
    description:
      "Preview 24+ 3D, marble, wooden, and luxury wallpapers directly on your room wall with multi-wall NPR roll estimates.",
    type: "website"
  }
};

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AiVisualizerPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const wallpaperSlug = typeof params.wallpaper === "string" ? params.wallpaper : undefined;
  const result = await getWallpapers({ pageSize: 100 });
  const initialWallpaper = wallpaperSlug
    ? result.items.find((item) => item.slug === wallpaperSlug)
    : result.items[0];

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "AI Room Studio", path: "/ai-visualizer" }
        ]}
      />
      <PageHero
        imageSrc="/images/rooms/office.jpg"
        imageAlt="Modern architectural studio room prepared for AI wallpaper visualization"
        eyebrow="wallMax Auto Wall Studio"
        title="Upload your room photo & see wallpaper fitted automatically"
        description="Take or upload a photo of any wall—wallMax detects wall boundaries, adjusts around furniture and decor in front, and calculates multi-wall roll + Biratnagar installation pricing in NPR."
      />

      <div className="section-padding">
        <div className="container">
          <AIRoomVisualizer
            wallpapers={result.items}
            initialWallpaperId={initialWallpaper?.id}
          />
        </div>
      </div>
    </>
  );
}

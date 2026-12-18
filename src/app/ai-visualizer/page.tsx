import type { Metadata } from "next";

import { AIRoomVisualizer } from "@/components/wallpaper/ai-room-visualizer";
import { getWallpapers } from "@/server/wallpapers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AI Room Visualizer Studio",
  description:
    "Click or upload a photo of your room, select any wallpaper, preview it attached to your wall in real lighting, and get instant roll & installation cost estimates."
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
    <div className="section-padding">
      <div className="container">
        <div className="studio-surface mb-8 rounded-3xl border p-6 sm:p-8">
          <p className="eyebrow">wallMax Auto Wall Studio</p>
          <h1 className="mt-2 text-3xl font-black md:text-5xl">
            Upload your room photo &amp; see wallpaper attached automatically
          </h1>
          <p className="mt-3 max-w-3xl leading-7 text-muted-foreground sm:leading-8">
            Take or upload a photo of any wall—no manual corner dragging or masking tools required.
            wallMax automatically detects wall edges, sizes pattern repeats to proportion, adjusts
            around furniture and decor in front, and calculates exact roll + installation cost in NPR.
          </p>
        </div>

        <AIRoomVisualizer
          wallpapers={result.items}
          initialWallpaperId={initialWallpaper?.id}
        />
      </div>
    </div>
  );
}

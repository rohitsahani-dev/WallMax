"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { WallpaperImageView } from "@/types/domain";

export function InteriorPreviewGallery({
  images,
  fallback
}: {
  images: WallpaperImageView[];
  fallback: string;
}) {
  const previews = images.length ? images : [{ imageUrl: fallback, alt: "Wallpaper preview", type: "MAIN" as const }];
  const [index, setIndex] = useState(0);
  const current = previews[index];

  return (
    <div className="space-y-3">
      <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-muted">
        <Image
          src={current.imageUrl}
          alt={current.alt ?? "Interior wallpaper preview"}
          fill
          sizes="(min-width: 1024px) 58vw, 100vw"
          className="object-cover"
          priority
        />
        {previews.length > 1 ? (
          <div className="absolute inset-x-4 top-1/2 flex -translate-y-1/2 justify-between">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="bg-background/85 backdrop-blur"
              aria-label="Previous preview"
              onClick={() => setIndex((value) => (value === 0 ? previews.length - 1 : value - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="bg-background/85 backdrop-blur"
              aria-label="Next preview"
              onClick={() => setIndex((value) => (value + 1) % previews.length)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {previews.map((image, previewIndex) => (
          <button
            key={`${image.imageUrl}-${previewIndex}`}
            type="button"
            className={`relative aspect-[4/3] overflow-hidden rounded-md border ${
              previewIndex === index ? "border-gold-500" : "border-border"
            }`}
            onClick={() => setIndex(previewIndex)}
            aria-label={`Show preview ${previewIndex + 1}`}
          >
            <Image src={image.imageUrl} alt={image.alt ?? "Preview thumbnail"} fill sizes="25vw" className="object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}


"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Eye, Maximize2, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ROOM_EXAMPLE_PRESETS, type RoomExamplePreset } from "@/lib/room-presets";
import {
  analyzeRoomImage,
  applyPresetExclusions,
  loadCorsImage,
  renderWallpaperOnRoom
} from "@/lib/room-visualizer-cv";
import type { WallpaperImageView } from "@/types/domain";

function GeneratedRoomAttachment({
  preset,
  wallpaperTextureUrl,
  wallpaperName
}: {
  preset: RoomExamplePreset;
  wallpaperTextureUrl: string;
  wallpaperName: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    setReady(false);
    Promise.all([loadCorsImage(preset.imageUrl), loadCorsImage(wallpaperTextureUrl)])
      .then(([roomImg, wpImg]) => {
        if (!active || !canvasRef.current) return;
        const analysis = analyzeRoomImage(roomImg);
        const mCanvas = document.createElement("canvas");
        const maskW = Math.min(960, roomImg.naturalWidth || analysis.maskWidth);
        const maskH = Math.round(
          (maskW * (roomImg.naturalHeight || analysis.maskHeight)) /
            Math.max(1, roomImg.naturalWidth || analysis.maskWidth)
        );
        mCanvas.width = maskW;
        mCanvas.height = maskH;
        const mCtx = mCanvas.getContext("2d");
        if (mCtx) {
          mCtx.fillStyle = "rgba(255,255,255,1)";
          mCtx.fillRect(0, 0, maskW, maskH);
          applyPresetExclusions(mCanvas, preset, roomImg);
        }

        const tilesX = Math.max(3, preset.defaultWidthFt / 1.75);
        const tilesY = Math.max(2, preset.defaultHeightFt / 1.75);
        renderWallpaperOnRoom({
          targetCanvas: canvasRef.current,
          roomImg,
          wallpaperImg: wpImg,
          quad: preset.quad,
          maskCanvas: mCanvas,
          useMask: true,
          tilesX,
          tilesY,
          blendStrength: 0.92,
          shadowStrength: 0.85,
          reliefStrength: 0.45,
          lightDirectionX: analysis.metrics.lightDirectionX,
          medianWallLuminance: analysis.metrics.medianWallLuminance
        });
        setReady(true);
      })
      .catch(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, [preset, wallpaperTextureUrl]);

  return (
    <div className="relative h-full w-full bg-muted">
      <canvas
        ref={canvasRef}
        aria-label={`${wallpaperName} attached in ${preset.name}`}
        className="h-full w-full object-cover"
      />
      {!ready ? (
        <div className="absolute inset-0 flex items-center justify-center bg-muted/80">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-gold-500 border-t-transparent" />
        </div>
      ) : null}
    </div>
  );
}

export function RoomAttachedGallery({
  wallpaperName,
  mainImage,
  interiorPreviewImages
}: {
  wallpaperName: string;
  mainImage: string;
  interiorPreviewImages: WallpaperImageView[];
}) {
  type Slide =
    | { kind: "preset"; preset: RoomExamplePreset; label: string }
    | { kind: "photo"; image: WallpaperImageView; label: string };

  const slides: Slide[] = [
    ...interiorPreviewImages.map((image, idx) => ({
      kind: "photo" as const,
      image,
      label: image.alt || `Installed Room Photo ${idx + 1}`
    })),
    ...ROOM_EXAMPLE_PRESETS.map((preset) => ({
      kind: "preset" as const,
      preset,
      label: `${preset.roomType} Digital Preview`
    }))
  ];

  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const current = slides[index] ?? slides[0];

  return (
    <div className="space-y-3">
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl border bg-muted shadow-premium">
        {current.kind === "preset" ? (
          <GeneratedRoomAttachment
            preset={current.preset}
            wallpaperTextureUrl={mainImage}
            wallpaperName={wallpaperName}
          />
        ) : (
          <Image
            src={current.image.imageUrl}
            alt={current.image.alt ?? `${wallpaperName} attached in a room`}
            fill
            sizes="(min-width: 1024px) 58vw, 100vw"
            className="object-cover"
            priority
          />
        )}

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-2">
          <Badge variant="gold" className="gap-1 shadow">
            <Sparkles className="h-3 w-3" />
            {current.label}
          </Badge>
          {current.kind === "preset" ? (
            <span className="rounded-full bg-black/75 px-2.5 py-0.5 text-[10px] font-semibold text-white/90 backdrop-blur">
              Digital Room Simulation
            </span>
          ) : (
            <span className="rounded-full bg-emerald-700/90 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
              Genuine Installation
            </span>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Expand room preview"
          className="absolute right-3 top-3 bg-background/85 backdrop-blur"
          onClick={() => setZoomed(true)}
        >
          <Maximize2 className="h-4 w-4" />
        </Button>

        {slides.length > 1 ? (
          <div className="pointer-events-none absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="pointer-events-auto bg-background/85 backdrop-blur"
              aria-label="Previous room"
              onClick={() => setIndex((v) => (v === 0 ? slides.length - 1 : v - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="pointer-events-auto bg-background/85 backdrop-blur"
              aria-label="Next room"
              onClick={() => setIndex((v) => (v + 1) % slides.length)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        ) : null}

        {current.kind === "preset" ? (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-4 text-white">
            <p className="text-xs font-semibold text-gold-100">
              {current.preset.name} · {current.preset.defaultWidthFt}×{current.preset.defaultHeightFt} ft wall
            </p>
            <p className="text-xs text-white/80">{current.preset.description}</p>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
        {slides.map((slide, slideIdx) => (
          <button
            key={slide.kind === "preset" ? slide.preset.id : `${slide.image.imageUrl}-${slideIdx}`}
            type="button"
            onClick={() => setIndex(slideIdx)}
            className={`group relative aspect-[4/3] overflow-hidden rounded-md border text-left transition ${
              slideIdx === index ? "border-gold-500 ring-2 ring-gold-500/30" : "border-border opacity-80 hover:opacity-100"
            }`}
          >
            <Image
              src={slide.kind === "preset" ? slide.preset.imageUrl : slide.image.imageUrl}
              alt={slide.label}
              fill
              sizes="140px"
              className="object-cover"
            />
            <span className="absolute inset-x-0 bottom-0 truncate bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              {slide.kind === "preset" ? `${slide.preset.roomType} Sim` : "Installed Photo"}
            </span>
          </button>
        ))}
      </div>

      {zoomed ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setZoomed(false)}
        >
          <div className="relative w-full max-w-5xl overflow-hidden rounded-xl border bg-card" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b px-4 py-3">
              <p className="flex items-center gap-2 font-bold">
                <Eye className="h-4 w-4 text-gold-500" />
                {wallpaperName} — {current.label}
              </p>
              <Button type="button" variant="ghost" size="icon" onClick={() => setZoomed(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="relative aspect-[16/10] w-full bg-muted">
              {current.kind === "preset" ? (
                <GeneratedRoomAttachment
                  preset={current.preset}
                  wallpaperTextureUrl={mainImage}
                  wallpaperName={wallpaperName}
                />
              ) : (
                <Image
                  src={current.image.imageUrl}
                  alt={current.label}
                  fill
                  sizes="90vw"
                  className="object-contain"
                />
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

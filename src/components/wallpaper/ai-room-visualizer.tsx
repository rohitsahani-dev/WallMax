"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  Check,
  Download,
  Eye,
  Layers,
  MessageCircle,
  Search,
  ShoppingBag,
  Sparkles,
  SplitSquareHorizontal,
  SwitchCamera,
  UploadCloud,
  X,
  Zap
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  MultiWallCalculator,
  createWallRow,
  type WallInputRow
} from "@/components/wallpaper/multi-wall-calculator";
import { useCartStore } from "@/hooks/use-cart-store";
import { BUSINESS, WALLPAPER_CATEGORIES } from "@/lib/constants";
import { formatNpr } from "@/lib/format";
import { calculateMultiWallEstimate } from "@/lib/pricing";
import { ROOM_EXAMPLE_PRESETS, type RoomExamplePreset, type WallQuad } from "@/lib/room-presets";
import {
  analyzeRoomImage,
  applyPresetExclusions,
  loadCorsImage,
  renderWallpaperOnRoom,
  type RoomAnalysisMetrics
} from "@/lib/room-visualizer-cv";
import type { WallpaperView } from "@/types/domain";

type AiGuidance = {
  provider: string;
  lightingSummary: string;
  designAdvice?: string;
};

function buildWallpaperAdvice(wallpaper: WallpaperView, metrics: RoomAnalysisMetrics): string {
  const brightnessLabel =
    metrics.avgBrightness > 165
      ? "bright daylight"
      : metrics.avgBrightness > 105
        ? "balanced ambient light"
        : "warm low-light";
  const toneLabel =
    metrics.warmthScore > 12
      ? "warm golden undertones"
      : metrics.warmthScore < -10
        ? "cool crisp undertones"
        : "neutral balanced tones";

  if (wallpaper.category === "3D" || wallpaper.category === "Wooden Texture") {
    return `${wallpaper.name} (${wallpaper.category}) adds realistic 3D relief depth aligned to your room's ${brightnessLabel} and ${toneLabel}.`;
  }
  if (wallpaper.category === "Luxury" || wallpaper.category === "Marble") {
    return `${wallpaper.name} creates an upscale focal feature wall that pairs cleanly with your room's ${toneLabel}.`;
  }
  return `${wallpaper.name} (${wallpaper.category}) harmonizes smoothly with your room's ${brightnessLabel} and ${toneLabel}.`;
}

export function AIRoomVisualizer({
  wallpapers,
  initialWallpaperId,
  compact = false
}: {
  wallpapers: WallpaperView[];
  initialWallpaperId?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedWallpaperId, setSelectedWallpaperId] = useState<string>(
    initialWallpaperId ?? wallpapers[0]?.id ?? ""
  );

  const selectedWallpaper = useMemo(
    () => wallpapers.find((w) => w.id === selectedWallpaperId) ?? wallpapers[0],
    [selectedWallpaperId, wallpapers]
  );
  const selectedWallpaperRef = useRef(selectedWallpaper);
  selectedWallpaperRef.current = selectedWallpaper;

  const filteredWallpapers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return wallpapers.filter((w) => {
      const catOk = selectedCategory === "All" || w.category === selectedCategory;
      const qOk = !q || `${w.name} ${w.category} ${w.description}`.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [searchQuery, selectedCategory, wallpapers]);

  // Room image source
  const [activePresetId, setActivePresetId] = useState<string | null>(ROOM_EXAMPLE_PRESETS[0].id);
  const [roomImageUrl, setRoomImageUrl] = useState<string>(ROOM_EXAMPLE_PRESETS[0].imageUrl);
  const [roomLabel, setRoomLabel] = useState<string>(ROOM_EXAMPLE_PRESETS[0].name);

  // Multi-wall dimensions & cost estimator (Wall 1 auto-updates from room detection, Wall 2+ preserved)
  const [walls, setWalls] = useState<WallInputRow[]>(() => [
    createWallRow(
      ROOM_EXAMPLE_PRESETS[0].defaultWidthFt,
      ROOM_EXAMPLE_PRESETS[0].defaultHeightFt,
      ROOM_EXAMPLE_PRESETS[0].deductionSqFt,
      "primary"
    )
  ]);
  const primaryWall = walls[0];
  const wallWidthFt = Math.min(120, Math.max(1, Number(primaryWall?.widthInput) || 12));
  const wallHeightFt = Math.min(60, Math.max(1, Number(primaryWall?.heightInput) || 10));
  const [includeInstallation, setIncludeInstallation] = useState<boolean>(true);

  // Automatic attachment canvas & CV state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const roomImgRef = useRef<HTMLImageElement | null>(null);
  const wallpaperImgRef = useRef<HTMLImageElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraFallbackInputRef = useRef<HTMLInputElement | null>(null);

  const [quad, setQuad] = useState<WallQuad>(ROOM_EXAMPLE_PRESETS[0].quad);
  const [autoTiles, setAutoTiles] = useState<{ x: number; y: number }>({
    x: ROOM_EXAMPLE_PRESETS[0].defaultWidthFt / 1.74,
    y: ROOM_EXAMPLE_PRESETS[0].defaultHeightFt / 1.74
  });
  const [compareSplit, setCompareSplit] = useState<boolean>(false);
  const [splitPercent, setSplitPercent] = useState<number>(55);

  const [metrics, setMetrics] = useState<RoomAnalysisMetrics>({
    avgBrightness: 168,
    warmthScore: 14,
    contrastScore: 36,
    estimatedWallCoveragePct: 48,
    medianWallLuminance: 175,
    lightDirectionX: -0.5
  });
  const [aiGuidance, setAiGuidance] = useState<AiGuidance | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [rendering, setRendering] = useState<boolean>(true);

  // Live Camera modal state
  const [cameraOpen, setCameraOpen] = useState<boolean>(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const estimate = useMemo(
    () =>
      calculateMultiWallEstimate({
        walls: walls.map((w) => ({
          id: w.id,
          widthFt: Number(w.widthInput),
          heightFt: Number(w.heightInput),
          deductionSqFt: w.deductionInput === "" ? 0 : Number(w.deductionInput)
        })),
        pricePerRoll: selectedWallpaper?.price ?? 2000,
        includeInstallation
      }),
    [includeInstallation, selectedWallpaper?.price, walls]
  );

  const dynamicDesignAdvice = useMemo(() => {
    if (!selectedWallpaper) return "";
    return buildWallpaperAdvice(selectedWallpaper, metrics);
  }, [metrics, selectedWallpaper]);

  const redrawComposite = useCallback(() => {
    const canvas = canvasRef.current;
    const roomImg = roomImgRef.current;
    const wallpaperImg = wallpaperImgRef.current;
    if (!canvas || !roomImg || !wallpaperImg) return;

    const currentWp = selectedWallpaperRef.current;
    const reliefStrength =
      currentWp?.category === "3D" || currentWp?.category === "Wooden Texture" ? 0.56 : 0.28;

    renderWallpaperOnRoom({
      targetCanvas: canvas,
      roomImg,
      wallpaperImg,
      quad,
      maskCanvas: maskCanvasRef.current,
      useMask: true,
      tilesX: autoTiles.x,
      tilesY: autoTiles.y,
      blendStrength: 0.93,
      shadowStrength: 0.85,
      reliefStrength,
      lightDirectionX: metrics.lightDirectionX,
      medianWallLuminance: metrics.medianWallLuminance
    });
    setRendering(false);
  }, [
    autoTiles.x,
    autoTiles.y,
    metrics.lightDirectionX,
    metrics.medianWallLuminance,
    quad
  ]);

  const redrawRef = useRef(redrawComposite);
  redrawRef.current = redrawComposite;

  const runRoomAnalysis = useCallback(
    async (roomImg: HTMLImageElement, preset?: RoomExamplePreset | null) => {
      setAnalyzing(true);
      try {
        const result = analyzeRoomImage(roomImg);
        setMetrics(result.metrics);

        const mCanvas = document.createElement("canvas");
        const presetW = preset
          ? Math.min(960, roomImg.naturalWidth || result.maskWidth)
          : result.maskWidth;
        const presetH = preset
          ? Math.max(
              result.maskHeight,
              Math.round(
                (presetW * (roomImg.naturalHeight || result.maskHeight)) /
                  Math.max(1, roomImg.naturalWidth || result.maskWidth)
              )
            )
          : result.maskHeight;
        mCanvas.width = presetW;
        mCanvas.height = presetH;
        const mCtx = mCanvas.getContext("2d");
        if (mCtx) {
          if (preset) {
            mCtx.fillStyle = "rgba(255,255,255,1)";
            mCtx.fillRect(0, 0, presetW, presetH);
            applyPresetExclusions(mCanvas, preset, roomImg);
          } else {
            const imgData = mCtx.createImageData(result.maskWidth, result.maskHeight);
            for (let i = 0; i < result.maskData.length; i++) {
              const p = i * 4;
              imgData.data[p] = 255;
              imgData.data[p + 1] = 255;
              imgData.data[p + 2] = 255;
              imgData.data[p + 3] = result.maskData[i];
            }
            mCtx.putImageData(imgData, 0, 0);
          }
          maskCanvasRef.current = mCanvas;
        }

        if (preset) {
          setQuad(preset.quad);
          setAutoTiles({
            x: Math.max(3, preset.defaultWidthFt / 1.74),
            y: Math.max(2, preset.defaultHeightFt / 1.74)
          });
        } else {
          setQuad(result.quad);
          setAutoTiles({
            x: result.recommendedTilesX,
            y: result.recommendedTilesY
          });
          setWalls((prev) => [
            {
              ...(prev[0] ?? createWallRow(result.recommendedWidthFt, result.recommendedHeightFt, 0, "primary")),
              widthInput: String(result.recommendedWidthFt),
              heightInput: String(result.recommendedHeightFt),
              deductionInput: "0"
            },
            ...prev.slice(1)
          ]);
        }

        const currentWp = selectedWallpaperRef.current;
        if (currentWp) {
          const thumbCanvas = document.createElement("canvas");
          const tw = 384;
          const th = Math.max(180, Math.round((roomImg.naturalHeight / roomImg.naturalWidth) * tw));
          thumbCanvas.width = tw;
          thumbCanvas.height = th;
          const tCtx = thumbCanvas.getContext("2d");
          if (tCtx) {
            tCtx.drawImage(roomImg, 0, 0, tw, th);
            const dataUrl = thumbCanvas.toDataURL("image/jpeg", 0.72);
            const res = await fetch("/api/ai/analyze-room", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                imageDataUrl: dataUrl,
                wallpaperName: currentWp.name,
                wallpaperCategory: currentWp.category,
                wallpaperPrice: currentWp.price,
                metrics: {
                  avgBrightness: result.metrics.avgBrightness,
                  warmthScore: result.metrics.warmthScore,
                  contrastScore: result.metrics.contrastScore,
                  estimatedWallCoveragePct: result.metrics.estimatedWallCoveragePct
                }
              })
            });
            if (res.ok) {
              const guidance = (await res.json()) as AiGuidance & {
                wallBounds?: { topY: number; bottomY: number; leftX: number; rightX: number } | null;
                recommendedWidthFt?: number | null;
                recommendedHeightFt?: number | null;
              };
              setAiGuidance({
                provider: guidance.provider,
                lightingSummary: guidance.lightingSummary,
                designAdvice: guidance.provider === "gemini-vision" ? guidance.designAdvice : undefined
              });
              if (!preset && guidance.recommendedWidthFt && guidance.recommendedHeightFt) {
                const nextW = String(guidance.recommendedWidthFt);
                const nextH = String(guidance.recommendedHeightFt);
                setWalls((prev) => [
                  {
                    ...(prev[0] ?? createWallRow(Number(nextW), Number(nextH), 0, "primary")),
                    widthInput: nextW,
                    heightInput: nextH
                  },
                  ...prev.slice(1)
                ]);
              }
            }
          }
        }
      } catch {
        // Fallback guidance remains graceful
      } finally {
        setAnalyzing(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    setRendering(true);
    loadCorsImage(roomImageUrl)
      .then((img) => {
        if (!active) return;
        roomImgRef.current = img;
        const preset = ROOM_EXAMPLE_PRESETS.find((p) => p.id === activePresetId) ?? null;
        return runRoomAnalysis(img, preset);
      })
      .then(() => {
        if (active) redrawRef.current();
      })
      .catch(() => {
        if (active) {
          setRendering(false);
          toast.error("Unable to load room image.");
        }
      });
    return () => {
      active = false;
    };
  }, [activePresetId, roomImageUrl, runRoomAnalysis]);

  useEffect(() => {
    if (!selectedWallpaper) return;
    let active = true;
    setRendering(true);
    loadCorsImage(selectedWallpaper.mainImage)
      .then((img) => {
        if (!active) return;
        wallpaperImgRef.current = img;
        redrawRef.current();
      })
      .catch(() => {
        if (active) setRendering(false);
      });
    return () => {
      active = false;
    };
  }, [selectedWallpaper]);

  useEffect(() => {
    redrawComposite();
  }, [redrawComposite]);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: "environment" | "user") => {
      setCameraError(null);
      stopCameraStream();
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setCameraError("Live browser camera is unavailable. Use 'Upload' instead.");
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode }, width: { ideal: 1600 }, height: { ideal: 1080 } },
          audio: false
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        setCameraError(
          "Camera permission was blocked or no webcam was found. You can upload any room photo instead."
        );
      }
    },
    [stopCameraStream]
  );

  useEffect(() => {
    if (cameraOpen) startCamera(facingMode);
    else stopCameraStream();
    return () => stopCameraStream();
  }, [cameraOpen, facingMode, startCamera, stopCameraStream]);

  function captureFromCamera() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) {
      toast.error("Camera feed is not ready yet.");
      return;
    }
    const snap = document.createElement("canvas");
    snap.width = video.videoWidth;
    snap.height = video.videoHeight;
    const ctx = snap.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, snap.width, snap.height);
    const dataUrl = snap.toDataURL("image/jpeg", 0.92);
    setActivePresetId(null);
    setRoomLabel("Captured Room Photo");
    setRoomImageUrl(dataUrl);
    setCameraOpen(false);
    toast.success("Photo captured! Automatically sizing & fitting wallpaper...");
  }

  function handleFileSelected(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file (JPG, PNG, WebP).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setActivePresetId(null);
        setRoomLabel(file.name.replace(/\.[^.]+$/, "") || "Uploaded Room");
        setRoomImageUrl(reader.result);
        toast.success("Photo uploaded! Wallpaper auto-fitted around room objects.");
      }
    };
    reader.readAsDataURL(file);
  }

  function selectExamplePreset(preset: RoomExamplePreset) {
    setActivePresetId(preset.id);
    setRoomLabel(preset.name);
    setWalls((prev) => [
      {
        ...(prev[0] ?? createWallRow(preset.defaultWidthFt, preset.defaultHeightFt, preset.deductionSqFt, "primary")),
        widthInput: String(preset.defaultWidthFt),
        heightInput: String(preset.defaultHeightFt),
        deductionInput: String(preset.deductionSqFt)
      },
      ...prev.slice(1)
    ]);
    setQuad(preset.quad);
    setRoomImageUrl(preset.imageUrl);
  }

  function downloadPreview() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `wallmax-${selectedWallpaper?.slug ?? "room"}-preview.png`;
    a.click();
    toast.success("Preview downloaded.");
  }

  function addEstimatedOrderToCart(goToCheckout = false) {
    if (!selectedWallpaper) return;
    if (!estimate.allValid) {
      toast.error("Please enter valid dimensions and deductions for all walls.");
      return;
    }
    if (selectedWallpaper.stock <= 0) {
      toast.error("This wallpaper is currently out of stock.");
      return;
    }
    const qty = Math.min(selectedWallpaper.stock, estimate.rollsNeeded);
    addItem(
      {
        id: selectedWallpaper.id,
        name: selectedWallpaper.name,
        slug: selectedWallpaper.slug,
        price: selectedWallpaper.price,
        stock: selectedWallpaper.stock,
        category: selectedWallpaper.category,
        mainImage: selectedWallpaper.mainImage
      },
      qty,
      includeInstallation,
      estimate.walls.map((w) => ({
        widthFt: w.widthFt,
        heightFt: w.heightFt,
        deductionSqFt: w.deductionSqFt
      }))
    );
    toast.success(
      `Added ${qty} roll${qty > 1 ? "s" : ""} of ${selectedWallpaper.name} (${formatNpr(estimate.grandTotal)})`
    );
    if (goToCheckout) router.push("/checkout");
  }

  if (!selectedWallpaper) return null;

  const wallSummaryText = estimate.walls
    .map((w) => `${w.label} ${w.widthFt}×${w.heightFt}ft`)
    .join(", ");
  const whatsappPreviewText = encodeURIComponent(
    `Hello ${BUSINESS.name}, I previewed "${selectedWallpaper.name}" (${wallSummaryText} = ${estimate.rollsNeeded} rolls, est. ${formatNpr(estimate.grandTotal)} ${includeInstallation ? "with installation" : "wallpaper only"}). Please assist me with ordering.`
  );

  return (
    <div className="min-w-0 space-y-5">
      <Card className="min-w-0 border-border bg-card p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="gold" className="gap-1 font-mono text-[10px] uppercase tracking-wider">
                <Sparkles className="h-3 w-3 text-[#A47755]" />
                01 · Room Input
              </Badge>
              <span className="text-xs font-semibold text-muted-foreground">
                {analyzing
                  ? "Scanning wall boundaries & foreground objects..."
                  : `Fitted to: ${roomLabel}`}
              </span>
            </div>
            <h2 className="mt-1.5 font-display text-lg font-semibold sm:text-xl">
              Upload any wall photo — wallMax sizes &amp; preserves foreground furniture automatically
            </h2>
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Button type="button" size="sm" className="min-h-10 w-full px-3.5 sm:w-auto sm:px-4" onClick={() => fileInputRef.current?.click()}>
              <UploadCloud className="h-4 w-4 shrink-0" />
              <span>Upload Photo</span>
            </Button>
            <Button type="button" size="sm" variant="outline" className="min-h-10 w-full px-3.5 sm:w-auto sm:px-4" onClick={() => setCameraOpen(true)}>
              <Camera className="h-4 w-4 shrink-0" />
              <span>Camera</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="col-span-2 w-full sm:hidden"
              onClick={() => cameraFallbackInputRef.current?.click()}
            >
              <Camera className="h-4 w-4 shrink-0" />
              Take Photo with Phone Camera
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="hidden"
              onChange={(e) => {
                handleFileSelected(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <input
              ref={cameraFallbackInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                handleFileSelected(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
        </div>

        <div className="mt-3 border-t border-border/70 pt-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
              Or instant studio rooms
            </p>
            <div className="flex flex-1 gap-2 overflow-x-auto pb-1 snap-x no-scrollbar sm:grid sm:grid-cols-4 sm:overflow-visible sm:pb-0">
              {ROOM_EXAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectExamplePreset(preset)}
                  className={`group flex min-w-[168px] shrink-0 snap-start items-center gap-2 rounded-lg border p-1.5 text-left transition sm:min-w-0 sm:shrink ${
                    activePresetId === preset.id
                      ? "border-[#252622] bg-[#F5F3EE] dark:border-[#A47755] dark:bg-[#2E2F2A]"
                      : "border-border hover:border-[#A47755]/50 hover:bg-muted/40"
                  }`}
                >
                  <div className="relative h-9 w-12 shrink-0 overflow-hidden rounded bg-muted">
                    <Image src={preset.imageUrl} alt={preset.name} fill sizes="64px" className="object-cover" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold">{preset.name}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {preset.defaultWidthFt}×{preset.defaultHeightFt} ft
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <div className={`grid min-w-0 gap-6 ${compact ? "xl:grid-cols-[1.2fr_0.8fr]" : "lg:grid-cols-[1.28fr_0.72fr]"}`}>
        <div className="min-w-0 space-y-4">
          <Card className="min-w-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2.5 sm:px-4">
              <div className="flex min-w-0 items-center gap-2 text-xs font-bold">
                <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-gold-500" />
                <span className="truncate">
                  Auto-Sized ({wallWidthFt}×{wallHeightFt} ft) · Foreground Objects Preserved
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={compareSplit ? "default" : "outline"}
                  className="h-8 text-xs"
                  onClick={() => setCompareSplit((v) => !v)}
                >
                  <SplitSquareHorizontal className="h-3.5 w-3.5" />
                  Before / After
                </Button>
                <Button type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={downloadPreview}>
                  <Download className="h-3.5 w-3.5" />
                  Save
                </Button>
              </div>
            </div>

            <div className="relative w-full select-none overflow-hidden bg-muted">
              <canvas ref={canvasRef} className="block h-auto w-full" />

              {compareSplit ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={roomImageUrl}
                    alt="Original bare room wall"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                    style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                  />
                  <span
                    className="pointer-events-none absolute left-3 top-3 rounded bg-black/70 px-2.5 py-1 text-xs font-bold text-white"
                    style={{ opacity: splitPercent > 18 ? 1 : 0 }}
                  >
                    Original Room
                  </span>
                  <span
                    className="pointer-events-none absolute right-3 top-3 rounded bg-[#252622] px-2.5 py-1 text-xs font-bold text-[#F5F3EE]"
                    style={{ opacity: splitPercent < 82 ? 1 : 0 }}
                  >
                    With {selectedWallpaper.name}
                  </span>
                  <div
                    className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.6)]"
                    style={{ left: `${splitPercent}%` }}
                  />
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={splitPercent}
                    onChange={(e) => setSplitPercent(Number(e.target.value))}
                    aria-label="Before and after split comparison"
                    className="absolute inset-x-0 bottom-3 mx-auto w-3/4 accent-[#A47755]"
                  />
                </>
              ) : null}

              {(rendering || analyzing) && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-white backdrop-blur-sm">
                  <div className="rounded-lg bg-black/75 px-4 py-2.5 text-xs font-semibold">
                    {analyzing
                      ? "Auto-detecting wall surface & adjusting around foreground objects..."
                      : "Attaching wallpaper with real-room lighting..."}
                  </div>
                </div>
              )}
            </div>

            {/* Mobile quick summary bar directly below room canvas */}
            <div className="flex items-center justify-between gap-3 border-t bg-[#F5F3EE] px-3 py-2.5 dark:bg-[#2E2F2A] lg:hidden">
              <div className="min-w-0">
                <p className="truncate text-xs font-black">{selectedWallpaper.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {estimate.rollsNeeded} rolls · {formatNpr(estimate.grandTotal)} · {selectedWallpaper.views} views
                </p>
              </div>
              <a
                href="#ai-cost-panel"
                className="shrink-0 rounded-md bg-[#252622] px-3 py-1.5 text-xs font-bold text-[#F5F3EE] shadow-sm dark:bg-[#F5F3EE] dark:text-[#252622]"
              >
                Cost &amp; Order
              </a>
            </div>
          </Card>

          <Card className="min-w-0 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-black">
                <span className="mr-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  02 · Design
                </span>
                Pick wallpaper ({filteredWallpapers.length} of {wallpapers.length})
              </p>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search design..."
                  className="h-8 pl-8 text-xs"
                />
              </div>
            </div>

            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible sm:pb-0">
              {["All", ...WALLPAPER_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition sm:px-2.5 sm:py-1 ${
                    selectedCategory === cat
                      ? "bg-foreground text-background"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="mt-3 flex gap-2.5 overflow-x-auto pb-2 snap-x no-scrollbar sm:grid sm:max-h-[380px] sm:grid-cols-3 sm:overflow-y-auto sm:pr-1 md:grid-cols-4">
              {filteredWallpapers.map((item) => {
                const isSelected = item.id === selectedWallpaper.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedWallpaperId(item.id)}
                    className={`w-[138px] shrink-0 snap-start overflow-hidden rounded-lg border text-left transition sm:w-auto sm:shrink ${
                      isSelected
                        ? "border-gold-500 ring-2 ring-gold-500/30"
                        : "hover:border-foreground/40"
                    }`}
                  >
                    <div className="relative aspect-[4/3] bg-muted">
                      <Image
                        src={item.mainImage}
                        alt={item.name}
                        fill
                        sizes="180px"
                        className="object-cover"
                      />
                      <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {item.category}
                      </span>
                      {isSelected ? (
                        <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#252622] text-[#F5F3EE]">
                          <Check className="h-3 w-3" />
                        </span>
                      ) : null}
                    </div>
                    <div className="p-2">
                      <p className="truncate text-xs font-bold">{item.name}</p>
                      <p className="text-[11px] text-muted-foreground">{formatNpr(item.price)}/roll</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        <div id="ai-cost-panel" className="min-w-0 space-y-4">
          <Card className="min-w-0 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge variant="gold">{selectedWallpaper.category}</Badge>
                <h3 className="mt-2 text-2xl font-black">{selectedWallpaper.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {formatNpr(selectedWallpaper.price)} per roll · {selectedWallpaper.stock} rolls in stock
                </p>
              </div>
              <div className="rounded-lg border bg-muted/40 px-3 py-2 text-right">
                <p className="flex items-center justify-end gap-1 text-xs font-semibold text-muted-foreground">
                  <Eye className="h-3.5 w-3.5 text-gold-500" />
                  Views
                </p>
                <p className="text-lg font-black">{selectedWallpaper.views.toLocaleString()}</p>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-gold-300/40 bg-gold-50/50 p-3.5 dark:bg-gold-900/15">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold-700 dark:text-gold-300">
                <Sparkles className="h-3.5 w-3.5" />
                Auto Wall &amp; Light Match
              </p>
              <p className="mt-1.5 text-xs font-semibold">
                {aiGuidance?.lightingSummary ??
                  `Detected brightness ${Math.round((metrics.avgBrightness / 255) * 100)}% · Wall coverage ~${metrics.estimatedWallCoveragePct}%`}
              </p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {aiGuidance?.designAdvice ?? dynamicDesignAdvice}
              </p>
            </div>

            <Separator className="my-4" />

            <div>
              <MultiWallCalculator
                walls={walls}
                onWallsChange={setWalls}
                pricePerRoll={selectedWallpaper.price}
                includeInstallation={includeInstallation}
                onInstallationChange={setIncludeInstallation}
                title="Multi-Wall Size & Cost Estimate"
              />

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={selectedWallpaper.stock === 0 || !estimate.allValid}
                  onClick={() => addEstimatedOrderToCart(false)}
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add {estimate.rollsNeeded} Rolls
                </Button>
                <Button
                  type="button"
                  disabled={selectedWallpaper.stock === 0 || !estimate.allValid}
                  onClick={() => addEstimatedOrderToCart(true)}
                >
                  <Zap className="h-4 w-4" />
                  Order COD Now
                </Button>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <Link
                  href={`/wallpapers/${selectedWallpaper.slug}`}
                  className="inline-flex items-center gap-1 font-semibold text-gold-700 hover:underline dark:text-gold-300"
                >
                  <Layers className="h-3.5 w-3.5" />
                  Open 3D View &amp; Full Specs
                </Link>
                <a
                  href={`https://wa.me/${BUSINESS.whatsapp}?text=${whatsappPreviewText}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp This Estimate
                </a>
              </div>
            </div>
          </Card>

          {selectedWallpaper.interiorPreviewImages.length > 0 ? (
            <Card className="min-w-0 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Installed Room Photography ({selectedWallpaper.name})
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {selectedWallpaper.interiorPreviewImages.slice(0, 4).map((img, i) => (
                  <div key={`${img.imageUrl}-${i}`} className="relative aspect-[4/3] overflow-hidden rounded-md bg-muted">
                    <Image
                      src={img.imageUrl}
                      alt={img.alt ?? `${selectedWallpaper.name} attached in a room`}
                      fill
                      sizes="220px"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            </Card>
          ) : null}
        </div>
      </div>

      {cameraOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl overflow-hidden rounded-xl border bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <p className="flex items-center gap-2 font-black">
                <Camera className="h-4 w-4 text-gold-500" />
                Click a Picture of Your Room
              </p>
              <Button type="button" variant="ghost" size="icon" onClick={() => setCameraOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="relative aspect-video bg-black">
              <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
              {cameraError ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 p-6 text-center text-white">
                  <p className="max-w-md text-sm leading-6 text-white/85">{cameraError}</p>
                  <Button
                    type="button"
                    className="mt-4"
                    onClick={() => {
                      setCameraOpen(false);
                      fileInputRef.current?.click();
                    }}
                  >
                    <UploadCloud className="h-4 w-4" />
                    Upload Room Photo Instead
                  </Button>
                </div>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFacingMode((m) => (m === "environment" ? "user" : "environment"))}
              >
                <SwitchCamera className="h-4 w-4" />
                Flip Camera
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setCameraOpen(false)}>
                  Cancel
                </Button>
                <Button type="button" disabled={Boolean(cameraError)} onClick={captureFromCamera}>
                  <Camera className="h-4 w-4" />
                  Capture &amp; Auto-Attach
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

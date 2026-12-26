"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  m,
  useMotionTemplate,
  useReducedMotion,
  useScroll,
  useTransform
} from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  Box,
  Camera,
  Layers,
  Ruler,
  Truck
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { BUSINESS, INSTALLATION_PRICE_PER_ROLL } from "@/lib/constants";
import { ROOM_EXAMPLE_PRESETS } from "@/lib/room-presets";
import {
  analyzeRoomImage,
  applyPresetExclusions,
  loadCorsImage,
  renderWallpaperOnRoom
} from "@/lib/room-visualizer-cv";

const HERO_WALLPAPER_URL = "/images/wallpapers/aurelia-gold-damask.jpg";
const HERO_WALLPAPER_NAME = "Aurelia Gold Damask";
const HERO_WALLPAPER_HREF = "/wallpapers/aurelia-gold-damask";

const services = [
  {
    num: "01",
    icon: Layers,
    title: "Wallpaper Collection",
    description:
      "Explore curated wallpaper designs across 3D, marble, luxury, minimal, floral, and wood-texture aesthetics.",
    href: "/wallpapers"
  },
  {
    num: "02",
    icon: Box,
    title: "3D Room Studio",
    description:
      "Preview wallpaper designs in an interactive 3D room environment and compare surface finishes and lighting.",
    href: "/#studio-3d"
  },
  {
    num: "03",
    icon: Camera,
    title: "AI Room Visualizer",
    description:
      "Preview how different wallpaper styles transform your own room photo with automatic wall fitting.",
    href: "/ai-visualizer"
  },
  {
    num: "04",
    icon: Ruler,
    title: "Wall Measurement & Pricing",
    description:
      "Calculate combined roll counts and NPR estimates across multiple walls using exact room dimensions.",
    href: "/ai-visualizer"
  },
  {
    num: "05",
    icon: Truck,
    title: "Delivery & Installation",
    description: `Cash on Delivery and professional pasting across ${BUSINESS.location} at NPR ${INSTALLATION_PRICE_PER_ROLL} per roll.`,
    href: "/contact"
  }
] as const;

export function HomeHero() {
  const containerRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [canvasReady, setCanvasReady] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);

  const livingRoomPreset = ROOM_EXAMPLE_PRESETS[0];

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Render the perspective-fitted, foreground-masked wallpaper wall once into a crisp composited layer.
  useEffect(() => {
    let active = true;
    const targetCanvas = canvasRef.current;
    if (!targetCanvas || !livingRoomPreset) return;

    Promise.all([loadCorsImage(livingRoomPreset.imageUrl), loadCorsImage(HERO_WALLPAPER_URL)])
      .then(([roomImg, wallpaperImg]) => {
        if (!active || !canvasRef.current) return;

        const analysis = analyzeRoomImage(roomImg);
        const maskCanvas = document.createElement("canvas");
        const maskW = Math.min(960, roomImg.naturalWidth || analysis.maskWidth);
        const maskH = Math.round(
          (maskW * (roomImg.naturalHeight || analysis.maskHeight)) /
            Math.max(1, roomImg.naturalWidth || analysis.maskWidth)
        );
        maskCanvas.width = maskW;
        maskCanvas.height = maskH;
        const maskCtx = maskCanvas.getContext("2d");
        if (maskCtx) {
          maskCtx.fillStyle = "rgba(255, 255, 255, 1)";
          maskCtx.fillRect(0, 0, maskW, maskH);
          applyPresetExclusions(maskCtx.canvas, livingRoomPreset, roomImg);
        }

        renderWallpaperOnRoom({
          targetCanvas: canvasRef.current,
          roomImg,
          wallpaperImg,
          quad: livingRoomPreset.quad,
          maskCanvas,
          useMask: true,
          tilesX: Math.max(3, livingRoomPreset.defaultWidthFt / 2.1),
          tilesY: Math.max(2, livingRoomPreset.defaultHeightFt / 2.1),
          blendStrength: 0.94,
          shadowStrength: 0.88,
          reliefStrength: 0.34,
          lightDirectionX: analysis.metrics.lightDirectionX,
          medianWallLuminance: analysis.metrics.medianWallLuminance
        });

        setCanvasReady(true);
      })
      .catch(() => {
        if (active) setCanvasReady(false);
      });

    return () => {
      active = false;
    };
  }, [livingRoomPreset]);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  // All transforms explicitly span [0, ..., 1] so WAAPI ScrollTimeline stays clamped at both ends.
  // Phase A -> B (0.10 to 0.42): Architectural wipe revealing the transformed feature wall
  const revealRightPct = useTransform(scrollYProgress, [0, 0.1, 0.42, 1], [100, 100, 0, 0]);
  const revealClipPath = useMotionTemplate`inset(0 ${revealRightPct}% 0 0)`;
  const seamLeftPct = useTransform(scrollYProgress, [0, 0.1, 0.42, 1], [14.8, 14.8, 93.5, 93.5]);
  const seamLeft = useMotionTemplate`${seamLeftPct}%`;
  const seamOpacity = useTransform(scrollYProgress, [0, 0.08, 0.13, 0.39, 0.44, 1], [0, 0, 1, 1, 0, 0]);

  // Phase A caption & scroll cue fade smoothly before transformation finishes
  const introOpacity = useTransform(scrollYProgress, [0, 0.06, 0.22, 1], [1, 1, 0, 0]);
  const introY = useTransform(scrollYProgress, [0, 0.06, 0.22, 1], [0, 0, -24, -24]);

  // Digital preview badge appears once wallpaper transformation starts
  const previewBadgeOpacity = useTransform(scrollYProgress, [0, 0.16, 0.26, 1], [0, 0, 1, 1]);

  // Phase C (0.38 to 0.64): Camera pullback into framed architectural stage (anchored near top so room never clips)
  const roomScale = useTransform(
    scrollYProgress,
    [0, 0.38, 0.64, 1],
    isDesktop ? [1.04, 1.01, 0.62, 0.62] : [1.02, 1.0, 0.88, 0.88]
  );
  const roomY = useTransform(
    scrollYProgress,
    [0, 0.38, 0.64, 1],
    isDesktop ? ["0%", "0%", "-1%", "-1%"] : ["0%", "0%", "-9%", "-9%"]
  );
  const roomBorderRadius = useTransform(scrollYProgress, [0, 0.38, 0.64, 1], [0, 0, 16, 16]);

  // Phase D (0.48 to 0.70): Dark charcoal band rises from bottom
  const charcoalY = useTransform(scrollYProgress, [0, 0.48, 0.7, 1], ["100%", "100%", "0%", "0%"]);

  // Phase E (0.42 to 0.98): Large background typography glides behind the room
  const bgTextX = useTransform(scrollYProgress, [0, 0.42, 0.98, 1], ["16%", "16%", "-22%", "-22%"]);
  const bgTextOpacity = useTransform(scrollYProgress, [0, 0.36, 0.5, 1], [0, 0, 1, 1]);

  // Phase E -> F (0.60 to 0.90): Services strip enters from right & Final CTA becomes readable
  const servicesStripX = useTransform(scrollYProgress, [0, 0.6, 0.84, 1], ["14%", "14%", "0%", "0%"]);
  const servicesOpacity = useTransform(scrollYProgress, [0, 0.58, 0.74, 1], [0, 0, 1, 1]);
  const ctaOpacity = useTransform(scrollYProgress, [0, 0.76, 0.9, 1], [0, 0, 1, 1]);
  const ctaY = useTransform(scrollYProgress, [0, 0.76, 0.9, 1], [16, 16, 0, 0]);

  // Progress bar indicator along bottom edge of stage
  const progressScaleX = useTransform(scrollYProgress, [0, 1], [0.06, 1]);

  if (prefersReducedMotion) {
    return (
      <section aria-label="WallMax architectural wallpaper studio" className="bg-[#F5F3EE] pt-20 dark:bg-[#1C1D1A]">
        <div className="container relative overflow-hidden py-8 lg:py-12">
          <div
            aria-hidden="true"
            className="pointer-events-none mb-4 select-none overflow-hidden whitespace-nowrap font-display text-4xl font-semibold tracking-[0.08em] text-[#252622]/10 dark:text-[#F5F3EE]/10 sm:text-6xl lg:text-7xl"
          >
            DESIGN YOUR WALLS DIFFERENTLY
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-[#252622] shadow-premium sm:aspect-[16/9]">
            <Image
              src={livingRoomPreset.imageUrl}
              alt="Minimalist architectural living room with feature wall behind linen sofa"
              fill
              priority
              sizes="100vw"
              className="object-cover object-[52%_55%] md:object-center"
            />
            <canvas
              ref={canvasRef}
              aria-label={`Digital preview of ${HERO_WALLPAPER_NAME} fitted on living room wall`}
              className={`absolute inset-0 h-full w-full object-cover object-[52%_55%] transition-opacity duration-300 md:object-center ${
                canvasReady ? "opacity-100" : "opacity-0"
              }`}
            />
            <div className="absolute bottom-3 left-3 rounded-md bg-[#252622]/90 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F5F3EE] backdrop-blur">
              Digital Room Preview · {HERO_WALLPAPER_NAME}
            </div>
          </div>
        </div>

        <div className="border-t border-[#A47755]/30 bg-[#252622] py-12 text-[#F5F3EE]">
          <div className="container space-y-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#C4A48A]">
                  WallMax Studio · {BUSINESS.location}
                </p>
                <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#F5F3EE] sm:text-4xl">
                  BEYOND WALLPAPER.{" "}
                  <span className="text-[#C4A48A]">INTO BETTER SPACES.</span>
                </h1>
                <p className="mt-3 text-sm leading-7 text-[#D8D3C9]/85">
                  From discovering the right design to visualizing it in your room, WallMax makes
                  choosing wallpaper a more thoughtful and effortless experience.
                </p>
              </div>
              <div className="max-w-md space-y-3">
                <p className="font-display text-2xl font-semibold text-[#F5F3EE]">Transform Your Walls.</p>
                <p className="text-sm text-[#D8D3C9]/80">
                  Discover wallpapers designed to bring your spaces to life.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button
                    asChild
                    className="min-h-11 rounded-md bg-[#F5F3EE] px-5 text-[#252622] hover:bg-[#D8D3C9]"
                  >
                    <Link href="/wallpapers">
                      Explore Collection
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="min-h-11 rounded-md border-[#F5F3EE]/25 bg-transparent px-5 text-[#F5F3EE] hover:bg-white/10"
                  >
                    <Link href="/ai-visualizer">Visualize Your Room</Link>
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid gap-4 border-t border-white/10 pt-8 md:grid-cols-2 lg:grid-cols-5">
              {services.map((service) => (
                <Link
                  key={service.num}
                  href={service.href}
                  className="group flex flex-col justify-between rounded-lg border border-white/10 bg-[#2E2F2A] p-4 transition hover:border-[#A47755]/60"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <service.icon className="h-4 w-4 text-[#A47755]" />
                      <span className="font-mono text-[10px] tracking-widest text-[#A8A69E]">
                        {service.num}
                      </span>
                    </div>
                    <h2 className="mt-3 text-sm font-bold tracking-tight text-[#F5F3EE]">
                      {service.title}
                    </h2>
                    <p className="mt-1.5 text-xs leading-5 text-[#D8D3C9]/75">
                      {service.description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={containerRef}
      aria-label="WallMax scroll-driven architectural wallpaper story"
      className="relative h-[290vh] bg-[#F5F3EE] dark:bg-[#1C1D1A] md:h-[360vh]"
    >
      <div className="sticky top-0 h-[100svh] min-h-[560px] w-full overflow-hidden">
        {/* Layer 1 (z-10): Oversized Editorial Typography Moving Horizontally Behind the Room */}
        <m.div
          aria-hidden="true"
          style={{ opacity: bgTextOpacity, x: bgTextX }}
          className="pointer-events-none absolute inset-x-0 top-[20%] z-10 flex select-none items-center justify-center sm:top-[18%]"
        >
          <p className="whitespace-nowrap font-display text-[13vw] font-semibold uppercase leading-none tracking-[0.06em] text-[#252622]/[0.07] dark:text-[#F5F3EE]/[0.07] lg:text-[9.5rem]">
            DESIGN YOUR WALLS DIFFERENTLY
          </p>
        </m.div>

        {/* Layer 2 (z-20): Architectural Room Stage (Base Plain Wall + Perspective Wallpaper Reveal) */}
        <div className="relative z-20 flex h-full w-full items-center justify-center px-0 pt-16 md:px-6 md:pt-14">
          <m.div
            style={{
              scale: roomScale,
              y: roomY,
              borderRadius: roomBorderRadius,
              transformOrigin: "50% 9%"
            }}
            className="relative h-full w-full overflow-hidden bg-[#252622] shadow-2xl md:max-h-[82svh] md:max-w-[1280px] md:border md:border-[#252622]/15 dark:md:border-white/15"
          >
            {/* Base Room: Minimalist architectural room with plain feature wall */}
            <Image
              src={livingRoomPreset.imageUrl}
              alt="Minimalist architectural living room with neutral plain feature wall, linen sofa, and natural window daylight"
              fill
              priority
              sizes="100vw"
              className="object-cover object-[52%_68%] md:object-center"
            />

            {/* Transformed Wall Layer: Pre-computed perspective fit keeping sofa & olive tree cleanly in front */}
            <m.div
              style={{ clipPath: revealClipPath }}
              className="pointer-events-none absolute inset-0 will-change-[clip-path]"
            >
              <canvas
                ref={canvasRef}
                aria-label={`Digital preview showing ${HERO_WALLPAPER_NAME} applied across the living room feature wall`}
                className={`h-full w-full object-cover object-[52%_68%] transition-opacity duration-300 md:object-center ${
                  canvasReady ? "opacity-100" : "opacity-0"
                }`}
              />
            </m.div>

            {/* Architectural light-seam edge tracking the wallpaper transformation wipe */}
            <m.div
              aria-hidden="true"
              style={{ left: seamLeft, opacity: seamOpacity }}
              className="pointer-events-none absolute bottom-[24%] top-[9%] hidden w-[2px] bg-gradient-to-b from-transparent via-[#E5E1D9] to-transparent shadow-[0_0_16px_rgba(164,119,85,0.65)] md:block"
            />

            {/* Soft dark bottom scrim for crisp white editorial legibility in Phases A-B */}
            <m.div
              aria-hidden="true"
              style={{ opacity: introOpacity }}
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#252622]/90 via-[#252622]/50 via-[38%] to-transparent"
            />

            {/* Phase A: Room Introduction Editorial Headline, Immediate CTA & Scroll Prompt */}
            <m.div
              data-hero-intro
              style={{ opacity: introOpacity, y: introY }}
              className="absolute inset-x-0 bottom-20 z-20 px-4 pr-16 sm:bottom-24 sm:px-8 sm:pr-8 md:bottom-10 md:px-12"
            >
              <div className="mx-auto flex max-w-6xl flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div className="max-w-xl">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-[#F5F3EE]/95 [text-shadow:0_1px_6px_rgba(20,21,18,0.7)] sm:text-[11px]">
                    {BUSINESS.name} Architectural Studio · {BUSINESS.location}
                  </p>
                  <h1 className="mt-2 font-display text-3xl font-semibold leading-[1.06] text-[#F5F3EE] sm:text-5xl lg:text-6xl">
                    Every Room Begins With a{" "}
                    <span className="italic text-[#D8D3C9]">Single Wall</span>
                  </h1>
                  <p className="mt-2.5 max-w-md text-xs leading-6 text-[#F5F3EE]/85 sm:text-sm">
                    Scroll to watch an empty architectural wall transform into Aurelia Gold Damask
                    without leaving the room.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    asChild
                    size="sm"
                    className="min-h-11 rounded-full bg-[#F5F3EE] px-5 text-xs font-bold text-[#252622] shadow-sm hover:bg-[#D8D3C9] dark:bg-[#F5F3EE] dark:text-[#252622] dark:hover:bg-[#D8D3C9]"
                  >
                    <Link href="/wallpapers">
                      <span>Explore Collection</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <div className="inline-flex min-h-11 items-center gap-2.5 rounded-full border border-[#F5F3EE]/25 bg-[#252622]/80 px-4 py-2 text-[#F5F3EE] backdrop-blur-md">
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#F5F3EE]">
                      Scroll to transform
                    </span>
                    <ArrowDown className="h-3.5 w-3.5 text-[#C4A48A]" />
                  </div>
                </div>
              </div>
            </m.div>

            {/* Clear Digital Preview Transparency Badge */}
            <m.div
              style={{ opacity: previewBadgeOpacity }}
              className="absolute left-3 top-4 z-20 sm:left-6 sm:top-5"
            >
              <Link
                href={HERO_WALLPAPER_HREF}
                className="inline-flex min-h-9 items-center gap-2 rounded-md border border-[#F5F3EE]/20 bg-[#252622]/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F5F3EE] backdrop-blur-md transition hover:border-[#A47755] hover:text-white"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#A47755]" />
                <span>Digital Preview · {HERO_WALLPAPER_NAME}</span>
                <ArrowRight className="h-3 w-3 text-[#C4A48A]" />
              </Link>
            </m.div>
          </m.div>
        </div>

        {/* Layer 3 (z-30): Dark Charcoal Brand Foundation, Services Strip & Final CTA */}
        <m.div
          style={{ y: charcoalY }}
          className="absolute inset-x-0 bottom-0 z-30 border-t border-[#A47755]/35 bg-[#252622] pb-16 text-[#F5F3EE] shadow-[0_-24px_60px_rgba(37,38,34,0.35)] md:pb-0"
        >
          <div className="container py-3.5 sm:py-5 lg:py-7">
            {/* Lead Section + Final CTA Row */}
            <div className="flex flex-col gap-2.5 border-b border-white/10 pb-3 lg:flex-row lg:items-end lg:justify-between lg:gap-8 lg:pb-5">
              <m.div style={{ opacity: servicesOpacity }} className="max-w-xl">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C4A48A]">
                  WallMax Experience · {BUSINESS.location}
                </p>
                <h2 className="mt-1 font-display text-base font-semibold leading-tight text-[#F5F3EE] sm:text-2xl lg:text-[28px]">
                  BEYOND WALLPAPER.{" "}
                  <span className="text-[#C4A48A]">INTO BETTER SPACES.</span>
                </h2>
                <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-[#D8D3C9]/80 sm:mt-1.5 sm:text-[13px] sm:leading-5">
                  From discovering the right design to visualizing it in your room, WallMax makes
                  choosing wallpaper a more thoughtful and effortless experience.
                </p>
              </m.div>

              <m.div
                style={{ opacity: ctaOpacity, y: ctaY }}
                className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-end"
              >
                <div className="lg:text-right">
                  <p className="font-display text-sm font-semibold text-[#F5F3EE] sm:text-lg">
                    Transform Your Walls.
                  </p>
                  <p className="hidden text-xs text-[#D8D3C9]/75 sm:block">
                    Discover wallpapers designed to bring your spaces to life.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-2.5">
                  <Button
                    asChild
                    size="sm"
                    className="min-h-11 rounded-md bg-[#F5F3EE] px-2.5 text-[11px] font-bold text-[#252622] hover:bg-[#D8D3C9] dark:bg-[#F5F3EE] dark:text-[#252622] dark:hover:bg-[#D8D3C9] sm:px-5 sm:text-xs"
                  >
                    <Link href="/wallpapers">
                      <span>Explore Collection</span>
                      <ArrowRight className="hidden h-3.5 w-3.5 min-[360px]:inline-block" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="min-h-11 rounded-md border-[#F5F3EE]/25 bg-transparent px-2.5 text-[11px] font-semibold text-[#F5F3EE] hover:bg-white/10 sm:px-5 sm:text-xs"
                  >
                    <Link href="/ai-visualizer">Visualize Your Room</Link>
                  </Button>
                </div>
              </m.div>
            </div>

            {/* Five Services Horizontal Strip */}
            <m.div
              style={{ x: servicesStripX, opacity: servicesOpacity }}
              className="mt-3.5 lg:mt-4"
            >
              <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 no-scrollbar lg:grid lg:grid-cols-5 lg:gap-0 lg:divide-x lg:divide-white/10 lg:overflow-visible lg:pb-0">
                {services.map((service) => (
                  <Link
                    key={service.num}
                    href={service.href}
                    className="group flex w-[224px] shrink-0 snap-start flex-col justify-between rounded-lg border border-white/10 bg-[#2E2F2A] p-3 transition hover:border-[#A47755]/50 hover:bg-[#353630] sm:w-[240px] lg:w-auto lg:rounded-none lg:border-0 lg:bg-transparent lg:px-4 lg:py-1.5 lg:first:pl-0 lg:last:pr-0 lg:hover:bg-white/[0.03]"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <service.icon className="h-4 w-4 text-[#A47755] transition-transform duration-300 group-hover:translate-x-0.5" />
                        <span className="font-mono text-[10px] tracking-[0.18em] text-[#A8A69E]">
                          {service.num}
                        </span>
                      </div>
                      <h3 className="mt-2 text-xs font-bold tracking-tight text-[#F5F3EE] transition-colors group-hover:text-[#C4A48A] sm:text-[13px]">
                        {service.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-[#D8D3C9]/75 sm:line-clamp-3">
                        {service.description}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </m.div>
          </div>

          {/* Subtle scroll completion hairline */}
          <div className="h-[2px] w-full bg-white/10">
            <m.div
              style={{ scaleX: progressScaleX }}
              className="h-full origin-left bg-[#A47755]"
            />
          </div>
        </m.div>
      </div>
    </section>
  );
}

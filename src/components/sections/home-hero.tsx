import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Box, Camera, CheckCircle2, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function HomeHero() {
  return (
    <section className="relative overflow-hidden bg-pine-950 text-white">
      {/* Subtle warm gallery lighting glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(168,107,52,0.18),transparent_48%),radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.04),transparent_56%)]" />

      <div className="container relative z-10 py-10 sm:py-16 lg:py-20">
        <div className="grid items-center gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          {/* Left editorial content */}
          <div>
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-gold-300/35 bg-pine-900/75 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold-300" />
              <span>3D · AI Room Studio · Biratnagar</span>
            </div>

            <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.06] sm:text-5xl lg:text-6xl">
              Transform Every Wall Into{" "}
              <span className="italic text-gold-300">
                Architectural Art
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-7 text-pine-100/85 sm:mt-6 sm:text-base sm:leading-8">
              Explore 24+ sculpted 3D, marble, luxury, and wood-slat wallpapers. Rotate every design
              in our interactive 3D studio or click a photo of your own room to see it attached
              with instant NPR roll &amp; pasting pricing.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-2.5 sm:mt-8 sm:flex sm:flex-wrap sm:gap-3">
              <Button asChild size="lg" variant="gold" className="w-full sm:w-auto">
                <Link href="/ai-visualizer">
                  <Camera className="h-4 w-4" />
                  AI Try in Your Room
                </Link>
              </Button>
              <div className="grid grid-cols-2 gap-2.5 sm:contents">
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-white/25 bg-white/10 px-3 text-white backdrop-blur hover:bg-white/20 sm:px-6"
                >
                  <Link href="/wallpapers">
                    Browse 24+
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-gold-300/35 bg-pine-900/70 px-3 text-gold-100 backdrop-blur hover:bg-pine-700 sm:px-6"
                >
                  <Link href="/wallpapers?category=3D">
                    <Box className="h-4 w-4 text-gold-300" />
                    3D Collection
                  </Link>
                </Button>
              </div>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-2.5 sm:mt-10 sm:grid-cols-4 sm:gap-3">
              {[
                ["24 Designs", "8 curated styles"],
                ["3D Studio", "Normal-mapped relief"],
                ["NPR 600", "Pasting per roll"],
                ["COD", "Biratnagar service"]
              ].map(([value, label]) => (
                <div
                  key={value}
                  className="rounded-xl border border-white/12 bg-white/5 p-3 backdrop-blur-sm sm:p-3.5"
                >
                  <p className="text-base font-bold tracking-tight text-gold-100 sm:text-lg">{value}</p>
                  <p className="mt-0.5 text-[11px] text-pine-100/70">{label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right layered architectural visual showcase */}
          <div className="relative">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/15 bg-pine-900 shadow-2xl">
              <Image
                src="/images/rooms/living-room.jpg"
                alt="Modern living room showcase with architectural wallpaper wall"
                fill
                priority
                sizes="(min-width: 1024px) 46vw, 100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-pine-950/90 via-pine-950/15 to-transparent" />

              {/* Floating swatch card */}
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-3 rounded-xl border border-white/20 bg-pine-950/85 p-3 backdrop-blur-xl sm:bottom-4 sm:left-4 sm:right-4 sm:p-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-gold-300/50">
                    <Image
                      src="/images/wallpapers/geometric-3d-prism.jpg"
                      alt="Geometric 3D Prism Relief texture"
                      fill
                      sizes="60px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="gold" className="px-1.5 py-0 text-[10px]">
                        3D Bestseller
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" /> In stock
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-black text-white sm:text-sm">
                      Geometric 3D Prism Relief
                    </p>
                    <p className="text-[11px] text-pine-100/75">NPR 2,800 / roll · 50 sq.ft</p>
                  </div>
                </div>
                <Button asChild size="sm" variant="gold" className="shrink-0">
                  <Link href="/wallpapers/geometric-3d-prism-relief">
                    <Box className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Open 3D</span>
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

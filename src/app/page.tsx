import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Box,
  Camera,
  CheckCircle2,
  Hammer,
  Ruler,
  ShieldCheck,
  Sparkles,
  Star,
  Truck
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { WallpaperCard } from "@/components/wallpaper/wallpaper-card";
import { AnimatedSection } from "@/components/sections/animated-section";
import { FaqSection } from "@/components/sections/faq-section";
import { Home3DShowcase } from "@/components/sections/home-3d-showcase";
import { HomeHero } from "@/components/sections/home-hero";
import { MapSection } from "@/components/sections/map-section";
import SpotlightCard from "@/components/SpotlightCard";
import { BUSINESS, INSTALLATION_PRICE_PER_ROLL, WALLPAPER_CATEGORIES } from "@/lib/constants";
import { formatNpr } from "@/lib/format";
import { getFeaturedWallpapers, getWallpapers } from "@/server/wallpapers";

export const dynamic = "force-dynamic";

const steps = [
  {
    num: "01",
    icon: Box,
    title: "Inspect in 3D",
    text: "Rotate every wallpaper in real 3D lighting and compare 1, 2, or 3-wall corner wraps."
  },
  {
    num: "02",
    icon: Camera,
    title: "Click your room photo",
    text: "Use our AI Room Studio to attach any wallpaper onto your own wall and check roll cost."
  },
  {
    num: "03",
    icon: Hammer,
    title: "Book installation",
    text: `Add professional pasting service at ${formatNpr(INSTALLATION_PRICE_PER_ROLL)} per roll.`
  },
  {
    num: "04",
    icon: Truck,
    title: "Confirm COD order",
    text: "The team confirms your order, wall roll count, and schedule inside Biratnagar."
  }
];

const reasons = [
  "Interactive 3D surface relief, LED cove wash & finish preview on every design",
  "AI Room Visualizer: click a room photo, attach wallpaper & see exact NPR cost",
  "Seamless bubble-free installation for TV walls, bedrooms & offices in Biratnagar",
  "Transparent Cash on Delivery pricing with direct phone & WhatsApp support"
];

const reviews = [
  {
    name: "A. Sharma",
    project: "TV Feature Wall · Traffic Chowk",
    text: "The 3D fluted wallpaper on our TV wall looked even better after installation. Clean finishing and quick service."
  },
  {
    name: "R. Karki",
    project: "Living Hall · Tintolia",
    text: "Trying the wallpaper on our actual living room photo helped us decide in minutes, and the roll cost estimate was spot on."
  },
  {
    name: "S. Thapa",
    project: "Master Bedroom · Bargachhi",
    text: "Helpful team, clear guidance, and professional pasting for our bedroom accent wall."
  }
];

export default async function HomePage() {
  const [featured, catalog] = await Promise.all([
    getFeaturedWallpapers(),
    getWallpapers({ sort: "popular", pageSize: 24 })
  ]);

  const showcase3D = catalog.items.filter((w) => w.category === "3D" || w.category === "Marble").slice(0, 4);

  return (
    <>
      <HomeHero />

      {/* Category Quick Explorer */}
      <AnimatedSection className="border-y border-border bg-card/85 py-7 sm:py-9">
        <div className="container">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="eyebrow">Explore by style</p>
              <h2 className="mt-1 font-display text-xl font-semibold sm:text-2xl">
                24 curated designs across 8 architectural collections
              </h2>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible sm:pb-0">
              {WALLPAPER_CATEGORIES.map((category) => (
                <Link
                  key={category}
                  href={`/wallpapers?category=${encodeURIComponent(category)}`}
                  className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold transition hover:border-[#A47755] hover:bg-[#D8D3C9]/45 dark:hover:bg-white/10 ${
                    category === "3D"
                      ? "border-[#252622] bg-[#252622] text-[#F5F3EE] hover:bg-[#363732] hover:text-[#F5F3EE]"
                      : "bg-background"
                  }`}
                >
                  {category === "3D" ? "3D Sculpted Relief" : category}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </AnimatedSection>

      {/* Live Interactive 3D Wall Studio Right on Homepage */}
      <Home3DShowcase wallpapers={showcase3D.length ? showcase3D : featured.slice(0, 4)} />

      {/* AI Room Studio Spotlight */}
      <AnimatedSection className="section-padding">
        <div className="container grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div>
            <Badge variant="gold" className="gap-1">
              <Sparkles className="h-3 w-3" />
              AI Room Visualizer
            </Badge>
            <h2 className="mt-4 text-3xl font-black leading-tight md:text-4xl">
              Click a picture of your room &amp; see any wallpaper attached live
            </h2>
            <p className="mt-4 text-base leading-8 text-muted-foreground">
              {BUSINESS.name} turns guesswork into precision. Snap or upload your room photo, pick
              from 24 designs, let AI attach and size the wallpaper around objects automatically,
              and calculate multi-wall NPR roll &amp; installation cost.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl border bg-card p-4 shadow-sm">
                <Camera className="h-5 w-5 text-gold-500" />
                <p className="mt-2 font-bold">Camera &amp; Auto Object Fit</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Snap live photo &amp; keep furniture in front
                </p>
              </div>
              <div className="rounded-2xl border bg-card p-4 shadow-sm">
                <Ruler className="h-5 w-5 text-gold-500" />
                <p className="mt-2 font-bold">Multi-Wall Cost &amp; Rolls</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Combined sq.ft rolls + installation math
                </p>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/ai-visualizer">
                  <Camera className="h-4 w-4" />
                  Launch AI Room Studio
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/wallpapers?category=3D">
                  <Box className="h-4 w-4" />
                  Explore 3D Wallpapers
                </Link>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border bg-muted shadow-premium">
              <Image
                src="/images/rooms/tv-wall.jpg"
                alt="Modern TV lounge ready for wallpaper attachment"
                fill
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="object-cover"
              />
              <span className="absolute bottom-2.5 left-2.5 rounded-full bg-pine-950/85 px-3 py-1 text-[11px] font-bold text-white backdrop-blur">
                TV Feature Wall
              </span>
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border bg-muted shadow-premium">
              <Image
                src="/images/rooms/bedroom.jpg"
                alt="Master bedroom accent wall preview"
                fill
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="object-cover"
              />
              <span className="absolute bottom-2.5 left-2.5 rounded-full bg-pine-950/85 px-3 py-1 text-[11px] font-bold text-white backdrop-blur">
                Master Bedroom
              </span>
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border bg-muted shadow-premium">
              <Image
                src="/images/wallpapers/nero-gold-marble.png"
                alt="Nero Marquina Gold Marble Wallpaper Texture"
                fill
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="object-cover"
              />
              <span className="absolute bottom-2.5 left-2.5 rounded-full bg-[#252622]/90 px-3 py-1 text-[11px] font-bold text-[#F5F3EE] shadow backdrop-blur">
                Nero Gold Marble
              </span>
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border bg-muted shadow-premium">
              <Image
                src="/images/wallpapers/fluted-3d-travertine.jpg"
                alt="3D Fluted Travertine Wallpaper Texture"
                fill
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="object-cover"
              />
              <span className="absolute bottom-2.5 left-2.5 rounded-full bg-[#252622]/90 px-3 py-1 text-[11px] font-bold text-[#F5F3EE] shadow backdrop-blur">
                3D Fluted Arch
              </span>
            </div>
          </div>
        </div>
      </AnimatedSection>

      {/* Featured Wallpapers */}
      <AnimatedSection className="section-padding bg-muted/40">
        <div className="container">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="eyebrow">Featured &amp; 3D wallpapers</p>
              <h2 className="mt-3 text-3xl font-black md:text-4xl">Signature designs in stock</h2>
            </div>
            <Button asChild variant="outline">
              <Link href="/wallpapers">
                View all 24 wallpapers
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div className="grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((wallpaper) => (
              <WallpaperCard key={wallpaper.id} wallpaper={wallpaper} />
            ))}
          </div>
        </div>
      </AnimatedSection>

      {/* How It Works */}
      <AnimatedSection className="section-padding">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">How it works</p>
            <h2 className="mt-3 text-3xl font-black md:text-4xl">From 3D preview to finished wall</h2>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <Card key={step.title} className="group relative overflow-hidden rounded-xl border-border p-6 transition hover:-translate-y-0.5 hover:border-[#A47755]/60 hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-pine-50 text-pine-700 dark:bg-pine-900 dark:text-gold-300">
                    <step.icon className="h-5 w-5" />
                  </span>
                  <span className="text-2xl font-black text-muted-foreground/30">{step.num}</span>
                </div>
                <h3 className="mt-5 text-lg font-black">{step.title}</h3>
                <p className="mt-2.5 text-sm leading-7 text-muted-foreground">{step.text}</p>
              </Card>
            ))}
          </div>
        </div>
      </AnimatedSection>

      {/* Installation & Craftsmanship Band */}
      <AnimatedSection className="section-padding bg-[#252622] text-[#F5F3EE]">
        <div className="container grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#C4A48A]">
              Biratnagar Installation Studio
            </p>
            <h2 className="mt-3 text-3xl font-black text-[#F5F3EE] md:text-4xl">
              Seamless pasting by local wallpaper craftsmen
            </h2>
            <p className="mt-5 leading-8 text-[#D8D3C9]/85">
              Add installation while ordering any wallpaper. Our pricing engine computes roll count,
              wallpaper subtotal, and NPR 600/roll pasting cost transparently before you confirm.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                ["50 sq.ft", "Per roll coverage"],
                ["NPR 600", "Pasting per roll"],
                ["100% COD", "Pay after inspection"]
              ].map(([val, lbl]) => (
                <div key={val} className="rounded-xl border border-white/15 bg-[#2E2F2A] p-3">
                  <p className="text-base font-black text-[#F5F3EE] sm:text-lg">{val}</p>
                  <p className="text-[11px] text-[#D8D3C9]/75">{lbl}</p>
                </div>
              ))}
            </div>
            <Button
              asChild
              size="lg"
              className="mt-7 bg-[#F5F3EE] text-[#252622] hover:bg-[#D8D3C9] dark:bg-[#F5F3EE] dark:text-[#252622] dark:hover:bg-[#D8D3C9]"
            >
              <Link href="/wallpapers">Choose your wallpaper</Link>
            </Button>
          </div>
          <div className="grid gap-3">
            {reasons.map((reason) => (
              <div
                key={reason}
                className="flex items-center gap-3.5 rounded-xl border border-white/12 bg-[#2E2F2A] p-4"
              >
                <ShieldCheck className="h-5 w-5 shrink-0 text-[#A47755]" />
                <span className="text-sm font-semibold text-[#F5F3EE]">{reason}</span>
              </div>
            ))}
          </div>
        </div>
      </AnimatedSection>

      {/* Customer Reviews */}
      <AnimatedSection className="section-padding">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Client stories</p>
            <h2 className="mt-3 text-3xl font-black md:text-4xl">Trusted across Biratnagar</h2>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {reviews.map((review) => (
              <Card key={review.name} className="rounded-2xl p-6">
                <div className="flex gap-1 text-gold-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="mt-4 leading-7 text-muted-foreground">“{review.text}”</p>
                <div className="mt-5 border-t pt-4">
                  <p className="font-black">{review.name}</p>
                  <p className="text-xs font-semibold text-gold-700 dark:text-gold-300">{review.project}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </AnimatedSection>

      {/* Final CTA Banner */}
      <section className="section-padding studio-surface">
        <div className="container">
          <SpotlightCard
            theme="dark"
            spotlightColor="rgba(164, 119, 85, 0.28)"
            intensity={0.3}
            borderGlow={0.7}
            className="rounded-3xl p-7 text-[#F5F3EE] md:p-12"
            style={
              {
                "--spotlight-card-surface": "#252622",
                "--spotlight-card-border": "rgba(164, 119, 85, 0.35)",
                "--spotlight-card-shadow": "0 18px 48px -18px rgba(37, 38, 34, 0.18)"
              } as CSSProperties
            }
          >
            <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <div className="flex items-center gap-2 text-[#C4A48A]">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="text-xs font-extrabold uppercase tracking-[0.18em]">
                    Ready for your wall
                  </span>
                </div>
                <h2 className="mt-4 text-2xl font-black sm:text-3xl md:text-4xl">
                  Test your room photo in AI Studio or talk with our team.
                </h2>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button
                  asChild
                  size="lg"
                  className="bg-[#F5F3EE] text-[#252622] hover:bg-[#D8D3C9] dark:bg-[#F5F3EE] dark:text-[#252622] dark:hover:bg-[#D8D3C9]"
                >
                  <Link href="/ai-visualizer">Try AI Room Studio</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="border-[#F5F3EE]/30 bg-transparent text-[#F5F3EE] hover:bg-white/10"
                >
                  <Link href="/contact">Talk to us</Link>
                </Button>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </section>

      <MapSection />
      <FaqSection />
    </>
  );
}

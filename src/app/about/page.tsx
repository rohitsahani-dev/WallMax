import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  BadgeCheck,
  Box,
  Brush,
  Camera,
  CheckCircle2,
  Compass,
  Hammer,
  Handshake,
  Layers,
  MessageCircle,
  Phone,
  Sparkles,
  Target
} from "lucide-react";

import { AnimatedSection } from "@/components/sections/animated-section";
import { PageHero } from "@/components/sections/page-hero";
import { BreadcrumbJsonLd } from "@/components/seo/breadcrumb-json-ld";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  BUSINESS,
  INSTALLATION_PRICE_PER_ROLL,
  STANDARD_ROLL_LENGTH_M,
  STANDARD_ROLL_USABLE_SQFT,
  STANDARD_ROLL_WIDTH_M
} from "@/lib/constants";
import { formatNpr } from "@/lib/format";

export const metadata: Metadata = {
  title: "About wallMax — Architectural Wallpaper Studio in Biratnagar",
  description:
    "Discover wallMax in Biratnagar: curated 3D, marble, luxury, and natural wallpaper collections paired with 3D visualization, AI room previewing, and transparent local installation.",
  alternates: {
    canonical: "/about"
  },
  openGraph: {
    title: "About wallMax | Architectural Wallpapers in Biratnagar",
    description:
      "Learn about wallMax's architectural wallpaper curation, Three.js 3D previewing, AI Room Visualizer, and transparent NPR installation in Biratnagar.",
    type: "website"
  }
};

const pillars = [
  {
    icon: Layers,
    title: "Curated Material Selection",
    text: "8 architectural style families—3D relief, marble veining, wooden slats, woven textiles, damask, minimal plaster, botanical floral, and kids prints."
  },
  {
    icon: Box,
    title: "Interactive 3D Inspection",
    text: "Inspect surface depth, matte/satin/foil sheens, and evening sconce or daylight shadows before committing to a wall."
  },
  {
    icon: Camera,
    title: "Automatic AI Room Preview",
    text: "Upload your own wall photograph and preview patterns fitted cleanly around furniture with automatic multi-wall roll estimates."
  },
  {
    icon: Hammer,
    title: "Transparent Biratnagar Pasting",
    text: `Optional local installation priced transparently at ${formatNpr(INSTALLATION_PRICE_PER_ROLL)} per roll with Cash on Delivery confirmation.`
  }
];

export default function AboutPage() {
  const whatsappHref = `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(
    `Hello ${BUSINESS.name}, I would like to consult about wallpapers and installation in Biratnagar.`
  )}`;

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "About wallMax", path: "/about" }
        ]}
      />

      <PageHero
        imageSrc="/images/rooms/bedroom.jpg"
        imageAlt="Warm architectural bedroom interior styled in Biratnagar"
        eyebrow="About wallMax · Biratnagar Studio"
        title="Architectural wall finishes crafted without guesswork"
        description={`${BUSINESS.name} combines tactile designer wallpapers, interactive 3D lighting previews, AI room fitting, and dedicated Biratnagar installation in one transparent shopping studio.`}
        actions={
          <>
            <Button
              asChild
              size="lg"
              className="min-h-11 bg-[#F5F3EE] text-[#252622] hover:bg-[#D8D3C9] dark:bg-[#F5F3EE] dark:text-[#252622] dark:hover:bg-[#D8D3C9]"
            >
              <Link href="/wallpapers">Explore 24 Designs</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="min-h-11 border-white/25 bg-white/10 text-white backdrop-blur hover:bg-white/20"
            >
              <Link href="/ai-visualizer">Try AI Studio</Link>
            </Button>
          </>
        }
      />

      {/* Brand Introduction & Story — Asymmetric Editorial Split */}
      <AnimatedSection className="section-padding">
        <div className="container grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <p className="eyebrow">Brand Introduction &amp; Story</p>
            <h2 className="mt-3 text-3xl md:text-4xl">
              Bringing visual clarity to wallpaper selection in Nepal
            </h2>
            <p className="mt-5 leading-8 text-muted-foreground">
              Choosing wallpaper traditionally meant holding a small printed book under harsh shop
              lights and hoping a full wall would look right at home. {BUSINESS.name} was built to
              solve that exact gap for homeowners, offices, and interior spaces in{" "}
              {BUSINESS.location}.
            </p>
            <p className="mt-4 leading-8 text-muted-foreground">
              Every listing pairs verified roll dimensions ({STANDARD_ROLL_WIDTH_M} m ×{" "}
              {STANDARD_ROLL_LENGTH_M} m, ~{STANDARD_ROLL_USABLE_SQFT} sq.ft usable coverage), clear
              NPR pricing, and real-time 3D and room preview tools so customers know exactly what
              they are ordering before our team visits.
            </p>
            <div className="mt-6 rounded-xl border border-[#D8D3C9] bg-[#F5F3EE] p-4 text-xs leading-6 text-muted-foreground dark:border-white/15 dark:bg-[#2E2F2A]">
              <strong className="text-foreground">Studio Story Note (Editable):</strong> Add verified
              showroom founding milestones, Biratnagar street address details, or team background here
              once confirmed by the business owner.
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="relative col-span-2 aspect-[16/10] overflow-hidden rounded-2xl border bg-muted shadow-premium">
              <Image
                src="/images/rooms/living-room.jpg"
                alt="Architectural living room interior prepared for feature wall installation"
                fill
                sizes="(min-width: 1024px) 46vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl border bg-muted">
              <Image
                src="/images/wallpapers/fluted-3d-travertine.jpg"
                alt="3D Fluted Travertine Arch sculptural surface swatch"
                fill
                sizes="(min-width: 1024px) 22vw, 45vw"
                className="object-cover"
              />
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl border bg-muted">
              <Image
                src="/images/wallpapers/nero-gold-marble.png"
                alt="Nero Marquina Gold Marble designer wallpaper swatch"
                fill
                sizes="(min-width: 1024px) 22vw, 45vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </AnimatedSection>

      {/* Vision & Mission */}
      <AnimatedSection className="section-padding border-y bg-muted/35">
        <div className="container grid gap-6 md:grid-cols-2">
          <Card className="p-6 sm:p-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#252622] text-[#F5F3EE]">
              <Compass className="h-5 w-5" />
            </div>
            <p className="eyebrow mt-5">Our Vision</p>
            <h2 className="mt-2 text-2xl sm:text-3xl">Confident architectural spaces</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              Make thoughtful, design-forward wall finishing accessible to every home and workspace in
              Biratnagar—replacing guesswork with accurate visual previews and honest per-roll pricing.
            </p>
          </Card>

          <Card className="p-6 sm:p-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#A47755] text-[#F5F3EE]">
              <Target className="h-5 w-5" />
            </div>
            <p className="eyebrow mt-5">Our Mission</p>
            <h2 className="mt-2 text-2xl sm:text-3xl">Craftsmanship backed by digital precision</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              Pair curated wallcoverings with 3D surface simulation, multi-wall calculation, and
              dependable local installation—only promising stock, measurements, and schedules we
              can verify directly.
            </p>
          </Card>
        </div>
      </AnimatedSection>

      {/* Why Choose wallMax */}
      <AnimatedSection className="section-padding">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Why Choose wallMax</p>
            <h2 className="mt-3 text-3xl md:text-4xl">Designed for clarity from browse to install</h2>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {pillars.map((item) => (
              <Card key={item.title} className="p-6">
                <item.icon className="h-7 w-7 text-gold-500" />
                <h3 className="mt-4 text-base font-bold">{item.title}</h3>
                <p className="mt-2.5 text-sm leading-7 text-muted-foreground">{item.text}</p>
              </Card>
            ))}
          </div>
        </div>
      </AnimatedSection>

      {/* Craftsmanship, Material Selection & 3D/AI Technology */}
      <AnimatedSection className="section-padding bg-[#252622] text-[#F5F3EE]">
        <div className="container grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/15">
              <Image
                src="/images/wallpapers/walnut-wooden-texture.png"
                alt="Walnut wood-slat architectural wallpaper swatch"
                fill
                sizes="(min-width: 1024px) 22vw, 45vw"
                className="object-cover"
              />
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/15">
              <Image
                src="/images/wallpapers/aurelia-gold-damask.jpg"
                alt="Aurelia Gold Damask luxury textured wallpaper"
                fill
                sizes="(min-width: 1024px) 22vw, 45vw"
                className="object-cover"
              />
            </div>
            <div className="relative col-span-2 aspect-[16/9] overflow-hidden rounded-2xl border border-white/15">
              <Image
                src="/images/rooms/tv-wall.jpg"
                alt="Feature lounge console wall prepared for wallpaper installation"
                fill
                sizes="(min-width: 1024px) 44vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <Badge variant="bronze" className="gap-1">
                <Brush className="h-3 w-3" />
                Materials &amp; Visualization
              </Badge>
              <h2 className="mt-3 text-3xl text-[#F5F3EE] md:text-4xl">
                Craftsmanship meets 3D &amp; AI spatial tools
              </h2>
            </div>

            <div className="space-y-4 text-sm leading-7 text-[#D8D3C9]/85 sm:text-base">
              <div className="flex gap-3">
                <BadgeCheck className="mt-1 h-5 w-5 shrink-0 text-[#A47755]" />
                <p>
                  <strong className="text-[#F5F3EE]">Material &amp; Finish Curation:</strong> Each roll is
                  organized by room purpose—matte acoustic-look wood slats, washable woven textures,
                  sculpted 3D reliefs, and refined marble veins.
                </p>
              </div>
              <div className="flex gap-3">
                <Sparkles className="mt-1 h-5 w-5 shrink-0 text-[#A47755]" />
                <p>
                  <strong className="text-[#F5F3EE]">Real-Time 3D &amp; AI Preview:</strong> Test surface
                  relief under daylight, warm sconce, or spotlight beams, or upload your own wall
                  photo for automatic attachment and lighting matching.
                </p>
              </div>
              <div className="flex gap-3">
                <Handshake className="mt-1 h-5 w-5 shrink-0 text-[#A47755]" />
                <p>
                  <strong className="text-[#F5F3EE]">Customer-First Service in Biratnagar:</strong> Multi-wall
                  roll estimates help prevent under-ordering or surprise charges, and Cash on Delivery
                  keeps every local order straightforward.
                </p>
              </div>
            </div>
          </div>
        </div>
      </AnimatedSection>

      {/* Biratnagar Installation & Contact CTA */}
      <AnimatedSection className="section-padding">
        <div className="container">
          <Card className="studio-surface overflow-hidden rounded-3xl border p-6 sm:p-10">
            <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
              <div>
                <p className="eyebrow">Biratnagar Installation &amp; Support</p>
                <h2 className="mt-2 text-2xl sm:text-3xl md:text-4xl">
                  Need guidance measuring multiple walls or scheduling pasting?
                </h2>
                <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">
                  Talk directly with our Biratnagar team ({BUSINESS.hours}) for stock confirmation,
                  multi-wall roll checks, or installation scheduling.
                </p>
                <div className="mt-5 flex flex-wrap gap-3 text-xs font-semibold text-muted-foreground">
                  {[
                    "Service area: Biratnagar, Nepal",
                    `Installation: ${formatNpr(INSTALLATION_PRICE_PER_ROLL)} / roll`,
                    "Payment: Cash on Delivery"
                  ].map((fact) => (
                    <span key={fact} className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-gold-500" />
                      {fact}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Button asChild size="lg" className="min-h-12 w-full">
                  <a href={whatsappHref} target="_blank" rel="noreferrer">
                    <MessageCircle className="h-4 w-4" />
                    Chat on WhatsApp
                  </a>
                </Button>
                <div className="grid grid-cols-2 gap-3">
                  <Button asChild variant="outline" size="lg" className="min-h-12 w-full">
                    <Link href="/contact">Contact Form</Link>
                  </Button>
                  <Button asChild variant="outline" size="lg" className="min-h-12 w-full">
                    <a href={`tel:${BUSINESS.phone}`}>
                      <Phone className="h-4 w-4" />
                      Call Studio
                    </a>
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </AnimatedSection>
    </>
  );
}

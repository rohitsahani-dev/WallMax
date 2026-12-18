"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Box,
  Camera,
  Check,
  Eye,
  Home,
  Layers,
  MessageCircle,
  Minus,
  Plus,
  Ruler,
  ShoppingBag,
  Sparkles,
  Zap
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { RoomAttachedGallery } from "@/components/wallpaper/room-attached-gallery";
import { WishlistButton } from "@/components/wallpaper/wishlist-button";
import { useCartStore } from "@/hooks/use-cart-store";
import { useRecentlyViewedStore } from "@/hooks/use-recently-viewed-store";
import {
  BUSINESS,
  INSTALLATION_PRICE_PER_ROLL,
  STANDARD_ROLL_LENGTH_M,
  STANDARD_ROLL_USABLE_SQFT,
  STANDARD_ROLL_WIDTH_M
} from "@/lib/constants";
import { formatNpr } from "@/lib/format";
import { calculateLineTotal, calculateWallEstimate } from "@/lib/pricing";
import type { WallpaperView } from "@/types/domain";

const Wallpaper3DViewer = dynamic(
  () => import("@/components/wallpaper/wallpaper-3d-viewer").then((m) => m.Wallpaper3DViewer),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[440px] items-center justify-center rounded-xl border bg-muted/40">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-gold-500 border-t-transparent" />
          <p className="mt-3 text-xs font-semibold text-muted-foreground">Loading 3D WebGL Room Studio...</p>
        </div>
      </div>
    )
  }
);

type ViewTab = "3d" | "room" | "swatch";

export function WallpaperDetailClient({ wallpaper }: { wallpaper: WallpaperView }) {
  const searchParams = useSearchParams();
  const initialTab: ViewTab =
    searchParams.get("view") === "room"
      ? "room"
      : searchParams.get("view") === "swatch"
        ? "swatch"
        : "3d";

  const [activeTab, setActiveTab] = useState<ViewTab>(initialTab);
  const [calcMode, setCalcMode] = useState<"rolls" | "dimensions">("rolls");
  const [wallWidthInput, setWallWidthInput] = useState("12");
  const [wallHeightInput, setWallHeightInput] = useState("9.5");
  const wallWidthFt = Math.min(60, Math.max(4, Number(wallWidthInput) || 4));
  const wallHeightFt = Math.min(25, Math.max(4, Number(wallHeightInput) || 4));
  const [quantity, setQuantity] = useState(1);
  const [installationSelected, setInstallationSelected] = useState(true);

  const addItem = useCartStore((state) => state.addItem);
  const addRecentlyViewed = useRecentlyViewedStore((state) => state.add);

  const wallEstimate = useMemo(
    () =>
      calculateWallEstimate({
        widthFt: wallWidthFt,
        heightFt: wallHeightFt,
        pricePerRoll: wallpaper.price,
        includeInstallation: installationSelected
      }),
    [installationSelected, wallHeightFt, wallWidthFt, wallpaper.price]
  );

  const effectiveQuantity =
    calcMode === "dimensions"
      ? Math.min(Math.max(1, wallpaper.stock), wallEstimate.rollsNeeded)
      : quantity;

  const pricing = useMemo(
    () =>
      calculateLineTotal({
        price: wallpaper.price,
        quantity: effectiveQuantity,
        installationSelected
      }),
    [effectiveQuantity, installationSelected, wallpaper.price]
  );

  useEffect(() => {
    addRecentlyViewed({
      id: wallpaper.id,
      name: wallpaper.name,
      slug: wallpaper.slug,
      price: wallpaper.price,
      stock: wallpaper.stock,
      category: wallpaper.category,
      mainImage: wallpaper.mainImage
    });
  }, [addRecentlyViewed, wallpaper]);

  function addToCart() {
    addItem(
      {
        id: wallpaper.id,
        name: wallpaper.name,
        slug: wallpaper.slug,
        price: wallpaper.price,
        stock: wallpaper.stock,
        category: wallpaper.category,
        mainImage: wallpaper.mainImage
      },
      effectiveQuantity,
      installationSelected
    );
    toast.success(`Added ${effectiveQuantity} roll${effectiveQuantity > 1 ? "s" : ""} to cart`);
  }

  const whatsappText = encodeURIComponent(
    `Hello ${BUSINESS.name}, I am interested in "${wallpaper.name}" (${effectiveQuantity} rolls, estimated ${formatNpr(pricing.grandTotal)} ${installationSelected ? "with installation" : "wallpaper only"}).`
  );

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span>/</span>
        <Link href="/wallpapers" className="hover:text-foreground">Wallpapers</Link>
        <span>/</span>
        <Link
          href={`/wallpapers?category=${encodeURIComponent(wallpaper.category)}`}
          className="hover:text-foreground"
        >
          {wallpaper.category}
        </Link>
        <span>/</span>
        <span className="font-semibold text-foreground">{wallpaper.name}</span>
      </nav>
      <div className="grid gap-6 sm:gap-8 lg:grid-cols-[1.32fr_0.68fr] lg:gap-10">
        {/* Mobile-only compact product header above 3D/Room viewer */}
        <div className="flex items-start justify-between gap-3 lg:hidden">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="gold">{wallpaper.category}</Badge>
              <Badge variant="outline" className="gap-1">
                <Eye className="h-3 w-3 text-gold-500" />
                {wallpaper.views.toLocaleString()} views
              </Badge>
            </div>
            <h1 className="mt-2 text-2xl font-black leading-tight">{wallpaper.name}</h1>
            <p className="mt-1 text-lg font-black text-gold-700 dark:text-gold-300">
              {formatNpr(wallpaper.price)}{" "}
              <span className="text-xs font-semibold text-muted-foreground">/ roll · {wallpaper.stock} in stock</span>
            </p>
          </div>
          <WishlistButton wallpaperId={wallpaper.id} />
        </div>

        {/* Left: Interactive 3D Wall, Attached-in-Room Gallery & Texture Swatch */}
        <div className="space-y-4 sm:space-y-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="grid w-full grid-cols-3 rounded-lg border bg-muted/40 p-1 sm:inline-flex sm:w-auto">
              <button
                type="button"
                onClick={() => setActiveTab("3d")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-bold transition sm:px-3 sm:py-1.5 ${
                  activeTab === "3d"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Box className="h-3.5 w-3.5 text-gold-500" />
                <span>3D Wall</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("room")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-bold transition sm:px-3 sm:py-1.5 ${
                  activeTab === "room"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Home className="h-3.5 w-3.5 text-gold-500" />
                <span>In Room</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("swatch")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-bold transition sm:px-3 sm:py-1.5 ${
                  activeTab === "swatch"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Layers className="h-3.5 w-3.5 text-gold-500" />
                <span>Texture</span>
              </button>
            </div>

            <Button asChild size="sm" variant="gold" className="w-full sm:w-auto">
              <Link href={`/ai-visualizer?wallpaper=${encodeURIComponent(wallpaper.slug)}`}>
                <Camera className="h-3.5 w-3.5" />
                AI Try in Your Room
              </Link>
            </Button>
          </div>

          {activeTab === "3d" ? (
            <Wallpaper3DViewer
              textureUrl={wallpaper.mainImage}
              wallpaperName={wallpaper.name}
              category={wallpaper.category}
              defaultWallWidthFt={wallWidthFt}
              defaultWallHeightFt={wallHeightFt}
              large
            />
          ) : activeTab === "room" ? (
            <RoomAttachedGallery
              wallpaperName={wallpaper.name}
              mainImage={wallpaper.mainImage}
              interiorPreviewImages={wallpaper.interiorPreviewImages}
            />
          ) : (
            <div className="space-y-3">
              <div className="relative aspect-[16/10] overflow-hidden rounded-xl border bg-muted shadow-premium">
                <Image
                  src={wallpaper.mainImage}
                  alt={wallpaper.name}
                  fill
                  sizes="(min-width: 1024px) 58vw, 100vw"
                  className="object-cover"
                  priority
                />
              </div>
              {wallpaper.galleryImages.length > 1 ? (
                <div className="grid grid-cols-3 gap-3">
                  {wallpaper.galleryImages.map((image, index) => (
                    <div key={`${image.imageUrl}-${index}`} className="relative aspect-[4/3] overflow-hidden rounded-lg border bg-muted">
                      <Image src={image.imageUrl} alt={image.alt ?? wallpaper.name} fill sizes="25vw" className="object-cover" />
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          )}

          {/* Always-visible Quick Room Attachment Strip below */}
          <Card className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gold-500">
                  Real-world visual verification
                </p>
                <p className="text-sm font-bold">
                  See {wallpaper.name} attached in rooms or try your own room photo
                </p>
              </div>
              <div className="flex gap-2">
                {activeTab !== "room" ? (
                  <Button type="button" size="sm" variant="outline" onClick={() => setActiveTab("room")}>
                    <Home className="h-3.5 w-3.5" />
                    Room Examples
                  </Button>
                ) : (
                  <Button type="button" size="sm" variant="outline" onClick={() => setActiveTab("3d")}>
                    <Box className="h-3.5 w-3.5" />
                    3D Studio
                  </Button>
                )}
                <Button asChild size="sm" variant="gold">
                  <Link href={`/ai-visualizer?wallpaper=${encodeURIComponent(wallpaper.slug)}`}>
                    <Sparkles className="h-3.5 w-3.5" />
                    Click Room Photo
                  </Link>
                </Button>
              </div>
            </div>
          </Card>
        </div>

        {/* Right: Pricing, Wall Estimator & Order Controls */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="hidden items-start justify-between gap-4 lg:flex">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="gold">{wallpaper.category}</Badge>
                <Badge variant="outline" className="gap-1">
                  <Eye className="h-3 w-3 text-gold-500" />
                  {wallpaper.views.toLocaleString()} views
                </Badge>
              </div>
              <h1 className="mt-3 text-3xl font-black leading-tight md:text-4xl">{wallpaper.name}</h1>
              <p className="mt-3 text-xl font-black text-gold-700 dark:text-gold-300">
                {formatNpr(wallpaper.price)}{" "}
                <span className="text-sm font-semibold text-muted-foreground">/ roll</span>
              </p>
            </div>
            <WishlistButton wallpaperId={wallpaper.id} />
          </div>

          <p className="leading-7 text-muted-foreground lg:mt-4">{wallpaper.description}</p>

          {/* Real-world Specifications */}
          <div className="mt-5 grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-lg border bg-muted/35 p-2.5">
              <p className="text-muted-foreground">Roll Size</p>
              <p className="mt-0.5 font-bold">
                {STANDARD_ROLL_WIDTH_M}m × {STANDARD_ROLL_LENGTH_M}m
              </p>
            </div>
            <div className="rounded-lg border bg-muted/35 p-2.5">
              <p className="text-muted-foreground">Coverage</p>
              <p className="mt-0.5 font-bold">~{STANDARD_ROLL_USABLE_SQFT} sq.ft</p>
            </div>
            <div className="rounded-lg border bg-muted/35 p-2.5">
              <p className="text-muted-foreground">Stock</p>
              <p className="mt-0.5 font-bold">
                {wallpaper.stock > 0 ? `${wallpaper.stock} rolls` : "Out of stock"}
              </p>
            </div>
          </div>

          <Card className="mt-5 p-5">
            {/* Switch between Manual Rolls and Wall Dimension Estimator */}
            <div className="mb-4 flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Calculate Cost
              </span>
              <div className="inline-flex rounded-md border bg-muted/40 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setCalcMode("rolls")}
                  className={`rounded px-2.5 py-1 font-semibold transition ${
                    calcMode === "rolls" ? "bg-background shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  By Rolls
                </button>
                <button
                  type="button"
                  onClick={() => setCalcMode("dimensions")}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-semibold transition ${
                    calcMode === "dimensions" ? "bg-background shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  <Ruler className="h-3 w-3" />
                  By Wall ft
                </button>
              </div>
            </div>

            {calcMode === "rolls" ? (
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">Quantity (Rolls)</p>
                  <p className="text-xs text-muted-foreground">{wallpaper.stock} rolls available</p>
                </div>
                <div className="flex items-center rounded-md border">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="w-12 text-center text-sm font-bold">{quantity}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((value) => Math.min(wallpaper.stock, value + 1))}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="detail-wall-width" className="text-xs">
                      Wall Width (ft)
                    </Label>
                    <Input
                      id="detail-wall-width"
                      type="number"
                      min={4}
                      max={60}
                      step={0.5}
                      value={wallWidthInput}
                      onChange={(e) => setWallWidthInput(e.target.value)}
                      onBlur={() => setWallWidthInput(String(wallWidthFt))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="detail-wall-height" className="text-xs">
                      Wall Height (ft)
                    </Label>
                    <Input
                      id="detail-wall-height"
                      type="number"
                      min={4}
                      max={25}
                      step={0.5}
                      value={wallHeightInput}
                      onChange={(e) => setWallHeightInput(e.target.value)}
                      onBlur={() => setWallHeightInput(String(wallHeightFt))}
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  {wallEstimate.netSqFt} sq.ft wall requires{" "}
                  <strong className="text-foreground">{wallEstimate.rollsNeeded} rolls</strong> (at{" "}
                  {STANDARD_ROLL_USABLE_SQFT} sq.ft/roll).
                </p>
              </div>
            )}

            <Separator className="my-5" />

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">Professional installation</p>
                <p className="text-xs text-muted-foreground">
                  {formatNpr(INSTALLATION_PRICE_PER_ROLL)} per roll in Biratnagar
                </p>
              </div>
              <Switch checked={installationSelected} onCheckedChange={setInstallationSelected} />
            </div>

            <div className="mt-5 rounded-lg bg-muted p-4">
              <div className="flex justify-between text-sm">
                <span>
                  Wallpaper ({effectiveQuantity} × {formatNpr(wallpaper.price)})
                </span>
                <span className="font-semibold">{formatNpr(pricing.wallpaperSubtotal)}</span>
              </div>
              <div className="mt-2 flex justify-between text-sm">
                <span>Installation subtotal</span>
                <span className="font-semibold">{formatNpr(pricing.installationSubtotal)}</span>
              </div>
              <Separator className="my-3" />
              <div className="flex justify-between text-lg font-black">
                <span>Grand total</span>
                <span>{formatNpr(pricing.grandTotal)}</span>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Button type="button" variant="outline" onClick={addToCart} disabled={wallpaper.stock === 0}>
                <ShoppingBag className="h-4 w-4" />
                Add to Cart
              </Button>
              {wallpaper.stock === 0 ? (
                <Button type="button" variant="gold" disabled>
                  <Zap className="h-4 w-4" />
                  Out of Stock
                </Button>
              ) : (
                <Button asChild variant="gold" onClick={addToCart}>
                  <Link href="/checkout">
                    <Zap className="h-4 w-4" />
                    Buy Now (COD)
                  </Link>
                </Button>
              )}
            </div>

            <Button asChild variant="ghost" className="mt-3 w-full text-xs text-emerald-700 dark:text-emerald-400">
              <a
                href={`https://wa.me/${BUSINESS.whatsapp}?text=${whatsappText}`}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle className="h-4 w-4" />
                Inquire or Order on WhatsApp
              </a>
            </Button>
          </Card>

          <div className="mt-5 grid gap-2.5 text-xs font-medium text-muted-foreground sm:grid-cols-3">
            {["Cash on delivery", "Biratnagar service", "Expert pasting"].map((item) => (
              <div key={item} className="flex items-center gap-2 rounded-md border p-2.5">
                <Check className="h-4 w-4 text-gold-500" />
                {item}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

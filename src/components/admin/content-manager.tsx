"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Star } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { formatNpr } from "@/lib/format";

type MerchandisingWallpaper = {
  id: string;
  name: string;
  slug: string;
  category: string;
  price: number;
  stock: number;
  views: number;
  featured: boolean;
  isAvailable: boolean;
  mainImage: string;
};

export function ContentManager({ wallpapers }: { wallpapers: MerchandisingWallpaper[] }) {
  const router = useRouter();
  const [items, setItems] = useState(wallpapers);
  const [busyId, setBusyId] = useState<string | null>(null);

  const liveFeatured = [...items]
    .filter((item) => item.featured && item.isAvailable)
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);

  async function toggleField(id: string, field: "featured" | "isAvailable", value: boolean) {
    setBusyId(`${id}:${field}`);
    const response = await fetch(`/api/wallpapers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value })
    });
    const data = await response.json().catch(() => ({}));
    setBusyId(null);

    if (!response.ok) {
      toast.error(data.error ?? "Unable to update storefront setting.");
      return;
    }

    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
    toast.success(
      field === "featured"
        ? value
          ? "Added to homepage featured pool."
          : "Removed from homepage featured pool."
        : value
          ? "Product marked available on storefront."
          : "Product hidden from storefront & checkout."
    );
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-black">Live homepage featured slots ({liveFeatured.length}/6)</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              The homepage displays up to 6 available &amp; featured wallpapers sorted by views and recency.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/" target="_blank">
              Preview homepage
            </Link>
          </Button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {liveFeatured.map((item) => (
            <div key={item.id} className="flex items-center gap-3 rounded-lg border bg-background p-3">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded bg-muted">
                {item.mainImage ? (
                  <Image src={item.mainImage} alt={item.name} fill sizes="56px" className="object-cover" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{item.name}</p>
                <p className="text-xs text-muted-foreground">
                  {item.category} · {item.views} views · {item.stock} rolls
                </p>
              </div>
            </div>
          ))}
          {!liveFeatured.length ? (
            <p className="text-sm text-muted-foreground sm:col-span-2 lg:col-span-3">
              No available wallpapers are currently marked featured.
            </p>
          ) : null}
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="text-lg font-black">Featured &amp; visibility controls</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Toggle homepage featured status or public storefront availability per SKU without altering existing photography or orders.
        </p>

        <div className="mt-4 divide-y">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-4 py-3.5 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded bg-muted">
                  {item.mainImage ? (
                    <Image src={item.mainImage} alt={item.name} fill sizes="48px" className="object-cover" />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-bold">{item.name}</p>
                    {item.featured ? (
                      <Badge variant="gold" className="gap-1 text-[10px]">
                        <Star className="h-3 w-3" />
                        Featured
                      </Badge>
                    ) : null}
                    {!item.isAvailable ? (
                      <Badge variant="muted" className="gap-1 text-[10px]">
                        <EyeOff className="h-3 w-3" />
                        Hidden
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="gap-1 text-[10px]">
                        <Eye className="h-3 w-3" />
                        Visible
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {item.category} · {formatNpr(item.price)} · {item.stock} rolls · {item.views} views
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 shrink-0">
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <span>Featured</span>
                  <Switch
                    checked={item.featured}
                    disabled={busyId === `${item.id}:featured`}
                    onCheckedChange={(checked) => toggleField(item.id, "featured", checked)}
                    aria-label={`Toggle featured for ${item.name}`}
                  />
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <span>Available</span>
                  <Switch
                    checked={item.isAvailable}
                    disabled={busyId === `${item.id}:isAvailable`}
                    onCheckedChange={(checked) => toggleField(item.id, "isAvailable", checked)}
                    aria-label={`Toggle storefront availability for ${item.name}`}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="text-lg font-black">Architectural storefront sections</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          These sections are safely code-managed or environment-configured rather than stored in arbitrary CMS tables.
        </p>
        <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-md border p-3.5">
            <p className="font-bold">Hero &amp; Scroll Film</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Managed via curated architectural components (`HomeHero`) to keep typography, assets, and scroll performance verified.
            </p>
          </div>
          <div className="rounded-md border p-3.5">
            <p className="font-bold">8 Product Categories</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Fixed architectural taxonomy (`WALLPAPER_CATEGORIES`) ensuring consistent filtering and SEO URLs.
            </p>
          </div>
          <div className="rounded-md border p-3.5">
            <p className="font-bold">Showroom &amp; Contact Config</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Configured via `NEXT_PUBLIC_BUSINESS_*` environment variables and reflected on About, Contact, Legal pages, and Footer.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Edit, Search } from "lucide-react";

import { DeleteWallpaperButton } from "@/components/admin/delete-wallpaper-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { WALLPAPER_CATEGORIES } from "@/lib/constants";
import { formatNpr } from "@/lib/format";

export type AdminWallpaperListItem = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  price: number;
  stock: number;
  featured: boolean;
  isAvailable: boolean;
  mainImageUrl: string;
  photographyRequired: boolean;
  missingPhotos: string[];
};

export function AdminWallpapersList({ items }: { items: AdminWallpaperListItem[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [filter, setFilter] = useState<"ALL" | "AVAILABLE" | "UNAVAILABLE" | "LOW_STOCK" | "PHOTO_MISSING">("ALL");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (q && !`${item.name} ${item.slug} ${item.category} ${item.description}`.toLowerCase().includes(q)) {
        return false;
      }
      if (category !== "All" && item.category !== category) return false;
      if (filter === "AVAILABLE") return item.isAvailable;
      if (filter === "UNAVAILABLE") return !item.isAvailable;
      if (filter === "LOW_STOCK") return item.stock <= 5;
      if (filter === "PHOTO_MISSING") return item.photographyRequired;
      return true;
    });
  }, [items, search, category, filter]);

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_180px_190px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search wallpapers by name, slug, or description..."
              className="pl-9"
              aria-label="Search wallpapers"
            />
          </div>
          <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter category">
            <option value="All">All categories</option>
            {WALLPAPER_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>
          <Select
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
            aria-label="Filter status"
          >
            <option value="ALL">All products ({items.length})</option>
            <option value="AVAILABLE">Available on storefront</option>
            <option value="UNAVAILABLE">Unavailable / hidden</option>
            <option value="LOW_STOCK">Low or out of stock</option>
            <option value="PHOTO_MISSING">Photography required</option>
          </Select>
        </div>
      </Card>

      {filtered.length ? (
        <div className="grid gap-4">
          {filtered.map((wallpaper) => (
            <Card key={wallpaper.id} className="p-4">
              <div className="grid gap-4 md:grid-cols-[130px_1fr_auto] md:items-center">
                <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-muted">
                  {wallpaper.mainImageUrl ? (
                    <Image
                      src={wallpaper.mainImageUrl}
                      alt={wallpaper.name}
                      fill
                      sizes="130px"
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-black">{wallpaper.name}</h3>
                    {wallpaper.featured ? <Badge variant="gold">Featured</Badge> : null}
                    {!wallpaper.isAvailable ? <Badge variant="muted">Unavailable</Badge> : null}
                    {wallpaper.stock === 0 ? (
                      <Badge variant="muted" className="border-destructive/40 text-destructive">
                        Out of stock
                      </Badge>
                    ) : wallpaper.stock <= 5 ? (
                      <Badge variant="bronze">Low stock ({wallpaper.stock})</Badge>
                    ) : null}
                    {wallpaper.photographyRequired ? (
                      <Badge variant="bronze" className="gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        Photography Required
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="gap-1 border-emerald-500/50 text-emerald-700 dark:text-emerald-300"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Gallery Complete
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {wallpaper.category} - {formatNpr(wallpaper.price)} - {wallpaper.stock} rolls
                  </p>
                  {wallpaper.photographyRequired ? (
                    <p className="mt-1 text-xs font-medium text-[#7E583B] dark:text-[#C4A48A]">
                      Missing: {wallpaper.missingPhotos.join(" · ")}
                    </p>
                  ) : null}
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{wallpaper.description}</p>
                </div>
                <div className="flex flex-wrap gap-2 md:justify-end">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/admin/wallpapers/${wallpaper.id}/edit`}>
                      <Edit className="h-4 w-4" />
                      Edit
                    </Link>
                  </Button>
                  <DeleteWallpaperButton id={wallpaper.id} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-8 text-center text-muted-foreground">
          No wallpapers match your search or filters.
        </Card>
      )}
    </div>
  );
}

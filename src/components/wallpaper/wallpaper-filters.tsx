"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { WALLPAPER_CATEGORIES } from "@/lib/constants";

export function WallpaperFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const paramQ = searchParams.get("q") ?? "";
  const paramCategory = searchParams.get("category") ?? "All";
  const paramSort = searchParams.get("sort") ?? "latest";

  const [q, setQ] = useState(paramQ);
  const [category, setCategory] = useState(paramCategory);
  const [sort, setSort] = useState(paramSort);

  useEffect(() => {
    setQ(paramQ);
    setCategory(paramCategory);
    setSort(paramSort);
  }, [paramCategory, paramQ, paramSort]);

  function buildHref(next?: { q?: string; category?: string; sort?: string }) {
    const params = new URLSearchParams();
    const nextQ = next?.q ?? q;
    const nextCategory = next?.category ?? category;
    const nextSort = next?.sort ?? sort;

    if (nextQ) params.set("q", nextQ);
    if (nextCategory && nextCategory !== "All") params.set("category", nextCategory);
    if (nextSort && nextSort !== "latest") params.set("sort", nextSort);

    const qs = params.toString();
    return qs ? `/wallpapers?${qs}` : "/wallpapers";
  }

  function applyFilters(next?: { q?: string; category?: string; sort?: string }) {
    router.push(buildHref(next));
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="glass-panel rounded-xl p-3 sm:p-4">
        <div className="grid gap-2.5 sm:gap-3 lg:grid-cols-[1fr_220px_180px_auto]">
          <div className="flex gap-2 lg:contents">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={q}
                onChange={(event) => setQ(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") applyFilters();
                }}
                placeholder="Search 3D, marble, damask..."
                className="pl-9"
              />
            </div>
            <Button type="button" variant="gold" className="px-4 lg:hidden" onClick={() => applyFilters()}>
              Go
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2.5 lg:contents">
            <Select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                applyFilters({ category: event.target.value });
              }}
              aria-label="Filter by category"
            >
              <option>All</option>
              {WALLPAPER_CATEGORIES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </Select>
            <Select
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                applyFilters({ sort: event.target.value });
              }}
              aria-label="Sort wallpapers"
            >
              <option value="latest">Latest</option>
              <option value="popular">Most viewed</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </Select>
          </div>
          <Button type="button" variant="gold" className="hidden lg:inline-flex" onClick={() => applyFilters()}>
            Apply
          </Button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible sm:pb-0">
        {["All", ...WALLPAPER_CATEGORIES].map((cat) => {
          const isActive = category === cat;
          return (
            <Link
              key={cat}
              href={buildHref({ category: cat })}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold transition sm:py-1.5 ${
                isActive
                  ? "border-gold-500 bg-foreground text-background shadow-sm"
                  : "bg-background text-muted-foreground hover:border-gold-300 hover:text-foreground"
              }`}
            >
              {cat === "3D" ? "3D Sculpted" : cat}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

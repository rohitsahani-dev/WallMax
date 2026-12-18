"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";

import { useRecentlyViewedStore } from "@/hooks/use-recently-viewed-store";
import { formatNpr } from "@/lib/format";

export function RecentlyViewed({ currentId }: { currentId?: string }) {
  const rawItems = useRecentlyViewedStore((state) => state.items);
  const items = useMemo(
    () => rawItems.filter((item) => item.id !== currentId).slice(0, 4),
    [currentId, rawItems]
  );

  if (!items.length) return null;

  return (
    <section className="section-padding pt-0">
      <div className="container">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Recently viewed</p>
            <h2 className="mt-2 text-2xl font-black">Continue comparing</h2>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => (
            <Link key={item.id} href={`/wallpapers/${item.slug}`} className="group rounded-lg border p-3 transition hover:shadow-premium">
              <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-muted">
                <Image src={item.mainImage} alt={item.name} fill sizes="25vw" className="object-cover transition group-hover:scale-105" />
              </div>
              <p className="mt-3 font-semibold">{item.name}</p>
              <p className="text-sm text-muted-foreground">{formatNpr(item.price)}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

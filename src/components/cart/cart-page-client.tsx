"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { useCartStore } from "@/hooks/use-cart-store";
import { INSTALLATION_PRICE_PER_ROLL } from "@/lib/constants";
import { formatNpr } from "@/lib/format";
import { calculateCartTotals, calculateLineTotal } from "@/lib/pricing";

export function CartPageClient() {
  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const toggleInstallation = useCartStore((state) => state.toggleInstallation);
  const totals = useMemo(() => calculateCartTotals(items), [items]);

  if (!items.length) {
    return (
      <div className="container flex min-h-[60vh] flex-col items-center justify-center text-center">
        <ShoppingBag className="h-12 w-12 text-gold-500" />
        <h1 className="mt-5 text-3xl font-black">Your cart is empty</h1>
        <p className="mt-3 max-w-md text-muted-foreground">
          Add wallpapers to compare quantity, installation service, and total order price.
        </p>
        <Button asChild className="mt-6">
          <Link href="/wallpapers">Browse wallpapers</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container section-padding">
      <div className="mb-8">
        <p className="eyebrow">Cart</p>
        <h1 className="mt-3 text-3xl font-black md:text-5xl">Review your wallpaper order</h1>
      </div>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {items.map((item) => {
            const line = calculateLineTotal(item);
            return (
              <Card key={item.id} className="p-3.5 sm:p-4">
                <div className="grid grid-cols-[92px_1fr] gap-3 sm:grid-cols-[150px_1fr] sm:gap-4">
                  <Link href={`/wallpapers/${item.slug}`} className="relative aspect-[4/3] overflow-hidden rounded-md bg-muted">
                    <Image src={item.mainImage} alt={item.name} fill sizes="160px" className="object-cover" />
                  </Link>
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2 sm:gap-4">
                      <div className="min-w-0">
                        <Link href={`/wallpapers/${item.slug}`} className="line-clamp-2 font-bold leading-snug hover:underline">
                          {item.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted-foreground sm:mt-1 sm:text-sm">
                          {item.category} · {formatNpr(item.price)} / roll
                        </p>
                        {item.walls && item.walls.length > 0 ? (
                          <p className="mt-0.5 text-[11px] font-medium text-gold-700 dark:text-gold-300">
                            {item.walls.length} wall{item.walls.length > 1 ? "s" : ""}:{" "}
                            {item.walls.map((w, idx) => `W${idx + 1} ${w.widthFt}×${w.heightFt}ft`).join(", ")}
                          </p>
                        ) : null}
                      </div>
                      <Button type="button" variant="ghost" size="icon" className="shrink-0" aria-label="Remove item" onClick={() => removeItem(item.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 sm:mt-5 sm:gap-4">
                      <div className="flex items-center rounded-md border">
                        <Button type="button" variant="ghost" size="icon" className="h-9 w-9 sm:h-10 sm:w-10" aria-label="Decrease quantity" onClick={() => updateQuantity(item.id, item.quantity - 1)}>
                          <Minus className="h-3.5 w-3.5" />
                        </Button>
                        <span className="w-9 text-center text-sm font-bold sm:w-12">{item.quantity}</span>
                        <Button type="button" variant="ghost" size="icon" className="h-9 w-9 sm:h-10 sm:w-10" aria-label="Increase quantity" onClick={() => updateQuantity(item.id, item.quantity + 1)}>
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <label className="flex items-center gap-2 text-xs sm:gap-3 sm:text-sm">
                        <Switch checked={item.installationSelected} onCheckedChange={(checked) => toggleInstallation(item.id, checked)} />
                        <span>Install ({formatNpr(INSTALLATION_PRICE_PER_ROLL)}/roll)</span>
                      </label>
                      <p className="text-sm font-black sm:text-base">{formatNpr(line.grandTotal)}</p>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <Card className="h-fit p-5 lg:sticky lg:top-24">
          <h2 className="text-xl font-black">Order summary</h2>
          <div className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <span>Wallpaper subtotal</span>
              <span className="font-semibold">{formatNpr(totals.wallpaperSubtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Installation subtotal</span>
              <span className="font-semibold">{formatNpr(totals.installationSubtotal)}</span>
            </div>
          </div>
          <Separator className="my-4" />
          <div className="flex justify-between text-lg font-black">
            <span>Grand total</span>
            <span>{formatNpr(totals.grandTotal)}</span>
          </div>
          <Button asChild className="mt-5 w-full">
            <Link href="/checkout">Proceed to checkout</Link>
          </Button>
        </Card>
      </div>
    </div>
  );
}


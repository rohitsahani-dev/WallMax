"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Menu, ShoppingBag, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";

import { BrandLogo } from "@/components/ui/brand-logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Button } from "@/components/ui/button";
import { BUSINESS } from "@/lib/constants";
import { useCartStore } from "@/hooks/use-cart-store";
import { useWishlistStore } from "@/hooks/use-wishlist-store";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/wallpapers", label: "Wallpapers" },
  { href: "/wallpapers?category=3D", label: "3D Collection" },
  { href: "/ai-visualizer", label: "AI Room Studio", highlight: true },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" }
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const cartCount = useCartStore((state) => state.items.reduce((total, item) => total + item.quantity, 0));
  const wishlistCount = useWishlistStore((state) => state.ids.length);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-border/75 bg-background/90 backdrop-blur-xl">
      <div className="hidden bg-pine-900 py-1.5 text-center text-[11px] font-semibold tracking-wide text-pine-50 sm:block">
        wallMax Biratnagar · Live 3D Wallpapers &amp; Auto AI Wall Studio · Professional Pasting NPR 600/roll
      </div>
      <div className="container flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center" aria-label={`${BUSINESS.name} home`}>
          <BrandLogo subtitle="Architectural Walls" />
        </Link>

        <nav className="hidden items-center gap-5 lg:flex">
          {navItems.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href.split("?")[0]);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition",
                  item.highlight
                    ? "bg-pine-900 text-gold-100 shadow-sm hover:bg-pine-700 dark:bg-gold-100 dark:text-pine-950 dark:hover:bg-white"
                    : active
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                )}
              >
                {item.highlight ? <Sparkles className="h-3.5 w-3.5 text-gold-300 dark:text-pine-950" /> : null}
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Button asChild variant="ghost" size="icon" className="relative" title="Wishlist">
            <Link href="/wishlist" aria-label="Wishlist">
              <Heart className="h-4 w-4" />
              {mounted && wishlistCount > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-white">
                  {wishlistCount}
                </span>
              ) : null}
            </Link>
          </Button>
          <Button asChild variant="ghost" size="icon" className="relative" title="Cart">
            <Link href="/cart" aria-label="Cart">
              <ShoppingBag className="h-4 w-4" />
              {mounted && cartCount > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-pine-900 px-1 text-[10px] font-bold text-gold-100 dark:bg-gold-300 dark:text-pine-950">
                  {cartCount}
                </span>
              ) : null}
            </Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Open menu"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      <div
        className={cn(
          "grid border-t border-border/70 transition-all lg:hidden",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
      >
        <nav className="overflow-hidden">
          <div className="container flex flex-col gap-1 py-3">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold hover:bg-muted"
                onClick={() => setOpen(false)}
              >
                {item.highlight ? <Sparkles className="h-4 w-4 text-gold-500" /> : null}
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </header>
  );
}

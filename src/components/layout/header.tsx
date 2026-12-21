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
  const isHome = pathname === "/";
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const cartCount = useCartStore((state) => state.items.reduce((total, item) => total + item.quantity, 0));
  const wishlistCount = useWishlistStore((state) => state.ids.length);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <header
      className={cn(
        "z-50 transition-colors",
        isHome
          ? "absolute inset-x-0 top-0 border-b border-[#E5E1D9]/90 bg-[#F5F3EE]/85 backdrop-blur-md dark:border-white/10 dark:bg-[#252622]/85"
          : "sticky top-0 border-b border-border bg-background/90 backdrop-blur-xl"
      )}
    >
      {!isHome ? (
        <div className="hidden bg-[#252622] py-1.5 text-center text-[11px] font-semibold tracking-wide text-[#F5F3EE] sm:block">
          wallMax Biratnagar · Live 3D Wallpapers &amp; Auto AI Wall Studio · Professional Pasting NPR 600/roll
        </div>
      ) : null}
      <div className="container flex h-16 items-center justify-between gap-1.5 px-2.5 sm:gap-4 sm:px-4">
        <Link href="/" className="flex min-w-0 items-center" aria-label={`${BUSINESS.name} home`}>
          <BrandLogo subtitle="Architectural Walls" />
        </Link>

        <nav className="hidden items-center gap-3 lg:flex xl:gap-4">
          {navItems
            .filter((item) => !(isHome && item.href === "/wallpapers"))
            .map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href.split("?")[0]);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold transition",
                    item.highlight
                      ? "border border-[#D8D3C9] bg-[#FFFFFF]/80 text-[#252622] shadow-sm hover:bg-[#D8D3C9]/60 dark:border-white/15 dark:bg-white/10 dark:text-[#F5F3EE] dark:hover:bg-white/15"
                      : active
                        ? "bg-muted text-foreground"
                        : "text-foreground/80 hover:bg-muted/60 hover:text-foreground"
                  )}
                >
                  {item.highlight ? <Sparkles className="h-3.5 w-3.5 text-[#A47755]" /> : null}
                  {item.label}
                </Link>
              );
            })}
        </nav>

        <div className="flex shrink-0 items-center gap-0 sm:gap-1.5">
          <Button
            asChild
            size="sm"
            className="hidden min-h-10 rounded-full px-4 text-xs font-bold tracking-wide lg:inline-flex"
          >
            <Link href="/wallpapers">Explore Wallpapers</Link>
          </Button>
          <ThemeToggle className="h-9 w-9 sm:h-10 sm:w-10" />
          <Button asChild variant="ghost" size="icon" className="relative h-9 w-9 sm:h-10 sm:w-10" title="Wishlist">
            <Link href="/wishlist" aria-label="Wishlist">
              <Heart className="h-4 w-4" />
              {mounted && wishlistCount > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#A47755] px-1 text-[10px] font-bold text-[#F5F3EE]">
                  {wishlistCount}
                </span>
              ) : null}
            </Link>
          </Button>
          <Button asChild variant="ghost" size="icon" className="relative h-9 w-9 sm:h-10 sm:w-10" title="Cart">
            <Link href="/cart" aria-label="Cart">
              <ShoppingBag className="h-4 w-4" />
              {mounted && cartCount > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#252622] px-1 text-[10px] font-bold text-[#F5F3EE] dark:bg-[#F5F3EE] dark:text-[#252622]">
                  {cartCount}
                </span>
              ) : null}
            </Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 sm:h-10 sm:w-10 lg:hidden"
            aria-label="Open menu"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      <div
        className={cn(
          "grid border-t border-border/70 bg-background/95 backdrop-blur-xl transition-all lg:hidden",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
      >
        <nav className="overflow-hidden">
          <div className="container flex flex-col gap-1 py-3">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex min-h-11 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-muted"
                onClick={() => setOpen(false)}
              >
                {item.highlight ? <Sparkles className="h-4 w-4 text-gold-500" /> : null}
                {item.label}
              </Link>
            ))}
            <Button asChild className="mt-2 min-h-11 w-full rounded-full">
              <Link href="/wallpapers" onClick={() => setOpen(false)}>
                Explore Wallpapers
              </Link>
            </Button>
          </div>
        </nav>
      </div>
    </header>
  );
}

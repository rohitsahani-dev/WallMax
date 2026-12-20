"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, Heart, Home, Layers, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";

import { useCartStore } from "@/hooks/use-cart-store";
import { useWishlistStore } from "@/hooks/use-wishlist-store";
import { cn } from "@/lib/utils";

export function MobileBottomNav() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const cartCount = useCartStore((state) => state.items.reduce((t, i) => t + i.quantity, 0));
  const wishlistCount = useWishlistStore((state) => state.ids.length);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (pathname.startsWith("/admin")) return null;

  const items = [
    { href: "/", label: "Home", icon: Home, active: pathname === "/" },
    {
      href: "/wallpapers",
      label: "Catalog",
      icon: Layers,
      active: pathname.startsWith("/wallpapers")
    },
    {
      href: "/ai-visualizer",
      label: "AI Room",
      icon: Camera,
      active: pathname.startsWith("/ai-visualizer"),
      primary: true
    },
    {
      href: "/wishlist",
      label: "Saved",
      icon: Heart,
      active: pathname.startsWith("/wishlist"),
      badge: mounted ? wishlistCount : 0
    },
    {
      href: "/cart",
      label: "Cart",
      icon: ShoppingBag,
      active: pathname.startsWith("/cart") || pathname.startsWith("/checkout"),
      badge: mounted ? cartCount : 0
    }
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <div className="grid h-16 grid-cols-5 items-center px-1">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "relative flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold transition",
              item.primary
                ? "text-gold-700 dark:text-gold-300"
                : item.active
                  ? "text-foreground"
                  : "text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "relative flex h-8 w-8 items-center justify-center rounded-full transition",
                item.primary
                  ? "bg-[#252622] text-[#F5F3EE] shadow-sm dark:bg-[#F5F3EE] dark:text-[#252622]"
                  : item.active
                    ? "bg-muted text-foreground"
                    : ""
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.badge && item.badge > 0 ? (
                <span className="absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground px-1 text-[9px] font-black text-background">
                  {item.badge}
                </span>
              ) : null}
            </span>
            <span>{item.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}

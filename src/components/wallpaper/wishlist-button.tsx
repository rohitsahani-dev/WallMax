"use client";

import { Heart } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { useWishlistStore } from "@/hooks/use-wishlist-store";
import { cn } from "@/lib/utils";

export function WishlistButton({ wallpaperId }: { wallpaperId: string }) {
  const [mounted, setMounted] = useState(false);
  const isSaved = useWishlistStore((state) => state.ids.includes(wallpaperId));
  const toggle = useWishlistStore((state) => state.toggle);

  useEffect(() => {
    setMounted(true);
  }, []);

  const active = mounted && isSaved;

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={active ? "Remove from wishlist" : "Save to wishlist"}
      title={active ? "Remove from wishlist" : "Save to wishlist"}
      onClick={() => toggle(wallpaperId)}
      className="bg-background/85 backdrop-blur"
    >
      <Heart className={cn("h-4 w-4", active && "fill-gold-500 text-gold-500")} />
    </Button>
  );
}

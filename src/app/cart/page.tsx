import type { Metadata } from "next";

import { CartPageClient } from "@/components/cart/cart-page-client";

export const metadata: Metadata = {
  title: "Cart",
  description: "Review wallpaper quantities, installation options, and live totals."
};

export default function CartPage() {
  return <CartPageClient />;
}


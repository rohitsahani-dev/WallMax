import type { Metadata } from "next";

import { CheckoutForm } from "@/components/cart/checkout-form";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Place a Cash on Delivery wallpaper order for Biratnagar."
};

export default function CheckoutPage() {
  return <CheckoutForm />;
}


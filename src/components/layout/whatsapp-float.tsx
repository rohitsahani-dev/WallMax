"use client";

import { MessageCircle } from "lucide-react";
import { usePathname } from "next/navigation";

import { BUSINESS } from "@/lib/constants";

export function WhatsAppFloat() {
  const pathname = usePathname();

  if (pathname.startsWith("/checkout") || pathname.startsWith("/admin")) {
    return null;
  }

  const message = encodeURIComponent("Hello wallMax, I want to inquire about wallpapers.");
  return (
    <a
      href={`https://wa.me/${BUSINESS.whatsapp}?text=${message}`}
      target="_blank"
      rel="noreferrer"
      className="fixed bottom-20 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-premium transition hover:scale-105 md:bottom-5 md:right-5 md:z-50"
      aria-label="Chat on WhatsApp"
      title="Chat on WhatsApp"
    >
      <MessageCircle className="h-5 w-5" />
    </a>
  );
}


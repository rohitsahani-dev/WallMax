import Link from "next/link";
import { Mail, MapPin, Phone, Sparkles } from "lucide-react";

import { BrandLogo } from "@/components/ui/brand-logo";
import { BUSINESS, WALLPAPER_CATEGORIES } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="border-t border-[#E5E1D9]/20 bg-[#252622] text-[#F5F3EE]">
      <div className="container grid gap-10 py-12 md:grid-cols-[1.2fr_0.8fr_0.8fr]">
        <div>
          <BrandLogo inverted subtitle="Architectural Wallpapers · Biratnagar" />
          <p className="mt-5 max-w-md text-sm leading-7 text-[#D8D3C9]/85">
            Premium 3D, marble, luxury, and natural texture wallpapers with live 3D inspection,
            AI room previewing, and expert installation across Biratnagar.
          </p>
          <Link
            href="/ai-visualizer"
            className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#A47755]/45 bg-[#2D2E29] px-4 py-2 text-xs font-bold text-[#F5F3EE] transition hover:border-[#A47755] hover:bg-[#363732]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#C4A48A]" />
            Try AI Room Studio
          </Link>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#C4A48A]">Collections</h3>
          <div className="mt-4 grid grid-cols-2 gap-2.5 text-sm text-[#D8D3C9]/80">
            {WALLPAPER_CATEGORIES.map((category) => (
              <Link
                key={category}
                href={`/wallpapers?category=${encodeURIComponent(category)}`}
                className="transition hover:text-[#F5F3EE]"
              >
                {category}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#C4A48A]">Showroom</h3>
          <div className="mt-4 space-y-3 text-sm text-[#D8D3C9]/80">
            <p className="flex gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#A47755]" />
              {BUSINESS.address}
            </p>
            <a className="flex gap-2 transition hover:text-[#F5F3EE]" href={`tel:${BUSINESS.phone}`}>
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#A47755]" />
              {BUSINESS.phone}
            </a>
            <a className="flex gap-2 transition hover:text-[#F5F3EE]" href={`mailto:${BUSINESS.email}`}>
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#A47755]" />
              {BUSINESS.email}
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 py-5">
        <div className="container flex flex-col justify-between gap-3 text-xs text-[#D8D3C9]/65 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {BUSINESS.name}. All rights reserved.</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <Link href="/ai-visualizer" className="hover:text-[#F5F3EE]">AI Studio</Link>
            <Link href="/wallpapers" className="hover:text-[#F5F3EE]">Catalog</Link>
            <Link href="/contact" className="hover:text-[#F5F3EE]">Contact</Link>
            <Link href="/privacy" className="hover:text-[#F5F3EE]">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-[#F5F3EE]">Terms &amp; Conditions</Link>
            <Link href="/admin/login" className="hover:text-[#F5F3EE]">Admin</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

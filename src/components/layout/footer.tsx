import Link from "next/link";
import { Mail, MapPin, Phone, Sparkles } from "lucide-react";

import { BrandLogo } from "@/components/ui/brand-logo";
import { BUSINESS, WALLPAPER_CATEGORIES } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="border-t border-pine-700/30 bg-pine-950 text-pine-50">
      <div className="container grid gap-10 py-12 md:grid-cols-[1.2fr_0.8fr_0.8fr]">
        <div>
          <BrandLogo inverted subtitle="Architectural Wallpapers · Biratnagar" />
          <p className="mt-5 max-w-md text-sm leading-7 text-pine-100/75">
            Premium 3D, marble, luxury, and natural texture wallpapers with live 3D inspection,
            AI room previewing, and expert installation across Biratnagar.
          </p>
          <Link
            href="/ai-visualizer"
            className="mt-5 inline-flex items-center gap-2 rounded-full border border-gold-300/40 bg-pine-900 px-4 py-2 text-xs font-bold text-gold-100 transition hover:bg-pine-700"
          >
            <Sparkles className="h-3.5 w-3.5 text-gold-300" />
            Try AI Room Studio
          </Link>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-[0.18em] text-gold-300">Collections</h3>
          <div className="mt-4 grid grid-cols-2 gap-2.5 text-sm text-pine-100/75">
            {WALLPAPER_CATEGORIES.map((category) => (
              <Link
                key={category}
                href={`/wallpapers?category=${encodeURIComponent(category)}`}
                className="transition hover:text-gold-100"
              >
                {category}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-[0.18em] text-gold-300">Showroom</h3>
          <div className="mt-4 space-y-3 text-sm text-pine-100/75">
            <p className="flex gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" />
              {BUSINESS.address}
            </p>
            <a className="flex gap-2 transition hover:text-gold-100" href={`tel:${BUSINESS.phone}`}>
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" />
              {BUSINESS.phone}
            </a>
            <a className="flex gap-2 transition hover:text-gold-100" href={`mailto:${BUSINESS.email}`}>
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" />
              {BUSINESS.email}
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 py-5">
        <div className="container flex flex-col justify-between gap-3 text-xs text-pine-100/60 sm:flex-row">
          <p>© {new Date().getFullYear()} {BUSINESS.name}. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/ai-visualizer" className="hover:text-gold-100">AI Studio</Link>
            <Link href="/wallpapers" className="hover:text-gold-100">Catalog</Link>
            <Link href="/admin/login" className="hover:text-gold-100">Admin</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

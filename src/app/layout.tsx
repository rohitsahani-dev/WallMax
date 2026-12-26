import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";

import "@fontsource/plus-jakarta-sans/latin-400.css";
import "@fontsource/plus-jakarta-sans/latin-500.css";
import "@fontsource/plus-jakarta-sans/latin-600.css";
import "@fontsource/plus-jakarta-sans/latin-700.css";
import "@fontsource/plus-jakarta-sans/latin-800.css";
import "@fontsource/playfair-display/latin-500.css";
import "@fontsource/playfair-display/latin-600.css";
import "@fontsource/playfair-display/latin-700.css";
import "@fontsource/playfair-display/latin-600-italic.css";
import "@fontsource/playfair-display/latin-700-italic.css";
import "@/app/globals.css";
import { AppProviders } from "@/components/providers/app-providers";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { WhatsAppFloat } from "@/components/layout/whatsapp-float";
import { LocalBusinessJsonLd } from "@/components/seo/local-business-json-ld";
import { BUSINESS } from "@/lib/constants";
import { absoluteUrl } from "@/lib/utils";

export const metadata: Metadata = {
  metadataBase: new URL(BUSINESS.siteUrl),
  title: {
    default: `${BUSINESS.name} | Wallpaper in Biratnagar`,
    template: `%s | ${BUSINESS.name}`
  },
  description:
    "Premium wallpaper sales and professional wallpaper installation service for homes and interiors in Biratnagar, Nepal.",
  keywords: [
    "Wallpaper in Biratnagar",
    "3D wallpaper in Nepal",
    "Luxury wallpaper in Biratnagar",
    "Bedroom wallpaper",
    "Living room wallpaper",
    "Wallpaper installation in Biratnagar",
    "wallMax Wallpapers"
  ],
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg"
  },
  openGraph: {
    title: `${BUSINESS.name} | Wallpaper in Biratnagar`,
    description:
      "Shop premium 3D, marble, luxury, and natural texture wallpapers with automatic AI room fitting and expert installation in Biratnagar, Nepal.",
    url: absoluteUrl("/"),
    siteName: BUSINESS.name,
    locale: "en_NP",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: `${BUSINESS.name} | Wallpaper in Biratnagar`,
    description:
      "Explore 3D and designer wallpapers in Biratnagar with live 3D studio & AI room visualization."
  },
  alternates: {
    canonical: absoluteUrl("/")
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F3EE" },
    { media: "(prefers-color-scheme: dark)", color: "#252622" }
  ]
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <AppProviders>
          <LocalBusinessJsonLd />
          <div className="relative flex min-h-screen flex-col pb-16 md:pb-0">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
          <MobileBottomNav />
          <WhatsAppFloat />
        </AppProviders>
        <Analytics />
      </body>
    </html>
  );
}


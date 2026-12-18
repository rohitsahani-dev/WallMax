import { BUSINESS } from "@/lib/constants";
import { absoluteUrl } from "@/lib/utils";
import type { WallpaperView } from "@/types/domain";

export function ProductJsonLd({ wallpaper }: { wallpaper: WallpaperView }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: wallpaper.name,
    image: wallpaper.images.map((image) => image.imageUrl),
    description: wallpaper.description,
    brand: {
      "@type": "Brand",
      name: BUSINESS.name
    },
    category: wallpaper.category,
    offers: {
      "@type": "Offer",
      priceCurrency: "NPR",
      price: wallpaper.price,
      availability: wallpaper.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: absoluteUrl(`/wallpapers/${wallpaper.slug}`),
      areaServed: "Biratnagar, Nepal"
    }
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

import { BUSINESS } from "@/lib/constants";
import { absoluteUrl } from "@/lib/utils";

export function LocalBusinessJsonLd() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HomeAndConstructionBusiness",
    name: BUSINESS.name,
    url: absoluteUrl("/"),
    telephone: BUSINESS.phone,
    email: BUSINESS.email,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Biratnagar",
      addressCountry: "NP"
    },
    areaServed: "Biratnagar, Nepal",
    priceRange: "NPR",
    sameAs: [BUSINESS.directionsUrl],
    makesOffer: [
      {
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: "Wallpaper installation in Biratnagar"
        }
      },
      {
        "@type": "Offer",
        itemOffered: {
          "@type": "Product",
          name: "Interior wallpaper"
        }
      }
    ]
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

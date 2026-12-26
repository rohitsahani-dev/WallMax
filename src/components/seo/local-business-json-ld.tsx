import { BUSINESS } from "@/lib/constants";
import { absoluteUrl } from "@/lib/utils";

export function LocalBusinessJsonLd() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: BUSINESS.name,
        url: absoluteUrl("/"),
        logo: absoluteUrl("/icon.svg"),
        email: BUSINESS.email,
        telephone: BUSINESS.phone
      },
      {
        "@type": "HomeAndConstructionBusiness",
        name: BUSINESS.name,
        url: absoluteUrl("/"),
        image: absoluteUrl("/images/rooms/living-room.jpg"),
        telephone: BUSINESS.phone,
        email: BUSINESS.email,
        address: {
          "@type": "PostalAddress",
          addressLocality: "Biratnagar",
          addressCountry: "NP"
        },
        areaServed: "Biratnagar, Nepal",
        priceRange: "NPR",
        openingHours: BUSINESS.hours,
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
              name: "Architectural interior wallpaper"
            }
          }
        ]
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

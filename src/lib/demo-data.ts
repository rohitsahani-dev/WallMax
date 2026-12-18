import type { WallpaperView } from "@/types/domain";

const now = new Date("2026-02-15T10:00:00.000Z").toISOString();

const previewLiving =
  "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85";
const previewLounge =
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85";
const previewMarble =
  "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=85";
const previewTv =
  "https://images.unsplash.com/photo-1600607688969-a5bfcd646154?auto=format&fit=crop&w=1200&q=85";
const previewBedroom =
  "https://images.unsplash.com/photo-1616046229478-9901c5536a45?auto=format&fit=crop&w=1200&q=85";
const previewMinimal =
  "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85";
const previewFloral =
  "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=85";
const previewKids =
  "https://images.unsplash.com/photo-1602872030490-4a484a7b3ba6?auto=format&fit=crop&w=1200&q=85";

function makeItem(item: {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  featured: boolean;
  views: number;
  mainImage: string;
  roomImages: Array<{ imageUrl: string; alt: string }>;
}): WallpaperView {
  const images = [
    { imageUrl: item.mainImage, alt: `${item.name} swatch texture`, type: "MAIN" as const },
    ...item.roomImages.map((r) => ({ ...r, type: "INTERIOR_PREVIEW" as const }))
  ];
  return {
    ...item,
    createdAt: now,
    images,
    galleryImages: [images[0]],
    interiorPreviewImages: images.slice(1)
  };
}

export const demoWallpapers: WallpaperView[] = [
  // 3D Collection (7 designs)
  makeItem({
    id: "wp-3d-geometric-prism",
    name: "Geometric 3D Prism Relief",
    slug: "geometric-3d-prism-relief",
    description:
      "Architectural 3D sculpted prism facet wallpaper in matte warm alabaster. Designed to catch natural daylight and warm evening sconce shadows for luxury TV walls, living rooms, and modern feature hallways.",
    price: 2800,
    stock: 38,
    category: "3D",
    featured: true,
    views: 312,
    mainImage: "/images/wallpapers/geometric-3d-prism.jpg",
    roomImages: [
      { imageUrl: previewLiving, alt: "3D architectural feature wall in modern living room" },
      { imageUrl: previewLounge, alt: "3D geometric wall behind lounge seating" }
    ]
  }),
  makeItem({
    id: "wp-3d-fluted-travertine",
    name: "3D Fluted Travertine Arch",
    slug: "3d-fluted-travertine-arch",
    description:
      "Warm sand-beige 3D fluted stone relief wallpaper with deep vertical grooves and subtle arch shadows. Ideal for upscale bedrooms, reception lounges, and contemporary Biratnagar homes.",
    price: 2950,
    stock: 29,
    category: "3D",
    featured: true,
    views: 268,
    mainImage: "/images/wallpapers/fluted-3d-travertine.jpg",
    roomImages: [{ imageUrl: previewMarble, alt: "Fluted accent wall in modern bedroom" }]
  }),
  makeItem({
    id: "wp-3d-charcoal-wave",
    name: "3D Charcoal Bronze Wave",
    slug: "3d-charcoal-bronze-wave",
    description:
      "Dramatic 3D sculpted charcoal wave ribs accented with brushed bronze highlights. Engineered for home theater rooms, executive offices, and luxury TV console backdrops.",
    price: 3100,
    stock: 22,
    category: "3D",
    featured: true,
    views: 245,
    mainImage: "/images/wallpapers/charcoal-3d-wave.jpg",
    roomImages: [{ imageUrl: previewTv, alt: "Dark 3D textured TV wall interior" }]
  }),
  makeItem({
    id: "wp-3d-hexagon-relief",
    name: "3D Slate & Gold Hexagon",
    slug: "3d-slate-gold-hexagon",
    description:
      "Sculpted slate-blue hexagonal relief cells framed with brushed metallic gold seams. Creates sharp 3D depth for gaming setups, modern lounges, and office feature walls.",
    price: 2900,
    stock: 30,
    category: "3D",
    featured: false,
    views: 198,
    mainImage: "/images/wallpapers/hexagon-3d-relief.png",
    roomImages: [{ imageUrl: previewTv, alt: "3D hexagon wall behind lounge" }]
  }),
  makeItem({
    id: "wp-3d-origami-diamond",
    name: "3D Origami Pearl Facet",
    slug: "3d-origami-pearl-facet",
    description:
      "Crisp folded gypsum-white 3D diamond relief pattern offering clean geometric shadows without darkening bright rooms.",
    price: 2700,
    stock: 44,
    category: "3D",
    featured: false,
    views: 174,
    mainImage: "/images/wallpapers/origami-3d-diamond.png",
    roomImages: [{ imageUrl: previewMinimal, alt: "3D origami diamond accent wall" }]
  }),
  makeItem({
    id: "wp-3d-ribbed-oak-brass",
    name: "3D Ribbed Oak & Brass",
    slug: "3d-ribbed-oak-brass",
    description:
      "Three-dimensional vertical fluted oak ribs inlaid with champagne brass pinstripes for high-end TV walls and dining spaces.",
    price: 3200,
    stock: 26,
    category: "3D",
    featured: false,
    views: 215,
    mainImage: "/images/wallpapers/ribbed-3d-oak-brass.png",
    roomImages: [{ imageUrl: previewLiving, alt: "3D ribbed oak and brass feature wall" }]
  }),
  makeItem({
    id: "wp-3d-isometric-cubes",
    name: "Isometric 3D Stone Cubes",
    slug: "isometric-3d-stone-cubes",
    description:
      "Precision architectural tumbling-block 3D illusion wallpaper in warm stone, sage-taupe, and deep slate tones. Creates instant spatial depth for hallways and study rooms.",
    price: 2650,
    stock: 34,
    category: "3D",
    featured: false,
    views: 156,
    mainImage: "/images/wallpapers/isometric-3d-cubes.png",
    roomImages: [{ imageUrl: previewLounge, alt: "Geometric 3D cube wall in lounge" }]
  }),

  // Luxury Collection (3 designs)
  makeItem({
    id: "demo-luxury-damask",
    name: "Aurelia Gold Damask",
    slug: "aurelia-gold-damask",
    description:
      "A premium metallic gold-accent damask wallpaper on woven silk-finish vinyl, crafted for grand living rooms, dining halls, and statement master bedrooms.",
    price: 2500,
    stock: 42,
    category: "Luxury",
    featured: true,
    views: 194,
    mainImage: "/images/wallpapers/aurelia-gold-damask.jpg",
    roomImages: [
      { imageUrl: previewLiving, alt: "Luxury living room interior preview" },
      { imageUrl: previewLounge, alt: "Elegant bedroom wallpaper preview" }
    ]
  }),
  makeItem({
    id: "wp-luxury-navy-artdeco",
    name: "Royal Navy Art Deco Fan",
    slug: "royal-navy-art-deco-fan",
    description:
      "Deep midnight navy velvet-touch backdrop overlaid with crisp metallic gold Art Deco scalloped fans for dramatic master bedrooms and boutique lounges.",
    price: 2950,
    stock: 25,
    category: "Luxury",
    featured: false,
    views: 162,
    mainImage: "/images/wallpapers/navy-gold-artdeco.png",
    roomImages: [{ imageUrl: previewBedroom, alt: "Royal navy gold art deco bedroom" }]
  }),
  makeItem({
    id: "wp-luxury-champagne-herringbone",
    name: "Champagne Silk Herringbone",
    slug: "champagne-silk-herringbone",
    description:
      "Refined champagne-gold herringbone textile weave with soft satin sheen, ideal for warm living halls and luxury headboard walls.",
    price: 2600,
    stock: 37,
    category: "Luxury",
    featured: false,
    views: 149,
    mainImage: "/images/wallpapers/champagne-herringbone.png",
    roomImages: [{ imageUrl: previewLiving, alt: "Champagne herringbone living room" }]
  }),

  // Marble Collection (3 designs)
  makeItem({
    id: "demo-marble-pearl",
    name: "Pearl Marble Vein",
    slug: "pearl-marble-vein",
    description:
      "Calacatta pearl white marble wallpaper with refined warm gray and subtle champagne gold veining for premium halls, office walls, and reception spaces.",
    price: 2200,
    stock: 35,
    category: "Marble",
    featured: true,
    views: 178,
    mainImage: "/images/wallpapers/pearl-marble-vein.jpg",
    roomImages: [{ imageUrl: previewMarble, alt: "Marble wallpaper living room preview" }]
  }),
  makeItem({
    id: "wp-marble-nero-gold",
    name: "Nero Marquina Gold Marble",
    slug: "nero-marquina-gold-marble",
    description:
      "Bold obsidian black marble finish laced with luminous gold and ivory veins. A showstopper behind wall-mounted TVs and reception desks.",
    price: 2750,
    stock: 28,
    category: "Marble",
    featured: false,
    views: 204,
    mainImage: "/images/wallpapers/nero-gold-marble.png",
    roomImages: [{ imageUrl: previewTv, alt: "Black and gold marble TV accent wall" }]
  }),
  makeItem({
    id: "wp-marble-emerald-jade",
    name: "Emerald Jade Onyx Marble",
    slug: "emerald-jade-onyx-marble",
    description:
      "Deep emerald and translucent jade onyx swirl marble with subtle gold mineral veining for boutique lounges and dining rooms.",
    price: 2850,
    stock: 19,
    category: "Marble",
    featured: false,
    views: 138,
    mainImage: "/images/wallpapers/emerald-jade-marble.png",
    roomImages: [{ imageUrl: previewMarble, alt: "Emerald onyx marble feature wall" }]
  }),

  // Modern Collection (3 designs)
  makeItem({
    id: "demo-modern-ash",
    name: "Modern Ash Linen",
    slug: "modern-ash-linen",
    description:
      "Woven Belgian ash-gray linen texture for calm modern interiors, bedrooms, work rooms, and minimalist contemporary homes.",
    price: 1800,
    stock: 58,
    category: "Modern",
    featured: true,
    views: 142,
    mainImage: "/images/wallpapers/modern-ash-linen.jpg",
    roomImages: [{ imageUrl: previewBedroom, alt: "Modern bedroom wallpaper preview" }]
  }),
  makeItem({
    id: "wp-modern-nordic-terrazzo",
    name: "Nordic Sage Terrazzo",
    slug: "nordic-sage-terrazzo",
    description:
      "Fresh Scandinavian plaster base speckled with sage, terracotta, warm sand, and charcoal stone chips for lively kitchens, cafes, and modern lounges.",
    price: 2050,
    stock: 33,
    category: "Modern",
    featured: false,
    views: 129,
    mainImage: "/images/wallpapers/nordic-terrazzo.png",
    roomImages: [{ imageUrl: previewMinimal, alt: "Nordic terrazzo modern living space" }]
  }),
  makeItem({
    id: "wp-modern-bauhaus-geo",
    name: "Midnight Bauhaus Arch",
    slug: "midnight-bauhaus-arch",
    description:
      "Mid-century geometric color-blocked arches in warm cream, terracotta, brushed ochre, and slate for creative studios and modern bedrooms.",
    price: 2150,
    stock: 27,
    category: "Modern",
    featured: false,
    views: 118,
    mainImage: "/images/wallpapers/bauhaus-modern-geo.png",
    roomImages: [{ imageUrl: previewLiving, alt: "Bauhaus geometric feature wall" }]
  }),

  // Minimal Collection (2 designs)
  makeItem({
    id: "wp-minimal-venetian-plaster",
    name: "Venetian Warm Plaster",
    slug: "venetian-warm-plaster",
    description:
      "Minimalist warm greige micro-cement plaster wallpaper with subtle organic trowel movement. Brings serene architectural warmth without heavy visual clutter.",
    price: 1950,
    stock: 46,
    category: "Minimal",
    featured: false,
    views: 121,
    mainImage: "/images/wallpapers/venetian-minimal-plaster.png",
    roomImages: [{ imageUrl: previewMinimal, alt: "Minimalist living space with warm plaster finish" }]
  }),
  makeItem({
    id: "wp-minimal-japandi-sand",
    name: "Japandi Sand Grasscloth",
    slug: "japandi-sand-grasscloth",
    description:
      "Organic oatmeal-sand woven grasscloth texture bringing peaceful Japandi warmth to bedrooms, study areas, and entire living rooms.",
    price: 2000,
    stock: 51,
    category: "Minimal",
    featured: false,
    views: 112,
    mainImage: "/images/wallpapers/japandi-sand-linen.png",
    roomImages: [{ imageUrl: previewBedroom, alt: "Japandi grasscloth minimal bedroom" }]
  }),

  // Floral Collection (2 designs)
  makeItem({
    id: "demo-floral-blush",
    name: "Blush Floral Garden",
    slug: "blush-floral-garden",
    description:
      "A graceful watercolor botanical floral wallpaper in blush peony and sage green on matte ivory paper for bedrooms, boutique interiors, and cozy reading corners.",
    price: 1900,
    stock: 27,
    category: "Floral",
    featured: false,
    views: 109,
    mainImage: "/images/wallpapers/blush-floral-garden.jpg",
    roomImages: [{ imageUrl: previewFloral, alt: "Floral bedroom preview" }]
  }),
  makeItem({
    id: "wp-floral-tropical-botanical",
    name: "Tropical Sage Botanical",
    slug: "tropical-sage-botanical",
    description:
      "Layered sage and olive botanical palm foliage on warm ivory linen texture, bringing fresh natural serenity to balconies, dining halls, and living walls.",
    price: 2100,
    stock: 32,
    category: "Floral",
    featured: false,
    views: 136,
    mainImage: "/images/wallpapers/tropical-botanical-leaf.png",
    roomImages: [{ imageUrl: previewFloral, alt: "Botanical sage leaf feature wall" }]
  }),

  // Wooden Texture Collection (2 designs)
  makeItem({
    id: "demo-wood-walnut",
    name: "Walnut Wooden Texture",
    slug: "walnut-wooden-texture",
    description:
      "Warm vertical walnut wood-slat wallpaper with realistic dark acoustic recess lines. Perfect for TV walls, office partitions, lounges, and refined dining areas.",
    price: 2100,
    stock: 31,
    category: "Wooden Texture",
    featured: false,
    views: 134,
    mainImage: "/images/wallpapers/walnut-wooden-texture.png",
    roomImages: [{ imageUrl: previewTv, alt: "Wood wallpaper TV wall preview" }]
  }),
  makeItem({
    id: "wp-wood-teak-chevron",
    name: "Smoked Teak Chevron",
    slug: "smoked-teak-chevron",
    description:
      "Rich herringbone chevron wood grain wallpaper in warm smoked teak tones for cozy home libraries, executive cabins, and statement dining walls.",
    price: 2250,
    stock: 29,
    category: "Wooden Texture",
    featured: false,
    views: 117,
    mainImage: "/images/wallpapers/teak-chevron-wood.png",
    roomImages: [{ imageUrl: previewTv, alt: "Smoked teak chevron wood accent wall" }]
  }),

  // Kids Collection (2 designs)
  makeItem({
    id: "demo-kids-sky",
    name: "Kids Sky Adventure",
    slug: "kids-sky-adventure",
    description:
      "A playful pastel sky-blue nursery and kids-room wallpaper with soft watercolor clouds, tiny golden stars, and whimsical hot air balloons.",
    price: 1700,
    stock: 24,
    category: "Kids",
    featured: false,
    views: 88,
    mainImage: "/images/wallpapers/kids-sky-adventure.jpg",
    roomImages: [{ imageUrl: previewKids, alt: "Kids room interior preview" }]
  }),
  makeItem({
    id: "wp-kids-pastel-rainbow",
    name: "Pastel Rainbow & Stars",
    slug: "pastel-rainbow-stars",
    description:
      "Gentle Scandi nursery wallpaper featuring soft blush, butter-gold, and mint rainbow arches with delicate golden starlight.",
    price: 1750,
    stock: 30,
    category: "Kids",
    featured: false,
    views: 94,
    mainImage: "/images/wallpapers/pastel-rainbow-kids.png",
    roomImages: [{ imageUrl: previewKids, alt: "Pastel rainbow nursery wall" }]
  })
];

export const BUSINESS = {
  name: process.env.NEXT_PUBLIC_BUSINESS_NAME ?? "wallMax",
  location: "Biratnagar, Nepal",
  address: process.env.NEXT_PUBLIC_BUSINESS_ADDRESS ?? "Biratnagar, Nepal",
  phone: process.env.NEXT_PUBLIC_BUSINESS_PHONE ?? "+977-9800000000",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "9779800000000",
  email: process.env.NEXT_PUBLIC_BUSINESS_EMAIL ?? "hello@wallmax.com",
  hours: "Sunday to Friday, 10:00 AM - 7:00 PM",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  mapEmbedUrl:
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL ??
    "https://www.openstreetmap.org/export/embed.html?bbox=87.245%2C26.425%2C87.315%2C26.485&layer=mapnik&marker=26.4525%2C87.2718",
  directionsUrl:
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_DIRECTIONS_URL ??
    "https://www.google.com/maps/dir/?api=1&destination=Biratnagar%2C%20Nepal"
} as const;

export const INSTALLATION_PRICE_PER_ROLL = 600;
export const STANDARD_ROLL_WIDTH_M = 0.53;
export const STANDARD_ROLL_LENGTH_M = 10;
export const STANDARD_ROLL_RAW_SQFT = 57;
export const STANDARD_ROLL_USABLE_SQFT = 50; // Accounts for pattern repeat & trimming wastage

export const WALLPAPER_CATEGORIES = [
  "Modern",
  "Luxury",
  "Minimal",
  "Floral",
  "3D",
  "Kids",
  "Marble",
  "Wooden Texture"
] as const;

export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED"
] as const;

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;


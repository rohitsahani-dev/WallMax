export type WallpaperImageType = "MAIN" | "GALLERY" | "INTERIOR_PREVIEW";

export type WallpaperImageView = {
  id?: string;
  imageUrl: string;
  alt?: string | null;
  type: WallpaperImageType;
};

export type WallpaperView = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  featured: boolean;
  isAvailable?: boolean;
  views: number;
  createdAt: string;
  images: WallpaperImageView[];
  mainImage: string;
  galleryImages: WallpaperImageView[];
  interiorPreviewImages: WallpaperImageView[];
};

export type PaginatedWallpapers = {
  items: WallpaperView[];
  total: number;
  totalPages: number;
  page: number;
};

export type CartWallpaper = Pick<
  WallpaperView,
  "id" | "name" | "slug" | "price" | "stock" | "category" | "mainImage"
>;


import { z } from "zod";

import { ORDER_STATUSES, WALLPAPER_CATEGORIES } from "@/lib/constants";
import { slugify } from "@/lib/utils";

const phoneRegex = /^(\+?977[- ]?)?(9[78]\d{8}|0\d{8,9})$/;

export const loginSchema = z.object({
  email: z.string().email().max(190).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(128)
});

export const contactSchema = z.object({
  name: z.string().min(2).max(80),
  phone: z.string().regex(phoneRegex, "Enter a valid Nepal phone number."),
  message: z.string().min(10).max(1000)
});

export const wallpaperImageInputSchema = z.object({
  imageUrl: z
    .string()
    .min(1)
    .refine(
      (value) => value.startsWith("/") || /^https?:\/\//i.test(value),
      "Enter a valid image URL or local path."
    ),
  alt: z.string().max(140).optional().or(z.literal("")),
  type: z.enum(["MAIN", "GALLERY", "INTERIOR_PREVIEW"])
});

export const wallpaperInputSchema = z.object({
  name: z.string().min(2).max(120),
  slug: z
    .string()
    .min(2)
    .max(140)
    .optional()
    .or(z.literal(""))
    .transform((value) => (value ? slugify(value) : value)),
  description: z.string().min(20).max(5000),
  price: z.coerce.number().int().positive().max(500000),
  stock: z.coerce.number().int().min(0).max(100000),
  category: z.enum(WALLPAPER_CATEGORIES),
  featured: z.coerce.boolean().default(false),
  isAvailable: z.coerce.boolean().default(true),
  images: z.array(wallpaperImageInputSchema).min(1, "Add at least one image.")
});

export const wallpaperOperationalPatchSchema = z
  .object({
    stock: z.coerce.number().int().min(0, "Stock cannot be negative.").max(100000).optional(),
    price: z.coerce.number().int().positive("Price must be greater than 0.").max(500000).optional(),
    featured: z.boolean().optional(),
    isAvailable: z.boolean().optional()
  })
  .refine(
    (data) =>
      data.stock !== undefined ||
      data.price !== undefined ||
      data.featured !== undefined ||
      data.isAvailable !== undefined,
    { message: "Provide at least one operational field to update." }
  );

export const contactMessageStatusSchema = z
  .object({
    isRead: z.boolean().optional(),
    isResolved: z.boolean().optional()
  })
  .refine((data) => data.isRead !== undefined || data.isResolved !== undefined, {
    message: "Provide isRead or isResolved."
  });

export const wallMeasurementSchema = z
  .object({
    widthFt: z.coerce.number().gt(0, "Wall width must be greater than 0.").max(120),
    heightFt: z.coerce.number().gt(0, "Wall height must be greater than 0.").max(60),
    deductionSqFt: z.coerce.number().min(0, "Deduction cannot be negative.").max(5000).default(0)
  })
  .refine((w) => w.deductionSqFt < w.widthFt * w.heightFt, {
    message: "Deduction must be smaller than the wall area."
  });

export const orderItemInputSchema = z.object({
  wallpaperId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(200),
  installationSelected: z.boolean().default(false),
  walls: z.array(wallMeasurementSchema).min(1).optional()
});

export const checkoutSchema = z.object({
  idempotencyKey: z
    .string()
    .trim()
    .min(16, "Invalid checkout idempotency key.")
    .max(128, "Invalid checkout idempotency key.")
    .regex(/^[A-Za-z0-9_-]+$/, "Invalid checkout idempotency key.")
    .optional(),
  customerName: z.string().min(2).max(90),
  phone: z.string().regex(phoneRegex, "Enter a valid Nepal phone number."),
  address: z.string().min(6).max(220),
  city: z.literal("Biratnagar", {
    errorMap: () => ({ message: "Orders are currently available only inside Biratnagar." })
  }),
  landmark: z.string().max(120).optional().or(z.literal("")),
  notes: z.string().max(700).optional().or(z.literal("")),
  items: z.array(orderItemInputSchema).min(1)
});

export const checkoutCustomerSchema = checkoutSchema.omit({ items: true });

export const orderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES)
});

export const wallpaperSearchSchema = z.object({
  q: z.string().max(100).optional(),
  category: z.string().max(80).optional(),
  sort: z.enum(["latest", "price-asc", "price-desc", "popular"]).default("latest"),
  page: z.coerce.number().int().min(1).default(1)
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type CheckoutCustomerInput = z.infer<typeof checkoutCustomerSchema>;
export type WallpaperInput = z.infer<typeof wallpaperInputSchema>;

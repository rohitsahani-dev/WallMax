import "server-only";

import fs from "node:fs/promises";
import path from "node:path";

import { demoWallpapers } from "@/lib/demo-data";
import { INSTALLATION_PRICE_PER_ROLL } from "@/lib/constants";
import { slugify } from "@/lib/utils";
import type { CheckoutInput, WallpaperInput } from "@/lib/validations";
import type { WallpaperImageView, WallpaperView } from "@/types/domain";

type LocalOrderStatus = "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export type LocalOrder = {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  city: string;
  landmark?: string | null;
  notes?: string | null;
  total: number;
  installationSelected: boolean;
  status: LocalOrderStatus;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    id: string;
    orderId: string;
    wallpaperId: string;
    quantity: number;
    price: number;
    installationSelected: boolean;
    installationCost: number;
    lineTotal: number;
    wallpaper: { name: string };
  }>;
};

type LocalContactMessage = {
  id: string;
  name: string;
  phone: string;
  message: string;
  createdAt: string;
};

type LocalStore = {
  wallpapers: WallpaperView[];
  orders: LocalOrder[];
  contactMessages: LocalContactMessage[];
};

const storeDir = path.join(process.cwd(), ".local-data");
const storeFile = path.join(storeDir, "store.json");

export function databaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

export function localStoreEnabled() {
  return !databaseConfigured() && !process.env.VERCEL;
}

function createId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

function initialStore(): LocalStore {
  return {
    wallpapers: demoWallpapers,
    orders: [],
    contactMessages: []
  };
}

async function readStore(): Promise<LocalStore> {
  await fs.mkdir(storeDir, { recursive: true });

  try {
    const raw = await fs.readFile(storeFile, "utf8");
    return JSON.parse(raw) as LocalStore;
  } catch {
    const store = initialStore();
    await writeStore(store);
    return store;
  }
}

async function writeStore(store: LocalStore) {
  await fs.mkdir(storeDir, { recursive: true });
  await fs.writeFile(storeFile, JSON.stringify(store, null, 2));
}

function buildWallpaper(input: WallpaperInput, id = createId("wallpaper"), views = 0): WallpaperView {
  const now = new Date().toISOString();
  const images: WallpaperImageView[] = input.images.map((image, index) => ({
    id: createId(`image_${index}`),
    imageUrl: image.imageUrl,
    alt: image.alt || input.name,
    type: image.type
  }));
  const mainImage =
    images.find((image) => image.type === "MAIN")?.imageUrl ?? images[0]?.imageUrl ?? "";

  return {
    id,
    name: input.name,
    slug: input.slug || slugify(input.name),
    description: input.description,
    price: input.price,
    stock: input.stock,
    category: input.category,
    featured: input.featured,
    views,
    createdAt: now,
    images,
    mainImage,
    galleryImages: images.filter((image) => image.type === "MAIN" || image.type === "GALLERY"),
    interiorPreviewImages: images.filter((image) => image.type === "INTERIOR_PREVIEW")
  };
}

function applyWallpaperFilters(
  wallpapers: WallpaperView[],
  {
    q,
    category,
    sort = "latest",
    page = 1,
    pageSize = 9
  }: {
    q?: string;
    category?: string;
    sort?: "latest" | "price-asc" | "price-desc" | "popular";
    page?: number;
    pageSize?: number;
  }
) {
  const filtered = wallpapers.filter((wallpaper) => {
    const queryMatch = q
      ? `${wallpaper.name} ${wallpaper.description}`.toLowerCase().includes(q.toLowerCase())
      : true;
    const categoryMatch = category && category !== "All" ? wallpaper.category === category : true;
    return queryMatch && categoryMatch;
  });

  const sorted = [...filtered];
  if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
  if (sort === "popular") sorted.sort((a, b) => b.views - a.views);
  if (sort === "latest") sorted.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const skip = (page - 1) * pageSize;
  return {
    items: sorted.slice(skip, skip + pageSize),
    total: filtered.length,
    totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
    page
  };
}

export async function getLocalFeaturedWallpapers() {
  const store = await readStore();
  return store.wallpapers.filter((wallpaper) => wallpaper.featured).slice(0, 6);
}

export async function getLocalWallpapers(args: Parameters<typeof applyWallpaperFilters>[1]) {
  const store = await readStore();
  return applyWallpaperFilters(store.wallpapers, args);
}

export async function getLocalWallpaperBySlug(slug: string) {
  const store = await readStore();
  const wallpaper = store.wallpapers.find((item) => item.slug === slug) ?? null;
  if (!wallpaper) return null;
  wallpaper.views += 1;
  await writeStore(store);
  return wallpaper;
}

export async function getLocalWallpaperById(id: string) {
  const store = await readStore();
  return store.wallpapers.find((item) => item.id === id) ?? null;
}

export async function getLocalAllWallpapers() {
  const store = await readStore();
  return [...store.wallpapers].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export async function getLocalRelatedWallpapers(wallpaper: WallpaperView) {
  const store = await readStore();
  return store.wallpapers
    .filter((item) => item.category === wallpaper.category && item.id !== wallpaper.id)
    .slice(0, 3);
}

export async function getLocalWallpaperSlugs() {
  const store = await readStore();
  return store.wallpapers.map((wallpaper) => wallpaper.slug);
}

export async function createLocalWallpaper(input: WallpaperInput) {
  const store = await readStore();
  const baseSlug = input.slug || slugify(input.name);
  let slug = baseSlug;
  let suffix = 1;
  while (store.wallpapers.some((wallpaper) => wallpaper.slug === slug)) {
    suffix += 1;
    slug = `${baseSlug}-${suffix}`;
  }

  const wallpaper = buildWallpaper({ ...input, slug });
  store.wallpapers.unshift(wallpaper);
  await writeStore(store);
  return wallpaper;
}

export async function updateLocalWallpaper(id: string, input: WallpaperInput) {
  const store = await readStore();
  const index = store.wallpapers.findIndex((wallpaper) => wallpaper.id === id);
  if (index === -1) throw new Error("Wallpaper not found.");

  const baseSlug = input.slug || slugify(input.name);
  let slug = baseSlug;
  let suffix = 1;
  while (store.wallpapers.some((wallpaper) => wallpaper.slug === slug && wallpaper.id !== id)) {
    suffix += 1;
    slug = `${baseSlug}-${suffix}`;
  }

  const updated = {
    ...buildWallpaper({ ...input, slug }, id, store.wallpapers[index].views),
    createdAt: store.wallpapers[index].createdAt
  };
  store.wallpapers[index] = updated;
  await writeStore(store);
  return updated;
}

export async function deleteLocalWallpaper(id: string) {
  const store = await readStore();
  store.wallpapers = store.wallpapers.filter((wallpaper) => wallpaper.id !== id);
  await writeStore(store);
}

export async function createLocalContactMessage(input: { name: string; phone: string; message: string }) {
  const store = await readStore();
  const message = {
    id: createId("contact"),
    ...input,
    createdAt: new Date().toISOString()
  };
  store.contactMessages.unshift(message);
  await writeStore(store);
  return message;
}

export async function getLocalContactMessages() {
  const store = await readStore();
  return store.contactMessages;
}

export async function deleteLocalContactMessage(id: string) {
  const store = await readStore();
  store.contactMessages = store.contactMessages.filter((item) => item.id !== id);
  await writeStore(store);
}

export async function createLocalOrder(input: CheckoutInput) {
  const store = await readStore();
  const now = new Date().toISOString();
  const id = createId("order");

  const items = input.items.map((item) => {
    const wallpaper = store.wallpapers.find((entry) => entry.id === item.wallpaperId);
    if (!wallpaper) throw new Error("One or more wallpapers are unavailable.");
    if (item.quantity > wallpaper.stock) {
      throw new Error(`${wallpaper.name} has only ${wallpaper.stock} rolls in stock.`);
    }

    const installationCost = item.installationSelected
      ? INSTALLATION_PRICE_PER_ROLL * item.quantity
      : 0;
    const lineTotal = wallpaper.price * item.quantity + installationCost;
    wallpaper.stock -= item.quantity;

    return {
      id: createId("item"),
      orderId: id,
      wallpaperId: wallpaper.id,
      quantity: item.quantity,
      price: wallpaper.price,
      installationSelected: item.installationSelected,
      installationCost,
      lineTotal,
      wallpaper: { name: wallpaper.name }
    };
  });

  const order: LocalOrder = {
    id,
    customerName: input.customerName,
    phone: input.phone,
    address: input.address,
    city: "Biratnagar",
    landmark: input.landmark || null,
    notes: input.notes || null,
    total: items.reduce((sum, item) => sum + item.lineTotal, 0),
    installationSelected: items.some((item) => item.installationSelected),
    status: "PENDING",
    createdAt: now,
    updatedAt: now,
    items
  };

  store.orders.unshift(order);
  await writeStore(store);
  return order;
}

export async function getLocalOrders() {
  const store = await readStore();
  return store.orders;
}

export async function getLocalOrderById(id: string) {
  const store = await readStore();
  return store.orders.find((item) => item.id === id) ?? null;
}

export async function updateLocalOrderStatus(id: string, status: LocalOrderStatus) {
  const store = await readStore();
  const order = store.orders.find((item) => item.id === id);
  if (!order) throw new Error("Order not found.");
  order.status = status;
  order.updatedAt = new Date().toISOString();
  await writeStore(store);
  return order;
}

export async function deleteLocalOrder(id: string) {
  const store = await readStore();
  store.orders = store.orders.filter((order) => order.id !== id);
  await writeStore(store);
}

export async function getLocalDashboardStats() {
  const store = await readStore();
  return {
    totalOrders: store.orders.length,
    revenue: store.orders.reduce((sum, order) => sum + order.total, 0),
    installationOrders: store.orders.filter((order) => order.installationSelected).length,
    wallpaperCount: store.wallpapers.length,
    inquiryCount: store.contactMessages.length,
    popular: [...store.wallpapers]
      .sort((a, b) => b.views - a.views)
      .slice(0, 5)
      .map((wallpaper) => ({ name: wallpaper.name, views: wallpaper.views }))
  };
}

export async function getLocalCustomers() {
  const store = await readStore();
  return Array.from(
    store.orders.reduce((map, order) => {
      const current = map.get(order.phone) ?? {
        name: order.customerName,
        phone: order.phone,
        address: order.address,
        total: 0,
        orders: 0,
        lastOrder: new Date(order.createdAt)
      };
      current.total += order.total;
      current.orders += 1;
      if (new Date(order.createdAt) > current.lastOrder) current.lastOrder = new Date(order.createdAt);
      map.set(order.phone, current);
      return map;
    }, new Map<string, { name: string; phone: string; address: string; total: number; orders: number; lastOrder: Date }>())
  ).map(([, customer]) => customer);
}

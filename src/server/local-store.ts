import "server-only";

import fsSync from "node:fs";
import path from "node:path";

import { demoWallpapers } from "@/lib/demo-data";
import { isDatabaseConfigured, isProductionBuildPhase, isProductionRuntime } from "@/lib/env";
import { isGenericStockUrl } from "@/lib/photography-audit";
import { calculateLineTotal, calculateMultiWallEstimate } from "@/lib/pricing";
import { extractCookieValue, generateReceiptToken, verifyReceiptToken } from "@/lib/receipt-security";
import { slugify } from "@/lib/utils";
import type { CheckoutInput, WallpaperInput } from "@/lib/validations";
import type { WallpaperImageView, WallpaperView } from "@/types/domain";

type LocalOrderStatus = "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export type LocalOrder = {
  id: string;
  userId?: string | null;
  receiptTokenHash?: string | null;
  idempotencyKey?: string | null;
  idempotencyRequestHash?: string | null;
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
  isRead: boolean;
  isResolved: boolean;
  createdAt: string;
};

type LocalStore = {
  wallpapers: WallpaperView[];
  orders: LocalOrder[];
  contactMessages: LocalContactMessage[];
};

const storeDir = path.join(process.cwd(), ".local-data");
const storeFile = path.join(storeDir, "store.json");

export class OrderTransitionError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "OrderTransitionError";
    this.statusCode = statusCode;
  }
}

let storeMutex: Promise<void> = Promise.resolve();

function withStoreLock<T>(operation: () => Promise<T>): Promise<T> {
  const run = storeMutex.then(operation, operation);
  storeMutex = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

export function databaseConfigured() {
  return isDatabaseConfigured();
}

export function localStoreEnabled() {
  // Production runtime and build phases must never silently read/write .local-data/store.json.
  if (isProductionRuntime() || isProductionBuildPhase() || process.env.VERCEL) {
    return false;
  }
  return !databaseConfigured();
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
  fsSync.mkdirSync(storeDir, { recursive: true });

  try {
    const raw = fsSync.readFileSync(storeFile, "utf8");
    const parsed = JSON.parse(raw) as LocalStore;
    let changed = false;
    parsed.wallpapers = parsed.wallpapers.map((wp) => {
      const cleanedImages = (wp.images ?? []).filter((img) => !isGenericStockUrl(img.imageUrl));
      const cleanedInterior = (wp.interiorPreviewImages ?? []).filter(
        (img) => !isGenericStockUrl(img.imageUrl)
      );
      if (
        cleanedImages.length !== (wp.images ?? []).length ||
        cleanedInterior.length !== (wp.interiorPreviewImages ?? []).length
      ) {
        changed = true;
        return {
          ...wp,
          isAvailable: wp.isAvailable ?? true,
          images: cleanedImages,
          galleryImages: cleanedImages.filter(
            (img) => img.type === "MAIN" || img.type === "GALLERY"
          ),
          interiorPreviewImages: cleanedInterior
        };
      }
      return {
        ...wp,
        isAvailable: wp.isAvailable ?? true
      };
    });
    parsed.contactMessages = (parsed.contactMessages ?? []).map((msg) => ({
      ...msg,
      isRead: msg.isRead ?? false,
      isResolved: msg.isResolved ?? false
    }));
    if (changed) {
      await writeStore(parsed);
    }
    return parsed;
  } catch {
    const store = initialStore();
    await writeStore(store);
    return store;
  }
}

async function writeStore(store: LocalStore) {
  fsSync.mkdirSync(storeDir, { recursive: true });
  fsSync.writeFileSync(storeFile, JSON.stringify(store, null, 2));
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
    isAvailable: input.isAvailable ?? true,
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
  return store.wallpapers
    .filter((wallpaper) => wallpaper.featured && wallpaper.isAvailable !== false)
    .sort((a, b) => b.views - a.views || Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 6);
}

export async function getLocalWallpapers(args: Parameters<typeof applyWallpaperFilters>[1]) {
  const store = await readStore();
  return applyWallpaperFilters(
    store.wallpapers.filter((wallpaper) => wallpaper.isAvailable !== false),
    args
  );
}

export async function getLocalWallpaperBySlug(slug: string) {
  const store = await readStore();
  const wallpaper = store.wallpapers.find(
    (item) => item.slug === slug && item.isAvailable !== false
  ) ?? null;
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
    .filter(
      (item) =>
        item.isAvailable !== false &&
        item.category === wallpaper.category &&
        item.id !== wallpaper.id
    )
    .slice(0, 3);
}

export async function getLocalWallpaperSlugs() {
  const store = await readStore();
  return store.wallpapers
    .filter((wallpaper) => wallpaper.isAvailable !== false)
    .map((wallpaper) => wallpaper.slug);
}

export async function createLocalWallpaper(input: WallpaperInput) {
  return withStoreLock(async () => {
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
  });
}

export async function updateLocalWallpaper(id: string, input: WallpaperInput) {
  return withStoreLock(async () => {
    const store = await readStore();
    const index = store.wallpapers.findIndex((wallpaper) => wallpaper.id === id);
    if (index === -1) throw new OrderTransitionError("Wallpaper not found.", 404);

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
  });
}

export async function patchLocalWallpaperOperations(
  id: string,
  patch: { stock?: number; price?: number; featured?: boolean; isAvailable?: boolean }
) {
  return withStoreLock(async () => {
    const store = await readStore();
    const target = store.wallpapers.find((wallpaper) => wallpaper.id === id);
    if (!target) throw new OrderTransitionError("Wallpaper not found.", 404);

    if (patch.stock !== undefined) target.stock = patch.stock;
    if (patch.price !== undefined) target.price = patch.price;
    if (patch.featured !== undefined) target.featured = patch.featured;
    if (patch.isAvailable !== undefined) target.isAvailable = patch.isAvailable;

    await writeStore(store);
    return target;
  });
}

export async function deleteLocalWallpaper(id: string) {
  return withStoreLock(async () => {
    const store = await readStore();
    const exists = store.wallpapers.some((wallpaper) => wallpaper.id === id);
    if (!exists) throw new OrderTransitionError("Wallpaper not found.", 404);

    const hasOrderRef = store.orders.some((order) =>
      order.items.some((item) => item.wallpaperId === id)
    );
    if (hasOrderRef) {
      throw new OrderTransitionError(
        "Cannot delete a wallpaper referenced by existing orders. Mark it unavailable instead.",
        409
      );
    }

    store.wallpapers = store.wallpapers.filter((wallpaper) => wallpaper.id !== id);
    await writeStore(store);
  });
}

export async function createLocalContactMessage(input: { name: string; phone: string; message: string }) {
  return withStoreLock(async () => {
    const store = await readStore();
    const message: LocalContactMessage = {
      id: createId("contact"),
      ...input,
      isRead: false,
      isResolved: false,
      createdAt: new Date().toISOString()
    };
    store.contactMessages.unshift(message);
    await writeStore(store);
    return message;
  });
}

export async function getLocalContactMessages() {
  const store = await readStore();
  return store.contactMessages;
}

export async function updateLocalContactMessageStatus(
  id: string,
  patch: { isRead?: boolean; isResolved?: boolean }
) {
  return withStoreLock(async () => {
    const store = await readStore();
    const target = store.contactMessages.find((item) => item.id === id);
    if (!target) throw new OrderTransitionError("Inquiry not found.", 404);

    if (patch.isRead !== undefined) target.isRead = patch.isRead;
    if (patch.isResolved !== undefined) {
      target.isResolved = patch.isResolved;
      if (patch.isResolved && patch.isRead === undefined) {
        target.isRead = true;
      }
    }

    await writeStore(store);
    return target;
  });
}

export async function deleteLocalContactMessage(id: string) {
  return withStoreLock(async () => {
    const store = await readStore();
    const exists = store.contactMessages.some((item) => item.id === id);
    if (!exists) throw new OrderTransitionError("Inquiry not found.", 404);
    store.contactMessages = store.contactMessages.filter((item) => item.id !== id);
    await writeStore(store);
  });
}

export type CreateLocalOrderResult = {
  order: LocalOrder;
  replayed: boolean;
  receiptToken: string | null;
};

export async function createLocalOrder(
  input: CheckoutInput & {
    userId?: string | null;
    receiptTokenHash?: string | null;
    receiptToken?: string | null;
    idempotencyRequestHash?: string | null;
    cookieHeader?: string | null;
  }
): Promise<CreateLocalOrderResult> {
  return withStoreLock(async () => {
    const store = await readStore();

    if (input.idempotencyKey) {
      const existing = store.orders.find((entry) => entry.idempotencyKey === input.idempotencyKey);
      if (existing) {
        if (existing.idempotencyRequestHash !== (input.idempotencyRequestHash ?? null)) {
          throw new OrderTransitionError(
            "Checkout idempotency key cannot be reused with different order details.",
            409
          );
        }

        const providedCookie = extractCookieValue(
          input.cookieHeader ?? null,
          `wallmax_receipt_${existing.id}`
        );
        const hasValidCookie = verifyReceiptToken(providedCookie, existing.receiptTokenHash);

        if (!existing.userId && !hasValidCookie) {
          const refreshed = generateReceiptToken();
          existing.receiptTokenHash = refreshed.tokenHash;
          existing.updatedAt = new Date().toISOString();
          await writeStore(store);
          return {
            order: existing,
            replayed: true,
            receiptToken: refreshed.token
          };
        }

        return {
          order: existing,
          replayed: true,
          receiptToken: null
        };
      }
    }

    const now = new Date().toISOString();
    const id = createId("order");

    const wallBreakdowns: string[] = [];
    const pendingDeductions = new Map<string, number>();

    const items = input.items.map((item) => {
      const wallpaper = store.wallpapers.find((entry) => entry.id === item.wallpaperId);
      if (!wallpaper) {
        throw new OrderTransitionError("One or more wallpapers are unavailable.", 400);
      }
      if (wallpaper.isAvailable === false) {
        throw new OrderTransitionError(`${wallpaper.name} is currently unavailable.`, 400);
      }

      let authoritativeQty = item.quantity;
      if (item.walls && item.walls.length > 0) {
        const estimate = calculateMultiWallEstimate({
          walls: item.walls,
          pricePerRoll: wallpaper.price,
          includeInstallation: item.installationSelected
        });
        if (!estimate.allValid) {
          throw new OrderTransitionError("Invalid wall dimensions supplied.", 400);
        }
        authoritativeQty = Math.max(item.quantity, estimate.rollsNeeded);
        const wallSummary = estimate.walls
          .map(
            (w) =>
              `${w.label}: ${w.widthFt}×${w.heightFt}ft` +
              (w.deductionSqFt > 0 ? ` (-${w.deductionSqFt}sq.ft)` : "")
          )
          .join(", ");
        wallBreakdowns.push(
          `${wallpaper.name} [${wallSummary} = ${estimate.netSqFt} sq.ft net, ${estimate.rollsNeeded} rolls]`
        );
      }

      const alreadyReserved = pendingDeductions.get(wallpaper.id) ?? 0;
      const availableStock = wallpaper.stock - alreadyReserved;
      if (authoritativeQty > availableStock) {
        throw new OrderTransitionError(
          `${wallpaper.name} has only ${Math.max(0, availableStock)} rolls in stock.`,
          409
        );
      }
      pendingDeductions.set(wallpaper.id, alreadyReserved + authoritativeQty);

      const linePricing = calculateLineTotal({
        price: wallpaper.price,
        quantity: authoritativeQty,
        installationSelected: item.installationSelected
      });

      return {
        id: createId("item"),
        orderId: id,
        wallpaperId: wallpaper.id,
        quantity: authoritativeQty,
        price: wallpaper.price,
        installationSelected: item.installationSelected,
        installationCost: linePricing.installationSubtotal,
        lineTotal: linePricing.grandTotal,
        wallpaper: { name: wallpaper.name }
      };
    });

    for (const [wallpaperId, deduction] of pendingDeductions.entries()) {
      const wallpaper = store.wallpapers.find((entry) => entry.id === wallpaperId);
      if (wallpaper) {
        wallpaper.stock -= deduction;
      }
    }

    const combinedNotes = [
      input.notes || undefined,
      wallBreakdowns.length ? `Wall Measurements: ${wallBreakdowns.join(" | ")}` : undefined
    ]
      .filter(Boolean)
      .join("\n\n");

    const order: LocalOrder = {
      id,
      userId: input.userId ?? null,
      receiptTokenHash: input.receiptTokenHash ?? null,
      idempotencyKey: input.idempotencyKey ?? null,
      idempotencyRequestHash: input.idempotencyRequestHash ?? null,
      customerName: input.customerName,
      phone: input.phone,
      address: input.address,
      city: "Biratnagar",
      landmark: input.landmark || null,
      notes: combinedNotes || null,
      total: items.reduce((sum, item) => sum + item.lineTotal, 0),
      installationSelected: items.some((item) => item.installationSelected),
      status: "PENDING",
      createdAt: now,
      updatedAt: now,
      items
    };

    store.orders.unshift(order);
    await writeStore(store);
    return {
      order,
      replayed: false,
      receiptToken: input.receiptToken ?? null
    };
  });
}

export async function getLocalOrders() {
  const store = await readStore();
  return store.orders;
}

export async function getLocalOrderById(id: string) {
  const store = await readStore();
  return store.orders.find((item) => item.id === id) ?? null;
}

const CANCELLABLE_STATUSES: ReadonlyArray<LocalOrderStatus> = ["PENDING", "CONFIRMED"];

const ALLOWED_TRANSITIONS: Record<LocalOrderStatus, ReadonlyArray<LocalOrderStatus>> = {
  PENDING: ["PENDING", "CONFIRMED", "CANCELLED"],
  CONFIRMED: ["CONFIRMED", "IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["IN_PROGRESS", "COMPLETED"],
  COMPLETED: ["COMPLETED"],
  CANCELLED: ["CANCELLED"]
};

export function validateOrderTransition(
  currentStatus: LocalOrderStatus,
  nextStatus: LocalOrderStatus
) {
  if (currentStatus === nextStatus) return;

  if (ALLOWED_TRANSITIONS[currentStatus].includes(nextStatus)) {
    return;
  }

  if (currentStatus === "IN_PROGRESS" && nextStatus === "CANCELLED") {
    throw new OrderTransitionError("In-progress orders cannot be cancelled.", 409);
  }
  if (currentStatus === "COMPLETED" && nextStatus === "CANCELLED") {
    throw new OrderTransitionError("Completed orders cannot be cancelled.", 409);
  }
  if (currentStatus === "CANCELLED") {
    throw new OrderTransitionError(
      "Cancelled orders cannot be reopened. Please create a new order.",
      409
    );
  }

  throw new OrderTransitionError(
    `Cannot transition an order from ${currentStatus} to ${nextStatus}.`,
    409
  );
}

export async function updateLocalOrderStatus(id: string, nextStatus: LocalOrderStatus) {
  return withStoreLock(async () => {
    const store = await readStore();
    const order = store.orders.find((item) => item.id === id);
    if (!order) throw new OrderTransitionError("Order not found.", 404);

    validateOrderTransition(order.status, nextStatus);

    if (order.status === nextStatus) {
      return order;
    }

    if (nextStatus === "CANCELLED" && CANCELLABLE_STATUSES.includes(order.status)) {
      for (const item of order.items) {
        const wallpaper = store.wallpapers.find((wp) => wp.id === item.wallpaperId);
        if (wallpaper) {
          wallpaper.stock += item.quantity;
        }
      }
    }

    order.status = nextStatus;
    order.updatedAt = new Date().toISOString();
    await writeStore(store);
    return order;
  });
}

export async function deleteLocalOrder(id: string) {
  return withStoreLock(async () => {
    const store = await readStore();
    const order = store.orders.find((item) => item.id === id);
    if (!order) throw new OrderTransitionError("Order not found.", 404);

    if (order.status === "IN_PROGRESS" || order.status === "COMPLETED") {
      throw new OrderTransitionError(
        "In-progress and completed orders cannot be deleted.",
        409
      );
    }

    if (CANCELLABLE_STATUSES.includes(order.status)) {
      for (const item of order.items) {
        const wallpaper = store.wallpapers.find((wp) => wp.id === item.wallpaperId);
        if (wallpaper) {
          wallpaper.stock += item.quantity;
        }
      }
    }

    store.orders = store.orders.filter((entry) => entry.id !== id);
    await writeStore(store);
  });
}

export async function getLocalDashboardStats() {
  const store = await readStore();
  const pendingOrders = store.orders.filter((o) => o.status === "PENDING").length;
  const confirmedOrders = store.orders.filter((o) => o.status === "CONFIRMED").length;
  const inProgressOrders = store.orders.filter((o) => o.status === "IN_PROGRESS").length;
  const completedOrders = store.orders.filter((o) => o.status === "COMPLETED").length;
  const cancelledOrders = store.orders.filter((o) => o.status === "CANCELLED").length;

  const collectedRevenue = store.orders
    .filter((o) => o.status === "COMPLETED")
    .reduce((sum, o) => sum + o.total, 0);
  const activeOrderValue = store.orders
    .filter((o) => o.status === "PENDING" || o.status === "CONFIRMED" || o.status === "IN_PROGRESS")
    .reduce((sum, o) => sum + o.total, 0);

  const lowStockList = store.wallpapers
    .filter((w) => w.stock > 0 && w.stock <= 5)
    .sort((a, b) => a.stock - b.stock)
    .map((w) => ({
      id: w.id,
      name: w.name,
      slug: w.slug,
      stock: w.stock,
      category: w.category,
      isAvailable: w.isAvailable ?? true
    }));

  const outOfStockList = store.wallpapers
    .filter((w) => w.stock === 0)
    .map((w) => ({
      id: w.id,
      name: w.name,
      slug: w.slug,
      stock: w.stock,
      category: w.category,
      isAvailable: w.isAvailable ?? true
    }));

  return {
    totalOrders: store.orders.length,
    pendingOrders,
    confirmedOrders,
    inProgressOrders,
    completedOrders,
    cancelledOrders,
    collectedRevenue,
    activeOrderValue,
    installationOrders: store.orders.filter(
      (order) => order.installationSelected && order.status !== "CANCELLED"
    ).length,
    wallpaperCount: store.wallpapers.length,
    availableWallpapers: store.wallpapers.filter((w) => w.isAvailable !== false).length,
    unavailableWallpapers: store.wallpapers.filter((w) => w.isAvailable === false).length,
    lowStockCount: lowStockList.length,
    outOfStockCount: outOfStockList.length,
    lowStockList,
    outOfStockList,
    inquiryCount: store.contactMessages.length,
    unreadInquiries: store.contactMessages.filter((m) => !m.isRead).length,
    unresolvedInquiries: store.contactMessages.filter((m) => !m.isResolved).length,
    popular: [...store.wallpapers]
      .sort((a, b) => b.views - a.views)
      .slice(0, 5)
      .map((wallpaper) => ({ name: wallpaper.name, views: wallpaper.views })),
    recentOrders: store.orders.slice(0, 5).map((o) => ({
      id: o.id,
      customerName: o.customerName,
      phone: o.phone,
      total: o.total,
      status: o.status,
      createdAt: o.createdAt
    })),
    recentInquiries: store.contactMessages.slice(0, 5)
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
      if (order.status !== "CANCELLED") {
        current.total += order.total;
      }
      current.orders += 1;
      if (new Date(order.createdAt) > current.lastOrder) current.lastOrder = new Date(order.createdAt);
      map.set(order.phone, current);
      return map;
    }, new Map<string, { name: string; phone: string; address: string; total: number; orders: number; lastOrder: Date }>())
  ).map(([, customer]) => customer);
}

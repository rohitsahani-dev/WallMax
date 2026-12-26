import { InventoryManager } from "@/components/admin/inventory-manager";
import { assertDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/server/authz";
import { getLocalAllWallpapers, localStoreEnabled } from "@/server/local-store";

export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  await requireAdminPage("/admin/inventory");

  const items = localStoreEnabled()
    ? (await getLocalAllWallpapers()).map((w) => ({
        id: w.id,
        name: w.name,
        slug: w.slug,
        category: w.category,
        price: w.price,
        stock: w.stock,
        isAvailable: w.isAvailable ?? true,
        mainImage: w.mainImage
      }))
    : (assertDatabaseConfigured(),
      (
        await prisma.wallpaper.findMany({
          include: { images: true },
          orderBy: [{ stock: "asc" }, { name: "asc" }]
        })
      ).map((w) => ({
        id: w.id,
        name: w.name,
        slug: w.slug,
        category: w.category,
        price: w.price,
        stock: w.stock,
        isAvailable: w.isAvailable,
        mainImage:
          w.images.find((img) => img.type === "MAIN")?.imageUrl ?? w.images[0]?.imageUrl ?? ""
      })));

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-black">Inventory management</h2>
        <p className="mt-2 text-muted-foreground">
          Monitor low-stock warnings, prevent out-of-stock surprises, adjust roll counts, and toggle product availability.
        </p>
      </div>
      <InventoryManager initialItems={items} />
    </div>
  );
}

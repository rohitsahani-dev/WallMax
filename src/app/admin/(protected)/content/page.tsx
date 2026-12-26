import { ContentManager } from "@/components/admin/content-manager";
import { assertDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/server/authz";
import { getLocalAllWallpapers, localStoreEnabled } from "@/server/local-store";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  await requireAdminPage("/admin/content");

  const wallpapers = localStoreEnabled()
    ? (await getLocalAllWallpapers()).map((w) => ({
        id: w.id,
        name: w.name,
        slug: w.slug,
        category: w.category,
        price: w.price,
        stock: w.stock,
        views: w.views,
        featured: w.featured,
        isAvailable: w.isAvailable ?? true,
        mainImage: w.mainImage
      }))
    : (assertDatabaseConfigured(),
      (
        await prisma.wallpaper.findMany({
          include: { images: true },
          orderBy: [{ views: "desc" }, { createdAt: "desc" }]
        })
      ).map((w) => ({
        id: w.id,
        name: w.name,
        slug: w.slug,
        category: w.category,
        price: w.price,
        stock: w.stock,
        views: w.views,
        featured: w.featured,
        isAvailable: w.isAvailable,
        mainImage:
          w.images.find((img) => img.type === "MAIN")?.imageUrl ?? w.images[0]?.imageUrl ?? ""
      })));

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-black">Storefront &amp; merchandising</h2>
        <p className="mt-2 text-muted-foreground">
          Control homepage featured wallpapers, public visibility, and review code-managed architectural sections.
        </p>
      </div>
      <ContentManager wallpapers={wallpapers} />
    </div>
  );
}

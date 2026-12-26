import { notFound } from "next/navigation";

import { WallpaperForm } from "@/components/admin/wallpaper-form";
import { assertDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/server/authz";
import { getLocalWallpaperById, localStoreEnabled } from "@/server/local-store";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditWallpaperPage({ params }: PageProps) {
  const { id } = await params;
  await requireAdminPage(`/admin/wallpapers/${id}/edit`);
  const wallpaper = localStoreEnabled()
    ? await getLocalWallpaperById(id)
    : (assertDatabaseConfigured(),
      await prisma.wallpaper.findUnique({
        where: { id },
        include: { images: true }
      }));

  if (!wallpaper) notFound();

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-black">Edit wallpaper</h2>
        <p className="mt-2 text-muted-foreground">Update product, pricing, stock, and preview images.</p>
      </div>
      <WallpaperForm
        initialWallpaper={{
          id: wallpaper.id,
          name: wallpaper.name,
          slug: wallpaper.slug,
          description: wallpaper.description,
          price: wallpaper.price,
          stock: wallpaper.stock,
          category: wallpaper.category,
          featured: wallpaper.featured,
          isAvailable: wallpaper.isAvailable ?? true,
          images: wallpaper.images.map((image) => ({
            id: image.id ?? image.imageUrl,
            imageUrl: image.imageUrl,
            alt: image.alt ?? null,
            type: image.type
          }))
        }}
      />
    </div>
  );
}

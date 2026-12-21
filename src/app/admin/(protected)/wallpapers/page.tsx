import Link from "next/link";
import { Camera } from "lucide-react";

import { AdminWallpapersList } from "@/components/admin/admin-wallpapers-list";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { assertDatabaseConfigured } from "@/lib/env";
import { auditWallpaperPhotography } from "@/lib/photography-audit";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/server/authz";
import { getLocalAllWallpapers, localStoreEnabled } from "@/server/local-store";

export const dynamic = "force-dynamic";

export default async function AdminWallpapersPage() {
  await requireAdminPage("/admin/wallpapers");
  const wallpapers = localStoreEnabled()
    ? await getLocalAllWallpapers()
    : (assertDatabaseConfigured(),
      await prisma.wallpaper.findMany({
        include: { images: true },
        orderBy: { createdAt: "desc" }
      }));

  const audited = wallpapers.map((wallpaper) => {
    const photoAudit = auditWallpaperPhotography(wallpaper);
    const mainImg = wallpaper.images.find((item) => item.type === "MAIN") ?? wallpaper.images[0];
    return {
      id: wallpaper.id,
      name: wallpaper.name,
      slug: wallpaper.slug,
      description: wallpaper.description,
      category: wallpaper.category,
      price: wallpaper.price,
      stock: wallpaper.stock,
      featured: wallpaper.featured,
      isAvailable: "isAvailable" in wallpaper && wallpaper.isAvailable !== undefined ? wallpaper.isAvailable : true,
      mainImageUrl: mainImg?.imageUrl ?? "",
      photographyRequired: photoAudit.photographyRequired,
      missingPhotos: photoAudit.missing
    };
  });

  const missingPhotoSkus = audited.filter((entry) => entry.photographyRequired);

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h2 className="text-2xl font-black">Wallpaper management</h2>
          <p className="mt-2 text-muted-foreground">
            Create, edit, upload genuine room/detail photography, and manage product availability and stock.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/admin/inventory">Adjust stock</Link>
          </Button>
          <Button asChild>
            <Link href="/admin/wallpapers/new">Create wallpaper</Link>
          </Button>
        </div>
      </div>

      {missingPhotoSkus.length > 0 ? (
        <Card className="mb-6 border-[#D8D3C9] bg-[#F5F3EE] p-4 dark:border-white/15 dark:bg-[#2E2F2A]">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <Camera className="mt-0.5 h-5 w-5 shrink-0 text-[#A47755] dark:text-[#C4A48A]" />
              <div>
                <p className="text-sm font-bold text-foreground">
                  Photography Required: {missingPhotoSkus.length} of {wallpapers.length} catalog SKUs
                </p>
                <p className="text-xs text-muted-foreground">
                  Swatches are intact, while genuine installed-room and macro detail photographs are pending upload for each flagged SKU below.
                </p>
              </div>
            </div>
          </div>
        </Card>
      ) : null}

      <AdminWallpapersList items={audited} />
    </div>
  );
}

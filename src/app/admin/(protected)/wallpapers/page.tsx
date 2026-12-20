import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, Camera, CheckCircle2, Edit } from "lucide-react";

import { DeleteWallpaperButton } from "@/components/admin/delete-wallpaper-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { assertDatabaseConfigured } from "@/lib/env";
import { formatNpr } from "@/lib/format";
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

  const audited = wallpapers.map((wallpaper) => ({
    wallpaper,
    photoAudit: auditWallpaperPhotography(wallpaper)
  }));
  const missingPhotoSkus = audited.filter((entry) => entry.photoAudit.photographyRequired);

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h2 className="text-2xl font-black">Wallpaper management</h2>
          <p className="mt-2 text-muted-foreground">
            Create, edit, upload genuine room/detail photography, and manage stock.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/wallpapers/new">Create wallpaper</Link>
        </Button>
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

      {audited.length ? (
        <div className="grid gap-4">
          {audited.map(({ wallpaper, photoAudit }) => {
            const image = wallpaper.images.find((item) => item.type === "MAIN") ?? wallpaper.images[0];
            return (
              <Card key={wallpaper.id} className="p-4">
                <div className="grid gap-4 md:grid-cols-[130px_1fr_auto] md:items-center">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-muted">
                    {image ? (
                      <Image src={image.imageUrl} alt={wallpaper.name} fill sizes="130px" className="object-cover" />
                    ) : null}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-black">{wallpaper.name}</h3>
                      {wallpaper.featured ? <Badge variant="gold">Featured</Badge> : null}
                      {photoAudit.photographyRequired ? (
                        <Badge variant="bronze" className="gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          Photography Required
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1 border-emerald-500/50 text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Gallery Complete
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {wallpaper.category} - {formatNpr(wallpaper.price)} - {wallpaper.stock} rolls
                    </p>
                    {photoAudit.photographyRequired ? (
                      <p className="mt-1 text-xs font-medium text-[#7E583B] dark:text-[#C4A48A]">
                        Missing: {photoAudit.missing.join(" · ")}
                      </p>
                    ) : null}
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{wallpaper.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 md:justify-end">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/admin/wallpapers/${wallpaper.id}/edit`}>
                        <Edit className="h-4 w-4" />
                        Edit
                      </Link>
                    </Button>
                    <DeleteWallpaperButton id={wallpaper.id} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="p-8 text-center text-muted-foreground">No wallpapers yet. Create the first product.</Card>
      )}
    </div>
  );
}

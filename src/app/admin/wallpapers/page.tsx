import Image from "next/image";
import Link from "next/link";
import { Edit } from "lucide-react";

import { DeleteWallpaperButton } from "@/components/admin/delete-wallpaper-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatNpr } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getLocalAllWallpapers, localStoreEnabled } from "@/server/local-store";

export const dynamic = "force-dynamic";

export default async function AdminWallpapersPage() {
  const wallpapers = localStoreEnabled()
    ? await getLocalAllWallpapers()
    : await prisma.wallpaper.findMany({
        include: { images: true },
        orderBy: { createdAt: "desc" }
      });

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h2 className="text-2xl font-black">Wallpaper management</h2>
          <p className="mt-2 text-muted-foreground">Create, edit, upload previews, and manage stock.</p>
        </div>
        <Button asChild variant="gold">
          <Link href="/admin/wallpapers/new">Create wallpaper</Link>
        </Button>
      </div>

      {wallpapers.length ? (
        <div className="grid gap-4">
          {wallpapers.map((wallpaper) => {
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
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {wallpaper.category} - {formatNpr(wallpaper.price)} - {wallpaper.stock} rolls
                    </p>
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

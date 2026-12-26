import { WallpaperForm } from "@/components/admin/wallpaper-form";
import { requireAdminPage } from "@/server/authz";

export const dynamic = "force-dynamic";

export default async function NewWallpaperPage() {
  await requireAdminPage("/admin/wallpapers/new");
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-black">Create wallpaper</h2>
        <p className="mt-2 text-muted-foreground">Add product details, gallery images, and room preview images.</p>
      </div>
      <WallpaperForm />
    </div>
  );
}


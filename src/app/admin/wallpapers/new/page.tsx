import { WallpaperForm } from "@/components/admin/wallpaper-form";

export default function NewWallpaperPage() {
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


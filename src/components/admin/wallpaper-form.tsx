"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UploadCloud, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { WALLPAPER_CATEGORIES } from "@/lib/constants";
import { slugify } from "@/lib/utils";
import { wallpaperInputSchema } from "@/lib/validations";
import type { WallpaperImageType } from "@/types/domain";

type WallpaperFormValues = z.input<typeof wallpaperInputSchema>;
type WallpaperSubmitValues = z.output<typeof wallpaperInputSchema>;

type InitialWallpaper = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  featured: boolean;
  isAvailable?: boolean;
  images: Array<{
    id: string;
    imageUrl: string;
    alt: string | null;
    type: WallpaperImageType;
  }>;
};

const typeLabels: Record<WallpaperImageType, string> = {
  MAIN: "Main image",
  GALLERY: "Gallery image",
  INTERIOR_PREVIEW: "Interior preview"
};

export function WallpaperForm({ initialWallpaper }: { initialWallpaper?: InitialWallpaper | null }) {
  const router = useRouter();
  const [images, setImages] = useState<WallpaperFormValues["images"]>(
    initialWallpaper?.images.map((image) => ({
      imageUrl: image.imageUrl,
      alt: image.alt ?? "",
      type: image.type
    })) ?? []
  );
  const [uploading, setUploading] = useState<WallpaperImageType | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm<WallpaperFormValues, unknown, WallpaperSubmitValues>({
    resolver: zodResolver(wallpaperInputSchema),
    defaultValues: {
      name: initialWallpaper?.name ?? "",
      slug: initialWallpaper?.slug ?? "",
      description: initialWallpaper?.description ?? "",
      price: initialWallpaper?.price ?? 0,
      stock: initialWallpaper?.stock ?? 0,
      category: (initialWallpaper?.category as WallpaperFormValues["category"]) ?? "Modern",
      featured: initialWallpaper?.featured ?? false,
      isAvailable: initialWallpaper?.isAvailable ?? true,
      images
    }
  });

  const featured = watch("featured");
  const isAvailable = watch("isAvailable");

  useEffect(() => {
    setValue("images", images);
  }, [images, setValue]);

  function addImage(type: WallpaperImageType, imageUrl: string) {
    if (!imageUrl.trim()) return;
    setImages((current) => [
      ...current,
      {
        imageUrl: imageUrl.trim(),
        alt: watch("name"),
        type
      }
    ]);
  }

  async function uploadImage(file: File, type: WallpaperImageType) {
    setUploading(type);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type);

    const response = await fetch("/api/upload/cloudinary", {
      method: "POST",
      body: formData
    });
    const data = await response.json();
    setUploading(null);

    if (!response.ok) {
      toast.error(data.error ?? "Upload failed.");
      return;
    }

    addImage(type, data.url);
    toast.success("Image uploaded.");
  }

  async function onSubmit(values: WallpaperSubmitValues) {
    const payload = {
      ...values,
      slug: values.slug || slugify(values.name),
      images
    };
    const parsed = wallpaperInputSchema.safeParse(payload);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid wallpaper.");
      return;
    }

    const response = await fetch(
      initialWallpaper ? `/api/wallpapers/${initialWallpaper.id}` : "/api/wallpapers",
      {
        method: initialWallpaper ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data)
      }
    );
    const data = await response.json();
    if (!response.ok) {
      toast.error(data.error ?? "Unable to save wallpaper.");
      return;
    }

    toast.success(initialWallpaper ? "Wallpaper updated." : "Wallpaper created.");
    router.push("/admin/wallpapers");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <Card className="p-5">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register("name")} onBlur={(event) => {
              if (!watch("slug")) setValue("slug", slugify(event.target.value));
            }} />
            {errors.name ? <p className="text-sm text-destructive">{errors.name.message}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="slug">Slug</Label>
            <Input id="slug" {...register("slug")} />
            {errors.slug ? <p className="text-sm text-destructive">{errors.slug.message}</p> : null}
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" {...register("description")} className="min-h-40" />
            {errors.description ? <p className="text-sm text-destructive">{errors.description.message}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="price">Price per roll (NPR)</Label>
            <Input id="price" type="number" min={1} {...register("price")} />
            {errors.price ? <p className="text-sm text-destructive">{errors.price.message}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="stock">Stock rolls</Label>
            <Input id="stock" type="number" min={0} {...register("stock")} />
            {errors.stock ? <p className="text-sm text-destructive">{errors.stock.message}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select id="category" {...register("category")}>
              {WALLPAPER_CATEGORIES.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </Select>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div>
              <Label htmlFor="featured">Featured</Label>
              <p className="mt-1 text-xs text-muted-foreground">Show on homepage</p>
            </div>
            <Switch id="featured" checked={featured} onCheckedChange={(checked) => setValue("featured", checked)} />
          </div>
          <div className="flex items-center justify-between rounded-lg border p-4 md:col-span-2">
            <div>
              <Label htmlFor="isAvailable">Available for sale</Label>
              <p className="mt-1 text-xs text-muted-foreground">
                When off, this wallpaper is hidden from public storefront and blocked from new checkout orders.
              </p>
            </div>
            <Switch
              id="isAvailable"
              checked={Boolean(isAvailable)}
              onCheckedChange={(checked) => setValue("isAvailable", checked)}
            />
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="text-xl font-black">Images</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Upload or paste URLs. Add one main image and any room previews.
        </p>
        <div className="mt-5 space-y-5">
          {(["MAIN", "GALLERY", "INTERIOR_PREVIEW"] as WallpaperImageType[]).map((type) => (
            <ImageInputGroup
              key={type}
              type={type}
              label={typeLabels[type]}
              uploading={uploading === type}
              onAdd={(url) => addImage(type, url)}
              onUpload={(file) => uploadImage(file, type)}
            />
          ))}
        </div>

        <div className="mt-6 space-y-2">
          {images.map((image, index) => (
            <div key={`${image.imageUrl}-${index}`} className="flex items-center justify-between gap-3 rounded-md border p-2 text-xs">
              <div className="min-w-0">
                <p className="font-bold">{image.type.replace("_", " ")}</p>
                <p className="truncate text-muted-foreground">{image.imageUrl}</p>
              </div>
              <Button type="button" variant="ghost" size="icon" aria-label="Remove image" onClick={() => setImages((current) => current.filter((_, itemIndex) => itemIndex !== index))}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
          {errors.images ? <p className="text-sm text-destructive">{errors.images.message}</p> : null}
        </div>

        <Button type="submit" className="mt-6 w-full" disabled={isSubmitting || Boolean(uploading)}>
          {isSubmitting ? "Saving..." : "Save wallpaper"}
        </Button>
      </Card>
    </form>
  );
}

function ImageInputGroup({
  type,
  label,
  uploading,
  onAdd,
  onUpload
}: {
  type: WallpaperImageType;
  label: string;
  uploading: boolean;
  onAdd: (url: string) => void;
  onUpload: (file: File) => void;
}) {
  const [url, setUrl] = useState("");

  return (
    <div className="rounded-lg border p-3">
      <Label>{label}</Label>
      <div className="mt-3 flex gap-2">
        <Input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://..." />
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            onAdd(url);
            setUrl("");
          }}
        >
          Add
        </Button>
      </div>
      <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed p-3 text-sm font-semibold transition hover:bg-muted">
        <UploadCloud className="h-4 w-4" />
        {uploading ? "Uploading..." : `Upload ${type.toLowerCase().replace("_", " ")}`}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="hidden"
          disabled={uploading}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onUpload(file);
            event.target.value = "";
          }}
        />
      </label>
    </div>
  );
}

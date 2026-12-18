"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export function DeleteWallpaperButton({ id }: { id: string }) {
  const router = useRouter();

  async function onDelete() {
    if (!confirm("Delete this wallpaper? Existing orders may prevent deletion.")) return;
    const response = await fetch(`/api/wallpapers/${id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) {
      toast.error(data.error ?? "Unable to delete wallpaper.");
      return;
    }
    toast.success("Wallpaper deleted.");
    router.refresh();
  }

  return (
    <Button type="button" variant="destructive" size="sm" onClick={onDelete}>
      <Trash2 className="h-4 w-4" />
      Delete
    </Button>
  );
}


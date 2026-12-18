"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container flex min-h-[70vh] flex-col items-center justify-center text-center">
      <AlertTriangle className="h-12 w-12 text-gold-500" />
      <h1 className="mt-5 text-3xl font-black">Something needs attention</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        The page could not load correctly. Please try again or return to the wallpaper collection.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button type="button" onClick={reset}>Try again</Button>
        <Button asChild variant="outline">
          <Link href="/wallpapers">Browse wallpapers</Link>
        </Button>
      </div>
    </div>
  );
}


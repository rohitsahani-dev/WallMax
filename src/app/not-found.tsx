import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container flex min-h-[70vh] flex-col items-center justify-center text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 text-3xl font-black md:text-5xl">Page not found</h1>
      <p className="mt-4 max-w-md text-muted-foreground">
        The page you are looking for is not available. The wallpaper collection is ready when you are.
      </p>
      <Button asChild className="mt-7">
        <Link href="/wallpapers">Browse wallpapers</Link>
      </Button>
    </div>
  );
}

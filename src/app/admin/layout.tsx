import Link from "next/link";
import type { Metadata } from "next";

import { SignOutButton } from "@/components/admin/sign-out-button";
import { Button } from "@/components/ui/button";
import { auth } from "@/auth";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: {
    index: false,
    follow: false
  }
};

const adminLinks = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/wallpapers", label: "Wallpapers" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/inquiries", label: "Inquiries" }
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (session?.user?.role !== "ADMIN") {
    return <>{children}</>;
  }

  return (
    <div className="bg-muted/30">
      <div className="container flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="eyebrow">Admin</p>
          <h1 className="mt-1 text-2xl font-black">wallMax dashboard</h1>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:items-center sm:overflow-visible sm:pb-0">
          {adminLinks.map((link) => (
            <Button key={link.href} asChild variant="outline" size="sm" className="shrink-0">
              <Link href={link.href}>{link.label}</Link>
            </Button>
          ))}
          <div className="shrink-0">
            <SignOutButton />
          </div>
        </div>
      </div>
      <div className="container pb-16">{children}</div>
    </div>
  );
}


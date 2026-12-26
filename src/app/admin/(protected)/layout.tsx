import Link from "next/link";

import { SignOutButton } from "@/components/admin/sign-out-button";
import { Button } from "@/components/ui/button";
import { requireAdminPage } from "@/server/authz";

const adminLinks = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/wallpapers", label: "Wallpapers" },
  { href: "/admin/inventory", label: "Inventory" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/inquiries", label: "Inquiries" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/content", label: "Storefront" }
];

export default async function AdminProtectedLayout({
  children
}: {
  children: React.ReactNode;
}) {
  await requireAdminPage("/admin");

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

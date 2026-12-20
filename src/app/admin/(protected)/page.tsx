import Link from "next/link";
import { BarChart3, Hammer, MessageSquare, Package, TrendingUp } from "lucide-react";

import { Card } from "@/components/ui/card";
import { DatabaseUnavailableError, assertDatabaseConfigured, isPrismaConnectionError } from "@/lib/env";
import { formatNpr } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/server/authz";
import { getLocalDashboardStats, localStoreEnabled } from "@/server/local-store";

export const dynamic = "force-dynamic";

async function getStats() {
  if (localStoreEnabled()) {
    return getLocalDashboardStats();
  }

  assertDatabaseConfigured();

  try {
    const [orders, installationOrders, wallpapers, inquiryCount, popular] = await Promise.all([
      prisma.order.findMany({ select: { total: true } }),
      prisma.order.count({ where: { installationSelected: true } }),
      prisma.wallpaper.count(),
      prisma.contactMessage.count(),
      prisma.wallpaper.findMany({
        select: { name: true, views: true },
        orderBy: { views: "desc" },
        take: 5
      })
    ]);

    return {
      totalOrders: orders.length,
      revenue: orders.reduce((sum, order) => sum + order.total, 0),
      installationOrders,
      wallpaperCount: wallpapers,
      inquiryCount,
      popular
    };
  } catch (error) {
    if (isPrismaConnectionError(error)) {
      throw new DatabaseUnavailableError("Unable to load admin metrics from PostgreSQL.");
    }
    throw error;
  }
}

export default async function AdminDashboardPage() {
  await requireAdminPage("/admin");
  const stats = await getStats();
  const cards = [
    { label: "Total orders", value: stats.totalOrders, icon: Package, href: "/admin/orders" },
    { label: "Revenue", value: formatNpr(stats.revenue), icon: TrendingUp, href: "/admin/orders" },
    { label: "Installation orders", value: stats.installationOrders, icon: Hammer, href: "/admin/orders" },
    { label: "Wallpapers", value: stats.wallpaperCount, icon: BarChart3, href: "/admin/wallpapers" },
    { label: "Inquiries", value: stats.inquiryCount, icon: MessageSquare, href: "/admin/inquiries" }
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <Link key={card.label} href={card.href}>
            <Card className="p-5 transition hover:border-gold-300 hover:shadow-sm">
              <card.icon className="h-6 w-6 text-gold-500" />
              <p className="mt-4 text-sm text-muted-foreground">{card.label}</p>
              <p className="mt-1 text-2xl font-black">{card.value}</p>
            </Card>
          </Link>
        ))}
      </div>

      <Card className="p-5">
        <h2 className="text-xl font-black">Most viewed wallpapers</h2>
        <div className="mt-5 space-y-3">
          {stats.popular.length ? (
            stats.popular.map((wallpaper) => (
              <div key={wallpaper.name} className="flex items-center justify-between rounded-md border p-3">
                <span className="font-semibold">{wallpaper.name}</span>
                <span className="text-sm text-muted-foreground">{wallpaper.views} views</span>
              </div>
            ))
          ) : (
            <p className="text-muted-foreground">No wallpaper views yet.</p>
          )}
        </div>
      </Card>
    </div>
  );
}

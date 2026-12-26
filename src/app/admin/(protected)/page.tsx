import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Hammer,
  Layers,
  MessageSquare,
  Package,
  TrendingUp,
  XCircle
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DatabaseUnavailableError, assertDatabaseConfigured, isPrismaConnectionError } from "@/lib/env";
import { formatDate, formatNpr } from "@/lib/format";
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
    const [orders, wallpapers, inquiries] = await Promise.all([
      prisma.order.findMany({
        select: {
          id: true,
          customerName: true,
          phone: true,
          total: true,
          status: true,
          installationSelected: true,
          createdAt: true
        },
        orderBy: { createdAt: "desc" }
      }),
      prisma.wallpaper.findMany({
        select: {
          id: true,
          name: true,
          slug: true,
          stock: true,
          category: true,
          isAvailable: true,
          views: true
        },
        orderBy: { views: "desc" }
      }),
      prisma.contactMessage.findMany({
        select: {
          id: true,
          name: true,
          phone: true,
          message: true,
          isRead: true,
          isResolved: true,
          createdAt: true
        },
        orderBy: { createdAt: "desc" }
      })
    ]);

    const pendingOrders = orders.filter((o) => o.status === "PENDING").length;
    const confirmedOrders = orders.filter((o) => o.status === "CONFIRMED").length;
    const inProgressOrders = orders.filter((o) => o.status === "IN_PROGRESS").length;
    const completedOrders = orders.filter((o) => o.status === "COMPLETED").length;
    const cancelledOrders = orders.filter((o) => o.status === "CANCELLED").length;

    const collectedRevenue = orders
      .filter((o) => o.status === "COMPLETED")
      .reduce((sum, o) => sum + o.total, 0);
    const activeOrderValue = orders
      .filter((o) => o.status === "PENDING" || o.status === "CONFIRMED" || o.status === "IN_PROGRESS")
      .reduce((sum, o) => sum + o.total, 0);

    const lowStockList = wallpapers
      .filter((w) => w.stock > 0 && w.stock <= 5)
      .sort((a, b) => a.stock - b.stock);
    const outOfStockList = wallpapers.filter((w) => w.stock === 0);

    return {
      totalOrders: orders.length,
      pendingOrders,
      confirmedOrders,
      inProgressOrders,
      completedOrders,
      cancelledOrders,
      collectedRevenue,
      activeOrderValue,
      installationOrders: orders.filter((o) => o.installationSelected && o.status !== "CANCELLED").length,
      wallpaperCount: wallpapers.length,
      availableWallpapers: wallpapers.filter((w) => w.isAvailable).length,
      unavailableWallpapers: wallpapers.filter((w) => !w.isAvailable).length,
      lowStockCount: lowStockList.length,
      outOfStockCount: outOfStockList.length,
      lowStockList,
      outOfStockList,
      inquiryCount: inquiries.length,
      unreadInquiries: inquiries.filter((m) => !m.isRead).length,
      unresolvedInquiries: inquiries.filter((m) => !m.isResolved).length,
      popular: wallpapers.slice(0, 5).map((w) => ({ name: w.name, views: w.views })),
      recentOrders: orders.slice(0, 5).map((o) => ({
        id: o.id,
        customerName: o.customerName,
        phone: o.phone,
        total: o.total,
        status: o.status,
        createdAt: o.createdAt.toISOString()
      })),
      recentInquiries: inquiries.slice(0, 5).map((m) => ({
        id: m.id,
        name: m.name,
        phone: m.phone,
        message: m.message,
        isRead: m.isRead,
        isResolved: m.isResolved,
        createdAt: m.createdAt.toISOString()
      }))
    };
  } catch (error) {
    if (isPrismaConnectionError(error)) {
      throw new DatabaseUnavailableError("Unable to load admin metrics from PostgreSQL.");
    }
    throw error;
  }
}

function statusBadgeVariant(status: string): "gold" | "outline" | "bronze" | "muted" {
  if (status === "COMPLETED") return "gold";
  if (status === "IN_PROGRESS" || status === "CONFIRMED") return "bronze";
  if (status === "CANCELLED") return "muted";
  return "outline";
}

export default async function AdminDashboardPage() {
  await requireAdminPage("/admin");
  const stats = await getStats();

  const kpiCards = [
    {
      label: "Collected Revenue",
      value: formatNpr(stats.collectedRevenue),
      note: `${stats.completedOrders} completed COD order${stats.completedOrders === 1 ? "" : "s"} only`,
      icon: TrendingUp,
      href: "/admin/orders?status=COMPLETED"
    },
    {
      label: "Active Order Value",
      value: formatNpr(stats.activeOrderValue),
      note: "Pending, confirmed & in-progress (excl. cancelled)",
      icon: Clock,
      href: "/admin/orders"
    },
    {
      label: "Total Orders",
      value: stats.totalOrders,
      note: `${stats.installationOrders} active with installation`,
      icon: Package,
      href: "/admin/orders"
    },
    {
      label: "Low / Out of Stock",
      value: `${stats.lowStockCount} / ${stats.outOfStockCount}`,
      note: `${stats.availableWallpapers} available of ${stats.wallpaperCount} SKUs`,
      icon: AlertTriangle,
      href: "/admin/inventory"
    },
    {
      label: "Open Inquiries",
      value: stats.unresolvedInquiries,
      note: `${stats.unreadInquiries} unread of ${stats.inquiryCount} total`,
      icon: MessageSquare,
      href: "/admin/inquiries"
    }
  ];

  const statusBreakdown = [
    { label: "Pending", count: stats.pendingOrders, status: "PENDING" },
    { label: "Confirmed", count: stats.confirmedOrders, status: "CONFIRMED" },
    { label: "In Progress", count: stats.inProgressOrders, status: "IN_PROGRESS" },
    { label: "Completed", count: stats.completedOrders, status: "COMPLETED" },
    { label: "Cancelled", count: stats.cancelledOrders, status: "CANCELLED" }
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpiCards.map((card) => (
          <Link key={card.label} href={card.href}>
            <Card className="h-full p-5 transition hover:border-[#A47755] hover:shadow-sm">
              <card.icon className="h-5 w-5 text-[#A47755]" />
              <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {card.label}
              </p>
              <p className="mt-1 text-2xl font-black tabular-nums">{card.value}</p>
              <p className="mt-1.5 text-xs text-muted-foreground">{card.note}</p>
            </Card>
          </Link>
        ))}
      </div>

      {/* Order status pipeline */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black">Order status breakdown</h2>
            <p className="text-xs text-muted-foreground">
              Cancelled orders are excluded from collected revenue and active order value.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/orders">Manage all orders</Link>
          </Button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {statusBreakdown.map((item) => (
            <Link
              key={item.status}
              href={`/admin/orders?status=${item.status}`}
              className="rounded-lg border bg-background p-3.5 transition hover:border-[#A47755]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">{item.label}</span>
                {item.status === "COMPLETED" ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                ) : item.status === "CANCELLED" ? (
                  <XCircle className="h-3.5 w-3.5 text-muted-foreground" />
                ) : item.status === "IN_PROGRESS" ? (
                  <Hammer className="h-3.5 w-3.5 text-[#A47755]" />
                ) : (
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                )}
              </div>
              <p className="mt-1.5 text-xl font-black tabular-nums">{item.count}</p>
            </Link>
          ))}
        </div>
      </Card>

      {/* Low stock & Out of stock alerts */}
      {stats.lowStockCount > 0 || stats.outOfStockCount > 0 ? (
        <Card className="border-[#D8D3C9] p-5 dark:border-white/15">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-[#A47755]" />
              <h2 className="text-lg font-black">Stock attention needed</h2>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/inventory">Open inventory</Link>
            </Button>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {stats.outOfStockList.map((item) => (
              <Link
                key={item.id}
                href={`/admin/wallpapers/${item.id}/edit`}
                className="flex items-center justify-between rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm"
              >
                <span className="truncate font-semibold">{item.name}</span>
                <Badge variant="muted" className="shrink-0">
                  Out of stock
                </Badge>
              </Link>
            ))}
            {stats.lowStockList.map((item) => (
              <Link
                key={item.id}
                href={`/admin/wallpapers/${item.id}/edit`}
                className="flex items-center justify-between rounded-md border border-[#A47755]/40 bg-[#F5F3EE] px-3 py-2 text-sm dark:bg-[#2E2F2A]"
              >
                <span className="truncate font-semibold">{item.name}</span>
                <Badge variant="bronze" className="shrink-0">
                  {item.stock} left
                </Badge>
              </Link>
            ))}
          </div>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent orders */}
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-black">Recent orders</h2>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/orders">View all</Link>
            </Button>
          </div>
          <div className="mt-4 space-y-2.5">
            {stats.recentOrders.length ? (
              stats.recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-bold">{order.customerName}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {order.id} · {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Badge variant={statusBadgeVariant(order.status)}>
                      {order.status.replace("_", " ")}
                    </Badge>
                    <span className="font-bold tabular-nums">{formatNpr(order.total)}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No orders placed yet.</p>
            )}
          </div>
        </Card>

        {/* Recent inquiries */}
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-black">Recent inquiries</h2>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/inquiries">View all</Link>
            </Button>
          </div>
          <div className="mt-4 space-y-2.5">
            {stats.recentInquiries.length ? (
              stats.recentInquiries.map((inquiry) => (
                <div key={inquiry.id} className="rounded-md border p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">{inquiry.name}</span>
                    <div className="flex items-center gap-1.5">
                      {!inquiry.isRead ? <Badge variant="bronze">Unread</Badge> : null}
                      <Badge variant={inquiry.isResolved ? "outline" : "gold"}>
                        {inquiry.isResolved ? "Resolved" : "Open"}
                      </Badge>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {inquiry.phone} · {formatDate(inquiry.createdAt)}
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-xs text-foreground">{inquiry.message}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No customer inquiries yet.</p>
            )}
          </div>
        </Card>
      </div>

      {/* Most viewed wallpapers */}
      <Card className="p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[#A47755]" />
            <h2 className="text-lg font-black">Most viewed wallpapers</h2>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/wallpapers">All products</Link>
          </Button>
        </div>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {stats.popular.length ? (
            stats.popular.map((wallpaper) => (
              <div key={wallpaper.name} className="rounded-md border p-3 text-sm">
                <p className="line-clamp-1 font-semibold">{wallpaper.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">{wallpaper.views} views</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No wallpaper views yet.</p>
          )}
        </div>
      </Card>
    </div>
  );
}

import { OrdersTable } from "@/components/admin/orders-table";
import { assertDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/server/authz";
import { getLocalOrders, localStoreEnabled } from "@/server/local-store";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  await requireAdminPage("/admin/orders");
  const orders = localStoreEnabled()
    ? await getLocalOrders()
    : (assertDatabaseConfigured(),
      await prisma.order.findMany({
        include: {
          items: {
            include: {
              wallpaper: {
                select: { name: true }
              }
            }
          }
        },
        orderBy: { createdAt: "desc" }
      }));

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-black">Order management</h2>
        <p className="mt-2 text-muted-foreground">Review COD orders and update installation workflow status.</p>
      </div>
      <OrdersTable
        orders={orders.map((order) => ({
          id: order.id,
          customerName: order.customerName,
          phone: order.phone,
          address: order.address,
          city: order.city,
          landmark: order.landmark ?? null,
          notes: order.notes ?? null,
          total: order.total,
          installationSelected: order.installationSelected,
          status: order.status,
          createdAt:
            typeof order.createdAt === "string" ? order.createdAt : order.createdAt.toISOString(),
          items: order.items.map((item) => ({
            id: item.id,
            quantity: item.quantity,
            price: item.price,
            installationSelected: item.installationSelected,
            wallpaper: { name: item.wallpaper.name }
          }))
        }))}
      />
    </div>
  );
}

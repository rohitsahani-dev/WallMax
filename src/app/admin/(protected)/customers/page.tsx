import { Card } from "@/components/ui/card";
import { assertDatabaseConfigured } from "@/lib/env";
import { formatDate, formatNpr } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/server/authz";
import { getLocalCustomers, localStoreEnabled } from "@/server/local-store";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  await requireAdminPage("/admin/customers");
  const localCustomers = localStoreEnabled() ? await getLocalCustomers() : null;
  const orders = localCustomers
    ? []
    : (assertDatabaseConfigured(),
      await prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          customerName: true,
          phone: true,
          address: true,
          total: true,
          status: true,
          createdAt: true
        }
      }));

  const customers =
    localCustomers ??
    Array.from(
      orders.reduce((map, order) => {
        const current = map.get(order.phone) ?? {
          name: order.customerName,
          phone: order.phone,
          address: order.address,
          total: 0,
          orders: 0,
          lastOrder: order.createdAt
        };
        if (order.status !== "CANCELLED") {
          current.total += order.total;
        }
        current.orders += 1;
        if (order.createdAt > current.lastOrder) current.lastOrder = order.createdAt;
        map.set(order.phone, current);
        return map;
      }, new Map<string, { name: string; phone: string; address: string; total: number; orders: number; lastOrder: Date }>())
    ).map(([, customer]) => customer);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-black">Customer management</h2>
        <p className="mt-2 text-muted-foreground">View customer contact details and order history summary.</p>
      </div>

      {customers.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {customers.map((customer) => (
            <Card key={customer.phone} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-black">{customer.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{customer.phone}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{customer.address}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Order value (excl. cancelled)</p>
                  <p className="font-black">{formatNpr(customer.total)}</p>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-md bg-muted p-3">
                  <p className="text-muted-foreground">Orders</p>
                  <p className="font-black">{customer.orders}</p>
                </div>
                <div className="rounded-md bg-muted p-3">
                  <p className="text-muted-foreground">Last order</p>
                  <p className="font-black">{formatDate(customer.lastOrder)}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-8 text-center text-muted-foreground">No customers yet.</Card>
      )}
    </div>
  );
}

"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { ORDER_STATUSES } from "@/lib/constants";
import { formatDate, formatNpr } from "@/lib/format";

type AdminOrder = {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  city: string;
  landmark?: string | null;
  notes?: string | null;
  total: number;
  installationSelected: boolean;
  status: string;
  createdAt: string;
  items: Array<{
    id: string;
    quantity: number;
    price: number;
    installationSelected: boolean;
    wallpaper: { name: string };
  }>;
};

export function OrdersTable({ orders }: { orders: AdminOrder[] }) {
  const router = useRouter();

  async function updateStatus(id: string, status: string) {
    const response = await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });
    const data = await response.json();
    if (!response.ok) {
      toast.error(data.error ?? "Unable to update order.");
      return;
    }
    toast.success("Order updated.");
    router.refresh();
  }

  async function deleteOrder(id: string) {
    if (!confirm("Delete this order?")) return;
    const response = await fetch(`/api/orders/${id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) {
      toast.error(data.error ?? "Unable to delete order.");
      return;
    }
    toast.success("Order deleted.");
    router.refresh();
  }

  if (!orders.length) {
    return <div className="rounded-lg border bg-muted/35 p-8 text-center text-muted-foreground">No orders yet.</div>;
  }

  return (
    <>
      {/* Mobile card list */}
      <div className="space-y-4 md:hidden">
        {orders.map((order) => (
          <div key={order.id} className="rounded-lg border bg-card p-4 text-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-black">{order.customerName}</p>
                <p className="text-muted-foreground">{order.phone}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {order.address}, {order.city}
                  {order.landmark
                    ? ` · ${order.landmark.toLowerCase().startsWith("near") ? order.landmark : `Near ${order.landmark}`}`
                    : ""}
                </p>
              </div>
              <p className="font-black">{formatNpr(order.total)}</p>
            </div>
            {order.notes ? (
              <p className="mt-2 rounded bg-muted/60 px-2.5 py-1.5 text-xs">Note: {order.notes}</p>
            ) : null}
            <div className="mt-3 space-y-1 border-t pt-2.5 text-xs">
              {order.items.map((item) => (
                <p key={item.id}>
                  {item.wallpaper.name} × {item.quantity}
                  {item.installationSelected ? " (+Install)" : ""}
                </p>
              ))}
              <p className="text-muted-foreground">{formatDate(order.createdAt)}</p>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <div className="flex-1">
                <Select defaultValue={order.status} onChange={(event) => updateStatus(order.id, event.target.value)}>
                  {ORDER_STATUSES.map((status) => (
                    <option key={status} value={status}>{status.replace("_", " ")}</option>
                  ))}
                </Select>
              </div>
              <Button type="button" variant="destructive" size="sm" onClick={() => deleteOrder(order.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-lg border md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-sm">
            <thead className="bg-muted text-left">
              <tr>
                <th className="p-3">Customer</th>
                <th className="p-3">Items</th>
                <th className="p-3">Total</th>
                <th className="p-3">Installation</th>
                <th className="p-3">Status</th>
                <th className="p-3">Date</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-t align-top">
                  <td className="p-3">
                    <p className="font-bold">{order.customerName}</p>
                    <p className="text-muted-foreground">{order.phone}</p>
                    <p className="mt-1 max-w-[240px] text-xs text-muted-foreground">
                      {order.address}, {order.city}
                      {order.landmark
                        ? ` · ${order.landmark.toLowerCase().startsWith("near") ? order.landmark : `Near ${order.landmark}`}`
                        : ""}
                    </p>
                    {order.notes ? (
                      <p className="mt-1 max-w-[240px] rounded bg-muted/60 px-2 py-1 text-[11px] text-foreground">
                        Note: {order.notes}
                      </p>
                    ) : null}
                  </td>
                  <td className="p-3">
                    <div className="space-y-1">
                      {order.items.map((item) => (
                        <p key={item.id}>
                          {item.wallpaper.name} × {item.quantity}
                          {item.installationSelected ? " (+Install)" : ""}
                        </p>
                      ))}
                    </div>
                  </td>
                  <td className="p-3 font-bold">{formatNpr(order.total)}</td>
                  <td className="p-3">{order.installationSelected ? "Yes" : "No"}</td>
                  <td className="p-3">
                    <Select defaultValue={order.status} onChange={(event) => updateStatus(order.id, event.target.value)}>
                      {ORDER_STATUSES.map((status) => (
                        <option key={status} value={status}>{status.replace("_", " ")}</option>
                      ))}
                    </Select>
                  </td>
                  <td className="p-3 text-muted-foreground">{formatDate(order.createdAt)}</td>
                  <td className="p-3 text-right">
                    <Button type="button" variant="destructive" size="sm" onClick={() => deleteOrder(order.id)}>
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

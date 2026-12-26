"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Ruler, Search, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ORDER_STATUSES } from "@/lib/constants";
import { formatDate, formatNpr } from "@/lib/format";

type OrderStatus = (typeof ORDER_STATUSES)[number];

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
    installationCost?: number;
    lineTotal?: number;
    wallpaper: { name: string };
  }>;
};

const PERMITTED_OPTIONS: Record<string, ReadonlyArray<OrderStatus>> = {
  PENDING: ["PENDING", "CONFIRMED", "CANCELLED"],
  CONFIRMED: ["CONFIRMED", "IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["IN_PROGRESS", "COMPLETED"],
  COMPLETED: ["COMPLETED"],
  CANCELLED: ["CANCELLED"]
};

function splitNotesAndWalls(notes: string | null | undefined) {
  if (!notes) return { customerNote: null as string | null, wallMeasurements: null as string | null };
  const marker = "Wall Measurements:";
  const idx = notes.indexOf(marker);
  if (idx === -1) return { customerNote: notes, wallMeasurements: null };
  const customerNote = notes.slice(0, idx).trim() || null;
  const wallMeasurements = notes.slice(idx + marker.length).trim() || null;
  return { customerNote, wallMeasurements };
}

function statusBadgeVariant(status: string): "gold" | "outline" | "bronze" | "muted" {
  if (status === "COMPLETED") return "gold";
  if (status === "IN_PROGRESS" || status === "CONFIRMED") return "bronze";
  if (status === "CANCELLED") return "muted";
  return "outline";
}

export function OrdersTable({
  orders,
  initialStatus = "ALL"
}: {
  orders: AdminOrder[];
  initialStatus?: "ALL" | OrderStatus;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | OrderStatus>(initialStatus);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "ALL" && order.status !== statusFilter) return false;
      if (!q) return true;
      const itemNames = order.items.map((i) => i.wallpaper.name).join(" ");
      return `${order.id} ${order.customerName} ${order.phone} ${order.address} ${itemNames}`
        .toLowerCase()
        .includes(q);
    });
  }, [orders, search, statusFilter]);

  async function updateStatus(order: AdminOrder, nextStatus: string) {
    if (nextStatus === order.status) return;
    if (
      nextStatus === "CANCELLED" &&
      !confirm(`Cancel order ${order.id} for ${order.customerName}? Stock will be restored once.`)
    ) {
      return;
    }

    setBusyId(order.id);
    const response = await fetch(`/api/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus })
    });
    const data = await response.json().catch(() => ({}));
    setBusyId(null);

    if (!response.ok) {
      toast.error(data.error ?? "Unable to update order.");
      return;
    }
    toast.success(`Order updated to ${nextStatus.replace("_", " ")}.`);
    router.refresh();
  }

  async function deleteOrder(order: AdminOrder) {
    const promptMsg =
      order.status === "PENDING" || order.status === "CONFIRMED"
        ? `Delete order ${order.id}? Dedicated roll stock will be restored first.`
        : `Delete cancelled order ${order.id}? Stock was already restored.`;
    if (!confirm(promptMsg)) return;

    setBusyId(order.id);
    const response = await fetch(`/api/orders/${order.id}`, { method: "DELETE" });
    const data = await response.json().catch(() => ({}));
    setBusyId(null);

    if (!response.ok) {
      toast.error(data.error ?? "Unable to delete order.");
      return;
    }
    toast.success("Order deleted.");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by order ID, customer name, phone, address, or wallpaper..."
              className="pl-9"
              aria-label="Search orders"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "ALL" | OrderStatus)}
            aria-label="Filter order status"
          >
            <option value="ALL">All statuses ({orders.length})</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.replace("_", " ")} ({orders.filter((o) => o.status === status).length})
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {!filtered.length ? (
        <Card className="p-8 text-center text-muted-foreground">
          {orders.length ? "No orders match the current search or status filter." : "No orders yet."}
        </Card>
      ) : (
        <>
          {/* Mobile & Tablet cards */}
          <div className="space-y-4 lg:hidden">
            {filtered.map((order) => {
              const { customerNote, wallMeasurements } = splitNotesAndWalls(order.notes);
              const allowed = PERMITTED_OPTIONS[order.status] ?? [order.status as OrderStatus];
              const deleteBlocked =
                order.status === "IN_PROGRESS" || order.status === "COMPLETED";

              return (
                <Card key={order.id} className="p-4 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-black">{order.customerName}</p>
                        <Badge variant={statusBadgeVariant(order.status)}>
                          {order.status.replace("_", " ")}
                        </Badge>
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">{order.id}</p>
                      <p className="mt-1 text-muted-foreground">{order.phone}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {order.address}, {order.city}
                        {order.landmark
                          ? ` · ${order.landmark.toLowerCase().startsWith("near") ? order.landmark : `Near ${order.landmark}`}`
                          : ""}
                      </p>
                    </div>
                    <p className="shrink-0 font-black tabular-nums">{formatNpr(order.total)}</p>
                  </div>

                  {customerNote ? (
                    <p className="mt-2 rounded bg-muted/60 px-2.5 py-1.5 text-xs">
                      Note: {customerNote}
                    </p>
                  ) : null}
                  {wallMeasurements ? (
                    <p className="mt-2 flex items-start gap-1.5 rounded border border-[#D8D3C9] bg-[#F5F3EE] px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-[#2E2F2A]">
                      <Ruler className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A47755]" />
                      <span>{wallMeasurements}</span>
                    </p>
                  ) : null}

                  <div className="mt-3 space-y-1 border-t pt-2.5 text-xs">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between gap-2">
                        <span>
                          {item.wallpaper.name} × {item.quantity} ({formatNpr(item.price)}/roll)
                          {item.installationSelected ? " + Install" : ""}
                        </span>
                        <span className="font-semibold tabular-nums">
                          {formatNpr(
                            item.lineTotal ??
                              item.price * item.quantity + (item.installationCost ?? 0)
                          )}
                        </span>
                      </div>
                    ))}
                    <p className="pt-1 text-muted-foreground">{formatDate(order.createdAt)}</p>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <div className="flex-1">
                      <Select
                        value={order.status}
                        disabled={busyId === order.id || allowed.length <= 1}
                        onChange={(event) => updateStatus(order, event.target.value)}
                      >
                        {allowed.map((status) => (
                          <option key={status} value={status}>
                            {status.replace("_", " ")}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={busyId === order.id || deleteBlocked}
                      title={
                        deleteBlocked
                          ? "In-progress and completed orders cannot be deleted."
                          : "Delete order"
                      }
                      onClick={() => deleteOrder(order)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-lg border bg-card lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-sm">
                <thead className="bg-muted text-left">
                  <tr>
                    <th className="p-3">Order &amp; Customer</th>
                    <th className="p-3">Items &amp; Walls</th>
                    <th className="p-3">Total</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Date</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((order) => {
                    const { customerNote, wallMeasurements } = splitNotesAndWalls(order.notes);
                    const allowed =
                      PERMITTED_OPTIONS[order.status] ?? [order.status as OrderStatus];
                    const deleteBlocked =
                      order.status === "IN_PROGRESS" || order.status === "COMPLETED";
                    const isExpanded = expandedId === order.id;

                    return (
                      <tr key={order.id} className="border-t align-top">
                        <td className="p-3">
                          <p className="font-mono text-[11px] text-muted-foreground">{order.id}</p>
                          <p className="font-bold">{order.customerName}</p>
                          <p className="text-muted-foreground">{order.phone}</p>
                          <p className="mt-1 max-w-[260px] text-xs text-muted-foreground">
                            {order.address}, {order.city}
                            {order.landmark
                              ? ` · ${order.landmark.toLowerCase().startsWith("near") ? order.landmark : `Near ${order.landmark}`}`
                              : ""}
                          </p>
                          {customerNote ? (
                            <p className="mt-1 max-w-[260px] rounded bg-muted/60 px-2 py-1 text-[11px] text-foreground">
                              Note: {customerNote}
                            </p>
                          ) : null}
                        </td>
                        <td className="p-3">
                          <div className="space-y-1">
                            {order.items.map((item) => (
                              <p key={item.id}>
                                {item.wallpaper.name} × {item.quantity}{" "}
                                <span className="text-xs text-muted-foreground">
                                  ({formatNpr(item.price)})
                                </span>
                                {item.installationSelected ? " · +Install" : ""}
                              </p>
                            ))}
                          </div>
                          {wallMeasurements ? (
                            <div className="mt-2">
                              <button
                                type="button"
                                onClick={() => setExpandedId(isExpanded ? null : order.id)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#7E583B] hover:underline dark:text-[#C4A48A]"
                              >
                                <Ruler className="h-3.5 w-3.5" />
                                Wall measurements
                                {isExpanded ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                              </button>
                              {isExpanded ? (
                                <p className="mt-1.5 max-w-[300px] rounded border border-[#D8D3C9] bg-[#F5F3EE] p-2 text-xs dark:border-white/15 dark:bg-[#2E2F2A]">
                                  {wallMeasurements}
                                </p>
                              ) : null}
                            </div>
                          ) : null}
                        </td>
                        <td className="p-3 font-bold tabular-nums">
                          {formatNpr(order.total)}
                          <p className="text-[11px] font-normal text-muted-foreground">
                            {order.installationSelected ? "Includes installation" : "Product only"}
                          </p>
                        </td>
                        <td className="p-3">
                          <Select
                            value={order.status}
                            disabled={busyId === order.id || allowed.length <= 1}
                            onChange={(event) => updateStatus(order, event.target.value)}
                          >
                            {allowed.map((status) => (
                              <option key={status} value={status}>
                                {status.replace("_", " ")}
                              </option>
                            ))}
                          </Select>
                        </td>
                        <td className="p-3 text-muted-foreground">{formatDate(order.createdAt)}</td>
                        <td className="p-3 text-right">
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={busyId === order.id || deleteBlocked}
                            title={
                              deleteBlocked
                                ? "In-progress and completed orders cannot be deleted."
                                : "Delete order"
                            }
                            onClick={() => deleteOrder(order)}
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

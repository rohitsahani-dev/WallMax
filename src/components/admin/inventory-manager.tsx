"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Minus, Plus, Search } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { WALLPAPER_CATEGORIES } from "@/lib/constants";
import { formatNpr } from "@/lib/format";

type InventoryItem = {
  id: string;
  name: string;
  slug: string;
  category: string;
  price: number;
  stock: number;
  isAvailable: boolean;
  mainImage: string;
};

type StockFilter = "ALL" | "LOW" | "OUT" | "UNAVAILABLE";

export function InventoryManager({ initialItems }: { initialItems: InventoryItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [draftStock, setDraftStock] = useState<Record<string, string>>(
    Object.fromEntries(initialItems.map((i) => [i.id, String(i.stock)]))
  );
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [filter, setFilter] = useState<StockFilter>("ALL");
  const [savingId, setSavingId] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      all: items.length,
      low: items.filter((i) => i.stock > 0 && i.stock <= 5).length,
      out: items.filter((i) => i.stock === 0).length,
      unavailable: items.filter((i) => !i.isAvailable).length
    }),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (q && !`${item.name} ${item.slug} ${item.category}`.toLowerCase().includes(q)) {
        return false;
      }
      if (category !== "All" && item.category !== category) return false;
      if (filter === "LOW") return item.stock > 0 && item.stock <= 5;
      if (filter === "OUT") return item.stock === 0;
      if (filter === "UNAVAILABLE") return !item.isAvailable;
      return true;
    });
  }, [items, search, category, filter]);

  async function saveStock(id: string, nextStock: number) {
    if (!Number.isInteger(nextStock) || nextStock < 0) {
      toast.error("Stock must be a non-negative whole number.");
      return;
    }

    setSavingId(`${id}:stock`);
    const response = await fetch(`/api/wallpapers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stock: nextStock })
    });
    const data = await response.json().catch(() => ({}));
    setSavingId(null);

    if (!response.ok) {
      toast.error(data.error ?? "Unable to update stock.");
      return;
    }

    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, stock: nextStock } : item)));
    setDraftStock((prev) => ({ ...prev, [id]: String(nextStock) }));
    toast.success("Stock updated.");
    router.refresh();
  }

  async function toggleAvailability(id: string, isAvailable: boolean) {
    setSavingId(`${id}:avail`);
    const response = await fetch(`/api/wallpapers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable })
    });
    const data = await response.json().catch(() => ({}));
    setSavingId(null);

    if (!response.ok) {
      toast.error(data.error ?? "Unable to update availability.");
      return;
    }

    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, isAvailable } : item)));
    toast.success(isAvailable ? "Product marked available." : "Product marked unavailable.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Status filter KPI pills */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setFilter("ALL")}
          className={`rounded-lg border p-3.5 text-left transition ${
            filter === "ALL" ? "border-[#252622] bg-[#252622] text-[#F5F3EE] dark:border-[#F5F3EE] dark:bg-[#F5F3EE] dark:text-[#252622]" : "bg-card hover:border-[#A47755]"
          }`}
        >
          <p className="text-xs font-semibold opacity-80">Total SKUs</p>
          <p className="mt-1 text-2xl font-black tabular-nums">{counts.all}</p>
        </button>
        <button
          type="button"
          onClick={() => setFilter("LOW")}
          className={`rounded-lg border p-3.5 text-left transition ${
            filter === "LOW" ? "border-[#A47755] bg-[#A47755] text-white" : "bg-card hover:border-[#A47755]"
          }`}
        >
          <p className="text-xs font-semibold opacity-80">Low Stock (1–5)</p>
          <p className="mt-1 text-2xl font-black tabular-nums">{counts.low}</p>
        </button>
        <button
          type="button"
          onClick={() => setFilter("OUT")}
          className={`rounded-lg border p-3.5 text-left transition ${
            filter === "OUT" ? "border-destructive bg-destructive text-white" : "bg-card hover:border-destructive/60"
          }`}
        >
          <p className="text-xs font-semibold opacity-80">Out of Stock (0)</p>
          <p className="mt-1 text-2xl font-black tabular-nums">{counts.out}</p>
        </button>
        <button
          type="button"
          onClick={() => setFilter("UNAVAILABLE")}
          className={`rounded-lg border p-3.5 text-left transition ${
            filter === "UNAVAILABLE" ? "border-[#252622] bg-[#252622] text-[#F5F3EE]" : "bg-card hover:border-[#A47755]"
          }`}
        >
          <p className="text-xs font-semibold opacity-80">Hidden / Unavailable</p>
          <p className="mt-1 text-2xl font-black tabular-nums">{counts.unavailable}</p>
        </button>
      </div>

      {/* Filter toolbar */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_200px_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKU by name or slug..."
              className="pl-9"
              aria-label="Search inventory"
            />
          </div>
          <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter category">
            <option value="All">All categories</option>
            {WALLPAPER_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSearch("");
              setCategory("All");
              setFilter("ALL");
            }}
          >
            Reset filters
          </Button>
        </div>
      </Card>

      {/* Inventory list */}
      {filtered.length ? (
        <div className="space-y-3">
          {filtered.map((item) => {
            const draftVal = Number(draftStock[item.id] ?? item.stock);
            const dirty = draftVal !== item.stock;
            const isSavingStock = savingId === `${item.id}:stock`;

            return (
              <Card key={item.id} className="p-4">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-muted">
                      {item.mainImage ? (
                        <Image src={item.mainImage} alt={item.name} fill sizes="56px" className="object-cover" />
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/admin/wallpapers/${item.id}/edit`} className="font-bold hover:underline">
                          {item.name}
                        </Link>
                        {item.stock === 0 ? (
                          <Badge variant="muted" className="border-destructive/40 text-destructive">
                            Out of stock
                          </Badge>
                        ) : item.stock <= 5 ? (
                          <Badge variant="bronze" className="gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Low stock ({item.stock})
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="gap-1 border-emerald-500/40 text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            In stock
                          </Badge>
                        )}
                        {!item.isAvailable ? <Badge variant="muted">Unavailable</Badge> : null}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {item.category} · {formatNpr(item.price)} / roll · slug: {item.slug}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-9 w-9"
                        aria-label={`Decrease stock for ${item.name}`}
                        disabled={item.stock <= 0 || isSavingStock}
                        onClick={() => saveStock(item.id, Math.max(0, item.stock - 1))}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </Button>
                      <Input
                        type="number"
                        min={0}
                        step={1}
                        value={draftStock[item.id] ?? String(item.stock)}
                        onChange={(e) =>
                          setDraftStock((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        className="h-9 w-20 text-center tabular-nums"
                        aria-label={`Stock rolls for ${item.name}`}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-9 w-9"
                        aria-label={`Increase stock for ${item.name}`}
                        disabled={isSavingStock}
                        onClick={() => saveStock(item.id, item.stock + 1)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="h-9"
                        disabled={!dirty || isSavingStock}
                        onClick={() => saveStock(item.id, Number.parseInt(draftStock[item.id] ?? "", 10))}
                      >
                        {isSavingStock ? "Saving..." : "Save"}
                      </Button>
                    </div>

                    <label className="flex items-center gap-2 text-xs font-semibold">
                      <span>Available</span>
                      <Switch
                        checked={item.isAvailable}
                        disabled={savingId === `${item.id}:avail`}
                        onCheckedChange={(checked) => toggleAvailability(item.id, checked)}
                        aria-label={`Toggle availability for ${item.name}`}
                      />
                    </label>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="p-8 text-center text-muted-foreground">
          No wallpapers match the current stock filters.
        </Card>
      )}
    </div>
  );
}

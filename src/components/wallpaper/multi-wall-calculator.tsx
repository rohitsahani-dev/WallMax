"use client";

import { Plus, Ruler, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { INSTALLATION_PRICE_PER_ROLL, STANDARD_ROLL_USABLE_SQFT } from "@/lib/constants";
import { formatNpr } from "@/lib/format";
import { calculateMultiWallEstimate } from "@/lib/pricing";

export type WallInputRow = {
  id: string;
  widthInput: string;
  heightInput: string;
  deductionInput: string;
};

export function createWallRow(
  widthFt = 12,
  heightFt = 10,
  deductionSqFt = 0,
  idSuffix?: string
): WallInputRow {
  return {
    id: idSuffix
      ? `wall_${idSuffix}`
      : `wall_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    widthInput: String(widthFt),
    heightInput: String(heightFt),
    deductionInput: String(deductionSqFt)
  };
}

export function MultiWallCalculator({
  walls,
  onWallsChange,
  pricePerRoll,
  includeInstallation,
  onInstallationChange,
  title = "Multi-Wall Project Calculator"
}: {
  walls: WallInputRow[];
  onWallsChange: (nextWalls: WallInputRow[]) => void;
  pricePerRoll: number;
  includeInstallation: boolean;
  onInstallationChange: (checked: boolean) => void;
  title?: string;
}) {
  const estimate = calculateMultiWallEstimate({
    walls: walls.map((w) => ({
      id: w.id,
      widthFt: Number(w.widthInput),
      heightFt: Number(w.heightInput),
      deductionSqFt: w.deductionInput === "" ? 0 : Number(w.deductionInput)
    })),
    pricePerRoll,
    includeInstallation
  });

  function updateWall(id: string, field: keyof Omit<WallInputRow, "id">, value: string) {
    onWallsChange(walls.map((w) => (w.id === id ? { ...w, [field]: value } : w)));
  }

  function addWall() {
    onWallsChange([...walls, createWallRow(10, 9, 0)]);
  }

  function removeWall(id: string) {
    if (walls.length <= 1) return;
    onWallsChange(walls.filter((w) => w.id !== id));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-bold">
          <Ruler className="h-4 w-4 text-gold-500" />
          {title}
        </p>
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
          {walls.length} {walls.length === 1 ? "wall" : "walls"}
        </span>
      </div>

      <div className="space-y-3">
        {walls.map((wall, idx) => {
          const itemBreakdown = estimate.walls[idx];
          return (
            <div
              key={wall.id}
              className="rounded-xl border border-border/80 bg-muted/25 p-3 transition hover:border-gold-300/60"
            >
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="whitespace-nowrap text-xs font-bold uppercase tracking-wider text-foreground">
                    Wall {idx + 1}
                  </span>
                  {itemBreakdown && itemBreakdown.valid ? (
                    <span className="whitespace-nowrap text-[11px] font-medium text-muted-foreground">
                      {itemBreakdown.widthFt}×{itemBreakdown.heightFt} ft ={" "}
                      <strong className="text-foreground">{itemBreakdown.netSqFt} sq.ft</strong>
                    </span>
                  ) : null}
                </div>
                {walls.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeWall(wall.id)}
                    aria-label={`Remove Wall ${idx + 1}`}
                    className="inline-flex h-8 min-w-[44px] items-center justify-center gap-1 rounded-md px-2 text-xs font-semibold text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="sr-only sm:not-sr-only">Remove</span>
                  </button>
                ) : null}
              </div>

              <div className="grid grid-cols-3 items-end gap-2">
                <div>
                  <Label htmlFor={`${wall.id}-w`} className="block whitespace-nowrap text-[11px] text-muted-foreground">
                    Width (ft)
                  </Label>
                  <Input
                    id={`${wall.id}-w`}
                    type="number"
                    min={1}
                    max={120}
                    step={0.5}
                    inputMode="decimal"
                    className="mt-1 h-10 text-sm"
                    value={wall.widthInput}
                    onChange={(e) => updateWall(wall.id, "widthInput", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor={`${wall.id}-h`} className="block whitespace-nowrap text-[11px] text-muted-foreground">
                    Height (ft)
                  </Label>
                  <Input
                    id={`${wall.id}-h`}
                    type="number"
                    min={1}
                    max={60}
                    step={0.5}
                    inputMode="decimal"
                    className="mt-1 h-10 text-sm"
                    value={wall.heightInput}
                    onChange={(e) => updateWall(wall.id, "heightInput", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor={`${wall.id}-d`} className="block whitespace-nowrap text-[11px] text-muted-foreground">
                    Deduct (ft²)
                  </Label>
                  <Input
                    id={`${wall.id}-d`}
                    type="number"
                    min={0}
                    max={5000}
                    step={1}
                    inputMode="decimal"
                    className="mt-1 h-10 text-sm"
                    placeholder="0"
                    value={wall.deductionInput}
                    onChange={(e) => updateWall(wall.id, "deductionInput", e.target.value)}
                  />
                </div>
              </div>

              {itemBreakdown?.error ? (
                <p className="mt-2 text-xs font-medium text-destructive">{itemBreakdown.error}</p>
              ) : null}
            </div>
          );
        })}
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={addWall}
        className="h-10 w-full border-dashed text-xs font-bold"
      >
        <Plus className="h-4 w-4" />
        Add Another Wall
      </Button>

      <div className="flex items-center justify-between gap-3 rounded-xl border p-3.5">
        <div>
          <p className="text-xs font-bold">Include Biratnagar Installation</p>
          <p className="text-[11px] text-muted-foreground">
            {formatNpr(INSTALLATION_PRICE_PER_ROLL)} per roll · Clean pasting
          </p>
        </div>
        <Switch checked={includeInstallation} onCheckedChange={onInstallationChange} />
      </div>

      <div className="space-y-2 rounded-xl bg-muted/70 p-4 text-sm tabular-nums">
        {estimate.walls.length > 1 ? (
          <div className="space-y-1 border-b border-border/70 pb-2 text-xs text-muted-foreground">
            {estimate.walls.map((w) => (
              <div key={w.id} className="flex justify-between gap-2">
                <span>
                  {w.label} ({w.widthFt}×{w.heightFt} ft
                  {w.deductionSqFt > 0 ? ` − ${w.deductionSqFt} sq.ft` : ""})
                </span>
                <span className="font-semibold text-foreground">{w.netSqFt} sq.ft</span>
              </div>
            ))}
          </div>
        ) : null}

        <div className="flex justify-between">
          <span className="text-muted-foreground">Total wall area (gross)</span>
          <span className="font-semibold">{estimate.grossSqFt} sq. ft</span>
        </div>
        {estimate.totalDeductionSqFt > 0 ? (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Doors / windows deducted</span>
            <span className="font-semibold">− {estimate.totalDeductionSqFt} sq. ft</span>
          </div>
        ) : null}
        <div className="flex justify-between">
          <span className="text-muted-foreground">Combined net area</span>
          <span className="font-bold text-foreground">{estimate.netSqFt} sq. ft</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">
            Required rolls ({STANDARD_ROLL_USABLE_SQFT} sq.ft/roll)
          </span>
          <span className="font-bold text-foreground">
            {estimate.rollsNeeded} {estimate.rollsNeeded === 1 ? "roll" : "rolls"}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">
            Wallpaper subtotal ({estimate.rollsNeeded} × {formatNpr(pricePerRoll)})
          </span>
          <span className="font-semibold">{formatNpr(estimate.wallpaperSubtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">
            Installation ({includeInstallation ? `${estimate.rollsNeeded} × ${formatNpr(INSTALLATION_PRICE_PER_ROLL)}` : "not selected"})
          </span>
          <span className="font-semibold">{formatNpr(estimate.installationSubtotal)}</span>
        </div>
        <Separator className="my-2" />
        <div className="flex justify-between text-base font-bold sm:text-lg">
          <span>Estimated Total</span>
          <span className="text-gold-700 dark:text-gold-300">{formatNpr(estimate.grandTotal)}</span>
        </div>
        <p className="pt-1 text-[11px] leading-relaxed text-muted-foreground">
          Estimated pricing from combined net area. Final order total is verified against catalog pricing at checkout.
        </p>
      </div>
    </div>
  );
}

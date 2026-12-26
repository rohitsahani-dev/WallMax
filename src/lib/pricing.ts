import {
  INSTALLATION_PRICE_PER_ROLL,
  STANDARD_ROLL_USABLE_SQFT
} from "@/lib/constants";

export type WallDimensionInput = {
  id?: string;
  widthFt: number;
  heightFt: number;
  deductionSqFt?: number;
};

export type WallCalculationBreakdown = {
  id: string;
  label: string;
  widthFt: number;
  heightFt: number;
  grossSqFt: number;
  deductionSqFt: number;
  netSqFt: number;
  valid: boolean;
  error?: string;
};

export function calculateLineTotal({
  price,
  quantity,
  installationSelected
}: {
  price: number;
  quantity: number;
  installationSelected: boolean;
}) {
  const safePrice = Number.isFinite(price) && price > 0 ? Math.round(price) : 0;
  const safeQty = Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 0;
  const wallpaperSubtotal = safePrice * safeQty;
  const installationSubtotal = installationSelected ? INSTALLATION_PRICE_PER_ROLL * safeQty : 0;
  const grandTotal = wallpaperSubtotal + installationSubtotal;

  return {
    wallpaperSubtotal,
    installationSubtotal,
    grandTotal
  };
}

export function calculateCartTotals(
  items: Array<{ price: number; quantity: number; installationSelected: boolean }>
) {
  return items.reduce(
    (totals, item) => {
      const line = calculateLineTotal(item);
      totals.wallpaperSubtotal += line.wallpaperSubtotal;
      totals.installationSubtotal += line.installationSubtotal;
      totals.grandTotal += line.grandTotal;
      return totals;
    },
    { wallpaperSubtotal: 0, installationSubtotal: 0, grandTotal: 0 }
  );
}

export function calculateMultiWallEstimate({
  walls,
  pricePerRoll,
  includeInstallation
}: {
  walls: WallDimensionInput[];
  pricePerRoll: number;
  includeInstallation: boolean;
}) {
  const safeWalls = walls.length > 0 ? walls : [{ widthFt: 12, heightFt: 10, deductionSqFt: 0 }];

  const breakdown: WallCalculationBreakdown[] = safeWalls.map((wall, idx) => {
    const rawW = Number(wall.widthFt);
    const rawH = Number(wall.heightFt);
    const rawDed = Number(wall.deductionSqFt ?? 0);

    let error: string | undefined;
    if (!Number.isFinite(rawW) || rawW <= 0) {
      error = "Width must be greater than 0 ft.";
    } else if (!Number.isFinite(rawH) || rawH <= 0) {
      error = "Height must be greater than 0 ft.";
    } else if (!Number.isFinite(rawDed) || rawDed < 0) {
      error = "Deduction cannot be negative.";
    } else if (rawDed >= rawW * rawH) {
      error = "Deduction must be smaller than the wall area.";
    }

    const widthFt = Number.isFinite(rawW) && rawW > 0 ? Number(rawW.toFixed(2)) : 0;
    const heightFt = Number.isFinite(rawH) && rawH > 0 ? Number(rawH.toFixed(2)) : 0;
    const grossSqFt = widthFt * heightFt;
    const deductionSqFt =
      Number.isFinite(rawDed) && rawDed > 0 ? Math.min(grossSqFt, Number(rawDed.toFixed(2))) : 0;
    const netSqFt = Math.max(0, grossSqFt - deductionSqFt);

    return {
      id: wall.id ?? `wall-${idx + 1}`,
      label: `Wall ${idx + 1}`,
      widthFt,
      heightFt,
      grossSqFt: Number(grossSqFt.toFixed(1)),
      deductionSqFt: Number(deductionSqFt.toFixed(1)),
      netSqFt: Number(netSqFt.toFixed(1)),
      valid: !error && netSqFt > 0,
      error
    };
  });

  const allValid = breakdown.every((w) => w.valid);
  const grossSqFt = breakdown.reduce((sum, w) => sum + w.grossSqFt, 0);
  const totalDeductionSqFt = breakdown.reduce((sum, w) => sum + w.deductionSqFt, 0);
  const netSqFt = breakdown.reduce((sum, w) => sum + w.netSqFt, 0);

  // Required rolls are rounded up from the COMBINED net area of all walls
  const rollsNeeded = netSqFt > 0 ? Math.max(1, Math.ceil(netSqFt / STANDARD_ROLL_USABLE_SQFT)) : 1;

  const pricing = calculateLineTotal({
    price: pricePerRoll,
    quantity: rollsNeeded,
    installationSelected: includeInstallation
  });

  return {
    walls: breakdown,
    allValid,
    wallCount: breakdown.length,
    grossSqFt: Math.round(grossSqFt),
    totalDeductionSqFt: Math.round(totalDeductionSqFt),
    netSqFt: Math.round(netSqFt),
    coveragePerRollSqFt: STANDARD_ROLL_USABLE_SQFT,
    rollsNeeded,
    ...pricing
  };
}

export function calculateWallEstimate({
  widthFt,
  heightFt,
  deductionSqFt = 0,
  pricePerRoll,
  includeInstallation
}: {
  widthFt: number;
  heightFt: number;
  deductionSqFt?: number;
  pricePerRoll: number;
  includeInstallation: boolean;
}) {
  return calculateMultiWallEstimate({
    walls: [{ widthFt, heightFt, deductionSqFt }],
    pricePerRoll,
    includeInstallation
  });
}

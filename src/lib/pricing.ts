import {
  INSTALLATION_PRICE_PER_ROLL,
  STANDARD_ROLL_USABLE_SQFT
} from "@/lib/constants";

export function calculateLineTotal({
  price,
  quantity,
  installationSelected
}: {
  price: number;
  quantity: number;
  installationSelected: boolean;
}) {
  const wallpaperSubtotal = price * quantity;
  const installationSubtotal = installationSelected ? INSTALLATION_PRICE_PER_ROLL * quantity : 0;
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
  const grossSqFt = Math.max(0, widthFt * heightFt);
  const netSqFt = Math.max(10, grossSqFt - Math.max(0, deductionSqFt));
  const rollsNeeded = Math.max(1, Math.ceil(netSqFt / STANDARD_ROLL_USABLE_SQFT));
  const pricing = calculateLineTotal({
    price: pricePerRoll,
    quantity: rollsNeeded,
    installationSelected: includeInstallation
  });

  return {
    grossSqFt: Math.round(grossSqFt),
    netSqFt: Math.round(netSqFt),
    coveragePerRollSqFt: STANDARD_ROLL_USABLE_SQFT,
    rollsNeeded,
    ...pricing
  };
}

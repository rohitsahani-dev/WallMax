"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import { calculateCartTotals } from "@/lib/pricing";
import type { CartWallpaper } from "@/types/domain";

export type CartItem = CartWallpaper & {
  quantity: number;
  installationSelected: boolean;
};

type CartState = {
  items: CartItem[];
  addItem: (wallpaper: CartWallpaper, quantity?: number, installationSelected?: boolean) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  toggleInstallation: (id: string, selected: boolean) => void;
  clearCart: () => void;
  totals: () => ReturnType<typeof calculateCartTotals>;
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (wallpaper, quantity = 1, installationSelected = false) => {
        set((state) => {
          const existing = state.items.find((item) => item.id === wallpaper.id);
          if (existing) {
            return {
              items: state.items.map((item) =>
                item.id === wallpaper.id
                  ? {
                      ...item,
                      quantity: Math.min(item.stock, item.quantity + quantity),
                      installationSelected
                    }
                  : item
              )
            };
          }

          return {
            items: [
              ...state.items,
              {
                ...wallpaper,
                quantity: Math.min(wallpaper.stock, quantity),
                installationSelected
              }
            ]
          };
        });
      },
      removeItem: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
      updateQuantity: (id, quantity) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, quantity: Math.max(1, Math.min(item.stock, quantity)) } : item
          )
        })),
      toggleInstallation: (id, selected) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, installationSelected: selected } : item
          )
        })),
      clearCart: () => set({ items: [] }),
      totals: () => calculateCartTotals(get().items)
    }),
    {
      name: "wallmax-cart",
      version: 1
    }
  )
);


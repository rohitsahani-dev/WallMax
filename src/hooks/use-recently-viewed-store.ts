"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { CartWallpaper } from "@/types/domain";

type RecentlyViewedState = {
  items: CartWallpaper[];
  add: (item: CartWallpaper) => void;
};

export const useRecentlyViewedStore = create<RecentlyViewedState>()(
  persist(
    (set) => ({
      items: [],
      add: (item) =>
        set((state) => {
          if (state.items[0]?.id === item.id) return state;
          return {
            items: [item, ...state.items.filter((existing) => existing.id !== item.id)].slice(0, 6)
          };
        })
    }),
    {
      name: "wallmax-recently-viewed",
      version: 1
    }
  )
);


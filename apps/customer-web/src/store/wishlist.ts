import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface WishlistItem {
  productId: string;
  slug: string;
  name: string;
  price: number;
  hue: number;
}

interface WishlistState {
  items: WishlistItem[];
  has: (productId: string) => boolean;
  toggle: (item: WishlistItem) => void;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      has: (productId) => get().items.some((i) => i.productId === productId),
      toggle: (item) =>
        set((s) => ({
          items: s.items.some((i) => i.productId === item.productId)
            ? s.items.filter((i) => i.productId !== item.productId)
            : [...s.items, item],
        })),
    }),
    { name: "nexus-wishlist" },
  ),
);

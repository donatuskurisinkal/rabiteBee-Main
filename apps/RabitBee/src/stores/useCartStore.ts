import { create } from "zustand";
import { CartItem } from "../types/Cart/CartItem";


interface CartStore {
  cartItems: CartItem[];

  setCartItems: (items: CartItem[]) => void;

  addItem: (item: CartItem) => void;

  updateQty: (id: string, delta: number, variantId?: string) => void;

  removeItem: (id: string, variantId?: string) => void;

  clearCart: () => void;
}

export const useCartStore = create<CartStore>((set, get) => ({
  cartItems: [],

  setCartItems: (items) => set({ cartItems: items }),

  addItem: (item) => {
    const items = get().cartItems;
    const sanitizedItem: CartItem = {
      ...item,
      qty: Number(item.qty) || 1,
      type: (item.type || "food") as any,
    };

    const exists = items.find(
      (i) => i.id === sanitizedItem.id && i.variantId === sanitizedItem.variantId
    );

    if (!exists) {
      set({ cartItems: [...items, sanitizedItem] });
    } else {
      const updated = items.map((i) =>
        i.id === sanitizedItem.id && i.variantId === sanitizedItem.variantId
          ? { ...i, qty: (Number(i.qty) || 0) + sanitizedItem.qty }
          : i
      );
      set({ cartItems: updated });
    }
  },

  updateQty: (id, delta, variantId) => {
    const updated = get()
      .cartItems
      .map((item) =>
        item.id === id && item.variantId === variantId
          ? { ...item, qty: Math.max(item.qty + delta, 0) }
          : item
      )
      .filter((item) => item.qty > 0);

    set({ cartItems: updated });
  },

  removeItem: (id, variantId) => {
    set({
      cartItems: get().cartItems.filter(
        (i) => !(i.id === id && i.variantId === variantId)
      ),
    });
  },

  clearCart: () => set({ cartItems: [] }),
}));

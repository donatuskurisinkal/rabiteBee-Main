// src/stores/useCartOrderStore.ts

import { create } from "zustand"

// Define the shape of the order details you want to persist
export interface CartOrderDetails {
  restaurantId: string
  latitude:     number
  longitude:    number
  // ...add more order-specific fields here as needed
}

// Define the Zustand slice state and actions
interface CartOrderState {
  details: CartOrderDetails
  setDetails: (details: CartOrderDetails) => void
  updateDetails: (partial: Partial<CartOrderDetails>) => void
}

export const useCartOrderStore = create<CartOrderState>((set) => ({
  details: {
    restaurantId: '',
    latitude: 0,
    longitude: 0,
  },
  setDetails: (details) => set({ details }),
  updateDetails: (partial) =>
    set((state) => ({
      details: {
        ...state.details,
        ...partial,
      },
    })),
}));
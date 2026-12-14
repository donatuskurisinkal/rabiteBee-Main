import { create } from 'zustand';

export type DeliveryLocationTag = 'Home' | 'Work' | 'Other';

export type DeliverabilityStatus = 'deliverable' | 'check-access' | 'unknown';

export interface DeliveryLocation {
  latitude: number;
  longitude: number;
  fullAddress: string;
  primaryLabel: string;
  secondaryLabel: string;
  tag: DeliveryLocationTag;
  instructions?: string;
  deliverability: DeliverabilityStatus;
  nearbyLandmark?: string;
}

interface DeliveryLocationState {
  location: DeliveryLocation | null;
  setLocation: (loc: DeliveryLocation) => void;
  setTag: (tag: DeliveryLocationTag) => void;
  setInstructions: (instructions: string) => void;
  clear: () => void;
}

export const useDeliveryLocationStore = create<DeliveryLocationState>((set) => ({
  location: null,
  setLocation: (loc) => set({ location: loc }),
  setTag: (tag) =>
    set((s) =>
      s.location
        ? {
            location: {
              ...s.location,
              tag,
            },
          }
        : s,
    ),
  setInstructions: (instructions) =>
    set((s) =>
      s.location
        ? {
            location: {
              ...s.location,
              instructions,
            },
          }
        : s,
    ),
  clear: () => set({ location: null }),
}));

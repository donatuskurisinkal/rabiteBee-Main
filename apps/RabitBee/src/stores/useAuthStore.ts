import { Session, User } from "@supabase/supabase-js";
import { create } from "zustand";

type AuthState = {
    session: Session | null;
    user: User | null;
    initialized: boolean;
    loading: boolean;
    tenantId: string | null;
    setSession: (session: Session | null) => void;
    setUser: (user: User | null) => void;
    setInitialized: (value: boolean) => void;
    setLoading: (value: boolean) => void;
    setTenantId: (tenantId: string | null) => void;
  };
  
export const useAuthStore = create<AuthState>((set) => ({
    session: null,
    user: null,
    initialized: false,
    loading: true,
    tenantId: null, // Ensure tenantId is defined in the AuthState type
    setSession: (session: Session | null) => set({ session }),
    setUser: (user: User | null) => set({ user }),
    setInitialized: (value: boolean) => set({ initialized: value }),
    setLoading: (value: boolean) => set({ loading: value }),
    setTenantId: (tenantId: string | null) => set({ tenantId }),
}));

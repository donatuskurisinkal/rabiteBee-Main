
import { useState, useEffect, useRef, useCallback } from "react";
import { useAuthStore } from "../stores/useAuthStore";
import { supabase } from "../../supabaseClient";


export interface TenantScreen {
  id: string;
  name: string;
  display_order: number;
  is_maintenance_mode: boolean;
  is_active: boolean;
}

export function useScreenCateogory() {
  const [screens, setScreens] = useState<TenantScreen[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tenantId = useAuthStore((s) => s.tenantId);
  const hasFetchedRef = useRef(false);
  const channelRef = useRef<any>(null);

  const fetchScreens = useCallback(async () => {
    if (!tenantId) return;
    console.log("📦 Fetching tenant screens:", tenantId);

    setLoading(true);
    setError(null);

    const { data, error } = await supabase.functions.invoke("get-tenant-screens", {
      body: { tenantId },
    });

    if (error) {
      console.error("❌ Fetch error:", error);
      setError(error.message || "Failed to load tenant screens");
      setScreens([]);
    } else {
      const screensData = Array.isArray(data?.data) ? data.data : [];
      console.log("✅ Screens fetched:", screensData.length);
      setScreens(screensData);
    }

    setLoading(false);
  }, [tenantId]);

  // Initial fetch
  useEffect(() => {
    if (!tenantId || hasFetchedRef.current) return;
    fetchScreens();
    hasFetchedRef.current = true;
  }, [tenantId, fetchScreens]);

  // ✅ Realtime subscription (with reconnect & cleanup)
  useEffect(() => {
    if (!tenantId) return;

    console.log("📡 Setting up realtime subscription for tenant:", tenantId);

    // Clean up old channel before creating new one
    if (channelRef.current) {
      console.log("🧹 Removing old channel before creating new one");
      supabase.removeChannel(channelRef.current);
    }

    const channel = supabase
      .channel(`screens-realtime-${tenantId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "screens",
          filter: `tenant_id=eq.${tenantId}`,
        },
        (payload) => {
          console.log("🔥 Realtime update received:", payload);

          const oldActive = payload.old?.is_active;
          const newActive = payload.new?.is_active;

          if (oldActive !== newActive) {
            console.log(
              `⚡ is_active changed for screen ${payload.new.id}: ${oldActive} → ${newActive}`
            );
            fetchScreens(); // refetch screens when is_active toggled
          } else {
            console.log("🟡 No is_active change, ignoring update");
          }
        }
      )
      .subscribe((status) => {
        console.log("🛰️ Realtime status:", status);
        if (status === "SUBSCRIBED") {
          console.log("✅ Subscribed successfully to tenant:", tenantId);
        }
      });

    channelRef.current = channel;

    // ✅ Reconnect handler (optional)
    const reconnect = () => {
      console.log("🔁 App resumed / network back — resubscribing...");
      fetchScreens();
    };

    const visibilityHandler = () => {
      //@ts-ignore
      if (document.visibilityState === "visible") reconnect();
    };

      //@ts-ignore
    if (typeof document !== "undefined") {
        //@ts-ignore
      document.addEventListener("visibilitychange", visibilityHandler);
    }

    return () => {
      console.log("🧹 Cleaning up realtime subscription");
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }

        //@ts-ignore
      if (typeof document !== "undefined") {
          //@ts-ignore
        document.removeEventListener("visibilitychange", visibilityHandler);
      }
    };
  }, [tenantId, fetchScreens]);

  return { screens, loading, error };
}

import { useEffect, useState } from "react";
import { useScreenCateogory } from "./useScreenCategory";
import { useAuthStore } from "../stores/useAuthStore";
import { supabase } from "../../supabaseClient";


interface PromoCode {
  id: string;
  code: string;
  discount_value: number;
  discount_type: "flat" | "percent";
  max_discount?: number;
  min_order_amount?: number;
  groups: { id: string; name: string }[];
}

export function usePromoCodes({
  screenName = "food",
}: {
  screenName?: string;
}) {
  const { screens, loading: screensLoading } = useScreenCateogory();
  const tenantId = useAuthStore((state) => state.tenantId);

  const [userId, setUserId] = useState<string | null>(null);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Get session userId
  useEffect(() => {
    console.log("Fetching session")
    const fetchSession = async () => {
      const { data } = await supabase.auth.getSession();
      setUserId(data?.session?.user?.id ?? null);
    };
    fetchSession();
  }, []);

  // Step 2: Fetch promos when all dependencies are ready
  useEffect(() => {
    if (!tenantId || !userId || screensLoading || !screens?.length) return;

    const screen = screens.find((s) =>
      s.name.toLowerCase().includes(screenName.toLowerCase())
    );
     
    console.log(screen, "screen")
    if (!screen?.id) {
      setError(`No screen found for "${screenName}"`);
      setPromoCodes([]);
      return;
    }

    const fetchPromos = async () => {
        console.log("promo loading")
      setLoading(true);

      const { data, error } = await supabase.functions.invoke("get-active-promo-codes", {
        body: {
          tenant_id: tenantId,
          screen_id: screen.id,
          user_id: userId,
        },
      });

      if (error) {
        setError(error.message);
        setPromoCodes([]);
      } else {
        setPromoCodes(data?.data || []);
        setError(null);
      }

      setLoading(false);
    };

    fetchPromos();
  }, [tenantId, userId, screens, screensLoading, screenName]);

  return { promoCodes, loading, error };
}

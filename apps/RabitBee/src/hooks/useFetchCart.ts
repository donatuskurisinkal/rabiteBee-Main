import { useEffect, useCallback } from "react";
import { useCartStore } from "../stores/useCartStore";
import { useAuthStore } from "../stores/useAuthStore";
import { supabase } from "../../supabaseClient";


export const useSyncCart = () => {
  const setCartItems = useCartStore((state) => state.setCartItems);
  const tenantId = useAuthStore((state) => state.tenantId);

  const syncCart = useCallback(async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;

    if (!token) {
      console.warn("❌ User not authenticated");
      return;
    }

    console.log("🔄 Fetching cart from Supabase...");

    const { data, error } = await supabase.functions.invoke("get-cart-items", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      ...(tenantId && {
        query: { tenant_id: tenantId },
      }),
    });

    if (error) {
      console.error("❌ Cart fetch failed:", error);
      return;
    }

    if (!data?.success || !Array.isArray(data.data)) {
      console.warn("⚠️ Unexpected response format from cart function");
      return;
    }

    const formattedCartItems = data.data.map((item: any) => {
      const menu = item.menuItem || {};
      const restaurant = menu.restaurant || {};

      const regularPrice = Number(menu.price) || 0;
      const offer = Number(menu.offerPrice) || 0;

      const addons = Array.isArray(item.selected_addons) ? item.selected_addons : [];
      const firstAddon = addons.length > 0 ? addons[0] : null;

      return {
        cartRowId: item.id,
        id: item.menu_item_id || item.id,
        qty: Number(item.quantity) || 1,
        type: String(item.order_type || "food").toLowerCase(),
        name: menu.name || "Item",
        price: offer > 0 ? offer : regularPrice,
        image: menu.image,
        description: menu.description,
        offerPrice: menu.offerPrice,
        isCustomizable: menu.isCustomisable,
        selectedAddons: addons,
        variantId: firstAddon?.id || undefined,
        variantLabel: firstAddon?.label || firstAddon?.name || undefined,
        tags: menu.tags,
        restaurant: restaurant.id
          ? {
              id: restaurant.id,
              name: restaurant.name,
              latitude: Number(restaurant.latitude) || 0,
              longitude: Number(restaurant.longitude) || 0,
            }
          : null,
      };
    });

    setCartItems(formattedCartItems);
  }, [tenantId, setCartItems]);

  // Auto-execute on mount + whenever tenantId changes
  useEffect(() => {
    syncCart();
  }, [syncCart]);

  // 🔥 No return — autonomous behaviour only
};

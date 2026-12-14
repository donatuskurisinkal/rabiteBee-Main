import { supabase } from "../../../supabaseClient";
import { useAuthStore } from "../../stores/useAuthStore";
import { useEffect, useState, useCallback } from "react";


export interface DishResult {
  id: string;
  name: string;
  restaurant: string;
  rating: number | null;
  rating_count: number | null;
  price: number | null;
  time: string | null;
  image_url: string | null;
  tags: string[];
}

export interface RestaurantResult {
  id: string;
  name: string;
  cuisines: string | null;
  rating: number | null;
  time: string | null;
  image_url: string | null;
}

export interface PaginationInfo {
  hasMore: boolean;
  nextCursor: string | null;
}

export interface SearchResponse {
  success: boolean;
  dishes: DishResult[];
  restaurants: RestaurantResult[];
  pagination: {
    dishes: PaginationInfo;
    restaurants: PaginationInfo;
  };
}

export const useSearchAPI = () => {
  // ⬇ The default starting keyword (previously "biryani")
  const [keyword, setKeyword] = useState("");

  const [dishes, setDishes] = useState<DishResult[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantResult[]>([]);

  const [dishesCursor, setDishesCursor] = useState<string | null>(null);
  const [restaurantsCursor, setRestaurantsCursor] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [loadingMoreDishes, setLoadingMoreDishes] = useState(false);
  const [loadingMoreRestaurants, setLoadingMoreRestaurants] = useState(false);

  const tenantId: string = useAuthStore((state) => state.tenantId) ?? "";
  const [error, setError] = useState<string | null>(null);

  /** ------------------------------------------------------------------
   * MAIN SEARCH CALL
   * ------------------------------------------------------------------ */
  const callSearch = useCallback(
    async (reset = true) => {
      try {
        setError(null);
        if (reset) setLoading(true);

        const { data, error } = await supabase.functions.invoke("search", {
          body: {
            keyword,
            pageSize: 10,
            dishesCursor: reset ? null : dishesCursor,
            restaurantsCursor: reset ? null : restaurantsCursor,
            tenantId,
          },
        });

        if (error) throw error;

        const json = data as SearchResponse;

        if (!json.success) throw new Error("API returned error");

        if (reset) {
          setDishes(json.dishes);
          setRestaurants(json.restaurants);
        } else {
          setDishes((prev) => [...prev, ...json.dishes]);
          setRestaurants((prev) => [...prev, ...json.restaurants]);
        }

        setDishesCursor(json.pagination.dishes.nextCursor);
        setRestaurantsCursor(json.pagination.restaurants.nextCursor);
      } catch (err: any) {
        console.log("❌ Search error (invoke):", err);
        setError(err.message);
      } finally {
        if (reset) setLoading(false);
      }
    },
    [keyword, tenantId, dishesCursor, restaurantsCursor]
  );

  /** ------------------------------------------------------------------
   * LOAD MORE - DISHES
   * ------------------------------------------------------------------ */
  const loadMoreDishes = useCallback(async () => {
    if (!dishesCursor) return;

    setLoadingMoreDishes(true);

    const { data, error } = await supabase.functions.invoke("search", {
      body: {
        keyword,
        tenantId,
        pageSize: 10,
        dishesCursor,
      },
    });

    setLoadingMoreDishes(false);

    if (error) return;

    const json = data as SearchResponse;

    setDishes((prev) => [...prev, ...json.dishes]);
    setDishesCursor(json.pagination.dishes.nextCursor);
  }, [keyword, tenantId, dishesCursor]);

  /** ------------------------------------------------------------------
   * LOAD MORE - RESTAURANTS
   * ------------------------------------------------------------------ */
  const loadMoreRestaurants = useCallback(async () => {
    if (!restaurantsCursor) return;

    setLoadingMoreRestaurants(true);

    const { data, error } = await supabase.functions.invoke("search", {
      body: {
        keyword,
        tenantId,
        pageSize: 10,
        restaurantsCursor,
      },
    });

    setLoadingMoreRestaurants(false);

    if (error) return;

    const json = data as SearchResponse;

    setRestaurants((prev) => [...prev, ...json.restaurants]);
    setRestaurantsCursor(json.pagination.restaurants.nextCursor);
  }, [keyword, tenantId, restaurantsCursor]);

  /** ------------------------------------------------------------------
   * EMPTY KEYWORD PROTECTION
   * ------------------------------------------------------------------ */
  useEffect(() => {
    if (keyword.trim() === "") {
      // Clear all results and cursors
      setDishes([]);
      setRestaurants([]);
      setDishesCursor(null);
      setRestaurantsCursor(null);

      setLoading(false);
      setError(null);

      return; // ⛔ STOP — DO NOT CALL API
    }

    callSearch(true);
  }, [keyword, callSearch]);

  /** ------------------------------------------------------------------
   * PUBLIC RESET FUNCTION (USED BY SEARCH SCREEN)
   * ------------------------------------------------------------------ */
  const resetAll = useCallback(() => {
    setKeyword("");
    setDishes([]);
    setRestaurants([]);
    setDishesCursor(null);
    setRestaurantsCursor(null);
    setLoading(false);
    setError(null);
  }, []);

  /** ------------------------------------------------------------------
   * RETURN HOOK APIs
   * ------------------------------------------------------------------ */
  return {
    keyword,
    setKeyword,

    dishes,
    restaurants,

    loading,
    error,

    dishesCursor,
    restaurantsCursor,

    loadMoreDishes,
    loadMoreRestaurants,

    loadingMoreDishes,
    loadingMoreRestaurants,

    refresh: () => callSearch(true),
    loadNextPage: () => callSearch(false),

    resetAll, // ⭐ important
  };
};

import { useState, useCallback, useEffect } from "react";
import { Alert, Platform } from "react-native";
import { request, PERMISSIONS, RESULTS } from "react-native-permissions";
import Geolocation from "react-native-geolocation-service";

import { useAuthStore } from "../../stores/useAuthStore";
import { supabase } from "../../../supabaseClient";


interface Restaurant {
  id: string;
  name: string;
  description?: string;
  logo_url?: string;
  rating: number;
  rating_count: number;
  isOpen: boolean;
  tags?: string[];
  address?: string;
  food_type: string;
  isActive: boolean;
  opening_time: string;
  closing_time: string;
  min_order_value: number;
  delivery_fee: number;
  prep_time_mins: number;
  created_at: string;
  latitude?: number;
  longitude?: number;
  distance?: number;
}

interface PaginationState {
  hasMore: boolean;
  nextCursor: string | null;
  loading: boolean;
}

interface UseRestaurantsParams {
  foodType?: string;
  keyword?: string;
  pageSize?: number;
  sortOrder?: "asc" | "desc";
  sortBy?: "popular" | "fastest" | "topRated" | "nearby";
  vegFilter?: "veg" | "nonveg" | null;
}

export function useRestaurants({
  foodType = "",
  keyword = "",
  pageSize = 10,
  sortOrder = "desc",
  sortBy,
  vegFilter,
}: UseRestaurantsParams = {}) {
  const tenantId = useAuthStore.getState().tenantId;
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    hasMore: false,
    nextCursor: null,
    loading: false,
  });

  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  // ---------------------------------------------------------------------
  // 📌 REAL LOCATION HANDLING FOR REACT NATIVE CLI
  // ---------------------------------------------------------------------
  const requestLocation = async () => {
    try {
      let status;

      if (Platform.OS === "ios") {
        status = await request(PERMISSIONS.IOS.LOCATION_WHEN_IN_USE);
      } else {
        status = await request(PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION);
      }

      if (status !== RESULTS.GRANTED) {
        console.log("Location permission NOT granted");
        return;
      }

      Geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        (err) => {
          console.error("Location Error:", err);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
        }
      );
    } catch (e) {
      console.error("Location Permission Error:", e);
    }
  };

  useEffect(() => {
    if (sortBy === "nearby") {
      requestLocation();
    }
  }, [sortBy]);

  // ---------------------------------------------------------------------
  // 📌 Fetch Restaurants From Supabase Edge Function
  // ---------------------------------------------------------------------
  const fetchRestaurants = useCallback(
    async (reset = false) => {
      if (!tenantId) return;

      try {
        setPagination((prev) => ({ ...prev, loading: true }));

        const { data, error } = await supabase.functions.invoke("get-restaurants", {
          body: {
            tenantId,
            foodType,
            keyword,
            pageSize,
            sortOrder,
            cursor: !reset && pagination.nextCursor ? pagination.nextCursor : null,
            sortBy,
            vegFilter,
            latitude: userLocation?.lat,
            longitude: userLocation?.lng,
          },
        });

        if (error) throw error;
        if (!data || !data.restaurants) throw new Error("Invalid response format");

        let fetched = data.restaurants as Restaurant[];

        // Veg filter
        if (vegFilter) {
          fetched = fetched.filter((r) =>
            vegFilter === "veg"
              ? r.tags?.includes("veg")
              : r.tags?.includes("nonveg")
          );
        }

        // Sorting
        switch (sortBy) {
          case "popular":
            fetched.sort((a, b) => b.rating_count - a.rating_count);
            break;
          case "topRated":
            fetched.sort((a, b) => b.rating - a.rating);
            break;
          case "fastest":
            fetched.sort((a, b) => a.prep_time_mins - b.prep_time_mins);
            break;
          case "nearby":
            fetched = fetched
              .filter((r) => r.distance !== undefined)
              .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
            break;
        }

        setRestaurants((prev) => (reset ? fetched : [...prev, ...fetched]));
        setPagination({
          hasMore: data.pagination.hasMore,
          nextCursor: data.pagination.nextCursor,
          loading: false,
        });
      } catch (err: any) {
        console.error("Error fetching restaurants:", err);
        Alert.alert("Error", err.message || "Failed to fetch restaurants.");
        setPagination((prev) => ({ ...prev, loading: false }));
      }
    },
    [
      tenantId,
      foodType,
      keyword,
      pageSize,
      sortOrder,
      sortBy,
      vegFilter,
      pagination.nextCursor,
      userLocation,
    ]
  );

  // Auto-refresh when filters change
  useEffect(() => {
    if (tenantId) fetchRestaurants(true);
  }, [tenantId, foodType, keyword, sortOrder, sortBy, vegFilter, pageSize, userLocation]);

  const loadMore = useCallback(() => {
    if (!pagination.loading && pagination.hasMore) {
      fetchRestaurants();
    }
  }, [pagination.loading, pagination.hasMore, fetchRestaurants]);

  const refresh = useCallback(() => {
    setPagination((p) => ({ ...p, nextCursor: null }));
    fetchRestaurants(true);
  }, [fetchRestaurants]);

  return {
    restaurants,
    loading: pagination.loading,
    hasMore: pagination.hasMore,
    loadMore,
    refresh,
  };
}

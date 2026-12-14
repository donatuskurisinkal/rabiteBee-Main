// hooks/useFoodMenuItems.ts
import { useState, useCallback, useEffect, useRef } from "react";
import { supabase } from "../../../supabaseClient";


export interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  subtitle: string | null;

  price: number; // converted to number
  offerPrice?: number | null;

  discountPercent?: number | null;

  isVeg: boolean;
  isPopular: boolean;
  isCustomisable: boolean;

  isSoldOut: boolean; // NEW
  isAvailable: boolean; // normalized availability

  preparationTime: number | null;
  image: string | null;
  quantityLabel: string | null;

  tags: string[]; // derived from product_tags

  ratingValue?: number | null;
  ratingCount?: number | null;

  availabilityWindow?: string | null;

  categoryId: string;
  restaurantId: string;

   isCombo: boolean,
    comboDescription: string[],

  customizations: Array<{
    name: string;
    price: number;
    quantity: number;
    is_mandatory: boolean;
    is_default: boolean;
  }>;
}

interface PaginationInfo {
  hasMore: boolean;
  nextCursor: string | null;
}

interface EdgeResponse {
  items: MenuItem[];
  pagination: PaginationInfo;
}

export interface UseMenuItemsParams {
  restaurantId: string;
  categoryId: string;
  pageSize?: number;
  sortOrder?: "asc" | "desc";
}

export interface UseMenuItemsResponse {
  items: MenuItem[];
  loading: boolean;
  error: string | null;
  hasMore: boolean;
  loadMore: () => void;
  refresh: () => void;
}

export function useMenuItems({
  restaurantId,
  categoryId,
  pageSize = 10,
  sortOrder = "asc",
}: UseMenuItemsParams): UseMenuItemsResponse {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);

  const cursorRef = useRef<string | null>(null);

  const fetchPage = useCallback(
    async (reset = false) => {
      if (loading) return;
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          restaurantId,
          categoryId,
          pageSize: String(pageSize),
          sortOrder,
        });
        if (!reset && cursorRef.current) {
          //@ts-ignore
          params.set("cursor", cursorRef.current);
        }

        const { data, error: fnError } =
          await supabase.functions.invoke<EdgeResponse>(
            `get-menu-items?${params.toString()}`,
            { method: "GET" }
          );
        if (fnError) throw fnError;
        if (!data) throw new Error("No data returned");

        // Merge pages while removing duplicates by `id` to avoid duplicated items
        if (reset) {
          // Deduplicate incoming page as well
          const unique = Array.from(
            new Map(data.items.map((it) => [it.id, it])).values()
          );
          setItems(unique);
        } else {
          setItems((prev) => {
            const merged = [...prev, ...data.items];
            const map = new Map<string, MenuItem>();
            for (const it of merged) {
              if (!map.has(it.id)) map.set(it.id, it);
            }
            return Array.from(map.values());
          });
        }

        setHasMore(data.pagination.hasMore);
        cursorRef.current = data.pagination.nextCursor;
      } catch (err: any) {
        console.error("[useMenuItems]", err);
        setError(err.message ?? "Unknown error");
      } finally {
        setLoading(false);
      }
    },
    [restaurantId, categoryId, pageSize, sortOrder]
  );

  // initial load / when restaurant or category changes
  useEffect(() => {
    cursorRef.current = null;
    fetchPage(true);
  }, [fetchPage, restaurantId, categoryId]);

  const loadMore = useCallback(() => {
    if (!loading && hasMore) fetchPage();
  }, [fetchPage, loading, hasMore]);

  const refresh = useCallback(() => {
    cursorRef.current = null;
    fetchPage(true);
  }, [fetchPage]);
  return { items, loading, error, hasMore, loadMore, refresh };
}

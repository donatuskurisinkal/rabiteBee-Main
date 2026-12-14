// hooks/useRestaurantCategories.ts
import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../../../supabaseClient';


export interface Category {
  id: string;
  restaurant_id: string;
  name: string;
  display_order: number;
  is_active: boolean;
}

export interface UseRestaurantCategoriesResult {
  categories: Category[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useRestaurantCategories(
  restaurantId: string | null
): UseRestaurantCategoriesResult {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState<string | null>(null);
  const refreshRef = useRef(0);

  const fetchCategories = useCallback(async () => {
    if (!restaurantId) {
      setCategories([]);
      setError('No restaurant ID provided');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Invoke as GET so your Edge Function can read ?restaurantId=…
      const { data, error: fnError } = await supabase.functions.invoke<{
        categories: Category[];
      }>(
        `get-restaurant-categories?restaurantId=${encodeURIComponent(
          restaurantId
        )}`,
        {
          method: 'GET',
        }
      );

      if (fnError) throw fnError;
      setCategories(data?.categories ?? []);
    } catch (err: any) {
      console.error('[useRestaurantCategories]', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [restaurantId]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories, refreshRef.current]);

  const refresh = useCallback(() => {
    refreshRef.current += 1;
    fetchCategories();
  }, [fetchCategories]);

  return { categories, loading, error, refresh };
}

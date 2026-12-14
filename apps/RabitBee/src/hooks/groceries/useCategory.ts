import { supabase } from '../../../supabaseClient';
import { useAuthStore } from '../../stores/useAuthStore';
import { useState, useEffect, useCallback } from 'react';


// Define TypeScript interfaces matching your API response
interface Subcategory {
  id: number;
  name: string;
}

interface Category {
  id: number;
  name: string;
  display_order: number;
  is_active: boolean;
  icon_name: string;     // New field
  icon_family: string;   // New field
  color: string;
  subcategories: Subcategory[];
}

export const useTenantCategories = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const tenantId = useAuthStore.getState().tenantId; 

  const fetchCategories = useCallback(async () => {
 
    if (!tenantId) {
      setError("Tenant ID is required");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error } = await supabase.functions.invoke<Category[]>('get-tenant-categories', {
        body: { tenantId }
      });

      if (error) throw new Error(error.message);

      // Ensure data is in expected format
      setCategories(data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch categories');
    } finally {
      setLoading(false);
    }
  }, [tenantId]);

  useEffect(() => {
    if (tenantId) {
      fetchCategories();
    }
  }, [tenantId, fetchCategories]);

  return { categories, loading, error, refetch: fetchCategories };
};

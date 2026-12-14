
import { useEffect, useState, useCallback } from 'react';
import { useAuthStore } from '../stores/useAuthStore';
import { supabase } from '../../supabaseClient';


interface Banner {
  id: number;
  name: string;
  imageUrl: string;
  description: string;
  secondaryDescription: string;
  assetType: string;
  isActive: boolean;
  displayOrder: number;
  screenId: number;
  screenName: string;
}

export const useTenantBanners = (onlyActive = true) => {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
    const tenantId = useAuthStore((state) => state.tenantId);

  const fetchBanners = useCallback(async () => {
    if (!tenantId) {
      setError('Tenant ID is required');
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error } = await supabase.functions.invoke('get-tenant-banners', {
      body: { tenantId, onlyActive },
    });

    if (error) {
      console.error('Invoke error:', error);
      setError(error.message || 'Something went wrong');
    } else {
      setBanners(data || []);
    }

    setLoading(false);
  }, [tenantId, onlyActive]);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  return {
    banners,
    loading,
    error,
    refetch: fetchBanners,
  };
};

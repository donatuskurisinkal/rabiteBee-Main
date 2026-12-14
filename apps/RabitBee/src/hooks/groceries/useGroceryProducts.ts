import { supabase } from '../../../supabaseClient';
import { useAuthStore } from '../../stores/useAuthStore';
import { GroceryProductsResponse, PaginationInfo, Product } from '../../types/Groceries/IProduct';
import { useState, useEffect, useCallback } from 'react';


interface UseGroceryProductsProps {
  categoryId?: string | null;
  search?: string;
  pageSize?: number;
}

export const useGroceryProducts = ({
  categoryId = '',
  search = '',
  pageSize = 12
}: UseGroceryProductsProps) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);

   const tenantId = useAuthStore.getState().tenantId; 

  const fetchProducts = useCallback(async (reset = false) => {
    if (loading || (!hasMore && !reset)) return;

    setLoading(true);
    setError(null);

    const currentPage = reset ? 1 : page;

    const { data, error } = await supabase.functions.invoke<GroceryProductsResponse>('get-grocery-products', {
      body: {
        tenantId,
        page: currentPage,
        pageSize,
        categoryId: categoryId,
        search: search
      }
    });

    if (error) {
      setError(error.message || 'Server error');
    } else if (!data) {
      setError('No response from server');
    } else if (!data.data || !data.pagination) {
      setError('Unexpected response structure');
    } else {
      const fetchedProducts = data.data;
      const paginationInfo = data.pagination;

      if (reset) {
        setProducts(fetchedProducts);
      } else {
        setProducts((prev) => [...prev, ...fetchedProducts]);
      }

      setPagination(paginationInfo);
      setHasMore(currentPage < paginationInfo.totalPages);
      if (!reset) setPage(currentPage + 1);
    }

    setLoading(false);
  }, [tenantId, categoryId, search, page, pageSize, loading, hasMore]);

  // Fetch on initial load or when filters/search change
  useEffect(() => {
    fetchProducts(true);
  }, [tenantId, categoryId, search]);

  const refetch = () => {
    setPage(1);
    setHasMore(true);
    fetchProducts(true);
  };

  return {
    products,
    loading,
    error,
    hasMore,
    pagination,
    fetchMore: () => fetchProducts(),
    refetch
  };
};

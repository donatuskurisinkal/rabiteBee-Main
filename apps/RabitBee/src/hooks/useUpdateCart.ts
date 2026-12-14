import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { supabase } from '../../supabaseClient';



export type UpdateCartItemPayload = {
  id: string; // cart_items.id (primary key)
  quantity?: number;
  notes?: string;
  selected_addons?: any; // Adjust shape based on your schema
  delete?: boolean;
};

export function useUpdateCartItem() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateCartItem = useCallback(
    async (rawPayload: UpdateCartItemPayload) => {
      setLoading(true);
      setError(null);

      try {
        // Get current session so we can pass the JWT to the Edge Function
        const { data: sessionData, error: sessionError } =
          await supabase.auth.getSession();

        if (sessionError || !sessionData?.session) {
          console.error('Auth session error:', sessionError);
          Alert.alert('Error', 'User is not authenticated');
          setLoading(false);
          setError('User is not authenticated');
          return null;
        }

        const { session } = sessionData;

        // Normalize payload according to Edge Function contract
        const payload: UpdateCartItemPayload = { ...rawPayload };

        if (!payload.id) {
          console.error('Missing cart item id in updateCartItem payload');
          setLoading(false);
          setError('Cart item id is required');
          return null;
        }

        // If quantity is explicitly 0 and delete flag is not set,
        // treat it as a delete operation for convenience:
        if (payload.quantity === 0 && payload.delete === undefined) {
          payload.delete = true;
          delete payload.quantity;
        }

        const { data, error: fnError } = await supabase.functions.invoke(
          'update-cart-item',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
            body: payload,
          }
        );

        if (fnError) {
          console.error('Supabase Function Error (update-cart-item):', fnError);
          const message = fnError.message ?? 'Failed to update cart item';
          setError(message);
          Alert.alert('Error', message);
          setLoading(false);
          return null;
        }

        setLoading(false);
        return data;
      } catch (err: any) {
        console.error('Unexpected error in useUpdateCartItem:', err);
        const message = err?.message ?? 'Unexpected error';
        setError(message);
        Alert.alert('Error', message);
        setLoading(false);
        return null;
      }
    },
    []
  );

  return {
    updateCartItem,
    loading,
    error,
  };
}

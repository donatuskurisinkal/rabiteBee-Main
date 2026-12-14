// hooks/useAddToCart.ts

import { useState } from 'react';
import { Alert } from 'react-native';
import { useAuthStore } from '../stores/useAuthStore';
import { supabase } from '../../supabaseClient';
import { OrderType } from '../types/enum';


export type AddToCartPayload = {
  menu_item_id?: string;
  product_id?: string;
  order_type: OrderType | 'food' | 'grocery';
  quantity: number;
  notes?: string;
  selected_addons?: any[];
  tenant_id?: string;
};

export const useAddToCart = () => {
  const [loading, setLoading] = useState(false);
  const tenantId = useAuthStore((state: any) => state.tenantId);

  const addToCart = async (payload: AddToCartPayload, itemDetails: any) => {
    const { data } = await supabase.auth.getSession();
    console.log("hitting");
    const session = data?.session;
    var user_id = session?.user.id;


    if (!session?.access_token) {
      Alert.alert('Error', 'User is not authenticated');
      return;
    }

    setLoading(true);

    try {

        if (payload.quantity === 0) {
            // 🗑️ DELETE from DB
            const { error } = await supabase
              .from('cart_items')
              .delete()
              .eq('menu_item_id', payload.menu_item_id)
              .eq('user_id', user_id)
              .eq('tenant_id', tenantId);
    
            if (error) throw error;
            return;
          }
    
        const normalizedPayload = {
            ...payload,
            order_type: payload.order_type === OrderType.Grocery ? OrderType.Grocery : OrderType.Food,
            user_id: user_id,
            tenant_id : tenantId
          };
          

      const response = await supabase.functions.invoke('save-cart-item', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: normalizedPayload,
      });

      console.log(response, 'add to cart');

      if (response.error) {
        console.error('Supabase Function Error:', response.error);
        Alert.alert('Error', response.error.message || 'Failed to add to cart');
      } else {
        // Update Zustand store
     
      }
    } catch (err: any) {
      console.error('Unexpected Error:', err);
      Alert.alert('Error', err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return {
    addToCart,
    loading,
  };
};

export interface PlaceOrderPayload {                  // UUID
    order_type: OrderType;
    promo_code_id?: string;             // UUID (optional)
    total_amount: number;               // before discount
    discount: number;                   // discount applied
    final_amount: number;               // after discount
    payment_mode: 'cash' | 'upi' | 'card' | 'wallet'; // can be extended
    payment_status: 'pending' | 'paid' | 'failed';
    status: 'pending' | 'confirmed' | 'cancelled' | 'delivered'; // initial: pending
    isScheduled: boolean;
    user_latitude: number;              // up to 6 decimal places for GPS
    user_longitude: number;
    tag: string;
    note_for_delivery?: string;         // optional delivery instruction
    note?: string;                      // general notes
  }

  export interface OrderItem {
  menu_item_id: string;
  product_id: string;
  restaurant_id?: string;
  quantity: number;
  price: number;
  notes?: string;
  addons?: any[];
}

export interface CreateOrderInput {
  order_type: OrderType;
  user_address: string;
  user_latitude: number;
  user_longitude: number;
  delivery_tip?: number;
  delivery_charge?: number;
  gst_amount?: number;
  platform_fee?: number;
  promo_code_id?: string;
  note_for_delivery?: string;
  payment_mode: string;
  is_scheduled?: boolean;
  scheduled_at?: string;
  items: OrderItem[];
}

  

export type OrderType = 'food' | 'grocery';
export type PaymentMode = 'cash' | 'upi' | 'card' | 'wallet';
export type PaymentStatus = 'pending' | 'paid' | 'failed';
export type OrderStatus = 'pending' | 'confirmed' | 'cancelled' | 'delivered';

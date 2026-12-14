import { OrderType } from "../enum";


export type CartItem = {
  id: string;
  name: string;
  price: number;
  qty: number;
  type: OrderType | 'food' | 'grocery';
  image?: string;
  description?: string;
  offerPrice?: number;
  isCustomizable?: boolean;
  tags?: string[];
  tenant_id?: string;

  variantId?: string;       // <-- MUST HAVE
  variantLabel?: string;    // Optional
  restaurant?: {
    id: string;
    name: string;
    latitude?: number;
    longitude?: number;
  } | null;
};


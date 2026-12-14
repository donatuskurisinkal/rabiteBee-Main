import { ImageSourcePropType } from "react-native";

export interface ComboItem {
    product_name: string;
    quantity: number;
    unit: string;
  }
  
  export interface Product {
    id: number;
    name: string;
    ml_name: string;
    category: string;
    provider: string;
    price: number;
    offer_price: number | null;
    unit: string;
    stock_quantity: number;
    discount: number;
    tags: string[];
    is_active: boolean;
    is_coming_soon: boolean;
    is_popular: boolean;
    is_flash_deal: boolean;
    quantity: number;
    image_url: ImageSourcePropType;
    combo: {
      is_combo: true;
      items: ComboItem[];
    } | null;
  }
  
  export interface PaginationInfo {
    currentPage: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  }

  
  export interface GroceryProductsResponse {
    data: Product[];
    pagination: PaginationInfo;
  }
  
  export interface GroceryProductsErrorResponse {
    error: string;
  }
  
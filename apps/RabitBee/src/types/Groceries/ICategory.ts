interface Subcategory {
    id: number;
    name: string;
  }
  
  interface Category {
    id: number;
    name: string;
    display_order: number;
    is_active: boolean;
    icon_url: string;
    subcategories: Subcategory[];
  }
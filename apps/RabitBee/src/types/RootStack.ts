// src/types/Navigation.ts
import { NavigatorScreenParams } from '@react-navigation/native';

/** 1) Root stack: includes everything, and embeds the bottom-tab navigator under "RootTabs" */
export type RootStackParamList = {
  SplashRedirector: undefined;
  Login:           undefined;
  User:            undefined;
  Logout:          undefined;
  Restaurant:      undefined;
  GoldenSpoonScreen: undefined;
  RootTabs:        NavigatorScreenParams<RootTabsParamList>;
};

/** 2) Bottom tabs: each tab either points to its own stack (NavigatorScreenParams<…>) or has no children */
export type RootTabsParamList = {
  HomeTab:       NavigatorScreenParams<HomeTabStackParamList>;
  OffersTab:     undefined;
  CartTab:       NavigatorScreenParams<CartStackParamList>;
  OrdersTab:     NavigatorScreenParams<OrdersStackParamList>;
  AccountTab:    undefined;
};

export type CartStackParamList = {
  Cart: undefined;
  Checkout: undefined;
  UPI: {
    amount: number;
    breakdown?: any;
  };
};


/** 3a) Screens under HomeTab */
export type HomeTabStackParamList = {
  HomeScreen:      undefined;                      // your main home feed
  GoldenSpoonScreen:        { restaurantId: string };       // tap from Home → FoodMenu
  MenuCardScreen:  { restaurantId: string };       // tap from FoodMenu → MenuCardScreen
};

/** 3b) Screens under OrdersTab */
export type OrdersStackParamList = {
  OrdersScreen:  undefined;  // list of orders
  BookCarWash:   undefined;
  BookSaloon:    undefined;
};

/** 3c) Screens under GroceriesTab */
export type GroceriesStackParamList = {
  Groceries:     undefined;
};

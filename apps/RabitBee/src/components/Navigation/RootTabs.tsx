import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";


/* screens */

import BottomNavigationBar from "../BottomNavigationBar";
import SearchResultsScreen from "../../screens/SearchResult";


import MyOrders from "../../screens/MyOrders";
import Restaraunt from "../../screens/Restaraunt";
import Groceries from "../../screens/Groceries";




import OfferScreen from "../../screens/Offers";
import OrderDetailsScreen from "../../screens/MyOrders";
import FoodMenuScreen from "../../screens/FoodMenuScreen";
import PremiumLocationSelect from "../../screens/PremiumLocationSelect";
import HomeScreen from "../../screens/HomeScreen";
import CartScreen from "../../screens/Cart";
import CheckoutScreen from "../../screens/Checkout";
import CustomPayment from "../../screens/CustomPayment";



const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

/** ─ Home stack ─ */
const HomeStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Home" component={HomeScreen} />
    <Stack.Screen name="Restaurant" component={Restaraunt} />
    <Stack.Screen name="GoldenSpoonScreen" component={FoodMenuScreen} />
    <Stack.Screen name="PremiumLocationSelect" component={PremiumLocationSelect} />
    {/* <Stack.Screen name="BookCarWash" component={BookCarWash} /> */}
    <Stack.Screen name="Groceries" component={Groceries} />
    {/* <Stack.Screen name="SaloonMain" component={SaloonMain} /> */}
    {/* <Stack.Screen name="Saloon" component={Saloon} /> */}
    {/* <Stack.Screen name="EcoDrop" component={ScrapBox} /> */}
    <Stack.Screen name="SearchResult" component={SearchResultsScreen} />


  </Stack.Navigator>
);

/** ─ Orders stack ─ */
const OffersStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Home" component={OfferScreen} />
  </Stack.Navigator>
);

/** ─ Groceries stack ─ */
const OrdersStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Orders" component={MyOrders} />
  </Stack.Navigator>
);

const CartStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Cart" component={CartScreen} />
    <Stack.Screen name="Checkout" component={CheckoutScreen} />
    <Stack.Screen name="UPI" component={CustomPayment} />
  </Stack.Navigator>
);

export default function RootTabs() {
  return (

    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props: any) => <BottomNavigationBar {...props} />}
    >
      <Tab.Screen name="HomeTab" component={HomeStack} />
      <Tab.Screen name="OffersTab" component={OffersStack} />
      <Tab.Screen name="CartTab" component={CartStack} />
      <Tab.Screen name="OrdersTab" component={OrdersStack} />
      <Tab.Screen name="AccountTab" component={OrderDetailsScreen} />
    </Tab.Navigator>
  );
}

import React, { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Toast from "react-native-toast-message";

import { supabase } from "./supabaseClient";
import { useAuthStore } from "./src/stores/useAuthStore";
import { useToast } from "./src/hooks/useToast";


// screens
import LoginScreen from "./src/screens/LoginScreen";
import UserScreen from "./src/screens/UserScreen";
import RootTabs from "./src/components/Navigation/RootTabs";


//@ts-ignore
const Stack = createNativeStackNavigator<RootStack>();

export default function App() {

  
  const {
    user,
    session,
    initialized,
    tenantId,
    setSession,
    setUser,
    setInitialized,
    setTenantId,
  } = useAuthStore();

  const [userExists, setUserExists] = useState<boolean | null>(null);
  const { toast } = useToast();

  /** ───────────────────────  auth bootstrap  ─────────────────────── */
  useEffect(() => {
    const initAuth = async () => {
      let retries = 3;
      let sessionData = null;
      while (retries--) {
        const { data } = await supabase.auth.getSession();
        sessionData = data.session;
        console.log("Session:", data.session);
        if (sessionData) break;
          await new Promise<void>((resolve) => setTimeout(resolve, 300));
      }
  
      if (sessionData) {
        setSession(sessionData);
        setUser(sessionData.user);

        // after setUser(sessionData.user)
const { data: userRow, error } = await supabase
.from("users")
.select("tenant_id")
.eq("id", sessionData.user.id)
.single();

setTenantId(userRow?.tenant_id || null);

      } else {
        setSession(null);
        setUser(null);
      }
  
      setInitialized(true);
    };
  
    initAuth();
  
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      setSession(session);
      setUser(session?.user ?? null);
    });
  
    return () => listener.subscription.unsubscribe();
  }, []);
  

  /** ───────────────────────  user-table check  ─────────────────────── */
  useEffect(() => {
    const checkUser = async () => {
      if (!user) return setUserExists(null);
      try {
        const { data, error } = await supabase
          .from("users")
          .select("*")
          .eq("id", user.id)
          .single();
        setUserExists(!error && !!data);
      } catch (err) {
        console.error("User table check failed", err);
        toast({
          type: "error",
          title: "User Check Failed",
          description: "Could not verify user in database",
        });
        setUserExists(null);
      }
    };
    checkUser();
  }, [user]);

  /** ───────────────────────  suspense  ─────────────────────── */
  if (!initialized || (session && userExists === null)) return null;
  /** ───────────────────────  navigation tree  ─────────────────────── */
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {!session ? (
            <Stack.Screen name="Login" component={LoginScreen} />
          ) : userExists === false ? (
            <Stack.Screen name="User" component={UserScreen} />
          ) : tenantId ? (
            /** ✅ authorised flow → bottom tabs */
            <Stack.Screen name="RootTabs" component={RootTabs} />
   
          ) : (
            <Stack.Screen name="Logout" component={RootTabs} />
          )}

          {/* full-screen flows that should sit ABOVE tabs */}
          {/* <Stack.Screen name="BookCarWash" component={BookCarWash} /> */}
          {/* <Stack.Screen name="BookSaloon" component={BookSaloon} />
          <Stack.Screen name="Groceries" component={Groceries} /> */}
        </Stack.Navigator>
      </NavigationContainer>
      <Toast />
    </GestureHandlerRootView>
  );
}

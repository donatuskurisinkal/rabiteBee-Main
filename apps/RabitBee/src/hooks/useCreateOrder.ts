import { useAuthStore } from "../stores/useAuthStore";
import { CreateOrderInput } from "../types/Orders/PlaceOrder";
import { useState } from "react";
import { supabase } from "../../supabaseClient";
import { Alert } from "react-native";

export const useCreateOrder = () => {
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const tenantId: string = useAuthStore((state) => state.tenantId) ?? "";

  const createOrder = async (input: CreateOrderInput) => {
    // Get current session to extract access token
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session) {
      console.error("Session error:", sessionError);
      Alert.alert("Authentication Error", "User is not authenticated");
      return;
    }

    const token = session.access_token;

    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase.functions.invoke("create-order", {
        body: input,
        headers: {
          Authorization: `Bearer ${token}`,
           'x-tenant-id': tenantId  
        },
      });

      if (error) {
        setError(error.message);
        setResponse(null);
        console.error("Order creation error:", error);
        throw error;
      } else {
        setResponse(data);
        return data;
      }
    } catch (err: any) {
      console.error("Unexpected error:", err);
      setError(err.message || "Unexpected error occurred");
      setResponse(null);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    createOrder,
    loading,
    response,
    error,
  };
};

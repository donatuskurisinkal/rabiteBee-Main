
import { useState, useEffect } from "react";
import { useAuthStore } from "../stores/useAuthStore";
import { supabase } from "../../supabaseClient";


interface Address {
  id: string;
  address: string;
  latitude: number;
  longitude: number;
  tag: string;
  is_default: boolean;
}

interface UseUserAddressesResult {
  addresses: Address[] | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export const useUserAddresses = (): UseUserAddressesResult => {
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAddresses = async () => {
    setLoading(true);
    setError(null);

    let userId = useAuthStore.getState().user?.id;
    if (!userId) {
      const { data: sessionData } = await supabase.auth.getSession();
      userId = sessionData?.session?.user?.id;
    }

    if (!userId) {
      setAddresses([]);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase.functions.invoke(
      `get-user-addresses?userId=${userId}`,
      {
        method: "GET",
      }
    );

    if (error) {
      setError(error.message);
      setAddresses(null);
    } else {
      setAddresses(Array.isArray(data) ? data : []);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  return { addresses, loading, error, refetch: fetchAddresses };
};

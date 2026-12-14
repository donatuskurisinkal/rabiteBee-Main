import { supabase } from "../../../supabaseClient";
import { useAuthStore } from "../../stores/useAuthStore";



/**
 * Fetches wash services using tenantId from the global store.
 *
 * @returns {Promise<Object>} - Response object with success flag and error or data
 */
export const getWashServices = async () => {
  try {
    const tenantId = useAuthStore.getState().tenantId;  // Notice: .getState() for usage outside React components

    console.log("Tenant ID in getWashServices:", tenantId);  // Debug log to check tenantId value before making the API call
    if (!tenantId) {
      console.error("Tenant ID is not available.");
      return { success: false, error: "Missing tenantId" };
    }

    const { data, error } = await supabase.functions.invoke(`get-wash-services?tenantId=${tenantId}`, {
        method: 'GET',   
      });

    if (error) {
      console.error("Error calling get-wash-services:", error);
      return { success: false, error };
    }

    console.log("Fetched wash services successfully:", data);
    return { success: true, data };
  } catch (err) {
    console.error("Exception in getWashServices:", err);
    return { success: false, error: err };
  }
};

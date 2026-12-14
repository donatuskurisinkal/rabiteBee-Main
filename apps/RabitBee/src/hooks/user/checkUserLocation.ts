import { supabase } from "../../../supabaseClient";


/**
 * Calls the check-user-location Supabase Edge Function to see if the user's
 * location is within a 1km radius of their saved location. Returns a boolean
 * success flag and an error or data object.
 *
 * @example
 * const locationCheck = await checkUserLocation({
 *   userId: "1234567890",
 *   latitude: 40.7128,
 *   longitude: -74.0060,
 * });
 *
 * if (locationCheck.success) {
 *   console.log("User is in valid location", locationCheck.data);
 * } else {
 *   console.error("Error checking user location", locationCheck.error);
 * }
 *
 * @param {Object} options - Location check options
 * @param {string} options.userId - Supabase user ID
 * @param {number} options.latitude - Latitude of user's location
 * @param {number} options.longitude - Longitude of user's location
 * @returns {Promise<Object>} - Response object with success flag and error or data
 */
export const checkUserLocation = async ({
  userId,
  latitude,
  longitude,
}: {
  userId: string;
  latitude: number;
  longitude: number;
}) => {
  try {
    const { data, error } = await supabase.functions.invoke("check-user-location", {
      body: {
        userId,
        latitude,
        longitude,
      },
    });

    if (error) {
      console.error("Error calling check-user-location:", error);
     
      return { success: false, error };
    }

    console.log("Location check successful:", data);

    return { success: true, data };
  } catch (err) {
    
    console.error("Exception in checkUserLocation:", err);
   
    return { success: false, error: err };
  }
};

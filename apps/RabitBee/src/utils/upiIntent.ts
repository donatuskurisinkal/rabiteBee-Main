import { Linking } from "react-native";

export const openUPIApp = async (
  url: string,
  provider?: "gpay" | "phonepe" | "paytm"
) => {

  // Optional: If you want to route to specific apps
  if (provider === "gpay") {
    // Google Pay
    return Linking.openURL(url + "&app_package=com.google.android.apps.nbu.paisa.user");
  }

  if (provider === "phonepe") {
    return Linking.openURL(url + "&app_package=com.phonepe.app");
  }

  if (provider === "paytm") {
    return Linking.openURL(url + "&app_package=net.one97.paytm");
  }

  // Default fallback → open any UPI app
  return Linking.openURL(url);
};

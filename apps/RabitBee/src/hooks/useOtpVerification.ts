import { useState } from "react";
import Toast from "react-native-toast-message";
import { supabase } from "../../supabaseClient";

export function UseOtpVerification() {
  const [isLoading, setIsLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  const sendOtp = async (phoneNumber: string) => {
    try {
      setIsLoading(true);
      console.log(`Requesting OTP for phone: ${phoneNumber}`);

      const { data, error } = await supabase.auth.signInWithOtp({
        phone: phoneNumber,
        options: {
          shouldCreateUser: true,
        },
      });

      if (error) {
        console.error("Error sending OTP:", error);
        Toast.show({
          type: "error",
          text1: "Error",
          text2: error.message || "Failed to send verification code",
        });
        return { success: false, error };
      }

      console.log("OTP send response:", data);
      setOtpSent(true);

      Toast.show({
        type: "success",
        text1: "Verification Code Sent",
        text2: `We've sent a verification code to ${phoneNumber}`,
      });

      return { success: true, data };
    } catch (error) {
      console.error("Exception sending OTP:", error);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Something went wrong while sending the verification code",
      });
      return { success: false, error };
    } finally {
      setIsLoading(false);
    }
  };

  const verifyOtp = async (phoneNumber: string, otp: string) => {
    try {
      setIsLoading(true);
      console.log(`Verifying OTP for phone: ${phoneNumber}, OTP: ${otp}`);

      const { data, error } = await supabase.auth.verifyOtp({
        phone: phoneNumber,
        token: otp,
        type: "sms",
      });

      if (error) {
        console.error("Error verifying OTP:", error);
        Toast.show({
          type: "error",
          text1: "Verification Failed",
          text2: error.message || "Failed to verify code",
        });
        return { success: false, error };
      }

      console.log("OTP verification response:", data);

      Toast.show({
        type: "success",
        text1: "Verification Successful",
        text2: "Your phone number has been verified",
      });

      return { success: true, session: data.session, user: data.user };
    } catch (error) {
      console.error("Exception verifying OTP:", error);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Something went wrong during verification",
      });
      return { success: false, error };
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    otpSent,
    sendOtp,
    verifyOtp,
    setOtpSent,
  };
}

export default UseOtpVerification;

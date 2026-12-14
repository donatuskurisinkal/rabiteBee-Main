// adjust import as needed

import { supabase } from "../../supabaseClient";



interface InitiateUPIPaymentProps {
  vpa: string;
  order_id: string;
  amount: number; // in paise
}

export const useInitiateUPIPayment = () => {
  const initiatePayment = async ({ vpa, order_id, amount }: InitiateUPIPaymentProps) => {
    const { data, error } = await supabase.functions.invoke("initiate-upi-payment", {
      body: {
        vpa,
        order_id,
        amount,
      },
    });

    if (error) {
      console.error("UPI collect request failed:", error);
      throw new Error(error.message || "Unable to initiate UPI payment");
    }

    console.log("razorpay response", data);
    return data; // Razorpay payment object
  };

  return { initiatePayment };
};

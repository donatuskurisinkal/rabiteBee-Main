import { supabase } from "../../supabaseClient";


// hooks/useCreateRazorpayOrder.ts
export const useCreateRazorpayOrder = () => {
  const createOrder = async (
    amountInPaise: number,
    receipt: string,
    notes: Record<string, string> = {}
  ) => {
    try {
      const { data, error } = await supabase.functions.invoke(
        "create-razorpay-order",
        {
          body: {
            amount: amountInPaise,
            currency: "INR",
            receipt,
            notes,
          },
        }
      );

      if (error) {
        throw new Error(error?.message || "Failed to create Razorpay order");
      }

      console.log("create order payment", data);

      return data;
    } catch (error: any) {
      console.error("Create Razorpay order failed:", error);
      throw error;
    }
  };

  return { createOrder };
};

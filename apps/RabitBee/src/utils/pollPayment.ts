import { SUPABASE_URL } from '@env';

export const pollPaymentStatus = (orderId: string, callback: (status: string) => void) => {
  const interval = setInterval(async () => {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/functions/v1/check-payment-status?order_id=${orderId}`
      );
      const data = await res.json();

      if (data.status === "paid") {
        clearInterval(interval);
        callback("paid");
      } else if (data.status === "failed") {
        clearInterval(interval);
        callback("failed");
      }
    } catch (e) {
      console.error("Polling error", e);
    }
  }, 2000);
};

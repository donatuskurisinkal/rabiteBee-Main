import RazorpayCheckout from 'react-native-razorpay';

export default async function handlePayNow(orderId: string, amountInPaise: number, userEmail: string, userContact: string) {
  const options = {
    description: 'Order Payment',
    image: 'https://your-logo-url.com/logo.png',
    currency: 'INR',
    key: 'rzp_test_aa4oz8UbGOL3kA', // only public key here
    amount: amountInPaise,
    name: 'Your App Name',
    order_id: orderId,
    prefill: {
      email: userEmail,
      contact: userContact,
    },
    theme: { color: '#1F365E' },
  };

  RazorpayCheckout.open(options)
    .then((data) => {
      // ✅ Payment success
      console.log('Success:', data.razorpay_payment_id);
      // Store to Supabase: order status = paid
    })
    .catch((error) => {
      // ❌ Payment failed
      console.warn('Payment failed', error);
      // Update Supabase order status = failed/cancelled
    });
}

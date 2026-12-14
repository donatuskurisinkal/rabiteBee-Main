import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TextInput,
  Platform,
  ScrollView,
  Modal,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import LinearGradient from 'react-native-linear-gradient';

import { useAuthStore } from "../stores/useAuthStore";
import { openUPIApp } from "../utils/upiIntent";
import { pollPaymentStatus } from "../utils/pollPayment";
import {
  CompositeNavigationProp,
  useNavigation,
} from "@react-navigation/native";
import { useCreateRazorpayOrder } from "../hooks/useCreateRazorpaymentOrder";
import { RootTabsParamList } from "../types/RootStack";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import Ionicons from "react-native-vector-icons/Ionicons";
import { useCartStore } from "../stores/useCartStore";

// TYPES
type NavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<RootTabsParamList>,
  NativeStackNavigationProp<any>
>;

interface PaymentScreenProps {
  route: any;
}

const MERCHANT_VPA = "donudotz-3@okaxis";
const MERCHANT_NAME = "JOSEPH DONATUS KA";

const labelMap: Record<string, string> = {
  deliveryCharge: "Delivery Charge",
  discount: "Discount Applied",
  taxableAmount: "Taxable Amount",
  gstAmount: "GST (5%)",
  platformFee: "Platform Fee",
  finalAmount: "Total Payable",
};

const COLORS = {
  PRIMARY: "#0E1A33",
  ACCENT: "#F4C542",
  BACKGROUND: "#F4F7FB",
  WHITE: "#FFFFFF",
  TEXT_DARK: "#0E1A33",
  TEXT_MUTED: "#64748B",
  BORDER: "#E2E8F0",
  GOLD: "#F4C542",
  SUCCESS: "#10B981",
};

const popularBanks = [
  { id: "sbi", name: "SBI", label: "State Bank of India", color: "#00baff" },
  { id: "hdfc", name: "HDFC", label: "HDFC Bank", color: "#004c8f" },
  { id: "icici", name: "ICICI", label: "ICICI Bank", color: "#f58220" },
  { id: "axis", name: "AXIS", label: "Axis Bank", color: "#97144d" },
];

export default function PaymentScreen({ route }: PaymentScreenProps) {
  const navigation = useNavigation<NavigationProp>();
  const { amount, breakdown } = route.params;
  const { createOrder: createRzpOrder } = useCreateRazorpayOrder();
  const clearCart = useCartStore((s) => s.clearCart);

  const [loading, setLoading] = useState(false);
  const [selectedMethodGroup, setSelectedMethodGroup] = useState<
    "UPI" | "CARD" | "NETBANKING"
  >("UPI");
  const [upiId, setUpiId] = useState("");
  const [isCollectLoading, setIsCollectLoading] = useState(false);
  const [isIntentLoading, setIsIntentLoading] = useState(false);
  const [showBreakdownSheet, setShowBreakdownSheet] = useState(false);
  
  // Card mock state
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardName, setCardName] = useState("");

  // Netbanking mock state
  const [selectedBankId, setSelectedBankId] = useState<string | null>(null);

  const user = useAuthStore((s) => s.user);
  const email = user?.email ?? "guest@example.com";
  const phone = user?.phone ?? "9999999999";

  const isAndroid = Platform.OS === "android";
  const formattedAmount = `₹${amount.toFixed(2)}`;

  // ---------------- PAYMENT HELPERS ----------------

  const handlePaymentSuccess = () => {
    clearCart();
    Alert.alert("Payment Successful", "Your order has been placed.", [
      {
        text: "OK",
        onPress: () => {
          (navigation as any).reset({
            index: 0,
            routes: [{ name: "Cart" }],
          });
          navigation.navigate("OrdersTab" as never);
        },
      },
    ]);
  };

  const handlePaymentFailure = (msg?: string) => {
    Alert.alert("Payment Failed", msg ?? "Please try again.");
  };

  const startPollingStatus = (orderId: string) => {
    setLoading(true);
    pollPaymentStatus(orderId, (status) => {
      setIsIntentLoading(false);
      setIsCollectLoading(false);
      setLoading(false);

      if (["paid", "captured", "success"].includes(status)) {
        handlePaymentSuccess();
      } else {
        handlePaymentFailure("Payment not completed.");
      }
    });
  };

  // ---------------- UPI INTENT ----------------

  const startUPIIntentPayment = async (
    provider: "gpay" | "phonepe" | "paytm"
  ) => {
    if (!isAndroid) {
      Alert.alert("Not supported", "Use UPI ID on iOS.");
      return;
    }

    try {
      setIsIntentLoading(true);

      const paise = Math.round(amount * 100);
      const order = await createRzpOrder(
        paise,
        "receipt_food_order_upi_intent"
      );
      const orderId = order.id;

      const upiURL = `upi://pay?pa=${MERCHANT_VPA}&pn=${encodeURIComponent(
        MERCHANT_NAME
      )}&am=${amount}&cu=INR&tr=${orderId}`;

      await openUPIApp(upiURL, provider);
      startPollingStatus(orderId);
    } catch (e) {
      console.log("Intent error:", e);
      setIsIntentLoading(false);
      handlePaymentFailure();
    }
  };

  // ---------------- UPI COLLECT ----------------

  const validateUpiId = (id: string) =>
    /^[\w.\-]{2,256}@[a-zA-Z]{2,64}$/.test(id.trim());

  const sendUpiCollectRequest = async (orderId: string, upi: string) => {
    await fetch("https://your-api.com/payments/upi-collect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, upiId: upi, amount, email, phone }),
    });
  };

  const startUPICollectPayment = async () => {
    if (!validateUpiId(upiId)) {
      Alert.alert("Invalid UPI ID", "Enter a valid UPI ID (example: name@okaxis)");
      return;
    }

    try {
      setIsCollectLoading(true);

      const paise = Math.round(amount * 100);
      const order = await createRzpOrder(paise, "upi_collect");
      const orderId = order.id;

      await sendUpiCollectRequest(orderId, upiId.trim());

      Alert.alert("Approve Payment", "Please approve the UPI collect request.");
      startPollingStatus(orderId);
    } catch (e) {
      console.log("Collect error:", e);
      setIsCollectLoading(false);
      handlePaymentFailure("Could not initiate UPI Collect.");
    }
  };

  // ---------------- CARD & NETBANKING ----------------

  const handleCardPayment = () => {
    if (!cardNumber || !cardExpiry || !cardCvv || !cardName) {
      Alert.alert("Missing Details", "Please fill in all card details.");
      return;
    }
    Alert.alert("Card Processing", "Mock card payment initiated.");
  };

  const handleNetbankingPayment = () => {
    if (!selectedBankId) {
      Alert.alert("Select Bank", "Please select a bank from the popular banks list.");
      return;
    }
    Alert.alert("Netbanking Processing", `Mock Netbanking initiated for bank ID: ${selectedBankId}`);
  };

  // ---------------- AMAZON STYLE BREAKDOWN BOTTOM SHEET ----------------

  const renderBreakdownSheet = () => (
    <Modal
      visible={showBreakdownSheet}
      animationType="slide"
      transparent
      onRequestClose={() => setShowBreakdownSheet(false)}
    >
      {/* DIM BACKGROUND */}
      <Pressable
        onPress={() => setShowBreakdownSheet(false)}
        style={{
          flex: 1,
          backgroundColor: "rgba(14, 26, 51, 0.4)",
        }}
      />

      {/* BOTTOM SHEET */}
      <View style={styles.sheetContainer}>
        {/* Grab bar */}
        <View style={styles.sheetHandle} />

        <Text style={styles.sheetTitle}>Bill Breakdown</Text>

        {/* Scrollable list */}
        <ScrollView
          style={{ marginTop: 14 }}
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          {breakdown &&
            Object.entries(breakdown).map(([label, value]) => (
              <View key={label} style={styles.sheetItemRow}>
                <Text style={styles.sheetItemLabel}>
                  {labelMap[label] || label}
                </Text>
                <Text style={styles.sheetItemValue}>
                  ₹{Number(value).toFixed(2)}
                </Text>
              </View>
            ))}
        </ScrollView>

        {/* Total */}
        <View style={styles.sheetTotalRow}>
          <Text style={styles.sheetTotalLabel}>Total Amount</Text>
          <Text style={styles.sheetTotalValue}>₹{amount.toFixed(2)}</Text>
        </View>
      </View>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.root}>
      <LinearGradient
        colors={[COLORS.PRIMARY, "#1a2c4e", "#081022"]}
        style={styles.gradientHeader}
      >
        {/* HEADER */}
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color={COLORS.WHITE} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.headerTitle}>Complete Payment</Text>
            <View style={styles.secureBadge}>
              <Ionicons name="shield-checkmark" size={12} color={COLORS.SUCCESS} />
              <Text style={styles.secureText}>SECURE CHECKOUT</Text>
            </View>
          </View>

          <View style={styles.amountPill}>
            <Text style={styles.amountPillLabel}>Payable</Text>
            <Text style={styles.amountPillValue}>{formattedAmount}</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* ORDER SUMMARY */}
        <View style={styles.summaryRow}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={styles.summaryTitle}>Select Payment Method</Text>
            <Text style={styles.summarySubtitle}>
              Choose your preferred secure channel
            </Text>
          </View>

          {breakdown && (
            <TouchableOpacity
              style={styles.breakdownButton}
              onPress={() => setShowBreakdownSheet(true)}
            >
              <Ionicons name="receipt-outline" size={14} color={COLORS.ACCENT} style={{ marginRight: 4 }} />
              <Text style={styles.breakdownText}>View Details</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* PAYMENT METHOD TABS */}
        <View style={styles.methodTabs}>
          {[
            { key: "UPI", icon: "phone-portrait-outline", label: "UPI" },
            { key: "CARD", icon: "card-outline", label: "Cards" },
            { key: "NETBANKING", icon: "business-outline", label: "Net Bank" },
          ].map((tab) => {
            const isActive = selectedMethodGroup === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.methodTab,
                  isActive && styles.methodTabActive,
                ]}
                onPress={() =>
                  setSelectedMethodGroup(tab.key as "UPI" | "CARD" | "NETBANKING")
                }
              >
                <Ionicons
                  name={tab.icon}
                  size={16}
                  color={isActive ? COLORS.ACCENT : COLORS.TEXT_MUTED}
                  style={{ marginRight: 4 }}
                />
                <Text
                  style={[
                    styles.methodTabText,
                    isActive && styles.methodTabTextActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* UPI SECTION */}
        {selectedMethodGroup === "UPI" && (
          <>
            {/* UPI Apps */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Ionicons name="apps-outline" size={20} color={COLORS.PRIMARY} />
                <Text style={styles.cardTitle}>Pay via UPI Apps</Text>
              </View>
              <Text style={styles.cardSubtitle}>
                Select an app installed on your phone to pay instantly.
              </Text>

              {isAndroid ? (
                <View style={styles.rowWrap}>
                  {/* GPAY */}
                  <TouchableOpacity
                    style={styles.upiAppButton}
                    onPress={() => startUPIIntentPayment("gpay")}
                  >
                    <Ionicons name="logo-google" size={20} color="#4285F4" style={{ marginRight: 6 }} />
                    <Text style={styles.upiAppText}>Google Pay</Text>
                  </TouchableOpacity>

                  {/* PHONEPE */}
                  <TouchableOpacity
                    style={styles.upiAppButton}
                    onPress={() => startUPIIntentPayment("phonepe")}
                  >
                    <Ionicons name="wallet-outline" size={20} color="#5d3fd3" style={{ marginRight: 6 }} />
                    <Text style={styles.upiAppText}>PhonePe</Text>
                  </TouchableOpacity>

                  {/* PAYTM */}
                  <TouchableOpacity
                    style={styles.upiAppButton}
                    onPress={() => startUPIIntentPayment("paytm")}
                  >
                    <Ionicons name="card-outline" size={20} color="#00baf2" style={{ marginRight: 6 }} />
                    <Text style={styles.upiAppText}>Paytm</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.iosContainer}>
                  <Ionicons name="information-circle-outline" size={16} color={COLORS.TEXT_MUTED} />
                  <Text style={styles.helperText}>
                    Direct UPI app launching is supported on Android. Please use VPA / UPI ID verification below on iOS.
                  </Text>
                </View>
              )}
            </View>

            {/* UPI Collect */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Ionicons name="at-circle-outline" size={20} color={COLORS.PRIMARY} />
                <Text style={styles.cardTitle}>Pay via UPI ID</Text>
              </View>
              <Text style={styles.cardSubtitle}>
                Enter your VPA / UPI ID (e.g. mobile@upi or username@okhdfcbank).
              </Text>

              <View style={styles.upiInputRow}>
                <Ionicons name="at" size={18} color={COLORS.TEXT_MUTED} />
                <TextInput
                  style={styles.upiInput}
                  placeholder="Enter your UPI ID"
                  placeholderTextColor={COLORS.TEXT_MUTED}
                  value={upiId}
                  onChangeText={setUpiId}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  isCollectLoading && { opacity: 0.7 },
                ]}
                onPress={startUPICollectPayment}
                disabled={isCollectLoading}
              >
                {isCollectLoading ? (
                  <ActivityIndicator color={COLORS.WHITE} />
                ) : (
                  <>
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={18}
                      color={COLORS.WHITE}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.primaryButtonText}>
                      Verify and Pay via UPI ID
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* CARD SECTION */}
        {selectedMethodGroup === "CARD" && (
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Ionicons name="card-outline" size={20} color={COLORS.PRIMARY} />
              <Text style={styles.cardTitle}>Credit or Debit Cards</Text>
            </View>
            
            {/* Visual Card Mockup */}
            <LinearGradient
              colors={[COLORS.PRIMARY, "#1a2e57"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.mockCard}
            >
              <View style={styles.mockCardHeader}>
                <Ionicons name="wifi-outline" size={20} color={COLORS.WHITE} style={{ transform: [{ rotate: "90deg" }] }} />
                <Text style={styles.mockCardType}>PREMIUM PAY</Text>
              </View>
              <View style={styles.mockCardChip} />
              <Text style={styles.mockCardNumber}>
                {cardNumber ? cardNumber.replace(/(\d{4})/g, "$1 ").trim() : "••••  ••••  ••••  ••••"}
              </Text>
              <View style={styles.mockCardFooter}>
                <View>
                  <Text style={styles.mockCardLabel}>CARD HOLDER</Text>
                  <Text style={styles.mockCardValue}>
                    {cardName ? cardName.toUpperCase() : (user?.email ? user.email.split("@")[0].toUpperCase() : "GUEST CUSTOMER")}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={styles.mockCardLabel}>EXPIRES</Text>
                  <Text style={styles.mockCardValue}>{cardExpiry ? cardExpiry : "MM/YY"}</Text>
                </View>
              </View>
            </LinearGradient>

            {/* Fields */}
            <Text style={styles.inputLabel}>Card Number</Text>
            <View style={styles.cardInputRow}>
              <Ionicons name="card-outline" size={16} color={COLORS.TEXT_MUTED} style={{ marginRight: 8 }} />
              <TextInput
                style={styles.textInput}
                placeholder="16-digit card number"
                placeholderTextColor={COLORS.TEXT_MUTED}
                keyboardType="numeric"
                maxLength={16}
                value={cardNumber}
                onChangeText={setCardNumber}
              />
            </View>

            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 12 }}>
              <View style={{ width: "48%" }}>
                <Text style={styles.inputLabel}>Expiry Date</Text>
                <View style={styles.cardInputRow}>
                  <TextInput
                    style={styles.textInput}
                    placeholder="MM/YY"
                    placeholderTextColor={COLORS.TEXT_MUTED}
                    maxLength={5}
                    value={cardExpiry}
                    onChangeText={setCardExpiry}
                  />
                </View>
              </View>
              <View style={{ width: "48%" }}>
                <Text style={styles.inputLabel}>CVV / CVC</Text>
                <View style={styles.cardInputRow}>
                  <TextInput
                    style={styles.textInput}
                    placeholder="3 digits"
                    placeholderTextColor={COLORS.TEXT_MUTED}
                    keyboardType="numeric"
                    secureTextEntry
                    maxLength={3}
                    value={cardCvv}
                    onChangeText={setCardCvv}
                  />
                </View>
              </View>
            </View>

            <Text style={styles.inputLabel}>Name on Card</Text>
            <View style={[styles.cardInputRow, { marginBottom: 20 }]}>
              <TextInput
                style={styles.textInput}
                placeholder="Holder full name"
                placeholderTextColor={COLORS.TEXT_MUTED}
                value={cardName}
                onChangeText={setCardName}
              />
            </View>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleCardPayment}
            >
              <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.WHITE} style={{ marginRight: 6 }} />
              <Text style={styles.primaryButtonText}>Pay {formattedAmount}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* NETBANKING SECTION */}
        {selectedMethodGroup === "NETBANKING" && (
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Ionicons name="business-outline" size={20} color={COLORS.PRIMARY} />
              <Text style={styles.cardTitle}>Net Banking</Text>
            </View>
            <Text style={styles.cardSubtitle}>
              Select a popular bank or look up other banks below.
            </Text>

            {/* Popular Banks Grid */}
            <View style={styles.bankGrid}>
              {popularBanks.map((bank) => {
                const isSelected = selectedBankId === bank.id;
                return (
                  <TouchableOpacity
                    key={bank.id}
                    style={[
                      styles.bankGridCell,
                      isSelected && styles.bankGridCellActive,
                    ]}
                    onPress={() => setSelectedBankId(bank.id)}
                  >
                    <View style={[styles.bankLogoCircle, { backgroundColor: bank.color }]}>
                      <Text style={styles.bankLogoInitials}>{bank.name}</Text>
                    </View>
                    <Text style={[styles.bankGridLabel, isSelected && styles.bankGridLabelActive]}>
                      {bank.label}
                    </Text>
                    {isSelected && (
                      <Ionicons
                        name="checkmark-circle"
                        size={16}
                        color={COLORS.ACCENT}
                        style={styles.bankGridChecked}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[styles.primaryButton, { marginTop: 14 }]}
              onPress={handleNetbankingPayment}
            >
              <Ionicons name="globe-outline" size={18} color={COLORS.WHITE} style={{ marginRight: 6 }} />
              <Text style={styles.primaryButtonText}>Proceed to Bank</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* GLOBAL LOADER */}
        {loading && (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={COLORS.ACCENT} />
            <Text style={styles.loaderText}>Processing secure checkout…</Text>
          </View>
        )}

        {/* Security Seals */}
        <View style={styles.securitySealRow}>
          <Ionicons name="lock-closed" size={14} color={COLORS.TEXT_MUTED} />
          <Text style={styles.securityTextFooter}>
            🔒 PCI-DSS Compliant • 256-bit SSL Secure Payment
          </Text>
        </View>
      </ScrollView>

      {/* BREAKDOWN SHEET */}
      {renderBreakdownSheet()}
    </SafeAreaView>
  );
}

// ---------------- STYLES ----------------

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.BACKGROUND,
  },
  gradientHeader: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: "hidden",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.WHITE,
  },
  secureBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  secureText: {
    fontSize: 10,
    color: COLORS.SUCCESS,
    fontWeight: "800",
    marginLeft: 4,
    letterSpacing: 0.5,
  },
  amountPill: {
    backgroundColor: "rgba(14, 26, 51, 0.6)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  amountPillLabel: {
    fontSize: 10,
    color: "rgba(255, 255, 255, 0.6)",
    textTransform: "uppercase",
    fontWeight: "700",
  },
  amountPillValue: {
    fontSize: 16,
    fontWeight: "900",
    color: COLORS.WHITE,
    marginTop: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 18,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.TEXT_DARK,
  },
  summarySubtitle: {
    fontSize: 12,
    color: COLORS.TEXT_MUTED,
    marginTop: 2,
  },
  breakdownButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: COLORS.WHITE,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    shadowColor: "#000",
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  breakdownText: {
    fontSize: 12,
    color: COLORS.ACCENT,
    fontWeight: "800",
  },
  methodTabs: {
    flexDirection: "row",
    backgroundColor: "rgba(14, 26, 51, 0.05)",
    borderRadius: 14,
    padding: 4,
    marginBottom: 18,
  },
  methodTab: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  methodTabActive: {
    backgroundColor: COLORS.WHITE,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  methodTabText: {
    fontSize: 13,
    color: COLORS.TEXT_MUTED,
    fontWeight: "600",
  },
  methodTabTextActive: {
    color: COLORS.PRIMARY,
    fontWeight: "800",
  },
  card: {
    backgroundColor: COLORS.WHITE,
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    shadowColor: COLORS.PRIMARY,
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#EDF2F7",
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.TEXT_DARK,
    marginLeft: 8,
  },
  cardSubtitle: {
    fontSize: 12,
    color: COLORS.TEXT_MUTED,
    lineHeight: 18,
    marginBottom: 14,
  },
  rowWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  upiAppButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: COLORS.BACKGROUND,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
  },
  upiAppText: {
    fontSize: 13,
    color: COLORS.TEXT_DARK,
    fontWeight: "700",
  },
  iosContainer: {
    flexDirection: "row",
    backgroundColor: "#F7FAFC",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
  },
  helperText: {
    fontSize: 12,
    color: COLORS.TEXT_MUTED,
    marginLeft: 8,
    flex: 1,
    lineHeight: 16,
  },
  upiInputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.BACKGROUND,
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    height: 48,
    marginBottom: 12,
  },
  upiInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: COLORS.TEXT_DARK,
    fontWeight: "600",
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    paddingVertical: 14,
    backgroundColor: COLORS.ACCENT,
    shadowColor: COLORS.ACCENT,
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  primaryButtonText: {
    fontSize: 14,
    color: COLORS.WHITE,
    fontWeight: "700",
  },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    paddingVertical: 14,
    backgroundColor: COLORS.PRIMARY,
    shadowColor: COLORS.PRIMARY,
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  secondaryButtonText: {
    fontSize: 14,
    color: COLORS.WHITE,
    fontWeight: "700",
  },
  loader: {
    marginTop: 20,
    alignItems: "center",
    marginBottom: 40,
  },
  loaderText: {
    marginTop: 8,
    fontSize: 13,
    color: COLORS.TEXT_MUTED,
    fontWeight: "600",
  },
  
  // Custom Card Style Mockup
  mockCard: {
    width: "100%",
    aspectRatio: 1.6,
    borderRadius: 16,
    padding: 16,
    justifyContent: "space-between",
    marginBottom: 20,
    shadowColor: COLORS.PRIMARY,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  mockCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  mockCardType: {
    color: COLORS.WHITE,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
  mockCardChip: {
    width: 36,
    height: 26,
    borderRadius: 4,
    backgroundColor: COLORS.GOLD,
    opacity: 0.8,
  },
  mockCardNumber: {
    color: COLORS.WHITE,
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 2,
    marginVertical: 4,
  },
  mockCardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  mockCardLabel: {
    color: "rgba(255, 255, 255, 0.4)",
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  mockCardValue: {
    color: COLORS.WHITE,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 2,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.TEXT_DARK,
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  cardInputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.BACKGROUND,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    height: 46,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.TEXT_DARK,
    fontWeight: "600",
  },

  // Netbanking Banks selection
  bankGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 8,
  },
  bankGridCell: {
    width: "48%",
    aspectRatio: 2.1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    backgroundColor: COLORS.BACKGROUND,
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
    position: "relative",
  },
  bankGridCellActive: {
    backgroundColor: "rgba(244, 197, 66, 0.05)",
    borderColor: COLORS.ACCENT,
  },
  bankLogoCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  bankLogoInitials: {
    color: COLORS.WHITE,
    fontSize: 9,
    fontWeight: "800",
  },
  bankGridLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.TEXT_MUTED,
  },
  bankGridLabelActive: {
    color: COLORS.TEXT_DARK,
  },
  bankGridChecked: {
    position: "absolute",
    top: 6,
    right: 6,
  },

  // Footer security
  securitySealRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    marginBottom: 40,
  },
  securityTextFooter: {
    fontSize: 11,
    color: COLORS.TEXT_MUTED,
    fontWeight: "700",
    marginLeft: 6,
  },

  // Modal breakdown sheet
  sheetContainer: {
    backgroundColor: COLORS.WHITE,
    padding: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "80%",
    shadowColor: COLORS.PRIMARY,
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: "#CBD5E1",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 18,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.TEXT_DARK,
    marginBottom: 6,
  },
  sheetItemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: "#F7FAFC",
  },
  sheetItemLabel: {
    fontSize: 14,
    color: COLORS.TEXT_MUTED,
    fontWeight: "600",
  },
  sheetItemValue: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.TEXT_DARK,
  },
  sheetTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 16,
    borderTopWidth: 1,
    borderColor: COLORS.BORDER,
  },
  sheetTotalLabel: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.TEXT_DARK,
  },
  sheetTotalValue: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.ACCENT,
  },
});

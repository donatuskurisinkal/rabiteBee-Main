import React, { useEffect, useRef, useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Animated,
  Easing,
  LayoutAnimation,
  Platform,
  UIManager,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useUserAddresses } from "../hooks/useUserAddress";
import LocationPicker from "../components/LocationPicker";
import { useCartStore } from "../stores/useCartStore";
import { useCartOrderStore } from "../stores/useCartOderStore";
import haversine from "haversine-distance";
import { useDeliveryCharge } from "../hooks/useDeliveryCharge";
import { CartItem } from "../types/Cart/CartItem";
import { usePromoCodes } from "../hooks/usePromoCode";
import {
  CompositeNavigationProp,
  useNavigation,
} from "@react-navigation/native";
import { RootTabsParamList } from "../types/RootStack";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  CreateOrderInput,
  OrderItem,
  PaymentMode,
} from "../types/Orders/PlaceOrder";
import { useCreateOrder } from "../hooks/useCreateOrder";
import { useAuthStore } from "../stores/useAuthStore";
import Ionicons from "react-native-vector-icons/Ionicons";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";

if (Platform.OS === "android") {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

// ---- CONFIGURABLE BILLING CONSTANTS ----
const GST_RATE = 0.05; // 5% GST on taxable amount (subtotal - discount)
const PLATFORM_FEE = 10; // Flat platform fee (₹10) – change as needed

type SelectedLocation = {
  address: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  tag?: string;
};

type PaymentMethod = "COD" | "Online";

const CheckoutScreen = () => {
  const { addresses, loading, error } = useUserAddresses();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(
    null
  );

  type NavigationProp = CompositeNavigationProp<
    BottomTabNavigationProp<RootTabsParamList>,
    NativeStackNavigationProp<any>
  >;

  const navigation = useNavigation<NavigationProp>();

  const [selectedPromo, setSelectedPromo] = useState<string | null>(null);
  const promoScrollRef = useRef<ScrollView>(null);
  const [currentPromoIndex, setCurrentPromoIndex] = useState(0);
  const promoPulse = useRef(new Animated.Value(1)).current;

  const [showLocation, setShowLocation] = useState(true);
  const [showInstructions, setShowInstructions] = useState(false);
  const [selectedAddress, setSelectedAddress] =
    useState<SelectedLocation | null>(null);
  const [locationPickerVisible, setLocationPickerVisible] = useState(false);
  const [distanceInKm, setDistanceInKm] = useState<number | null>(null);
  const [subtotal, setSubtotal] = useState<number>(0);
  const [noteForDeliveryBoy, setNoteForDeliveryBoy] = useState("");
  const [noteForServiceProvider, setNoteForServiceProvider] = useState("");
  const [landMark, setLandMark] = useState("");

  const { promoCodes, loading: promoLoading } = usePromoCodes({
    screenName: "food",
  });

  const { details, setDetails } = useCartOrderStore();
  const { createOrder, loading: OrderPlacementLoading } = useCreateOrder();

  const {
    charge,
    calculate,
  } = useDeliveryCharge();
  const { cartItems, clearCart } = useCartStore();

  // ---- FALLBACK RESTAURANT DETAILS INITIALIZATION ----
  useEffect(() => {
    if (!details.restaurantId && cartItems.length > 0) {
      const first = cartItems[0];
      if (first?.restaurant) {
        setDetails({
          restaurantId: first.restaurant.id,
          latitude: first.restaurant.latitude ?? 0,
          longitude: first.restaurant.longitude ?? 0,
        });
      }
    }
  }, [details, cartItems, setDetails]);

  const toggleAccordion = (section: "location" | "instructions") => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (section === "location") setShowLocation((p) => !p);
    if (section === "instructions") setShowInstructions((p) => !p);
  };

  // ---- DEFAULT ADDRESS SELECTION ----
  useEffect(() => {
    if (Array.isArray(addresses) && addresses.length > 0) {
      const defaultAddress =
        addresses.find((addr) => addr && addr.is_default) || addresses[0];
      if (defaultAddress && defaultAddress.address) {
        const selectedLoc: SelectedLocation = {
          address: defaultAddress.address,
          coordinates: {
            latitude: Number(defaultAddress.latitude) || 0,
            longitude: Number(defaultAddress.longitude) || 0,
          },
          tag: defaultAddress.tag,
        };
        setSelectedAddress(selectedLoc);
      }
    }
  }, [addresses]);

  // ---- DISTANCE CALCULATION (USER ↔ RESTAURANT) ----
  useEffect(() => {
    if (
      selectedAddress?.coordinates &&
      typeof selectedAddress.coordinates.latitude === "number" &&
      typeof selectedAddress.coordinates.longitude === "number" &&
      typeof details?.latitude === "number" &&
      typeof details?.longitude === "number" &&
      details.latitude !== 0 &&
      details.longitude !== 0
    ) {
      const userLocation = {
        lat: selectedAddress.coordinates.latitude,
        lon: selectedAddress.coordinates.longitude,
      };

      const restaurantLocation = {
        lat: details.latitude,
        lon: details.longitude,
      };

      const haversineFn: any = typeof haversine === "function" ? haversine : (haversine as any)?.default;
      if (typeof haversineFn !== "function") {
        console.warn("Haversine distance function unavailable");
        return;
      }

      const distanceInMeters = haversineFn(userLocation, restaurantLocation);
      const km = parseFloat((distanceInMeters / 1000).toFixed(2));

      setDistanceInKm(km);

      console.log(`Distance: ${km} km`);
    } else {
      console.warn("Missing or invalid coordinates for distance calculation");
    }
  }, [selectedAddress, details]);

  // ---- DELIVERY CHARGE BASED ON DISTANCE ----
  useEffect(() => {
    if (distanceInKm != null && distanceInKm > 0) {
      calculate({ distanceKm: distanceInKm });
    }
  }, [distanceInKm, calculate]);

  // ---- SUBTOTAL CALCULATION ----
  function calculateSubtotal(items: CartItem[]): number {
    if (!Array.isArray(items)) return 0;
    return items.reduce((total, item, index) => {
      if (!item) return total;
      const price = Number(item.price) || 0;
      const offer = Number(item.offerPrice) || 0;
      const effectivePrice = offer > 0 ? offer : price;
      const quantity = Number(item.qty) || 0;

      return total + effectivePrice * quantity;
    }, 0);
  }

  useEffect(() => {
    if (cartItems?.length) {
      const value = calculateSubtotal(cartItems);
      setSubtotal(value);
    } else {
      setSubtotal(0);
    }
  }, [cartItems]);

  // ---- BILL BREAKUP (GST + PLATFORM FEE + DISCOUNT + DELIVERY) ----
  const billBreakup = useMemo(() => {
    const deliveryCharge = charge || 0;

    // Calculate promo discount based on selected promo
    let discount = 0;
    if (selectedPromo && promoCodes.length > 0) {
      const activePromo = promoCodes.find((p) => p.code === selectedPromo);
      if (activePromo) {
        if (activePromo.discount_type === "percent") {
          discount = Math.round(subtotal * (activePromo.discount_value / 100));
        } else {
          discount = activePromo.discount_value;
        }
      }
    }

    // Ensure discount never exceeds subtotal
    discount = Math.min(discount, subtotal);

    const taxableAmount = Math.max(subtotal - discount, 0);
    const gstAmount = Math.round(taxableAmount * GST_RATE);
    const platformFee = PLATFORM_FEE;

    const finalAmount =
      taxableAmount + gstAmount + deliveryCharge + platformFee;

    return {
      deliveryCharge,
      discount,
      taxableAmount,
      gstAmount,
      platformFee,
      finalAmount,
    };
  }, [subtotal, charge, selectedPromo, promoCodes]);

  // ---- PROMO CAROUSEL AUTO-SCROLL ----
  useEffect(() => {
    if (!promoCodes.length) return;

    const interval = setInterval(() => {
      setCurrentPromoIndex((prev) => {
        const nextIndex = (prev + 1) % promoCodes.length;
        if (promoScrollRef.current) {
          promoScrollRef.current.scrollTo({
            x: nextIndex * 160,
            animated: true,
          });
        }
        return nextIndex;
      });
    }, 2500);

    return () => clearInterval(interval);
  }, [promoCodes.length]);

  // ---- PROMO PULSE ANIMATION ----
  useEffect(() => {
    if (selectedPromo) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(promoPulse, {
            toValue: 1.05,
            duration: 600,
            useNativeDriver: true,
            easing: Easing.out(Easing.ease),
          }),
          Animated.timing(promoPulse, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
            easing: Easing.in(Easing.ease),
          }),
        ])
      );
      loop.start();
      return () => loop.stop();
    } else {
      promoPulse.stopAnimation(() => {
        promoPulse.setValue(1);
      });
    }
  }, [selectedPromo, promoPulse]);

  // ---- ORDER PLACEMENT (COD) ----
  const orderPlacement = async () => {
    const paymentMode: PaymentMode =
      selectedMethod === "COD"
        ? ("cash" as PaymentMode)
        : ("upi" as PaymentMode);

    const convertCartToOrderItems = (items: CartItem[]): OrderItem[] => {
      if (!Array.isArray(items)) return [];
      return items.filter(Boolean).map((item) => {
        const restId = item.restaurant?.id || details.restaurantId || item.tenant_id;
        return {
          restaurant_id: restId || undefined,
          menu_item_id: item.id,
          product_id: restId || item.id,
          quantity: Number(item.qty) || 1,
          price: Number(item.price || item.offerPrice || 0),
          notes: "",
          addons: item.variantId ? [{ id: item.variantId, label: item.variantLabel || item.variantId }] : [],
        };
      });
    };

    const orderItems = convertCartToOrderItems(cartItems);

    const payload: CreateOrderInput = {
      order_type: "food",
      promo_code_id: selectedPromo || undefined,
      payment_mode: paymentMode,
      user_latitude: selectedAddress?.coordinates.latitude ?? 0,
      user_longitude: selectedAddress?.coordinates.longitude ?? 0,
      delivery_charge: billBreakup.deliveryCharge,
      gst_amount: billBreakup.gstAmount,
      platform_fee: billBreakup.platformFee,
      note_for_delivery: noteForDeliveryBoy,
      items: orderItems,
      user_address: selectedAddress?.address ?? "",
    };

    try {
      await createOrder(payload);
      clearCart();
      Alert.alert("Order Placed", "Your order has been successfully placed!", [
        {
          text: "View Orders",
          onPress: () => {
            navigation.navigate("OrdersTab" as any);
          },
        },
      ]);
    } catch (err) {
      console.error("Order placement failed", err);
      Alert.alert("Order Failed", "Could not place your order. Please try again.");
    }
  };

  const handlePrimaryAction = async () => {
    if (!selectedMethod) {
      Alert.alert("Select Payment Method", "Please choose a payment option.");
      return;
    }

    try {
      if (selectedMethod === "COD") {
        await orderPlacement();
      } else {
        navigation.navigate("UPI", {
          amount: billBreakup.finalAmount,
          breakdown: billBreakup,
        });
      }
    } catch (error) {
      console.log("Payment failed", error);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F4F7FB" }}>
      <ScrollView style={styles.container}>
        {/* Delivery Location (Accordion) */}
        <View style={styles.card}>
          <TouchableOpacity
            onPress={() => toggleAccordion("location")}
            style={styles.cardHeader}
          >
            <Ionicons name="location-sharp" size={20} color="#1F365E" />
            <Text style={styles.title}>Delivery Location</Text>
            <Ionicons
              name={showLocation ? "chevron-up" : "chevron-down"}
              size={18}
              color="#1F365E"
              style={{ marginLeft: "auto" }}
            />
          </TouchableOpacity>

          {showLocation && (
            <View style={styles.innerBox}>
              {loading ? (
                <Text style={styles.infoText}>Loading address...</Text>
              ) : error ? (
                <Text style={[styles.infoText, { color: "red" }]}>
                  Failed to load address
                </Text>
              ) : selectedAddress ? (
                <View style={{ flex: 1 }}>
                  <Text style={styles.infoText}>{selectedAddress.address}</Text>
                  {selectedAddress.tag && (
                    <Text
                      style={[styles.infoText, { fontSize: 12, color: "#666", marginTop: 4 }]}
                    >
                      ({selectedAddress.tag})
                    </Text>
                  )}
                </View>
              ) : (
                <Text style={styles.infoText}>No address found</Text>
              )}

              <TouchableOpacity
                style={styles.changeBtn}
                onPress={() => setLocationPickerVisible(true)}
              >
                <Text style={styles.changeBtnText}>Change</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Instructions (Accordion) */}
        <View style={styles.card}>
          <TouchableOpacity
            onPress={() => toggleAccordion("instructions")}
            style={styles.cardHeader}
          >
            <Ionicons name="document-text-outline" size={20} color="#1F365E" />
            <Text style={styles.title}>Instructions</Text>
            <Ionicons
              name={showInstructions ? "chevron-up" : "chevron-down"}
              size={18}
              color="#1F365E"
              style={{ marginLeft: "auto" }}
            />
          </TouchableOpacity>

          {showInstructions && (
            <>
              <Text style={styles.subLabel}>Landmark (optional)</Text>
              <TextInput
                placeholder="Enter nearby landmark..."
                style={styles.richInput}
                placeholderTextColor="#999"
                onChangeText={setLandMark}
                value={landMark}
              />

              <Text style={styles.subLabel}>Comment for Delivery Boy</Text>
              <TextInput
                placeholder="e.g., Please call on arrival"
                style={styles.richInput}
                placeholderTextColor="#999"
                multiline
                numberOfLines={3}
                value={noteForDeliveryBoy}
                onChangeText={setNoteForDeliveryBoy}
                maxLength={200}
              />

              <Text style={styles.subLabel}>Comment for Service Provider</Text>
              <TextInput
                placeholder="e.g., Use less spicy items"
                style={styles.richInput}
                placeholderTextColor="#999"
                multiline
                numberOfLines={3}
                value={noteForServiceProvider}
                onChangeText={setNoteForServiceProvider}
                maxLength={200}
              />
            </>
          )}
        </View>

        {/* Promo Code */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <MaterialIcons name="local-offer" size={20} color="#1F365E" />
            <Text style={styles.title}>Apply Promo Code</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            ref={promoScrollRef}
            style={{ marginTop: 10 }}
          >
            {promoLoading ? (
              <Text>Loading...</Text>
            ) : promoCodes.length === 0 ? (
              <Text>No promo codes</Text>
            ) : (
              promoCodes.map((promo) => {
                const isSelected = selectedPromo === promo.code;
                return (
                  <TouchableOpacity
                    key={promo.code}
                    onPress={() => setSelectedPromo(isSelected ? null : promo.code)}
                    style={[
                      styles.promoChipPremium,
                      isSelected && styles.promoChipSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.promoTextPremium,
                        isSelected && styles.promoTextSelected,
                      ]}
                    >
                      {promo.code} –{" "}
                      {promo.discount_type === "percent"
                        ? `${promo.discount_value}%`
                        : `₹${promo.discount_value}`}{" "}
                      off
                    </Text>
                    {isSelected && (
                      <Ionicons
                        name="checkmark-circle"
                        size={16}
                        color="#fff"
                        style={{ marginLeft: 6 }}
                      />
                    )}
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </View>

        {/* Payment Method + Bill Summary */}
        <View style={styles.paymentCard}>
          <View style={styles.cardHeader}>
            <Ionicons name="card-outline" size={16} color="#1F365E" />
            <Text style={styles.title}>Payment Method</Text>
          </View>

          <Text style={styles.paymentHint}>Please choose a payment option</Text>

          <View style={styles.methodOptions}>
            {(["COD", "Online"] as PaymentMethod[]).map((method) => (
              <TouchableOpacity
                key={method}
                style={[
                  styles.methodBox,
                  selectedMethod === method && styles.methodBoxSelected,
                ]}
                onPress={() => setSelectedMethod(method)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={method === "COD" ? "cash-outline" : "card-outline"}
                  size={18}
                  color={selectedMethod === method ? "#fff" : "#1F365E"}
                  style={{ marginBottom: 6 }}
                />
                <Text
                  style={[
                    styles.methodText,
                    selectedMethod === method && styles.methodTextSelected,
                  ]}
                >
                  {method}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* BILL SUMMARY CARD */}
          <View style={styles.premiumSummaryCard}>
            <View style={styles.summaryRow}>
              <Ionicons name="receipt-outline" size={18} color="#1F365E" />
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryValue}>₹{subtotal.toFixed(2)}</Text>
            </View>

            <View style={styles.summaryRow}>
              <Ionicons name="bicycle-outline" size={18} color="#1F365E" />
              <Text style={styles.summaryLabel}>Delivery</Text>
              <Text style={styles.summaryValue}>₹{(charge || 0).toFixed(2)}</Text>
            </View>

            {billBreakup.discount > 0 && (
              <Animated.View
                style={[
                  styles.summaryRow,
                  selectedPromo && { transform: [{ scale: promoPulse }] },
                ]}
              >
                <Ionicons name="pricetags-outline" size={18} color="#FF3B30" />
                <Text style={styles.summaryLabel}>Discount</Text>
                <Text style={[styles.summaryValue, { color: "#FF3B30" }]}>
                  -₹{billBreakup.discount.toFixed(2)}
                </Text>
              </Animated.View>
            )}

            <View style={styles.summaryRow}>
              <Ionicons name="trending-up-outline" size={18} color="#1F365E" />
              <Text style={styles.summaryLabel}>
                GST ({Math.round(GST_RATE * 100)}%)
              </Text>
              <Text style={styles.summaryValue}>₹{billBreakup.gstAmount.toFixed(2)}</Text>
            </View>

            <View style={styles.summaryRow}>
              <Ionicons name="apps-outline" size={18} color="#1F365E" />
              <Text style={styles.summaryLabel}>Platform Fee</Text>
              <Text style={styles.summaryValue}>
                ₹{billBreakup.platformFee.toFixed(2)}
              </Text>
            </View>

            {selectedPromo && (
              <Text style={{ marginTop: 6, fontSize: 12, color: "#1F365E" }}>
                Promo{" "}
                <Text style={{ fontWeight: "bold" }}>{selectedPromo}</Text>{" "}
                applied
              </Text>
            )}

            <View style={styles.premiumDivider} />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>₹{billBreakup.finalAmount.toFixed(2)}</Text>
            </View>
          </View>
        </View>

        {/* Pay / Place Order */}
        <TouchableOpacity
          style={[styles.payNow, OrderPlacementLoading && { opacity: 0.7 }]}
          onPress={handlePrimaryAction}
          disabled={OrderPlacementLoading}
          activeOpacity={0.9}
        >
          <Text style={styles.payNowText}>
            {selectedMethod === "COD"
              ? OrderPlacementLoading
                ? "Placing Order..."
                : "Place Order"
              : "Pay Now"}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Location Picker Overlay */}
      <LocationPicker
        visible={locationPickerVisible}
        onClose={() => setLocationPickerVisible(false)}
        onSelect={(selected) => {
          if (
            !selected?.coordinates?.latitude ||
            !selected?.coordinates?.longitude
          ) {
            console.warn("Invalid location received");
            return;
          }
          setSelectedAddress(selected);
          setLocationPickerVisible(false);
        }}
      />
    </SafeAreaView>
  );
};

export default CheckoutScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F7FB",
    padding: 16,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 4,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
    color: "#1F365E",
  },
  innerBox: {
    backgroundColor: "#FAFAFA",
    borderRadius: 12,
    padding: 12,
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#E1E1E1",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  infoText: {
    fontSize: 14,
    color: "#333",
    flex: 1,
  },
  changeBtn: {
    backgroundColor: "#1F365E",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginLeft: 8,
  },
  changeBtnText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
  subLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginTop: 10,
    marginBottom: 6,
    color: "#1F365E",
  },
  richInput: {
    backgroundColor: "#F9FAFB",
    borderRadius: 14,
    padding: 12,
    fontSize: 14,
    color: "#000",
    borderWidth: 1,
    borderColor: "#E1E5F2",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 3,
    minHeight: 50,
    textAlignVertical: "top",
  },
  promoChipPremium: {
    backgroundColor: "#E6ECFA",
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginRight: 10,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D0DBEA",
  },
  promoChipSelected: {
    backgroundColor: "#1F365E",
    borderColor: "#1F365E",
  },
  promoTextPremium: {
    fontWeight: "600",
    color: "#1F365E",
  },
  promoTextSelected: {
    color: "#fff",
  },
  paymentCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 5,
  },
  paymentHint: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 4,
  },
  methodOptions: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 12,
  },
  methodBox: {
    width: "40%",
    aspectRatio: 2.2,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#E1E1E1",
    backgroundColor: "#F9FAFB",
    justifyContent: "center",
    alignItems: "center",
    padding: 8,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  methodBoxSelected: {
    backgroundColor: "#1F365E",
    borderColor: "#1F365E",
    shadowColor: "#1F365E",
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 6,
  },
  methodText: {
    fontSize: 13,
    color: "#1F365E",
  },
  methodTextSelected: {
    color: "#fff",
    fontWeight: "600",
  },
  premiumSummaryCard: {
    backgroundColor: "#F9FAFC",
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
    borderWidth: 1,
    borderColor: "#EDF0F4",
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginVertical: 6,
  },
  summaryLabel: {
    flex: 1,
    fontSize: 14,
    marginLeft: 10,
    color: "#333",
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: "500",
    color: "#1F365E",
  },
  premiumDivider: {
    height: 1,
    backgroundColor: "#E0E0E0",
    marginVertical: 12,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1F365E",
  },
  totalValue: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1F365E",
  },
  payNow: {
    backgroundColor: "#FF3B30",
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: "center",
    marginBottom: 40,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
    marginHorizontal: 16,
  },
  payNowText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});

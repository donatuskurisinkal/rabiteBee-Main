import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Image,
  TouchableOpacity,
  Platform,
  UIManager,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from "react-native-vector-icons/Ionicons";
import { supabase } from "../../supabaseClient";
import { useAuthStore } from "../stores/useAuthStore";

// THEME ---------------------------------------------------
const COLORS = {
  NAVY: "#0E1A33",
  NAVY_DARK: "#081022",
  GOLD: "#F4C542",
  GOLD_DARK: "#D9AA2C",
  BG: "#F6F8FB",
  CARD: "#FFFFFF",
  MUTED: "#6B7280",
  BORDER: "#E3E6EC",
};

if (Platform.OS === "android") {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

// TYPES ---------------------------------------------------
type OrderItem = {
  name: string;
  qty: number;
  price: string;
  image: any;
};

type TimelineStep = { label: string; time?: string };

type FullOrder = {
  id: string;
  items: OrderItem[];
  total: string;
  status: string;
  date: string;
  timeline: TimelineStep[];
  currentIndex: number;
  payment: {
    subtotal: string;
    gst: string;
    delivery: string;
    platformFee: string;
    discount: string;
    grandTotal: string;
    mode: string;
  };
};

const statusTimelineIndex: Record<string, number> = {
  pending: 0,
  confirmed: 1,
  accepted: 1,
  preparing: 2,
  cooking: 2,
  picked_up: 3,
  out_for_delivery: 3,
  outfordelivery: 3,
  delivered: 4,
  cancelled: 0,
};

const getTimeline = (status: string, dateStr: string) => {
  const statusLower = status.toLowerCase();
  return [
    { label: "Placed", time: dateStr },
    { label: "Confirmed", time: ["confirmed", "accepted", "preparing", "cooking", "picked_up", "out_for_delivery", "delivered"].includes(statusLower) ? "Done" : "Pending…" },
    { label: "Preparing", time: ["preparing", "cooking", "picked_up", "out_for_delivery", "delivered"].includes(statusLower) ? "Done" : "Pending…" },
    { label: "Out for Delivery", time: ["picked_up", "out_for_delivery", "delivered"].includes(statusLower) ? "Done" : "Pending…" },
    { label: "Delivered", time: statusLower === "delivered" ? "Done" : "Pending…" },
  ];
};

const formatDate = (isoString: string) => {
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    }) + " • " + d.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch (e) {
    return isoString;
  }
};

// ITEM SUMMARY FUNCTION -----------------------------------
const renderItemSummary = (items: OrderItem[]) => {
  if (!items.length) return "";
  const firstThree = items.slice(0, 3).map((i) => `${i.name} x${i.qty}`).join(" • ");
  const remaining = items.length - 3;
  return remaining > 0 ? `${firstThree}  (+${remaining} more)` : firstThree;
};

// MAIN SCREEN ---------------------------------------------
export default function OrdersScreen() {
  const [tab, setTab] = useState<"active" | "history">("active");
  const [orders, setOrders] = useState<FullOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const user = useAuthStore((s) => s.user);

  const parseOrder = (row: any): FullOrder => {
    let items: OrderItem[] = [];
    let calculatedSubtotal = 0;

    if (row.order_food_items && row.order_food_items.length > 0) {
      items = row.order_food_items.map((item: any) => {
        const menu = item.menu_items || {};
        const qty = item.quantity || 1;
        const itemUnitPrice = Number(item.price) > 0 
          ? Number(item.price) 
          : (Number(menu.offerPrice) > 0 ? Number(menu.offerPrice) : (Number(menu.price) || 0));
        
        const lineTotal = itemUnitPrice * qty;
        calculatedSubtotal += lineTotal;

        return {
          name: menu.name || "Food Item",
          qty: qty,
          price: `₹${lineTotal.toFixed(2)}`,
          image: menu.image_url ? { uri: menu.image_url } : null,
        };
      });
    } else {
      const servicePrice = Number(row.final_amount || row.total_amount || 0);
      calculatedSubtotal = servicePrice;
      items = [
        {
          name: `${row.order_type ? row.order_type.toUpperCase() : "Order"} Service`,
          qty: 1,
          price: `₹${servicePrice.toFixed(2)}`,
          image: null,
        }
      ];
    }

    const subtotalVal = Number(row.total_amount) > 0 ? Number(row.total_amount) : calculatedSubtotal;
    const discountVal = Number(row.discount || 0);
    const deliveryVal = Number(row.delivery_charge || 0);
    const gstVal = Math.round(Math.max(subtotalVal - discountVal, 0) * 0.05);
    const platformFee = 10;
    
    const grandTotalVal = subtotalVal - discountVal + gstVal + deliveryVal + platformFee;

    const status = row.status || "pending";
    const dateFormatted = formatDate(row.created_at);
    const activeIndex = statusTimelineIndex[status.toLowerCase()] ?? 0;

    return {
      id: row.orderno || row.id.substring(0, 8).toUpperCase(),
      items,
      total: `₹${Number(grandTotalVal).toFixed(2)}`,
      status: status.charAt(0).toUpperCase() + status.slice(1),
      date: dateFormatted,
      timeline: getTimeline(status, dateFormatted),
      currentIndex: activeIndex,
      payment: {
        subtotal: `₹${Number(subtotalVal).toFixed(2)}`,
        gst: `₹${Number(gstVal).toFixed(2)}`,
        delivery: `₹${Number(deliveryVal).toFixed(2)}`,
        platformFee: `₹${Number(platformFee).toFixed(2)}`,
        discount: `-₹${Number(discountVal).toFixed(2)}`,
        grandTotal: `₹${Number(grandTotalVal).toFixed(2)}`,
        mode: (row.payment_mode || "COD").toUpperCase(),
      },
    };
  };

  const fetchOrders = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_food_items(*, menu_items(*))")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching orders:", error);
      } else if (data) {
        const parsed = data.map(parseOrder);
        setOrders(parsed);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrders();

    if (!user) return;

    const channel = supabase
      .channel(`user-orders-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchOrders();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const activeOrders = orders.filter(
    (o) => !["delivered", "cancelled"].includes(o.status.toLowerCase())
  );
  
  const historyOrders = orders.filter(
    (o) => ["delivered", "cancelled"].includes(o.status.toLowerCase())
  );

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <LinearGradient colors={[COLORS.NAVY_DARK, COLORS.NAVY]} style={styles.header}>
        <Text style={styles.headerTitle}>My Orders</Text>

        <View style={styles.tabRow}>
          <TouchableOpacity onPress={() => setTab("active")} style={[styles.tab, tab === "active" && styles.tabActive]}>
            <Text style={[styles.tabText, tab === "active" && styles.tabTextActive]}>Active ({activeOrders.length})</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setTab("history")} style={[styles.tab, tab === "history" && styles.tabActive]}>
            <Text style={[styles.tabText, tab === "history" && styles.tabTextActive]}>History ({historyOrders.length})</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.GOLD} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.GOLD} />
          }
        >
          {tab === "active" ? (
            activeOrders.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="cart-outline" size={64} color={COLORS.MUTED} />
                <Text style={styles.emptyText}>No active orders at the moment.</Text>
              </View>
            ) : (
              activeOrders.map((order) => <OrderCard key={order.id} order={order} />)
            )
          ) : (
            historyOrders.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="time-outline" size={64} color={COLORS.MUTED} />
                <Text style={styles.emptyText}>No order history found.</Text>
              </View>
            ) : (
              historyOrders.map((order) => <HistoryCard key={order.id} order={order} />)
            )
          )}
        </ScrollView>
      )}
    </View>
  );
}

// HISTORY CARD --------------------------------------------
function HistoryCard({ order }: { order: FullOrder }) {
  return (
    <View style={styles.historyCard}>
      <View style={styles.historyHeader}>
        <Text style={styles.historyId}>Order #{order.id}</Text>
        <Text style={styles.historyStatus}>{order.status}</Text>
      </View>

      <Text style={styles.historyItems}>{renderItemSummary(order.items)}</Text>

      <View style={styles.historyFooter}>
        <Text style={styles.historyPrice}>{order.total}</Text>
        <Text style={styles.historyDate}>{order.date}</Text>
      </View>
    </View>
  );
}

// ORDER CARD ----------------------------------------------
function OrderCard({ order }: { order: FullOrder }) {
  return (
    <View style={styles.card}>
      {/* HEADER */}
      <View style={styles.orderHeader}>
        <Text style={styles.orderId}>Order #{order.id}</Text>

        <LinearGradient colors={[COLORS.GOLD, COLORS.GOLD_DARK]} style={styles.trackBtn}>
          <Text style={styles.trackBtnText}>{order.status}</Text>
        </LinearGradient>
      </View>

      {/* TIMELINE + ITEMS */}
      <View style={styles.mainRow}>
        <View style={styles.timelineColumn}>
          {order.timeline.map((step, i) => {
            const active = i === order.currentIndex;
            const complete = i < order.currentIndex;
            const last = i === order.timeline.length - 1;

            const icons: any = {
              Placed: "checkmark-circle-outline",
              Confirmed: "shield-checkmark-outline",
              Preparing: "restaurant-outline",
              "Out for Delivery": "bicycle-outline",
              Delivered: "checkmark-done-outline",
            };

            return (
              <View key={i} style={styles.timelineStep}>
                {!last && (
                  <View style={[styles.connector, complete && { backgroundColor: COLORS.GOLD }]} />
                )}

                <View
                  style={[
                    styles.dot,
                    active && styles.dotActive,
                    complete && styles.dotDone,
                  ]}
                >
                  <Ionicons
                    name={icons[step.label]}
                    size={active ? 18 : 14}
                    color={active ? COLORS.NAVY : complete ? COLORS.GOLD : COLORS.MUTED}
                  />
                </View>

                <View style={styles.timeTextBox}>
                  <Text
                    style={[
                      styles.stepLabel,
                      active && { color: COLORS.NAVY, fontWeight: "700" },
                      complete && { color: COLORS.GOLD_DARK },
                    ]}
                  >
                    {step.label}
                  </Text>
                  <Text style={styles.stepTime}>{step.time}</Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.itemsColumn}>
          <View style={styles.itemsGrid}>
            {order.items.map((item, idx) => (
              <View key={idx} style={styles.itemBox}>
                {item.image ? (
                  <Image source={item.image} style={styles.itemImage} />
                ) : (
                  <View style={[styles.itemImage, { backgroundColor: "#EEF2F6", justifyContent: "center", alignItems: "center", borderRadius: 8 }]}>
                    <Ionicons name="fast-food-outline" size={20} color={COLORS.NAVY} />
                  </View>
                )}
                <Text style={styles.itemQty}>{item.qty}x</Text>
                <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
                <Text style={styles.itemPrice}>{item.price}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.divider} />

      <Text style={styles.sectionTitle}>Payment Summary</Text>

      <Summary label="Subtotal" value={order.payment.subtotal} />
      <Summary label="GST" value={order.payment.gst} />
      <Summary label="Delivery" value={order.payment.delivery} />
      <Summary label="Platform Fee" value={order.payment.platformFee} />
      <Summary label="Discount" value={order.payment.discount} />

      <View style={styles.divider} />

      <Summary label="Grand Total" value={order.payment.grandTotal} bold highlight />
      <Text style={styles.paymentMode}>Payment Mode: {order.payment.mode}</Text>
    </View>
  );
}

// PAYMENT ROW
function Summary({ label, value, bold, highlight }: any) {
  return (
    <View style={styles.summaryRow}>
      <Text style={[styles.summaryLabel, bold && { fontWeight: "700" }]}>{label}</Text>
      <Text
        style={[
          styles.summaryValue,
          bold && { fontWeight: "700" },
          highlight && { color: COLORS.GOLD },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

// STYLES ---------------------------------------------------
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.BG },

  header: {
    paddingTop: 48,
    paddingBottom: 20,
    alignItems: "center",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTitle: { color: "#FFF", fontSize: 22, fontWeight: "700" },

  // TAB BAR
  tabRow: {
    flexDirection: "row",
    marginTop: 14,
    backgroundColor: "#ffffff20",
    padding: 4,
    borderRadius: 20,
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  tabActive: {
    backgroundColor: COLORS.GOLD,
  },
  tabText: {
    color: "#ffffffbb",
    fontWeight: "600",
  },
  tabTextActive: { color: COLORS.NAVY, fontWeight: "700" },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 80,
  },
  emptyText: {
    fontSize: 16,
    color: COLORS.MUTED,
    fontWeight: "500",
    marginTop: 12,
  },

  // HISTORY CARD -----------------------------------------
  historyCard: {
    backgroundColor: COLORS.CARD,
    padding: 16,
    borderRadius: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
  },
  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  historyId: { color: COLORS.NAVY, fontWeight: "700", fontSize: 16 },
  historyStatus: { color: COLORS.GOLD_DARK, fontWeight: "600" },

  historyItems: { marginTop: 6, color: COLORS.MUTED },
  historyFooter: {
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  historyPrice: { fontWeight: "700", color: COLORS.NAVY },
  historyDate: { color: COLORS.MUTED },

  // ORDER CARD --------------------------------------------
  card: {
    backgroundColor: COLORS.CARD,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    marginBottom: 16,
  },
  orderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  orderId: { fontSize: 18, fontWeight: "700", color: COLORS.NAVY },
  trackBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
  },
  trackBtnText: { color: COLORS.NAVY, fontWeight: "700" },

  mainRow: { flexDirection: "row", marginBottom: 16 },

  timelineColumn: { width: 130 },
  timelineStep: {
    flexDirection: "row",
    marginBottom: 26,
    position: "relative",
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#EEF2F6",
    borderWidth: 2,
    borderColor: "#DDE3EA",
    justifyContent: "center",
    alignItems: "center",
  },
  dotActive: {
    backgroundColor: COLORS.GOLD,
    borderColor: COLORS.GOLD_DARK,
  },
  dotDone: {
    backgroundColor: "#FFF5D6",
    borderColor: COLORS.GOLD,
  },
  connector: {
    position: "absolute",
    left: 13,
    top: 32,
    width: 3,
    height: 28,
    backgroundColor: "#D5DCE6",
  },
  timeTextBox: { marginLeft: 10 },
  stepLabel: { fontSize: 13, color: COLORS.MUTED },
  stepTime: { fontSize: 11, color: COLORS.MUTED },

  itemsColumn: { flex: 1 },
  itemsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
  },
  itemBox: {
    backgroundColor: "#F8FAFD",
    padding: 8,
    borderRadius: 12,
    margin: 4,
    width: "47%",
    alignItems: "center",
  },
  itemImage: { width: 40, height: 40, marginBottom: 6, borderRadius: 8 },
  itemQty: { color: COLORS.NAVY, fontWeight: "700" },
  itemName: { color: COLORS.NAVY, fontSize: 11, textAlign: "center" },
  itemPrice: { color: COLORS.GOLD_DARK, fontSize: 11, fontWeight: "600" },

  divider: {
    height: 1,
    backgroundColor: COLORS.BORDER,
    marginVertical: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 6,
    color: COLORS.NAVY,
  },

  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  summaryLabel: { color: COLORS.MUTED },
  summaryValue: { color: COLORS.NAVY },

  paymentMode: {
    marginTop: 10,
    fontSize: 13,
    color: COLORS.MUTED,
  },
});

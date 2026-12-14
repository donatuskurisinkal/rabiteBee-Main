import React, { useMemo, useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  Image,
  Dimensions,
  TouchableOpacity,
  TextInput,
  Platform,
  StatusBar,
} from "react-native";
import { MotiView, AnimatePresence } from "moti";
import Ionicons from "react-native-vector-icons/Ionicons";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useNavigation } from "@react-navigation/native";

const { width } = Dimensions.get("window");

/* ----- Constants ----- */
const BRAND_GREEN = "#84c225";
const OFF_WHITE = "#f6f6f6";
const TEXT_DARK = "#222222";
const TEXT_MUTED = "#666666";

const NUM_COLS = 2;
const CARD_GAP = 12;
const SCREEN_PADDING = 12;
const CARD_W = (width - SCREEN_PADDING * 2 - CARD_GAP * (NUM_COLS - 1)) / NUM_COLS;

/* ----- Types ----- */
type Product = {
  id: number;
  title: string;
  brand: string;
  weight: string;
  price: number;
  mrp: number;
  img: string;
  categoryId: string;
  discount?: string;
};

type CartItem = Product & { qty: number };

/* ----- Dummy Data (BigBasket Style) ----- */
const categories = [
  { id: "all", label: "All" },
  { id: "fv", label: "Fruits & Veg" },
  { id: "dairy", label: "Dairy & Bakery" },
  { id: "staples", label: "Staples" },
  { id: "snacks", label: "Snacks" },
];

const mockProducts: Product[] = [
  {
    id: 1,
    title: "Onion",
    brand: "Fresho",
    weight: "1 kg",
    price: 35,
    mrp: 45,
    discount: "22% OFF",
    img: "https://www.bigbasket.com/media/uploads/p/l/10000148_30-fresho-onion.jpg",
    categoryId: "fv",
  },
  {
    id: 2,
    title: "Tomato - Local",
    brand: "Fresho",
    weight: "500 g",
    price: 20,
    mrp: 28,
    discount: "28% OFF",
    img: "https://www.bigbasket.com/media/uploads/p/l/10000200_17-fresho-tomato-hybrid.jpg",
    categoryId: "fv",
  },
  {
    id: 3,
    title: "FarmLite Active Cookies",
    brand: "Sunfeast",
    weight: "800 g",
    price: 135,
    mrp: 150,
    discount: "10% OFF",
    img: "https://www.bigbasket.com/media/uploads/p/l/1202863_2-sunfeast-farmlite-active-oats-almonds-biscuits.jpg",
    categoryId: "snacks",
  },
  {
    id: 4,
    title: "Homogenised Toned Milk",
    brand: "Amul",
    weight: "1 L",
    price: 74,
    mrp: 74,
    img: "https://www.bigbasket.com/media/uploads/p/l/1206109_1-amul-taaza-homogenised-toned-milk.jpg",
    categoryId: "dairy",
  },
  {
    id: 5,
    title: "Basmati Rice - Rozana",
    brand: "India Gate",
    weight: "5 kg",
    price: 450,
    mrp: 550,
    discount: "18% OFF",
    img: "https://www.bigbasket.com/media/uploads/p/l/10000424_15-bb-royal-basmati-rice-rozana.jpg",
    categoryId: "staples",
  },
  {
    id: 6,
    title: "Premium Eggs - White",
    brand: "Fresho",
    weight: "6 pcs",
    price: 49,
    mrp: 55,
    discount: "10% OFF",
    img: "https://www.bigbasket.com/media/uploads/p/l/150502_6-fresho-farm-eggs-table-tray-medium-antibiotic-residue-free.jpg",
    categoryId: "dairy",
  },
];

/* ----- Main Screen ----- */
export default function GroceriesScreen() {
  const navigation = useNavigation();
  const [activeCat, setActiveCat] = useState("all");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredProducts = useMemo(() => {
    let filtered = mockProducts;
    if (activeCat !== "all") {
      filtered = filtered.filter((p) => p.categoryId === activeCat);
    }
    if (searchQuery.trim().length > 0) {
      filtered = filtered.filter((p) =>
        p.title.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    return filtered;
  }, [activeCat, searchQuery]);

  const cartTotalParams = useMemo(() => {
    let count = 0;
    let total = 0;
    let savings = 0;
    cart.forEach((item) => {
      count += item.qty;
      total += item.price * item.qty;
      savings += (item.mrp - item.price) * item.qty;
    });
    return { count, total, savings };
  }, [cart]);

  /* --- Cart Logics --- */
  const addToCart = (product: Product) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.id === product.id);
      if (idx >= 0) {
        const newCart = [...prev];
        newCart[idx].qty += 1;
        return newCart;
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const updateQty = (id: number, delta: number) => {
    setCart((prev) => {
      return prev
        .map((item) => {
          if (item.id === id) {
            return { ...item, qty: item.qty + delta };
          }
          return item;
        })
        .filter((item) => item.qty > 0);
    });
  };

  const getQty = (id: number) => {
    return cart.find((item) => item.id === id)?.qty || 0;
  };

  /* --- Render Components --- */
  const renderProductCard = ({ item }: { item: Product }) => {
    const qty = getQty(item.id);
    return (
      <View style={styles.productCard}>
        {/* Discount Tag */}
        {item.discount && (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>{item.discount}</Text>
          </View>
        )}

        {/* Product Image */}
        <View style={styles.imgContainer}>
          <Image source={{ uri: item.img }} style={styles.productImg} />
        </View>

        {/* Product Info */}
        <View style={styles.infoContainer}>
          <Text style={styles.brandText}>{item.brand}</Text>
          <Text style={styles.titleText} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.weightText}>{item.weight}</Text>

          {/* Price & Add to Cart */}
          <View style={styles.priceActionRow}>
            <View>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Text style={styles.priceText}>₹{item.price}</Text>
                {item.mrp > item.price && (
                  <Text style={styles.mrpText}>₹{item.mrp}</Text>
                )}
              </View>
            </View>

            {qty === 0 ? (
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => addToCart(item)}
              >
                <Text style={styles.addText}>ADD</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.qtyControl}>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => updateQty(item.id, -1)}
                >
                  <Ionicons name="remove" size={16} color="#FFF" />
                </TouchableOpacity>
                <Text style={styles.qtyValue}>{qty}</Text>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => updateQty(item.id, 1)}
                >
                  <Ionicons name="add" size={16} color="#FFF" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />
      {/* --- Header --- */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={TEXT_DARK} />
          </TouchableOpacity>
          <View style={styles.locationContainer}>
            <Text style={styles.deliverToLabel}>Delivering to</Text>
            <View style={styles.locationRow}>
              <Text style={styles.locationValue} numberOfLines={1}>
                Opposite mangalathu kadavu...
              </Text>
              <Ionicons name="chevron-down" size={16} color={BRAND_GREEN} />
            </View>
          </View>
          <TouchableOpacity style={styles.profileBtn}>
            <Ionicons name="person-circle-outline" size={28} color={TEXT_DARK} />
          </TouchableOpacity>
        </View>

        {/* --- Search Bar --- */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={TEXT_MUTED} />
          <TextInput
            placeholder="Search 18000+ products"
            placeholderTextColor={TEXT_MUTED}
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* --- Categories --- */}
        <View style={styles.categoryWrapper}>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={categories}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.categoryList}
            renderItem={({ item }) => {
              const isActive = activeCat === item.id;
              return (
                <TouchableOpacity
                  style={[styles.catPill, isActive && styles.catPillActive]}
                  onPress={() => setActiveCat(item.id)}
                >
                  <Text style={[styles.catPillText, isActive && styles.catPillTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </View>

      {/* --- Product Grid --- */}
      <FlatList
        data={filteredProducts}
        numColumns={2}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.gridContainer}
        columnWrapperStyle={styles.gridColumnWrapper}
        showsVerticalScrollIndicator={false}
        renderItem={renderProductCard}
        ListHeaderComponent={
          <Text style={styles.sectionHeader}>
            {activeCat === "all" ? "Fresh Arrivals" : categories.find((c) => c.id === activeCat)?.label}
          </Text>
        }
      />

      {/* --- Floating Cart Summary --- */}
      <AnimatePresence>
        {cartTotalParams.count > 0 && (
          <MotiView
            from={{ opacity: 0, translateY: 50 }}
            animate={{ opacity: 1, translateY: 0 }}
            exit={{ opacity: 0, translateY: 50 }}
            transition={{ type: "spring", damping: 18 }}
            style={styles.bottomCartBar}
          >
            <View style={styles.cartInfo}>
              <Text style={styles.cartItemCount}>
                {cartTotalParams.count} item{cartTotalParams.count > 1 ? "s" : ""}
              </Text>
              <Text style={styles.cartTotalAmount}>
                ₹{cartTotalParams.total}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.checkoutBtn}
              onPress={() => (navigation as any).navigate("CartTab")}
            >
              <Text style={styles.checkoutText}>View Cart</Text>
              <MaterialCommunityIcons name="cart-arrow-right" size={20} color="#FFF" style={{ marginLeft: 6 }} />
            </TouchableOpacity>
          </MotiView>
        )}
      </AnimatePresence>
    </SafeAreaView>
  );
}

/* ----- Styles ----- */
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    paddingHorizontal: SCREEN_PADDING,
    paddingTop: Platform.OS === "android" ? 10 : 0,
    backgroundColor: "#FFFFFF",
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: {
    marginRight: 10,
  },
  locationContainer: {
    flex: 1,
  },
  deliverToLabel: {
    fontSize: 11,
    color: TEXT_MUTED,
    textTransform: "uppercase",
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  locationValue: {
    fontSize: 14,
    fontWeight: "700",
    color: TEXT_DARK,
    marginRight: 4,
    maxWidth: "85%",
  },
  profileBtn: {
    marginLeft: 10,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: OFF_WHITE,
    borderRadius: 8,
    marginTop: 14,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: TEXT_DARK,
  },
  categoryWrapper: {
    marginTop: 14,
  },
  categoryList: {
    gap: 10,
    alignItems: "center",
  },
  catPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: OFF_WHITE,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  catPillActive: {
    backgroundColor: "rgba(132, 194, 37, 0.1)",
    borderColor: BRAND_GREEN,
  },
  catPillText: {
    fontSize: 13,
    fontWeight: "600",
    color: TEXT_MUTED,
  },
  catPillTextActive: {
    color: BRAND_GREEN,
  },

  /* --- Grid --- */
  gridContainer: {
    padding: SCREEN_PADDING,
    paddingBottom: 100, // padding for the bottom cart bar
    backgroundColor: OFF_WHITE,
  },
  gridColumnWrapper: {
    justifyContent: "space-between",
    marginBottom: CARD_GAP,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: "800",
    color: TEXT_DARK,
    marginBottom: 12,
  },

  /* --- Product Card --- */
  productCard: {
    width: CARD_W,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    padding: 8,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  imgContainer: {
    width: "100%",
    height: 110,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  productImg: {
    width: "90%",
    height: "90%",
    resizeMode: "contain",
  },
  discountBadge: {
    position: "absolute",
    top: 6,
    left: 6,
    backgroundColor: "#E2F4E2",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    zIndex: 1,
  },
  discountText: {
    fontSize: 10,
    fontWeight: "700",
    color: BRAND_GREEN,
  },
  infoContainer: {
    flex: 1,
  },
  brandText: {
    fontSize: 11,
    color: TEXT_MUTED,
    marginBottom: 2,
  },
  titleText: {
    fontSize: 13,
    fontWeight: "600",
    color: TEXT_DARK,
    lineHeight: 18,
    height: 36, // Ensures alignment if lines differ
    marginBottom: 4,
  },
  weightText: {
    fontSize: 12,
    color: TEXT_MUTED,
    marginBottom: 8,
  },
  priceActionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: "auto",
  },
  priceText: {
    fontSize: 14,
    fontWeight: "700",
    color: TEXT_DARK,
  },
  mrpText: {
    fontSize: 11,
    color: TEXT_MUTED,
    textDecorationLine: "line-through",
    marginLeft: 4,
  },
  addButton: {
    borderWidth: 1,
    borderColor: BRAND_GREEN,
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: "#F9FDF5",
  },
  addText: {
    color: BRAND_GREEN,
    fontWeight: "700",
    fontSize: 12,
  },
  qtyControl: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BRAND_GREEN,
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  qtyBtn: {
    paddingHorizontal: 4,
  },
  qtyValue: {
    color: "#FFF",
    fontWeight: "800",
    fontSize: 13,
    marginHorizontal: 8,
  },

  /* --- Bottom Cart Bar --- */
  bottomCartBar: {
    position: "absolute",
    bottom: 20,
    left: SCREEN_PADDING,
    right: SCREEN_PADDING,
    backgroundColor: BRAND_GREEN,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: BRAND_GREEN,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  cartInfo: {
    flexDirection: "column",
  },
  cartItemCount: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
    fontWeight: "600",
  },
  cartTotalAmount: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  checkoutBtn: {
    flexDirection: "row",
    alignItems: "center",
  },
  checkoutText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});

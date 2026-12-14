import React, { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
} from "react-native";
import LinearGradient from 'react-native-linear-gradient';


const { width } = Dimensions.get("window");

export default function SpecialOffersScreen() {
  const [activeTab, setActiveTab] = useState("Food");

  return (
    <View style={styles.root}>
      {/* Fixed Header inside SafeArea */}
      <SafeAreaView style={styles.fixedHeader}>
        <View style={styles.headerArea}>
          <Text style={styles.headerTitle}>Special Offers</Text>
          <Text style={styles.headerSubtitle}>
            Unlock exclusive savings just for you
          </Text>
        </View>

        {/* Fixed Tabs */}
        <View style={styles.tabs}>
          {["New York, USA", "Food", "Grocery", "Salon", "More"].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab && styles.tabTextActive,
                ]}
              >
                {tab}
              </Text>
              {activeTab === tab && (
                <LinearGradient
                  colors={["#FFD95A", "#FFB200"]}
                  style={styles.tabUnderline}
                />
              )}
            </TouchableOpacity>
          ))}
        </View>
      </SafeAreaView>

      {/* Scrollable Content */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 170, paddingBottom: 100 }}
      >
        {/* Mega Deal */}
        <LinearGradient
          colors={["#161B2A", "#0B1324"]}
          style={styles.megaCard}
        >
          <View style={styles.badge}>
            <Text style={styles.badgeText}>EXCLUSIVE</Text>
          </View>

          <Text style={styles.megaTitle}>50% OFF</Text>
          <Text style={styles.megaDesc}>Your First Food Order</Text>

          <View style={styles.brandRow}>
            <Text style={styles.brandEmoji}>🐝</Text>
            <Text style={styles.brandText}>RabitBee</Text>
          </View>

          <TouchableOpacity activeOpacity={0.9}>
            <LinearGradient
              colors={["#FFD95A", "#FFB200"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.useNowBtn}
            >
              <Text style={styles.useNowText}>USE NOW</Text>
            </LinearGradient>
          </TouchableOpacity>

          <Text style={styles.timeText}>Limited Time: 02h 35m 18s</Text>
        </LinearGradient>

        {/* Food Offers */}
        <Text style={styles.sectionTitle}>Food Offers</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {foodOffers.map((item, i) => (
            <OfferCard key={i} item={item} />
          ))}
        </ScrollView>

        {/* Grocery Offers */}
        <Text style={styles.sectionTitle}>Grocery Offers</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {groceryOffers.map((item, i) => (
            <OfferCard key={i} item={item} />
          ))}
        </ScrollView>
      </ScrollView>
    </View>
  );
}

const OfferCard = ({ item }: any) => (
  <View style={styles.offerCard}>
    <Image source={{ uri: item.image }} style={styles.offerImg} />
    <View style={styles.offerBody}>
      <Text style={styles.offerName}>{item.name}</Text>
      <Text style={styles.offerTag}>{item.offer}</Text>
      <Text style={styles.offerRating}>
        ⭐ {item.rating} ({item.reviews})
      </Text>
      <Text style={styles.offerCuisine}>{item.cuisine}</Text>
      <TouchableOpacity activeOpacity={0.9}>
        <LinearGradient
          colors={["#FFD95A", "#FFB200"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.saveBtn}
        >
          <Text style={styles.saveText}>{item.button}</Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  </View>
);

const foodOffers = [
  {
    name: "Mama Mia Pasta",
    offer: "30% OFF + Free Delivery",
    rating: 4.5,
    reviews: 236,
    cuisine: "Italian Cuisine",
    image:
      "https://images.unsplash.com/photo-1523986371872-9d3ba2e2f642?w=500&q=80",
    button: "Save Offer",
  },
  {
    name: "Sushi Haven",
    offer: "Buy 1 Get 1 Free",
    rating: 4.8,
    reviews: 249,
    cuisine: "Japanese Cuisine",
    image:
      "https://images.unsplash.com/photo-1553621042-f6e147245754?w=500&q=80",
    button: "Save Offer",
  },
  {
    name: "Pizza Palace",
    offer: "20% OFF All Pizzas",
    rating: 4.6,
    reviews: 310,
    cuisine: "American Cuisine",
    image:
      "https://images.unsplash.com/photo-1594007654729-407eedc4be65?w=500&q=80",
    button: "Use Now",
  },
];

const groceryOffers = [
  {
    name: "Fresh Greens Market",
    offer: "Save up 40% on Organic Produce",
    rating: 4.7,
    reviews: 189,
    cuisine: "Nature Organic",
    image:
      "https://images.unsplash.com/photo-1542838686-73e3a09e92c1?w=500&q=80",
    button: "Save Offer",
  },
  {
    name: "Dairy Delights",
    offer: "25% Off All Dairy Products",
    rating: 4.9,
    reviews: 231,
    cuisine: "Premium Dairy",
    image:
      "https://images.unsplash.com/photo-1590080875837-66dcd0cefe49?w=500&q=80",
    button: "Save Offer",
  },
  {
    name: "Pantry Spa",
    offer: "Buy 2 Get 1 Free on Select Items",
    rating: 4.6,
    reviews: 155,
    cuisine: "Wellness & Household",
    image:
      "https://images.unsplash.com/photo-1615486364217-2b6c82c8b4e1?w=500&q=80",
    button: "Save Offer",
  },
];

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0B1324" },

  fixedHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    backgroundColor: "rgba(11,19,36,0.96)",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 8,
    paddingBottom: 10,
  },
  headerArea: { alignItems: "center", marginTop: 6 },
  headerTitle: { color: "#FFF", fontSize: 24, fontWeight: "700" },
  headerSubtitle: { color: "#B0B8C2", fontSize: 13, marginTop: 2 },

  tabs: {
    flexDirection: "row",
    backgroundColor: "#131B2E",
    borderRadius: 14,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 4,
    justifyContent: "space-between",
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    borderRadius: 10,
  },
  tabActive: { backgroundColor: "rgba(255,255,255,0.05)" },
  tabText: { color: "#FFF", fontSize: 13, fontWeight: "600" },
  tabTextActive: { color: "#FFD95A", fontWeight: "700" },
  tabUnderline: {
    position: "absolute",
    bottom: 2,
    height: 3,
    width: "40%",
    borderRadius: 4,
  },

  megaCard: {
    borderRadius: 14,
    marginHorizontal: 16,
    marginBottom: 28,
    padding: 20,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  badge: {
    backgroundColor: "#FFB200",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 10,
  },
  badgeText: { color: "#0B1324", fontWeight: "700", fontSize: 12 },
  megaTitle: { color: "#FFF", fontSize: 32, fontWeight: "800", marginTop: 4 },
  megaDesc: { color: "#FFF", fontSize: 16, marginTop: 2 },
  brandRow: { flexDirection: "row", alignItems: "center", marginVertical: 8 },
  brandEmoji: { fontSize: 16, marginRight: 6 },
  brandText: { color: "#FFD95A", fontWeight: "700", fontSize: 16 },
  useNowBtn: {
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignItems: "center",
    marginTop: 6,
  },
  useNowText: { color: "#0B1324", fontWeight: "800", fontSize: 14 },
  timeText: { color: "#B0B8C2", fontSize: 13, marginTop: 6 },

  sectionTitle: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "700",
    marginHorizontal: 16,
    marginBottom: 10,
  },
  offerCard: {
    width: 200,
    backgroundColor: "#131B2E",
    borderRadius: 12,
    marginLeft: 16,
    marginBottom: 20,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 6,
  },
  offerImg: { width: "100%", height: 110 },
  offerBody: { padding: 10 },
  offerName: { color: "#FFF", fontSize: 15, fontWeight: "700" },
  offerTag: { color: "#FFD95A", fontSize: 13, marginVertical: 2 },
  offerRating: { color: "#B0B8C2", fontSize: 12 },
  offerCuisine: { color: "#B0B8C2", fontSize: 12, marginBottom: 4 },
  saveBtn: {
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
  },
  saveText: { color: "#0B1324", fontWeight: "800", fontSize: 13 },
});

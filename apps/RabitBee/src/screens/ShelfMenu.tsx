import React, { useState, useRef } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Dimensions,
  FlatList,
  TextInput,
} from "react-native";
import * as Animatable from "react-native-animatable";

const screenWidth = Dimensions.get("window").width;

const categories = [
  { id: "1", title: "Popular Picks" },
  { id: "2", title: "Beverages" },
  { id: "3", title: "Snacks" },
];

const categoryShelves:any = {
  "1": [
    [
      { id: "1", name: "Cup", price: 2.49, image: require("../../assets/burger.png") },
      { id: "2", name: "Cup", price: 3.99, image: require("../../assets/burger.png") },
    ],
    [
      { id: "3", name: "Can", price: 1.29, image: require("../../assets/burger.png") },
      { id: "4", name: "Juice", price: 1.79, image: require("../../assets/burger.png") },
    ],
    
  ],
  "2": [
    [
      { id: "5", name: "Cola", price: 3.99, image: require("../../assets/burger.png") },
      { id: "6", name: "Avocado", price: 2.49, image: require("../../assets/burger.png") },
    ],
  ],
  "3": [
    [
      { id: "7", name: "Chips", price: 1.99, image: require("../../assets/burger.png") },
      { id: "8", name: "Nuts", price: 4.49, image: require("../../assets/burger.png") },
    ],
  ],
};

export default function Shelf3D() {
  const [searchQuery, setSearchQuery] = useState("");
  const flatListRef = useRef(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const onCategoryPress = (index: number) => {
    setSelectedIndex(index);
    //@ts-ignore
    flatListRef.current?.scrollToIndex({ index });
  };

  return (
    <ScrollView style={styles.container}>
      <TextInput
        placeholder="Search products..."
        placeholderTextColor="#aaa"
        value={searchQuery}
        onChangeText={setSearchQuery}
        style={styles.searchBox}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryScroll}
        contentContainerStyle={{ paddingHorizontal: 16 }}
      >
        {categories.map((cat, idx) => (
          <TouchableOpacity
            key={cat.id}
            style={[
              styles.categoryItem,
              selectedIndex === idx && styles.categoryItemSelected,
            ]}
            onPress={() => onCategoryPress(idx)}
          >
            <Text
              style={[
                styles.categoryText,
                selectedIndex === idx && styles.categoryTextSelected,
              ]}
            >
              {cat.title}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Fixed Cabinet Box */}
      <View style={styles.cabinetOuterBox}>
        <FlatList
          ref={flatListRef}
          horizontal
          pagingEnabled
          data={categories}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(event) => {
            const index = Math.round(event.nativeEvent.contentOffset.x / (screenWidth - 32));
            setSelectedIndex(index);
          }}
          renderItem={({ item }) => (
            <View style={{ width: screenWidth - 32 }}>
              {categoryShelves[item.id].map((row:any, i:any) => (
                <View key={i} style={styles.shelfGroup}>
                  <View style={styles.shelfSlabTop}>
                    {row.map((product:any) => (
                      <View key={product.id} style={styles.productBox}>
                        <Animatable.View
                          animation="pulse"
                          easing="ease-out"
                          iterationCount="infinite"
                          style={styles.offerBadge}
                        >
                          <Text style={styles.offerBadgeText}>30% OFF</Text>
                        </Animatable.View>
                        <Image source={product.image} style={styles.productImage} />
                      </View>
                    ))}
                  </View>
                  <View style={styles.shelfSlabFront} />
                  <View style={styles.labelPanel}>
                    {row.map((product:any) => (
                      <View key={product.id} style={styles.labelCard}>
                        <Text style={styles.name}>{product.name}</Text>
                        <Text style={styles.price}>₹{product.price.toFixed(2)}</Text>
                        <TouchableOpacity style={styles.addButton}>
                          <Text style={styles.addText}>Add</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          )}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#f5f7fa",
    flex: 1,
    paddingTop: 48,
  },
  searchBox: {
    marginHorizontal: 16,
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    marginBottom: 12,
    borderColor: "#e0e0e0",
    borderWidth: 1,
  },
  categoryScroll: {
    marginBottom: 16,
  },
  categoryItem: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: "#dfe6ed",
    marginRight: 10,
  },
  categoryItemSelected: {
    backgroundColor: "#4c5dab",
  },
  categoryText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#2e2e2e",
  },
  categoryTextSelected: {
    color: "#fff",
  },
  cabinetOuterBox: {
    marginHorizontal: 16,
    backgroundColor: "#e4eaf0",
    borderRadius: 20,
    paddingVertical: 24,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 6,
  },
  shelfGroup: {
    marginBottom: 40,
    paddingHorizontal: 16,
  },
  shelfSlabTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#cbd6e2",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    height: 120,
  },
  shelfSlabFront: {
    height: 14,
    backgroundColor: "#9aa5b5",
    marginTop: -10,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    elevation: 3,
  },
  labelPanel: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#ffffff",
    marginTop: -1,
    marginHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 2,
    elevation: 1,
  },
  labelCard: {
    flex: 1,
    backgroundColor: "#fff",
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 10,
    marginHorizontal: 4,
    alignItems: "center",
    borderColor: "#f0f2f5",
    borderWidth: 1,
    minHeight: 95,
  },
  name: {
    fontSize: 13,
    fontWeight: "500",
    textAlign: "center",
    color: "#2e2e2e",
    marginBottom: 2,
  },
  price: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 6,
  },
  addButton: {
    backgroundColor: "#1a2945",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 6,
    width: "100%",
    alignItems: "center",
  },
  addText: {
    fontSize: 12,
    fontWeight: "600",
    color: "white",
  },
  productBox: {
    width: screenWidth / 2.5,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  productImage: {
    width: 80,
    height: 80,
    resizeMode: "contain",
    marginBottom: -12,
  },
  offerBadge: {
    position: "absolute",
    top: -12,
    alignSelf: "center",
    backgroundColor: "#f43f5e",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    zIndex: 5,
  },
  offerBadgeText: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#fff",
  },
});

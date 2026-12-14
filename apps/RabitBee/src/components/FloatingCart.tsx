import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  Dimensions,
  ImageSourcePropType,
} from "react-native";
import LinearGradient from 'react-native-linear-gradient';

import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { useNavigation } from "@react-navigation/native";
import { PanGestureHandler } from "react-native-gesture-handler";
import { Product } from "../types/Groceries/IProduct";


const { width, height } = Dimensions.get("window");



interface ICartItem extends Product {
}

interface FloatingCartProps {
  cartItems: ICartItem[];
  removeFromCart: (productId: number) => void;
}

export default function FloatingCart({
  cartItems = [],
  removeFromCart,
}: FloatingCartProps) {
  const [isCartOpen, setCartOpen] = useState(false);
  const navigation = useNavigation();


  useEffect(() => {
    if (cartItems.length > 0) {
      // Badge Bounce
      badgeScale.value = withSpring(1.4, { stiffness: 150, damping: 5 }, () => {
        badgeScale.value = withSpring(1, { stiffness: 200, damping: 8 });
      });
  
      // Button Bounce
      buttonScale.value = withSpring(1.1, { stiffness: 120, damping: 5 }, () => {
        buttonScale.value = withSpring(1, { stiffness: 180, damping: 7 });
      });
    }
  }, [cartItems.length]);
  
  
  const badgeScale = useSharedValue(1);

  const badgeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));
  

  // Draggable values
  const translateX = useSharedValue(width - 80);
  const translateY = useSharedValue(height - 200);


  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
    ],
  }));

  const bucketTranslateX = useSharedValue(width * 0.5); // Starting point
  const bucketTranslateY = useSharedValue(100);

  const bucketStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: bucketTranslateX.value },
      { translateY: bucketTranslateY.value },
    ],
  }));

  const buttonScale = useSharedValue(1);


  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: buttonScale.value },   // Add scale here!
    ],
  }));
  

  

  const calculateTotal = () => {
    if (!Array.isArray(cartItems)) return "0.00";
    return cartItems
      .reduce((sum, item) => {
        const rawPrice = item?.price ?? "0";
        const numericPrice = parseFloat(String(rawPrice).replace(/[^\d.]/g, "")) || 0;
        const qty = Number((item as any)?.quantity ?? (item as any)?.qty ?? 1);
        
        return sum + numericPrice * qty;
      }, 0)
      .toFixed(2);
  };

  const toggleCart = () => setCartOpen(!isCartOpen);

  const totalItems = (Array.isArray(cartItems) ? cartItems : []).reduce(
    (sum, item) => sum + Number((item as any)?.quantity ?? (item as any)?.qty ?? 1),
    0
  );

  const getImageSource = (src: string | number) => {
    return typeof src === 'string' ? { uri: src } : src;
  };
  

  return (
    <>
      {/* Draggable Cart Button */}
      <PanGestureHandler
        onGestureEvent={({ nativeEvent }) => {
          translateX.value = nativeEvent.absoluteX - 30;
          translateY.value = nativeEvent.absoluteY - 30;
        }}
      >
       <Animated.View style={[styles.cartButton, buttonAnimatedStyle]}>
  <TouchableOpacity onPress={toggleCart}>
    <Text style={styles.cartIcon}>🛒</Text>
    {totalItems > 0 && (
      <Animated.View style={[styles.badge, badgeAnimatedStyle]}>
        <Text style={styles.badgeText}>{totalItems}</Text>
      </Animated.View>
    )}
  </TouchableOpacity>
</Animated.View>

      </PanGestureHandler>

      {/* Slide-Up Cart Panel */}
      {isCartOpen && (
        <PanGestureHandler
          onGestureEvent={({ nativeEvent }) => {
            bucketTranslateX.value = nativeEvent.absoluteX - (width * 0.6) / 2;
            bucketTranslateY.value = nativeEvent.absoluteY - 40;
          }}
        >
          <Animated.View style={[styles.bucketContainer, bucketStyle]}>
            <LinearGradient
              colors={["#9b87f5", "#6a5acd"]}
              style={styles.cartPanel}
            >
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setCartOpen(false)}
              >
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
              <Text style={styles.cartTitle}>My Bucket</Text>
              {cartItems.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>🪣 Your bucket is empty!</Text>
                </View>
              ) : (
                <>
                  <FlatList
                    data={cartItems}
                    keyExtractor={(item, idx) => String(item?.id ?? idx)}
                    style={{ maxHeight: 250 }}
                    renderItem={({ item }) => (
                      <View style={styles.cartItem}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.itemName}>{item.name}</Text>
                          <Text style={styles.itemPrice}>
                            ₹{item.price} × {Number((item as any)?.quantity ?? (item as any)?.qty ?? 1)}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => removeFromCart(item.id)}
                        >
                          <Text style={styles.removeBtn}>✕</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  />
                  <TouchableOpacity
                    style={styles.checkoutBtn}
                    onPress={() => {
                      setCartOpen(false);
                      (navigation as any)?.navigate("CartTab");
                    }}
                  >
                    <Text style={styles.checkoutText}>
                      Checkout
                      <Text style={styles.checkoutPrice}>
                        {" "}
                        • ₹{calculateTotal()}
                      </Text>
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </LinearGradient>
          </Animated.View>
        </PanGestureHandler>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  cartButton: {
    position: "absolute",
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#FF5E5E",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    elevation: 10,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  cartIcon: { fontSize: 28, color: "#fff" },
  badge: {
    position: 'absolute',
    top: 3,
    right: 3,
    backgroundColor: '#fff',
    borderRadius: 20,  // Make sure it's fully round
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#FF5E5E',
    fontSize: 10,
    fontWeight: 'bold',
  },
  
  cartPanel: {
    width: width * 0.45,
    maxHeight: 400,
    borderRadius: 20,
    padding: 15,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  cartTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 10,
  },
  checkoutText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
  },
  checkoutPrice: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
  checkoutBtn: {
    marginTop: 10,
    backgroundColor: "#2C3E50",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: "center",
  },
  emptyContainer: {
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 20,
    minHeight: 100,
  },
  emptyText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
  },
  closeButton: {
    position: "absolute",
    top: 10,
    right: 10,
    zIndex: 10,
    padding: 5,
  },
  closeText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  bucketContainer: {
    position: "absolute",
    zIndex: 999,
  },
  cartItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff22",
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 8,
    marginVertical: 4,
  },
  itemImage: {
    width: 30,
    height: 30,
    borderRadius: 6,
    marginRight: 8,
  },
  itemName: {
    color: "#fff",
    fontSize: 12,
    flexShrink: 1,
  },
  itemPrice: {
    color: "#ccc",
    fontSize: 11,
  },
  removeBtn: {
    color: "#fff",
    fontSize: 16,
    paddingHorizontal: 6,
  },
});

import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Image,
  ImageSourcePropType,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  useAnimatedGestureHandler,
} from "react-native-reanimated";
import {
  PanGestureHandler,
  PanGestureHandlerGestureEvent,
} from "react-native-gesture-handler";
import Feather from 'react-native-vector-icons/Feather';
import { Product } from "../types/Groceries/IProduct";



const { width, height } = Dimensions.get("window");



interface FloatingFavoritesProps {
  favorites: Product[];
  onAddToCart: (product: Product) => void;
  onRemoveFavorite: (id: number) => void;
}

const FloatingFavoritesNotch = ({
  favorites,
  onAddToCart,
  onRemoveFavorite,
}: FloatingFavoritesProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const translateX = useSharedValue(width - 50);
  const translateY = useSharedValue(height / 2);
  const slideX = useSharedValue(0);

  const togglePanel = () => {
    setIsOpen(!isOpen);
    slideX.value = withTiming(isOpen ? 0 : 150, { duration: 300 });
  };

  const animatedPosition = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value - slideX.value },
      { translateY: translateY.value },
    ],
  }));

  const animatedCollapseStyle = useAnimatedStyle(() => ({
    width: isOpen ? 260 : 60,
    height: isOpen ? favorites.length * 80 + 70 : 60,
    borderRadius: isOpen ? 20 : 30,
  }));

  const gestureHandler = useAnimatedGestureHandler<
    PanGestureHandlerGestureEvent,
    { startX: number; startY: number }
  >({
    onStart: (_, ctx) => {
      ctx.startX = translateX.value;
      ctx.startY = translateY.value;
    },
    onActive: (event, ctx) => {
      translateX.value = ctx.startX + event.translationX;
      translateY.value = ctx.startY + event.translationY;
    },
  });

  return (
    <PanGestureHandler onGestureEvent={gestureHandler}>
      <Animated.View style={[styles.container, animatedPosition, animatedCollapseStyle]}>
        <TouchableOpacity onPress={togglePanel} style={styles.iconButton}>
          <Feather name="heart" size={28} color="#fff" />
          {favorites.length > 0 && !isOpen && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{favorites.length}</Text>
            </View>
          )}
        </TouchableOpacity>

        {isOpen && (
          <View style={styles.panel}>
            <Text style={styles.title}>My Favourites</Text>
            {favorites.length === 0 ? (
              <Text style={styles.emptyText}>No Favourites Yet</Text>
            ) : (
              favorites.map((item, index) => (
                <View key={item.id} style={[styles.favoriteItem, index !== favorites.length -1 && styles.divider]}>
                 <Image source={item.image_url} style={styles.itemImage} />
                  <View style={styles.textContainer}>
    <Text style={styles.itemName}>{item.name}</Text>
    <Text style={styles.itemPrice}>{item.price}</Text>
  </View>

                  <View style={styles.actionContainer}>
                    <TouchableOpacity onPress={() => onAddToCart(item)} style={styles.actionBtn}>
                      <Text style={{ color: "#fff" }}>+</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => onRemoveFavorite(item.id)} style={[styles.actionBtn, {backgroundColor:'#FF5E5E'}]}>
                      <Text style={{ color: "#fff" }}>✕</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      </Animated.View>
    </PanGestureHandler>
  );
};

export default FloatingFavoritesNotch;

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
    zIndex: 50,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  iconButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#FF5E5E",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: '#FF5E62',
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  badge: {
    position: "absolute",
    top: 5,
    right: 5,
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingHorizontal: 5,
  },
  badgeText: {
    fontSize: 10,
    color: "#FF5E5E",
    fontWeight: "bold",
  },
  panel: {
    marginLeft: 10,
    padding: 10,
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 12,
    color: "#2C3E50",
  },
  emptyText: {
    fontSize: 13,
    color: "#999",
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  actionContainer: {
    flexDirection: "row",
  },
  favoriteItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
  },
  
  itemImage: {
    width: 35,
    height: 35,
    borderRadius: 8,
  },
  
  textContainer: {
    flex: 1,            // Take ALL available space
    marginLeft: 10,
  },
  
  itemName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#222",
  },
  
  itemPrice: {
    fontSize: 13,
    color: "#555",
    marginTop: 2,
  },
  
  actionBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 6,
    backgroundColor: "#2C3E50",
  },
  
});

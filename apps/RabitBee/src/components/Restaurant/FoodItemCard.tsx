import React, { useRef, useState, useEffect } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useAddToCart } from '../../hooks/useAddToCart';
import { useCartStore } from '../../stores/useCartStore';
import CommonImage from '../CommonImage';

type FoodItemCardProps = {
  item: any;
  width: number;
  viewType?: 'grid' | 'list';
  onAddToCart?: (item: any, position: { x: number; y: number }) => void;
  orderType?: 'food' | 'grocery';
};

import FoodCustomizationModal from './FoodCustomizationModal';

export default function FoodItemCard({ item, width, viewType = 'grid', onAddToCart, orderType }: FoodItemCardProps) {
  const rotation = useSharedValue(0);
  const [isModalVisible, setIsModalVisible] = useState(false);

  const addButtonRef = useRef<React.ComponentRef<typeof TouchableOpacity>>(null);
  const { addToCart } = useAddToCart();

  //store
  const { cartItems, addItem, updateQty, removeItem } = useCartStore();

  useEffect(() => {
    if (item.tags?.includes('POPULAR')) {
      rotation.value = withRepeat(
        withSequence(withTiming(-5, { duration: 400 }), withTiming(5, { duration: 400 })),
        -1,
        true
      );
    }
  }, [item.tags]);

  const swingStyle = useAnimatedStyle(() => ({
    transform: [{ rotateZ: `${rotation.value}deg` }],
  }));

  const itemInCart = cartItems.find(i => i.id === item.id);
  const quantity = itemInCart?.qty ?? 0;

  const handleAdd = async () => {
    if (item.isCustomizable) {
      setIsModalVisible(true);
      return;
    }

    if (onAddToCart && addButtonRef.current) {
      addButtonRef.current.measure((x, y, w, h, pageX, pageY) => {
        onAddToCart({ ...item, orderType }, { x: pageX, y: pageY });
      });
    }
  
    const newCartItem = {
      id: item.id,
      name: item.name,
      price: item.offerPrice || item.price,
      qty: 1,
      type: orderType || 'food',
      image: item.image,
      description: item.description,
      offerPrice: item.offerPrice,
      isCustomizable: item.isCustomizable,
      tags: item.tags,
      tenant_id: item.tenant_id,
      restaurant: item.restaurant || {
        id: item.restaurant_id || item.tenant_id || '',
        name: item.restaurant_name || 'Restaurant',
        latitude: item.latitude,
        longitude: item.longitude,
      },
    };
  
    addItem(newCartItem);
  
    const payload = {
      menu_item_id: item.id,
      order_type: orderType || 'food',
      quantity: 1,
      tenant_id: item.tenant_id,
    };
  
    console.log("payload executed");
    await addToCart(payload, item);
  };
  
  
  const increment = async () => {
    updateQty(item.id, 1);
    const newQty = (itemInCart?.qty ?? 0) + 1;
  
    await addToCart(
      {
        menu_item_id: item.id,
        order_type: orderType || 'food',
        quantity: newQty,
        tenant_id: item.tenant_id,
      },
      item
    );
  };
  
  const decrement = async () => {
    if (quantity <= 1) {
      removeItem(item.id);
    } else {
      updateQty(item.id, -1);
    }
  
    const newQty = Math.max((itemInCart?.qty ?? 0) - 1, 0);
  
    await addToCart(
      {
        menu_item_id: item.id,
        order_type: orderType || 'food',
        quantity: newQty,
        tenant_id: item.tenant_id,
      },
      item
    );
  };
  
  
  

  // 🟧 List View
  if (viewType === 'list') {
    const showNew = item.tags?.includes('NEW');
    const showPopular = item.tags?.includes('POPULAR');

    return (
      <View style={[styles.cardList, { width }]}>
        <View style={styles.listImageContainer}>
          <Image source={{ uri: item.image }} style={styles.listImage} />

          {showNew && (
            <View style={[styles.badge, styles.newBadge, styles.listBadge, { top: 6 }]}>
              <Text style={styles.badgeText}>NEW</Text>
            </View>
          )}

          {showPopular && (
            <Animated.View
              style={[
                styles.badge,
                styles.popularBadge,
                styles.listBadge,
                swingStyle,
                { top: showNew ? 32 : 6 },
              ]}
            >
              <Text style={styles.badgeText}>POPULAR</Text>
            </Animated.View>
          )}
        </View>

        <View style={styles.listInfo}>
          <Text style={styles.itemName}>{item.name}</Text>
          <Text style={styles.itemDesc} numberOfLines={2}>
            {item.description || 'Deliciously prepared, perfect for every bite.'}
          </Text>
          <View style={styles.bottomRow}>
            {item.offerPrice ? (
              <View style={styles.priceRow}>
                <Text style={styles.originalPrice}>₹{item.price}</Text>
                <Text style={styles.discountedPrice}>₹{item.offerPrice}</Text>
              </View>
            ) : (
              <Text style={styles.discountedPrice}>₹{item.price}</Text>
            )}

            {item.isCustomizable ? (
              <TouchableOpacity style={styles.customizeBtn} onPress={() => setIsModalVisible(true)}>
                <Text style={styles.customizeText}>Customize</Text>
              </TouchableOpacity>
            ) : quantity === 0 ? (
              <TouchableOpacity ref={addButtonRef} style={styles.addBtn} onPress={handleAdd}>
                <Text style={styles.addText}>Add</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.qtyControl}>
              <TouchableOpacity onPress={decrement}>
                <Text style={styles.qtyIcon}>-</Text>
              </TouchableOpacity>
              <Text style={styles.qtyText}>{quantity}</Text>
              <TouchableOpacity onPress={increment}>
                <Text style={styles.qtyIcon}>+</Text>
              </TouchableOpacity>
            </View>
            )}
          </View>
        </View>
      </View>
    );
  }

  // 🟦 Grid View
  return (
    <View style={[styles.card, { width }]}>
      <View style={styles.imageContainer}>
        <Image source={{ uri: item.image }} style={styles.image} />
        {item.tags?.includes('NEW') && (
          <View style={[styles.badge, styles.newBadge]}>
            <Text style={styles.badgeText}>NEW</Text>
          </View>
        )}
        {item.tags?.includes('POPULAR') && (
          <Animated.View style={[styles.badge, styles.popularBadge, swingStyle]}>
            <Text style={styles.badgeText}>POPULAR</Text>
          </Animated.View>
        )}
      </View>

      <View style={styles.infoBox}>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemDesc}>
          {item.description || 'Deliciously prepared, perfect for every bite.'}
        </Text>

        <View style={styles.bottomRow}>
          <View>
            {item.offerPrice ? (
              <View style={styles.priceRow}>
                <Text style={styles.originalPrice}>₹{item.price}</Text>
                <Text style={styles.discountedPrice}>₹{item.offerPrice}</Text>
              </View>
            ) : (
              <Text style={styles.discountedPrice}>₹{item.price}</Text>
            )}
          </View>

          <View style={styles.cartContainer}>
            {item.isCustomizable ? (
              <TouchableOpacity style={styles.customizeBtn} onPress={() => setIsModalVisible(true)}>
                <Text style={styles.customizeText}>Customize</Text>
              </TouchableOpacity>
            ) : quantity === 0 ? (
              <TouchableOpacity ref={addButtonRef} style={styles.addBtn} onPress={handleAdd}>
                <Text style={styles.addText}>Add</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.qtyControl}>
              <TouchableOpacity onPress={decrement}>
                <Text style={styles.qtyIcon}>-</Text>
              </TouchableOpacity>
              <Text style={styles.qtyText}>{quantity}</Text>
              <TouchableOpacity onPress={increment}>
                <Text style={styles.qtyIcon}>+</Text>
              </TouchableOpacity>
            </View>
            
            )}
          </View>
        </View>
      </View>

      <FoodCustomizationModal
        visible={isModalVisible}
        item={item}
        onClose={() => setIsModalVisible(false)}
        orderType={orderType}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Grid view styles
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 24,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  imageContainer: {
    position: 'relative',
    height: 140,
    backgroundColor: '#eee',
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  infoBox: {
    padding: 12,
  },

  // Shared
  itemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F365E',
  },
  itemDesc: {
    fontSize: 12,
    color: '#444',
    marginTop: 4,
    marginBottom: 8,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  originalPrice: {
    textDecorationLine: 'line-through',
    color: '#888',
    fontSize: 12,
  },
  discountedPrice: {
    color: '#E53935',
    fontWeight: 'bold',
    fontSize: 16,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cartContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addBtn: {
    backgroundColor: '#1F365E',
    borderRadius: 20,
    paddingVertical: 4,
    paddingHorizontal: 16,
  },
  addText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  customizeBtn: {
    backgroundColor: '#FF8C00',
    borderRadius: 20,
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  customizeText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f2f2f2',
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  qtyIcon: {
    fontSize: 18,
    color: '#1F365E',
    fontWeight: 'bold',
    marginHorizontal: 8,
  },
  qtyText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F365E',
  },

  // Tag badges
  badge: {
    position: 'absolute',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 10,
  },
  badgeText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 10,
  },
  newBadge: {
    top: 8,
    left: 8,
    backgroundColor: '#32CD32',
  },
  popularBadge: {
    top: 8,
    right: 8,
    backgroundColor: '#FF8C00',
  },

  // List view styles
  cardList: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    padding: 8,
    elevation: 2,
  },
  listImageContainer: {
    position: 'relative',
  },
  listImage: {
    width: 100,
    height: 100,
    borderRadius: 10,
    resizeMode: 'cover',
    marginRight: 12,
    backgroundColor: '#ccc',
  },
  listInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  listBadge: {
    position: 'absolute',
    left: 6,
  },
});

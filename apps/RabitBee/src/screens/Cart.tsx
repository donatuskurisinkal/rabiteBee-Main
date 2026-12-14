import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  SafeAreaView,
  Alert,
  FlatList,
  TouchableOpacity,
  Animated,
  Easing,
} from 'react-native';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useCartStore } from '../stores/useCartStore';
import { useAddToCart } from '../hooks/useAddToCart';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { RootTabsParamList } from '../types/RootStack';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSyncCart } from '../hooks/useFetchCart';
import { CartItem } from '../types/Cart/CartItem';
import { useCartOrderStore } from '../stores/useCartOderStore';

const SwipeableComponent: any = (Swipeable as any)?.default || Swipeable;


const NAVY = '#1F365E';
const LIGHT_BG = '#F4F7FB';
const ALERT = '#FF3B30';

const CartScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'Food' | 'Grocery'>('Food');
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const cartItems = useCartStore(state => state.cartItems);
  const updateQty = useCartStore(state => state.updateQty);
  const removeItem = useCartStore(state => state.removeItem);
  const clearCart = useCartStore(state => state.clearCart);

  const { addToCart } = useAddToCart();
  const { setDetails } = useCartOrderStore();

  //fetch cart items;
  useSyncCart();

  type NavigationProp = CompositeNavigationProp<
    BottomTabNavigationProp<RootTabsParamList>,
    NativeStackNavigationProp<any>
  >;

  const navigation = useNavigation<NavigationProp>();

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 800,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        })
      ])
    ).start();
  }, [pulseAnim]);


  //get the restaurant details from the first item in the cart
  useEffect(() => {
    const first = cartItems[0];
    if (first?.restaurant) {
      setDetails({
        restaurantId: first.restaurant.id,
        latitude: first.restaurant.latitude ?? 0,
        longitude: first.restaurant.longitude ?? 0,
      });
    }
  }, [cartItems]);

  const filteredItems = cartItems.filter(item => {
    if (!item) return false;
    const itemType = String(item.type || 'food').toLowerCase();
    return itemType === activeTab.toLowerCase();
  });

  const totalPrice = filteredItems.reduce((acc, item) => {
    const itemPrice = Number(item.price || item.offerPrice || 0);
    const itemQty = Number(item.qty || 1);
    return acc + itemPrice * itemQty;
  }, 0).toFixed(2);
  const isEmpty = filteredItems.length === 0;

  const handleQtyChange = async (id: string, delta: number, variantId?: string) => {
    const item = cartItems.find(i => i && i.id === id && i.variantId === variantId);
    if (!item) return;
  
    const currentQty = Number(item.qty || 1);
    const newQty = currentQty + delta;
  
    if (newQty <= 0) {
      removeItem(id, variantId);
    } else {
      updateQty(id, delta, variantId);
    }
  
    await addToCart(
      {
        menu_item_id: id,
        order_type: (item.type || 'food') as any,
        quantity: Math.max(newQty, 0),
        selected_addons: item.variantId
          ? [{ id: item.variantId, label: item.variantLabel || item.variantId }]
          : [],
      },
      item
    );
  };

  const handleRemove = (id: string, variantId?: string) => {
    Alert.alert('Remove Item', 'Are you sure you want to remove this item?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => removeItem(id, variantId),
      },
    ]);
  };

  const itemCount = (type: 'Food' | 'Grocery') =>
    cartItems.filter(item => item && String(item.type || 'food').toLowerCase() === type.toLowerCase()).length;

  const renderRightActions = (item: CartItem) => (
    <TouchableOpacity style={styles.swipeDelete} onPress={() => handleRemove(item.id, item.variantId)}>
      <Ionicons name="trash" size={24} color="white" />
    </TouchableOpacity>
  );
  
  const handleCheckOut = () => {
    navigation.navigate("Checkout");
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Cart</Text>
          <TouchableOpacity
            style={styles.headerDeleteBtn}
            onPress={() =>
              Alert.alert('Delete All', 'Are you sure you want to clear the cart?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Clear', style: 'destructive', onPress: () => clearCart() },
              ])
            }
          >
            <MaterialCommunityIcons name="delete-empty" size={24} color={ALERT} />
          </TouchableOpacity>
        </View>
        <View style={styles.tabContainer}>
          {(['Food', 'Grocery'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tabButtonNew, activeTab === tab && styles.activeTabNew]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabTextNew, activeTab === tab && styles.activeTabTextNew]}>
                {tab} ({itemCount(tab)})
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {isEmpty ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="cart-outline" size={64} color="#ccc" />
          <Text style={styles.emptyText}>
            No items in {activeTab.toLowerCase()} cart.
          </Text>
        </View>
      ) : (
        <FlatList
          contentContainerStyle={styles.listSpacing}
          data={filteredItems}
          keyExtractor={(item: CartItem) => `${item.id}__${item.variantId ?? 'base'}`}
          renderItem={({ item }) => {
            const ItemWrapper = typeof SwipeableComponent === 'function' || typeof SwipeableComponent === 'object' ? SwipeableComponent : View;
            return (
              <ItemWrapper {...(ItemWrapper !== View ? { renderRightActions: () => renderRightActions(item) } : {})}>
                <View style={styles.itemContainer}>
                  {item.image ? (
                    <Image source={{ uri: item.image }} style={styles.image} />
                  ) : (
                    <View style={[styles.image, { backgroundColor: '#E4EAF2', justifyContent: 'center', alignItems: 'center' }]}>
                      <Ionicons name="image-outline" size={24} color={NAVY} />
                    </View>
                  )}
                  <View style={styles.info}>
                    <Text style={styles.name}>{item.name}</Text>
                    {!!item.variantLabel && (
                      <Text style={styles.variantLabel}>{item.variantLabel}</Text>
                    )}
                    <Text style={styles.desc} numberOfLines={2}>{item.description}</Text>
                    <Text style={styles.price}>
                      ₹{Number(item.price || 0).toFixed(2)}
                    </Text>
                  </View>
                  <View style={styles.qtyControlCompact}>
                    <TouchableOpacity style={styles.qtyBtn} onPress={() => handleQtyChange(item.id, 1, item.variantId)}>
                      <Text style={styles.qtyText}>+</Text>
                    </TouchableOpacity>
                    <Text style={styles.qty}>{item.qty}</Text>
                    <TouchableOpacity style={styles.qtyBtn} onPress={() => handleQtyChange(item.id, -1, item.variantId)}>
                      <Text style={styles.qtyText}>-</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </ItemWrapper>
            );
          }}
        />
      )}

      <View style={styles.footer}>
        <View>
          <Text style={styles.totalLabel}>Total price</Text>
          <Text style={styles.total}>₹{totalPrice}</Text>
        </View>
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <TouchableOpacity style={[styles.orderButton, isEmpty && { opacity: 0.5 }]} disabled={isEmpty} onPress={handleCheckOut}>
            <Text style={styles.orderText}>CHECK OUT</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: LIGHT_BG,
  },
  header: {
    paddingTop: 20,
    backgroundColor: LIGHT_BG,
    paddingBottom: 8,
  },
  headerRow: {
    width: '100%',
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: NAVY,
  },
  headerDeleteBtn: {
    backgroundColor: 'white',
    padding: 8,
    borderRadius: 10,
    elevation: 3,
  },
  activeTabNew: {
    backgroundColor: NAVY,
  },
  tabTextNew: {
    color: NAVY,
    fontWeight: '600',
  },
  activeTabTextNew: {
    color: 'white',
  },
  listSpacing: {
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 4,
  },
  image: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 15,
  },
  info: {
    flex: 1,
  },
  name: {
    fontWeight: 'bold',
    fontSize: 16,
    color: NAVY,
  },
  variantLabel: {
    fontSize: 12,
    color: ALERT,
    fontWeight: '600',
    marginTop: 2,
  },
  desc: {
    fontSize: 12,
    color: '#555',
    marginTop: 2,
  },
  price: {
    fontSize: 14,
    color: ALERT,
    marginTop: 4,
  },
  qtyControlCompact: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NAVY,
    borderRadius: 24,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  qtyBtn: {
    padding: 4,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  qty: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
    marginVertical: 4,
  },
  swipeDelete: {
    backgroundColor: ALERT,
    justifyContent: 'center',
    alignItems: 'center',
    width: 60,
    marginBottom: 15,
    borderRadius: 20,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
  },
  totalLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  total: {
    fontSize: 22,
    color: NAVY,
    fontWeight: '800',
  },
  orderButton: {
    backgroundColor: ALERT,
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 12,
    transform: [{ rotate: '-2deg' }],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  orderText: {
    color: 'white',
    fontWeight: 'bold',
  },
  tabContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: '#E4EAF2',
    borderRadius: 30,
    marginHorizontal: 0,
    padding: 4,
    alignSelf: 'center',
    width: 'auto',
    gap: 12,
  },
  tabButtonNew: {
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#888',
    marginTop: 12,
    fontWeight: '500',
  },
});

export default CartScreen;

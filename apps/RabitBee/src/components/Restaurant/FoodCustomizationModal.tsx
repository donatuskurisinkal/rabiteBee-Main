import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
} from 'react-native';
import Modal from 'react-native-modal';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';
import { useCartStore } from '../../stores/useCartStore';
import { useAddToCart } from '../../hooks/useAddToCart';

const { width } = Dimensions.get('window');

type VariantOption = {
  id: string;
  name: string;
  priceOffset: number;
};

type AddonOption = {
  id: string;
  name: string;
  price: number;
};

type FoodCustomizationModalProps = {
  visible: boolean;
  item: any;
  onClose: () => void;
  orderType?: 'food' | 'grocery';
};

const DEFAULT_VARIANTS: VariantOption[] = [
  { id: 'regular', name: 'Regular Portion', priceOffset: 0 },
  { id: 'large', name: 'Large Portion (+₹40)', priceOffset: 40 },
  { id: 'family', name: 'Family Pack (+₹120)', priceOffset: 120 },
];

const DEFAULT_ADDONS: AddonOption[] = [
  { id: 'extra_cheese', name: 'Extra Cheese', price: 30 },
  { id: 'spicy_sauce', name: 'Signature Spicy Dip', price: 25 },
  { id: 'crispy_toppings', name: 'Crispy Garlic Toppings', price: 20 },
];

export default function FoodCustomizationModal({
  visible,
  item,
  onClose,
  orderType = 'food',
}: FoodCustomizationModalProps) {
  const [selectedVariant, setSelectedVariant] = useState<VariantOption>(DEFAULT_VARIANTS[0]);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [quantity, setQuantity] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const { addItem } = useCartStore();
  const { addToCart } = useAddToCart();

  const basePrice = item?.offerPrice || item?.price || 0;

  const calculatedPrice = useMemo(() => {
    const variantExtra = selectedVariant?.priceOffset || 0;
    const addonsExtra = selectedAddons.reduce((sum, addonId) => {
      const addon = DEFAULT_ADDONS.find((a) => a.id === addonId);
      return sum + (addon ? addon.price : 0);
    }, 0);

    return (basePrice + variantExtra + addonsExtra) * quantity;
  }, [basePrice, selectedVariant, selectedAddons, quantity]);

  if (!item) return null;

  const toggleAddon = (addonId: string) => {
    setSelectedAddons((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  };

  const handleAddToCart = async () => {
    try {
      setIsSubmitting(true);
      const unitPrice = (calculatedPrice / quantity);
      const variantLabel = `${selectedVariant.name}${
        selectedAddons.length > 0 ? ` + ${selectedAddons.length} addons` : ''
      }`;

      const cartItem = {
        id: item.id,
        name: item.name,
        price: unitPrice,
        qty: quantity,
        type: orderType,
        image: item.image,
        description: item.description,
        offerPrice: item.offerPrice,
        isCustomizable: true,
        tags: item.tags,
        tenant_id: item.tenant_id,
        variantId: selectedVariant.id,
        variantLabel: variantLabel,
        restaurant: item.restaurant || {
          id: item.restaurant_id || item.tenant_id || '',
          name: item.restaurant_name || 'Restaurant',
          latitude: item.latitude,
          longitude: item.longitude,
        },
      };

      addItem(cartItem);

      await addToCart(
        {
          menu_item_id: item.id,
          order_type: orderType,
          quantity: quantity,
          tenant_id: item.tenant_id,
          selected_addons: [
            { id: selectedVariant.id, label: selectedVariant.name },
            ...selectedAddons.map((aId) => ({ id: aId })),
          ],
        },
        item
      );

      onClose();
    } catch (e) {
      console.error('Failed to add customized item to cart:', e);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isVisible={visible}
      onBackdropPress={onClose}
      onSwipeComplete={onClose}
      swipeDirection={['down']}
      style={styles.modal}
      backdropOpacity={0.5}
    >
      <View style={styles.sheetContainer}>
        {/* Handle bar */}
        <View style={styles.handleBar} />

        {/* Header Image & Info */}
        <View style={styles.headerRow}>
          {item.image ? (
            <Image source={{ uri: item.image }} style={styles.itemImage} />
          ) : (
            <View style={[styles.itemImage, styles.imagePlaceholder]}>
              <Ionicons name="restaurant-outline" size={28} color="#FF7A00" />
            </View>
          )}

          <View style={styles.headerInfo}>
            <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
            <Text style={styles.itemDesc} numberOfLines={2}>
              {item.description || 'Customize your meal to perfection.'}
            </Text>
            <Text style={styles.basePriceTxt}>Base Price: ₹{basePrice}</Text>
          </View>

          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color="#64748B" />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Section 1: Portion Size */}
          <Text style={styles.sectionHeader}>Select Portion Size</Text>
          {DEFAULT_VARIANTS.map((v) => {
            const isSelected = selectedVariant.id === v.id;
            return (
              <TouchableOpacity
                key={v.id}
                activeOpacity={0.8}
                onPress={() => setSelectedVariant(v)}
                style={[styles.optionRow, isSelected && styles.optionRowSelected]}
              >
                <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                  {isSelected && <View style={styles.radioInner} />}
                </View>
                <Text style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
                  {v.name}
                </Text>
              </TouchableOpacity>
            );
          })}

          {/* Section 2: Extra Addons */}
          <Text style={[styles.sectionHeader, { marginTop: 20 }]}>Popular Add-ons</Text>
          {DEFAULT_ADDONS.map((addon) => {
            const isChecked = selectedAddons.includes(addon.id);
            return (
              <TouchableOpacity
                key={addon.id}
                activeOpacity={0.8}
                onPress={() => toggleAddon(addon.id)}
                style={[styles.optionRow, isChecked && styles.optionRowSelected]}
              >
                <View style={[styles.checkbox, isChecked && styles.checkboxSelected]}>
                  {isChecked && <Feather name="check" size={14} color="#FFF" />}
                </View>
                <Text style={[styles.optionLabel, isChecked && styles.optionLabelSelected]}>
                  {addon.name} (+₹{addon.price})
                </Text>
              </TouchableOpacity>
            );
          })}

          {/* Quantity Selector */}
          <View style={styles.quantityRow}>
            <Text style={styles.quantityTitle}>Quantity</Text>
            <View style={styles.quantityCounter}>
              <TouchableOpacity
                onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                style={styles.qtyBtn}
              >
                <Ionicons name="remove" size={18} color="#0F172A" />
              </TouchableOpacity>
              <Text style={styles.qtyText}>{quantity}</Text>
              <TouchableOpacity
                onPress={() => setQuantity((q) => q + 1)}
                style={styles.qtyBtn}
              >
                <Ionicons name="add" size={18} color="#0F172A" />
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>

        {/* Footer Add Button */}
        <View style={styles.footerContainer}>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleAddToCart}
            disabled={isSubmitting}
            style={styles.addCartBtn}
          >
            <LinearGradient
              colors={['#FF7A00', '#FF5500']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.btnGradient}
            >
              <Text style={styles.addCartText}>Add Item • ₹{calculatedPrice}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modal: { justifyContent: 'flex-end', margin: 0 },
  sheetContainer: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 24,
    maxHeight: '85%',
  },
  handleBar: {
    width: 40, height: 5, borderRadius: 3,
    backgroundColor: '#E2E8F0', alignSelf: 'center', marginBottom: 16,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  itemImage: { width: 64, height: 64, borderRadius: 16, marginRight: 14 },
  imagePlaceholder: { backgroundColor: '#FFF5EC', justifyContent: 'center', alignItems: 'center' },
  headerInfo: { flex: 1 },
  itemName: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  itemDesc: { fontSize: 12, color: '#64748B', marginTop: 2 },
  basePriceTxt: { fontSize: 13, fontWeight: '700', color: '#FF7A00', marginTop: 4 },
  closeBtn: { padding: 6, backgroundColor: '#F1F5F9', borderRadius: 20 },
  scrollContent: { paddingVertical: 10 },
  sectionHeader: { fontSize: 14, fontWeight: '800', color: '#0F172A', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  optionRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC',
    borderRadius: 14, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0',
  },
  optionRowSelected: { backgroundColor: '#FFF5EC', borderColor: '#FF7A00' },
  radioCircle: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#94A3B8', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  radioCircleSelected: { borderColor: '#FF7A00' },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FF7A00' },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: '#94A3B8', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  checkboxSelected: { backgroundColor: '#FF7A00', borderColor: '#FF7A00' },
  optionLabel: { fontSize: 14, fontWeight: '600', color: '#334155' },
  optionLabelSelected: { color: '#0F172A', fontWeight: '800' },
  quantityRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, marginBottom: 10 },
  quantityTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  quantityCounter: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5F9', borderRadius: 16, padding: 4 },
  qtyBtn: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', elevation: 1 },
  qtyText: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginHorizontal: 16 },
  footerContainer: { marginTop: 16 },
  addCartBtn: { borderRadius: 18, overflow: 'hidden', elevation: 4 },
  btnGradient: { paddingVertical: 16, alignItems: 'center', justifyContent: 'center' },
  addCartText: { color: '#FFF', fontSize: 16, fontWeight: '900', letterSpacing: 0.3 },
});

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Dimensions,
  Animated,
  Easing,
  Modal,
  Pressable,
  ActivityIndicator,
  InteractionManager,
  Alert,
} from "react-native";
import FastImage, { FastImageProps } from "react-native-fast-image";
import Ionicons from "react-native-vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMenuItems } from "../hooks/restaurant/useFoodMenuItems";
import { useRestaurantCategories } from "../hooks/restaurant/useRestaurantCategories";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { HomeTabStackParamList } from "../types/RootStack";
import { useSyncCart } from "../hooks/useFetchCart";
import { useAddToCart } from "../hooks/useAddToCart";
import { useCartStore } from "../stores/useCartStore";
import type { CartItem as AppCartItem } from "../types/Cart/CartItem";
import { OrderType } from "../types/enum";
import { supabase } from "../../supabaseClient";

const { width, height } = Dimensions.get("window");

const COLORS = {
  NAVY: "#0F172A",
  GOLD: "#D4AF37",
  SURF: "#F5F7FB",
  WHITE: "#FFFFFF",
  SLATE: "#475569",
  BORDER: "#E2E8F0",
  MUTED: "#94A3B8",
  DANGER: "#EF4444",
  SUCCESS: "#22C55E",
  WARN: "#F59E0B",
  TEAL: "#10B981",
  PURPLE: "#A855F7",
  CHIP: "#E5EAF1",
  DISABLED: "#CBD5E1",
};

const RADIUS = {
  SM: 8,
  MD: 12,
  LG: 16,
  XL: 22,
};

const ELEVATION = {
  CARD: {
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  FLOATING: {
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
};

const SPACING = {
  XS: 4,
  SM: 8,
  MD: 12,
  LG: 16,
  XL: 20,
};

const FONTS = {
  H1: { fontSize: 20, fontWeight: "800", color: COLORS.NAVY },
  H2: { fontSize: 18, fontWeight: "700", color: COLORS.NAVY },
  TITLE: { fontSize: 16, fontWeight: "700", color: COLORS.NAVY },
  BODY: { fontSize: 14, fontWeight: "500", color: COLORS.SLATE },
  SMALL: { fontSize: 12, color: COLORS.MUTED },
};

type DietType = "Veg" | "NonVeg" | "Vegan" | "Jain" | "Egg";
type Variant = { id: string; label: string; price: number; image?: any };

type UIMenuItem = {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  offerPct?: number;
  isNew?: boolean;
  image: any;
  variants?: Variant[];
  dietType?: DietType;
  available?: boolean;
  availabilityLabel?: string;
  rating:
    | {
        value: number;
        count: number;
      }
    | null;
  prepTime?: string;
  distanceKm?: number;
  deliveryFee?: number;
  availabilityWindow?: string;
  isCombo?: boolean;
  tags?: string[];
  comboDescription: string[];
};

type SortKey = "default" | "priceAsc" | "ratingDesc" | "prepTime";

const dietColor = (type?: DietType) => {
  switch (type) {
    case "Veg":
      return COLORS.SUCCESS;
    case "NonVeg":
      return COLORS.DANGER;
    default:
      return COLORS.MUTED;
  }
};

/** Optimized SmartImage */
const SmartImage = React.memo(
  ({
    source,
    style,
    accessibilityLabel,
    resizeMode = FastImage.resizeMode.cover,
    borderRadius = 0,
  }: {
    source: FastImageProps["source"];
    style?: any;
    accessibilityLabel?: string;
    resizeMode?: FastImageProps["resizeMode"];
    borderRadius?: number;
  }) => {
    const sourceKey =
      typeof source === "number"
        ? String(source)
        : (source as any)?.uri ?? "local";
    const mountedCache =
      (globalThis as any).__imageMountedCache ||
      ((globalThis as any).__imageMountedCache = {} as Record<string, boolean>);

    const [loaded, setLoaded] = useState<boolean>(
      () => mountedCache[sourceKey] === true
    );
    const [failed, setFailed] = useState(false);
    const fade = useRef(new Animated.Value(loaded ? 1 : 0)).current;

    const onLoadEnd = () => {
      if (!failed) {
        setLoaded(true);
        mountedCache[sourceKey] = true;
        Animated.timing(fade, {
          toValue: 1,
          duration: 260,
          useNativeDriver: true,
        }).start();
      }
    };

    return (
      <View style={style} accessibilityLabel={accessibilityLabel}>
        {!loaded && !failed && (
          <View
            style={[
              StyleSheet.absoluteFillObject,
              { backgroundColor: "#EAEFF6", borderRadius },
            ]}
          />
        )}
        {failed ? (
          <View style={[StyleSheet.absoluteFillObject, styles.fallbackCenter]}>
            <Ionicons name="image-outline" size={36} color={COLORS.MUTED} />
          </View>
        ) : (
          <Animated.View
            style={[
              StyleSheet.absoluteFillObject,
              { opacity: fade, borderRadius, overflow: "hidden" },
            ]}
          >
            <FastImage
              source={
                typeof source === "number"
                  ? (source as any)
                  : {
                      ...(source as any),
                      priority: FastImage.priority.normal,
                      cache: FastImage.cacheControl.immutable,
                    }
              }
              style={StyleSheet.absoluteFill}
              resizeMode={resizeMode}
              onError={() => setFailed(true)}
              onLoadEnd={onLoadEnd}
              accessibilityIgnoresInvertColors
            />
          </Animated.View>
        )}
      </View>
    );
  },
  (a, b) => a.source === b.source && a.style === b.style
);

export default function GoldenSpoonScreen() {
  type GoldenSpoonRouteProp = RouteProp<
    HomeTabStackParamList,
    "GoldenSpoonScreen"
  >;

  const route = useRoute<GoldenSpoonRouteProp>();
  const navigation = useNavigation();
  const { restaurantId } = route.params;

  const { categories, loading: catLoading } =
    useRestaurantCategories(restaurantId);
  const [activeCategoryId, setActiveCategoryId] = useState<string>("all");

  const { items, loading, hasMore, loadMore } = useMenuItems({
    restaurantId,
    categoryId: activeCategoryId === "all" ? "" : activeCategoryId,
    pageSize: 12,
  });

  const {
    cartItems: globalCartItems,
    addItem: addCartItem,
    updateQty: updateCartQty,
    clearCart,
  } = useCartStore();

  const { addToCart: addToCartRemote, loading: addToCartLoading } =
    useAddToCart();

  const cartUpdating = addToCartLoading;
  const insets = useSafeAreaInsets();

  const [restaurantMeta, setRestaurantMeta] = useState<{
    id: string;
    name: string;
    description: string;
    logo_url?: string | null;
    rating: number;
    latitude: number;
    longitude: number;
  }>({
    id: restaurantId,
    name: "Golden Spoon",
    description: "A Culinary Journey of Exquisite Tastes",
    logo_url: null,
    rating: 4.8,
    latitude: 0,
    longitude: 0,
  });

  useEffect(() => {
    if (!restaurantId) return;
    supabase
      .from('restaurants')
      .select('id, name, description, logo_url, rating, latitude, longitude')
      .eq('id', restaurantId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && data) {
          setRestaurantMeta({
            id: data.id,
            name: data.name || "Golden Spoon",
            description: data.description || "A Culinary Journey of Exquisite Tastes",
            logo_url: data.logo_url,
            rating: Number(data.rating || 4.8),
            latitude: Number(data.latitude || 0),
            longitude: Number(data.longitude || 0),
          });
        }
      });
  }, [restaurantId]);

  const currentRestaurant = useMemo(
    () => ({
      id: restaurantMeta.id,
      name: restaurantMeta.name,
      latitude: restaurantMeta.latitude,
      longitude: restaurantMeta.longitude,
    }),
    [restaurantMeta]
  );

  // shimmer
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(shimmer, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }, [shimmer]);

  const skeletonTranslateX = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [-40, 40],
  });

  const SkeletonBlock = ({
    width: w,
    height: h,
    radius = 10,
    style,
  }: {
    width: number | string;
    height: number;
    radius?: number;
    style?: any;
  }) => (
    <View
      style={[
        {
          width: w,
          height: h,
          borderRadius: radius,
          backgroundColor: "#E3E7F0",
          overflow: "hidden",
        },
        style,
      ]}
    >
      <Animated.View
        style={[
          {
            width: "50%",
            height: "100%",
            opacity: 0.4,
            backgroundColor: "#F7F8FC",
            transform: [{ translateX: skeletonTranslateX }],
          },
        ]}
      />
    </View>
  );

  const CategorySkeletonRow = () => (
    <View style={styles.categorySkeletonRow}>
      {[1, 2, 3, 4].map((i) => (
        <SkeletonBlock
          key={i}
          width={90}
          height={34}
          radius={18}
          style={styles.categorySkeletonChip}
        />
      ))}
    </View>
  );

  const MenuCardSkeleton = () => (
    <View style={styles.skeletonCardOuter}>
      <View style={styles.skeletonCardInner}>
        <SkeletonBlock width={90} height={72} radius={10} />
        <View style={styles.skeletonCardContent}>
          <SkeletonBlock width="80%" height={16} radius={6} />
          <SkeletonBlock
            width="60%"
            height={14}
            radius={6}
            style={{ marginTop: 6 }}
          />
          <SkeletonBlock
            width="40%"
            height={14}
            radius={6}
            style={{ marginTop: 6 }}
          />
          <View style={{ flexDirection: "row", marginTop: 10 }}>
            <SkeletonBlock width={80} height={32} radius={8} />
          </View>
        </View>
      </View>
    </View>
  );

  const categoryRevealAnimsRef = useRef<Animated.Value[]>([]);
  const categoryAnimatedOnceRef = useRef(false);

  useEffect(() => {
    if (
      categories.length > 0 &&
      !catLoading &&
      !categoryAnimatedOnceRef.current
    ) {
      categoryRevealAnimsRef.current = categories.map(
        () => new Animated.Value(0)
      );

      const animations = categoryRevealAnimsRef.current.map((v) =>
        Animated.timing(v, {
          toValue: 1,
          duration: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        })
      );

      Animated.stagger(80, animations).start(() => {
        categoryAnimatedOnceRef.current = true;
      });
    }
  }, [categories, catLoading]);

  const cardRevealAnimsRef = useRef<Animated.Value[]>([]);
  const cardAnimatedOnceRef = useRef(false);
  const identityAnim = useRef<Animated.Value>(new Animated.Value(1)).current;

  const [hasInitialItems, setHasInitialItems] = useState(false);

  type ApiMenuItem = any;

  const mappedList: UIMenuItem[] = useMemo(() => {
    const mapped = (items as ApiMenuItem[]).map((m) => ({
      id: m.id,
      title: m.name,
      subtitle: m.description ?? m.subtitle ?? "",
      price: m.price,
      offerPct: m.offerPrice ?? undefined,
      isNew: m.tags?.some((t: string) => /(^|\s)new($|\s)/i.test(t)) || false,
      image: m.image ? { uri: m.image } : require("../../assets/sugar.jpg"),
      dietType: (m.isVeg ? "Veg" : "NonVeg") as DietType,
      available: m.isAvailable,
      availabilityLabel: m.isSoldOut
        ? "Sold out"
        : m.isAvailable
        ? undefined
        : "NotAvailable",
      rating:
        m.ratingCount == null
          ? {
              value: m.ratingValue ?? 0,
              count: m.ratingCount ?? 0,
            }
          : null,
      prepTime:
        m.preparationTime != null ? `~${m.preparationTime} mins` : undefined,
      availabilityWindow: m.availabilityWindow ?? m.quantityLabel ?? undefined,
      isCombo: m.isCombo ?? false,
      variants: m.customizations?.map((c: any) => ({
        id: c.name,
        label: c.name,
        price: c.price,
      })),
      tags: m.tags ?? [],
      comboDescription: m.comboDescription ?? [],
    }));

    if (mapped.length && !hasInitialItems) {
      setHasInitialItems(true);
    }

    return mapped;
  }, [items, hasInitialItems]);

  useEffect(() => {
    if (
      hasInitialItems &&
      mappedList.length > 0 &&
      !loading &&
      !cardAnimatedOnceRef.current
    ) {
      cardRevealAnimsRef.current = mappedList.map(
        () => new Animated.Value(0)
      );

      const animations = cardRevealAnimsRef.current.map((v) =>
        Animated.timing(v, {
          toValue: 1,
          duration: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        })
      );

      Animated.stagger(80, animations).start(() => {
        cardAnimatedOnceRef.current = true;
      });
    }
  }, [mappedList.length, loading, hasInitialItems, mappedList]);

  useEffect(() => {
    // keep activeCategoryId = "all" by default — do nothing
  }, [categories]);

  const [query, setQuery] = useState("");
  const [dietFilters, setDietFilters] = useState<Set<DietType>>(new Set());
  const [offersOnly, setOffersOnly] = useState(false);
  const [combosOnly, setCombosOnly] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("default");

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const showToast = useCallback(
    (msg: string) => {
      setToastMsg(msg);
      Animated.sequence([
        Animated.timing(toastOpacity, {
          toValue: 1,
          duration: 160,
          useNativeDriver: true,
        }),
        Animated.delay(1400),
        Animated.timing(toastOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => setToastMsg(null));
    },
    [toastOpacity]
  );

  const [infoVisible, setInfoVisible] = useState(false);
  const [infoText, setInfoText] = useState<string>("");

  // Sync from backend -> Zustand
  useSyncCart();

  const itemTotal = useMemo(
    () => (Array.isArray(globalCartItems) ? globalCartItems : []).reduce((a: number, c: AppCartItem) => a + (Number(c?.qty) || 0), 0),
    [globalCartItems]
  );

  const cartTotal = useMemo(
    () => (Array.isArray(globalCartItems) ? globalCartItems : []).reduce((a: number, c: AppCartItem) => a + (Number(c?.qty) || 0) * (Number(c?.price || c?.offerPrice || 0)), 0),
    [globalCartItems]
  );

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = mappedList;

    if (q) {
      list = list.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          (d.subtitle ? d.subtitle.toLowerCase().includes(q) : false)
      );
    }

    if (dietFilters.size > 0)
      list = list.filter((d) => d.dietType && dietFilters.has(d.dietType));
    if (offersOnly) list = list.filter((d) => !!d.offerPct);
    if (combosOnly) list = list.filter((d) => !!d.isCombo);
    if (availableOnly)
      list = list.filter(
        (d) =>
          d.available !== false &&
          d.availabilityLabel !== "Sold out" &&
          d.availabilityLabel !== "NotAvailable"
      );

    const sorted = [...list];
    if (sortBy === "priceAsc") {
      sorted.sort((a, b) => {
        const pa = a.variants?.[0]?.price ?? a.price;
        const pb = b.variants?.[0]?.price ?? b.price;
        return pa - pb;
      });
    } else if (sortBy === "ratingDesc") {
      sorted.sort((a, b) => (b.rating?.value ?? 0) - (a.rating?.value ?? 0));
    } else if (sortBy === "prepTime") {
      const toMin = (s?: string) => {
        if (!s) return 999;
        const n = parseInt(s.replace(/[^\d]/g, ""), 10);
        return isNaN(n) ? 999 : n;
      };
      sorted.sort((a, b) => toMin(a.prepTime) - toMin(b.prepTime));
    }
    return sorted;
  }, [
    mappedList,
    query,
    dietFilters,
    offersOnly,
    combosOnly,
    availableOnly,
    sortBy,
  ]);

  useEffect(() => {
    cardRevealAnimsRef.current = filteredList.map(
      () => new Animated.Value(1)
    );
  }, [filteredList]);

  const customY = useRef(new Animated.Value(height)).current;
  const comboY = useRef(new Animated.Value(height)).current;
  const cartY = useRef(new Animated.Value(height)).current;
  const filterY = useRef(new Animated.Value(height)).current;

  const animateOpen = (val: Animated.Value) =>
    Animated.timing(val, {
      toValue: 0,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start;

  const animateClose = (val: Animated.Value, onClosed?: () => void) =>
    Animated.timing(val, {
      toValue: height,
      duration: 220,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && onClosed) onClosed();
    });

  const [customVisible, setCustomVisible] = useState(false);
  const [customItem, setCustomItem] = useState<UIMenuItem | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);

  const [comboVisible, setComboVisible] = useState(false);
  const [comboItem, setComboItem] = useState<UIMenuItem | null>(null);

  const [cartVisible, setCartVisible] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);

  // ========== CART HELPERS (ZUSTAND ONLY) ==========

  const getItemQty = useCallback(
    (item: UIMenuItem) => {
      if (item.variants?.length) {
        // sum all variants for this menu item
        return globalCartItems
          .filter((ci: AppCartItem) => ci.id === item.id)
          .reduce((a: number, c: AppCartItem) => a + c.qty, 0);
      }
      // base (no variant)
      const existing = globalCartItems.find(
        (ci: AppCartItem) => ci.id === item.id && !ci.variantId
      );
      return existing?.qty ?? 0;
    },
    [globalCartItems]
  );

  const handleDeltaForCartItem = useCallback(
    (cartItem: AppCartItem, delta: number) => {
      if (cartUpdating) return;

      const existing = globalCartItems.find(
        (ci: AppCartItem) => ci.id === cartItem.id && ci.variantId === cartItem.variantId
      );
      if (!existing) return;

      const newQty = existing.qty + delta;
      // Zustand update
      updateCartQty(cartItem.id, delta, cartItem.variantId);

      // Remote update – use absolute quantity like CartScreen does
      addToCartRemote(
        {
          menu_item_id: cartItem.id,
          order_type: cartItem.type,
          quantity: Math.max(newQty, 0),
        },
        cartItem
      );
    },
    [globalCartItems, cartUpdating, updateCartQty, addToCartRemote]
  );

  const handleDeltaForBaseItem = useCallback(
    (item: UIMenuItem, delta: number) => {
      const existing = globalCartItems.find(
        (ci: AppCartItem) => ci.id === item.id && !ci.variantId
      );
      if (!existing) return;
      handleDeltaForCartItem(existing, delta);
    },
    [globalCartItems, handleDeltaForCartItem]
  );

  const ensureRestaurantOrConfirm = useCallback(
    (onConfirmed: () => void) => {
      if (globalCartItems.length === 0) {
        onConfirmed();
        return;
      }

      const existingRestaurantId = globalCartItems[0].restaurant?.id;
      if (
        existingRestaurantId &&
        existingRestaurantId !== currentRestaurant.id
      ) {
        Alert.alert(
          "Replace cart?",
          "Your cart has items from another restaurant. Do you want to clear the cart and add items from this restaurant?",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Replace",
              style: "destructive",
              onPress: () => {
                clearCart();
                onConfirmed();
              },
            },
          ]
        );
      } else {
        onConfirmed();
      }
    },
    [globalCartItems, currentRestaurant, clearCart]
  );

  const addToCart = useCallback(
    (item: UIMenuItem, price: number, variant?: Variant) => {
      if (cartUpdating) return;

      ensureRestaurantOrConfirm(() => {
        // Build cart item
        const imageUri =
          typeof item.image === "number"
            ? undefined
            : (item.image as any)?.uri ?? undefined;

        const baseCartItem: AppCartItem = {
          id: item.id,
          name: item.title,
          price,
          qty: 1,
          type: OrderType.Food,
          image: imageUri,
          description: item.subtitle,
          offerPrice:
            item.offerPct != null
              ? Number((item.price * (1 - item.offerPct / 100)).toFixed(2))
              : undefined,
          isCustomizable: !!item.variants?.length,
          tags: item.tags,
          variantId: variant?.id,
          variantLabel: variant?.label,
          restaurant: currentRestaurant,
        };

        const existing = globalCartItems.find(
          (ci: AppCartItem) =>
            ci.id === baseCartItem.id &&
            ci.variantId === baseCartItem.variantId
        );

        const prevQty = existing?.qty ?? 0;
        const newQty = prevQty + 1;

        if (!existing) {
          // new row
          addCartItem(baseCartItem);
        } else {
          // increment
          updateCartQty(baseCartItem.id, 1, baseCartItem.variantId);
        }

        // remote
        addToCartRemote(
          {
            menu_item_id: item.id,
            order_type: OrderType.Food,
            quantity: newQty,
            selected_addons: variant
              ? [
                  {
                    id: variant.id,
                    label: variant.label,
                    price: variant.price,
                  },
                ]
              : [],
          } as any,
          {
            itemId: item.id,
            title: item.title,
            price,
            variantId: variant?.id,
          }
        );
      });
    },
    [
      cartUpdating,
      ensureRestaurantOrConfirm,
      globalCartItems,
      addCartItem,
      updateCartQty,
      addToCartRemote,
      currentRestaurant,
    ]
  );

  const handleAddBase = useCallback(
    (item: UIMenuItem, price: number) => {
      addToCart(item, price);
      showToast("Added to cart ✓");
    },
    [addToCart, showToast]
  );

  // ========== UI HELPERS ==========

  const Stepper = useMemo(
    () =>
      ({
        onDec,
        onInc,
        qty,
        disabled,
      }: {
        onDec: () => void;
        onInc: () => void;
        qty: number;
        disabled?: boolean;
      }) =>
        (
          <View
            style={styles.stepper}
            accessibilityRole="adjustable"
            accessibilityLabel="Quantity stepper"
          >
            <TouchableOpacity
              onPress={disabled ? undefined : onDec}
              disabled={disabled}
              style={[styles.stepperBtn, disabled && styles.btnDisabled]}
              activeOpacity={0.8}
              accessibilityLabel="Decrease"
            >
              <Text style={styles.stepperText}>−</Text>
            </TouchableOpacity>
            <Text
              style={styles.stepperQty}
              accessibilityLabel={`Quantity ${qty}`}
            >
              {qty}
            </Text>
            <TouchableOpacity
              onPress={disabled ? undefined : onInc}
              disabled={disabled}
              style={[styles.stepperBtn, disabled && styles.btnDisabled]}
              activeOpacity={0.8}
              accessibilityLabel="Increase"
            >
              <Text style={styles.stepperText}>＋</Text>
            </TouchableOpacity>
          </View>
        ),
    []
  );

  const Ribbon = ({ text, side }: { text: string; side: "left" | "right" }) => (
    <View
      style={[
        styles.ribbonBase,
        side === "left" ? styles.ribbonLeft : styles.ribbonRight,
        text.includes("OFF") ? styles.ribbonGold : styles.ribbonNavy,
      ]}
      accessibilityLabel={text}
    >
      <Text
        style={
          text.includes("OFF") ? styles.ribbonGoldText : styles.ribbonNavyText
        }
      >
        {text}
      </Text>
    </View>
  );

  const MetaRow = ({ item }: { item: UIMenuItem }) => {
    return (
      <View style={styles.metaRow}>
        <View style={styles.metaLeft}></View>
        {!!item.prepTime && (
          <Text style={styles.prepText}>{item.prepTime}</Text>
        )}
      </View>
    );
  };

  const openCustomize = useCallback(
    (item: UIMenuItem) => {
      setCustomItem(item);
      setSelectedVariant(item.variants?.[0] ?? null);
      setCustomVisible(true);
      animateOpen(customY)(() => {});
    },
    [customY]
  );

  const closeCustomize = useCallback(
    (onClosed?: () => void) => {
      animateClose(customY, () => {
        setCustomVisible(false);
        onClosed?.();
      });
    },
    [customY]
  );

  const openCombo = useCallback(
    (item: UIMenuItem) => {
      setComboItem(item);
      setComboVisible(true);
      animateOpen(comboY)(() => {});
    },
    [comboY]
  );

  const closeCombo = useCallback(
    (onClosed?: () => void) => {
      animateClose(comboY, () => {
        setComboVisible(false);
        onClosed?.();
      });
    },
    [comboY]
  );

  const openCart = useCallback(() => {
    setCartVisible(true);
    animateOpen(cartY)(() => {});
  }, [cartY]);

  const closeCart = useCallback(() => {
    animateClose(cartY, () => setCartVisible(false));
  }, [cartY]);

  const openFilter = useCallback(() => {
    setFilterVisible(true);
    animateOpen(filterY)(() => {});
  }, [filterY]);

  const closeFilter = useCallback(() => {
    animateClose(filterY, () => setFilterVisible(false));
  }, [filterY]);

  const toggleDiet = useCallback((t: DietType) => {
    setDietFilters((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });
  }, []);

  const clearAllFilters = useCallback(() => {
    setDietFilters(new Set());
    setOffersOnly(false);
    setCombosOnly(false);
    setAvailableOnly(false);
    setSortBy("default");
  }, []);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (dietFilters.size > 0) count += 1;
    if (offersOnly) count += 1;
    if (combosOnly) count += 1;
    if (availableOnly) count += 1;
    if (sortBy !== "default") count += 1;
    return count;
  }, [dietFilters, offersOnly, combosOnly, availableOnly, sortBy]);

  const categoryData = useMemo(
    () =>
      catLoading
        ? []
        : [
            { id: "all", name: "All" } as { id: string; name: string },
            ...categories,
          ],
    [catLoading, categories]
  );

  const getItemLayout = useCallback(
    (_: any, index: number) => ({ length: 152, offset: 152 * index, index }),
    []
  );

  type ListCardProps = {
    item: UIMenuItem;
    qty: number;
    index: number;
  };

  const ListCard = React.memo(
    ({ item, qty, index }: ListCardProps) => {
      const hasVariants = !!item.variants?.length;
      const soldOut =
        item.available === false ||
        item.availabilityLabel === "Sold out" ||
        item.availabilityLabel === "NotAvailable";
      const notAvailable = item.availabilityLabel === "NotAvailable";

      const uiDiscounted = item.offerPct
        ? Number((item.price * (1 - item.offerPct / 100)).toFixed(2))
        : item.price;

      const anim =
        cardRevealAnimsRef.current[index] ??
        (cardAnimatedOnceRef.current ? identityAnim : undefined);

      const animatedStyle =
        anim != null
          ? {
              opacity: anim,
              transform: [
                (anim as any).interpolate
                  ? {
                      translateY: (anim as any).interpolate({
                        inputRange: [0, 1],
                        outputRange: [14, 0],
                      }),
                    }
                  : { translateY: 0 },
              ],
            }
          : null;

      return (
        <Animated.View style={[styles.cardOuter, animatedStyle]}>
          <View style={[styles.card, soldOut && styles.cardDisabled]}>
            <View style={styles.cardLeft}>
              <View style={styles.thumb}>
                <SmartImage
                  source={item.image}
                  style={styles.thumb}
                  accessibilityLabel={`${item.title} image`}
                  borderRadius={12}
                />
                {item.tags?.[0] && <Ribbon text={item.tags[0]} side="left" />}
                {item.tags?.[1] && <Ribbon text={item.tags[1]} side="right" />}
                {soldOut && (
                  <View style={styles.soldChip}>
                    <Text style={styles.soldChipText}>
                      {item.availabilityLabel === "NotAvailable"
                        ? "Not Available"
                        : "Sold out"}
                    </Text>
                  </View>
                )}
                {notAvailable && (
                  <View style={styles.naOverlay} pointerEvents="none" />
                )}
              </View>

              {item.isCombo && (
                <TouchableOpacity
                  onPress={() => openCombo(item)}
                  style={styles.comboBar}
                  activeOpacity={0.9}
                  accessibilityRole="button"
                  accessibilityLabel={`Open combo details for ${item.title}`}
                >
                  <Ionicons name="gift-outline" size={14} color={COLORS.NAVY} />
                  <Text style={styles.comboBarText} numberOfLines={1}>
                    Combo
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={COLORS.NAVY}
                  />
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.cardContent}>
              <View style={styles.topRow}>
                <Text style={styles.itemTitle} numberOfLines={2}>
                  {item.title}
                </Text>

                {!!item.prepTime && (
                  <Text style={styles.prepInlineRight}>{item.prepTime}</Text>
                )}
              </View>

              <Text style={styles.itemSub} numberOfLines={1}>
                {item.subtitle}
              </Text>

              {item.rating?.value != null && (
                <View style={styles.ratingCompactRow}>
                  <Ionicons name="star" size={12} color={COLORS.GOLD} />
                  <Text style={styles.ratingCompactText}>
                    {item.rating.value} ({item.rating.count})
                  </Text>
                </View>
              )}

              <View style={styles.cardFooterRow}>
                <View style={styles.priceWrap}>
                  {item.offerPct ? (
                    <View style={styles.offerPriceRow}>
                      <Text style={styles.offerPriceText}>₹{uiDiscounted}</Text>
                      <Text style={styles.oldPriceText}>₹{item.price}</Text>
                    </View>
                  ) : (
                    <Text style={styles.priceText} numberOfLines={1}>
                      ₹{item.price}
                    </Text>
                  )}
                </View>

                <View style={styles.ctaBox}>
                  {soldOut ? (
                    <View style={styles.ctaRow}>
                      <View style={styles.soldOutBtn}>
                        <Text style={styles.soldOutText}>
                          {notAvailable ? "Not Available" : "Sold Out"}
                        </Text>
                      </View>
                      {notAvailable && (
                        <TouchableOpacity
                          style={styles.infoBtnInside}
                          onPress={() => {
                            setInfoText(
                              item.availabilityWindow ??
                                "Temporarily unavailable."
                            );
                            setInfoVisible(true);
                          }}
                          accessibilityRole="button"
                          accessibilityLabel={`Why ${item.title} is not available`}
                        >
                          <Ionicons
                            name="information-circle-outline"
                            size={18}
                            color={COLORS.NAVY}
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : hasVariants ? (
                    <TouchableOpacity
                      onPress={() => openCustomize(item)}
                      style={styles.customizeBtn}
                      activeOpacity={0.9}
                      accessibilityRole="button"
                      accessibilityLabel={`Customize ${item.title}`}
                    >
                      <Text style={styles.customizeText}>Customize</Text>
                    </TouchableOpacity>
                  ) : qty === 0 ? (
                    <TouchableOpacity
                      onPress={() => handleAddBase(item, item.price)}
                      disabled={cartUpdating}
                      style={[
                        styles.addPill,
                        cartUpdating && styles.btnDisabled,
                      ]}
                      activeOpacity={0.9}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: cartUpdating }}
                      accessibilityLabel={`Add ${item.title}`}
                    >
                      <Text style={styles.addPillText}>Add</Text>
                      <Text style={styles.addPillPlus}>＋</Text>
                    </TouchableOpacity>
                  ) : (
                    <Stepper
                      qty={qty}
                      onDec={() => handleDeltaForBaseItem(item, -1)}
                      onInc={() => handleDeltaForBaseItem(item, +1)}
                      disabled={cartUpdating}
                    />
                  )}
                </View>
              </View>
            </View>
          </View>
        </Animated.View>
      );
    },
    (prev, next) => {
      const a = prev.item;
      const b = next.item;

      const itemEqual =
        a.id === b.id &&
        a.price === b.price &&
        a.offerPct === b.offerPct &&
        a.isNew === b.isNew &&
        a.available === b.available &&
        a.availabilityLabel === b.availabilityLabel &&
        a.variants?.length === b.variants?.length &&
        a.isCombo === b.isCombo &&
        (a.rating?.value ?? null) === (b.rating?.value ?? null) &&
        (a.rating?.count ?? null) === (b.rating?.count ?? null);

      return itemEqual && prev.qty === next.qty && prev.index === next.index;
    }
  );

  const isInitialListLoading =
    loading && filteredList.length === 0 && !cardAnimatedOnceRef.current;

  // ========== RENDER ==========

  return (
    <SafeAreaView style={styles.safe}>
      {/* Fixed compact header + categories */}
      <View style={styles.headerContainer}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="chevron-back" size={20} color={COLORS.NAVY} />
          </TouchableOpacity>

          <View style={styles.headerInfoRow}>
            <View style={styles.logoFrame}>
              <SmartImage
                source={restaurantMeta.logo_url ? { uri: restaurantMeta.logo_url } : require("../../assets/sugar.jpg")}
                style={styles.logo}
                borderRadius={14}
                accessibilityLabel="Restaurant logo"
              />
            </View>
            <View style={styles.headerTextWrap}>
              <Text style={styles.title}>{restaurantMeta.name}</Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {restaurantMeta.description}
              </Text>
              <View style={styles.ratingRow}>
                <Text style={styles.stars}>★★★★★</Text>
                <Text style={styles.ratingSmall}>({restaurantMeta.rating.toFixed(1)})</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.searchWrap}>
          <View style={styles.searchBox}>
            <Text style={styles.searchIconPremium}>🔎</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search menu items..."
              placeholderTextColor={COLORS.MUTED}
              value={query}
              onChangeText={setQuery}
              accessibilityLabel="Search menu items"
              returnKeyType="search"
            />
          </View>

          <TouchableOpacity
            onPress={openFilter}
            style={styles.smallBtn}
            activeOpacity={0.9}
            accessibilityLabel="Open filters"
          >
            <View style={styles.filterIconWrap}>
              <Ionicons name="filter-outline" size={20} color={COLORS.NAVY} />
              {activeFilterCount > 0 && (
                <View style={styles.filterBadge}>
                  <Text style={styles.filterBadgeText}>
                    {activeFilterCount > 9 ? "9+" : activeFilterCount}
                  </Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        </View>

        <FlatList
          data={categoryData}
          keyExtractor={(c) => c.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersRow}
          ListEmptyComponent={catLoading ? <CategorySkeletonRow /> : null}
          renderItem={({ item, index }) => {
            const active = item.id === activeCategoryId;
            const anim =
              categoryRevealAnimsRef.current[index] ??
              (categoryAnimatedOnceRef.current ? identityAnim : undefined);

            const animatedStyle =
              anim != null
                ? {
                    opacity: anim,
                    transform: [
                      (anim as any).interpolate
                        ? {
                            translateY: (anim as any).interpolate({
                              inputRange: [0, 1],
                              outputRange: [14, 0],
                            }),
                          }
                        : { translateY: 0 },
                    ],
                  }
                : null;

            return (
              <Animated.View style={animatedStyle}>
                <TouchableOpacity
                  onPress={() => setActiveCategoryId(item.id)}
                  style={[styles.chip, active && styles.chipActive]}
                  activeOpacity={0.9}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                </TouchableOpacity>
              </Animated.View>
            );
          }}
        />

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Featured Items</Text>
        </View>
      </View>

      {/* Scrollable menu cards only */}
      <FlatList
        data={filteredList}
        keyExtractor={(i) => i.id}
        removeClippedSubviews
        extraData={itemTotal}
        ListEmptyComponent={
          isInitialListLoading ? (
            <>
              {Array.from({ length: 6 }).map((_, i) => (
                <MenuCardSkeleton key={`sk-${i}`} />
              ))}
            </>
          ) : null
        }
        renderItem={({ item, index }) => (
          <ListCard item={item} qty={getItemQty(item)} index={index} />
        )}
        contentContainerStyle={styles.listContent}
        onEndReachedThreshold={0.3}
        onEndReached={() => {
          if (hasMore && !loading) loadMore();
        }}
        ListFooterComponent={
          loading && filteredList.length > 0 ? (
            <View style={styles.loadingMore}>
              <ActivityIndicator size="small" color={COLORS.NAVY} />
            </View>
          ) : null
        }
        showsVerticalScrollIndicator={false}
        windowSize={10}
        initialNumToRender={10}
        maxToRenderPerBatch={5}
        updateCellsBatchingPeriod={50}
        getItemLayout={getItemLayout}
      />

      {/* Floating View Cart */}
      <View
        style={[
          styles.floatCartWrap,
          { bottom: Math.max(insets.bottom + 8, 16) },
        ]}
      >
        <TouchableOpacity
          disabled={!itemTotal || cartUpdating}
          activeOpacity={0.9}
          style={[
            styles.floatCart,
            (!itemTotal || cartUpdating) && {
              borderColor: "#9ca3af",
              opacity: 0.6,
            },
          ]}
          onPress={openCart}
          accessibilityRole="button"
          accessibilityLabel="View cart"
          accessibilityState={{ disabled: !itemTotal || cartUpdating }}
        >
          <View style={styles.floatCartBadge}>
            <Text style={styles.floatCartBadgeText}>{itemTotal}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.floatCartTitle}>View Cart</Text>
            <Text style={styles.floatCartSub}>
              ₹{cartTotal.toFixed(2)}
            </Text>
          </View>
          <View style={styles.floatCartCTA}>
            <Text style={styles.floatCartCTAText}>→</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Toast */}
      {toastMsg && (
        <Animated.View
          style={[
            styles.toast,
            { opacity: toastOpacity, bottom: Math.max(insets.bottom + 76, 76) },
          ]}
          pointerEvents="none"
        >
          <Text style={styles.toastText}>{toastMsg}</Text>
        </Animated.View>
      )}

      {/* Customize Sheet */}
      <Modal
        transparent
        visible={customVisible}
        animationType="none"
        onRequestClose={() => closeCustomize()}
      >
        <Pressable style={styles.backdrop} onPress={() => closeCustomize()} />
        <Animated.View
          style={[styles.sheet, { transform: [{ translateY: customY }] }]}
        >
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{customItem?.title}</Text>
            <TouchableOpacity
              onPress={() => closeCustomize()}
              accessibilityLabel="Close customize"
            >
              <Text style={styles.sheetClose}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.sheetImageRow}>
            <SmartImage
              source={selectedVariant?.image ?? (customItem?.image as any)}
              style={styles.sheetImage}
              borderRadius={10}
              accessibilityLabel="Selected item image"
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.sheetSubtitle} numberOfLines={2}>
                {customItem?.subtitle}
              </Text>
              {selectedVariant && (
                <Text style={styles.sheetPrice}>
                  ₹{selectedVariant.price.toFixed(2)}
                </Text>
              )}
            </View>
          </View>

          <Text style={styles.sectionSmall}>Choose a size / weight</Text>
          <View style={styles.variantRow}>
            {customItem?.variants?.map((v) => {
              const active = v.id === selectedVariant?.id;
              return (
                <TouchableOpacity
                  key={v.id}
                  onPress={() => setSelectedVariant(v)}
                  style={[
                    styles.variantChip,
                    active && styles.variantChipActive,
                  ]}
                  activeOpacity={0.9}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                >
                  <Text
                    style={[
                      styles.variantText,
                      active && styles.variantTextActive,
                    ]}
                  >
                    {v.label} • ₹{v.price.toFixed(2)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            onPress={() => {
              if (!customItem || !selectedVariant || cartUpdating) return;
              InteractionManager.runAfterInteractions(() => {
                addToCart(customItem, selectedVariant.price, selectedVariant);
                showToast("Added to cart ✓");
                closeCustomize(() => {
                  openCart();
                });
              });
            }}
            disabled={cartUpdating || !customItem || !selectedVariant}
            style={[
              styles.primaryBtn,
              (cartUpdating || !customItem || !selectedVariant) &&
                styles.btnDisabled,
            ]}
            activeOpacity={0.9}
            accessibilityLabel="Add customized item to cart"
            accessibilityRole="button"
            accessibilityState={{
              disabled: cartUpdating || !customItem || !selectedVariant,
            }}
          >
            <Text style={styles.primaryBtnText}>Add to Cart</Text>
          </TouchableOpacity>
        </Animated.View>
      </Modal>

      {/* Combo Sheet */}
      <Modal
        transparent
        visible={comboVisible}
        animationType="none"
        onRequestClose={() => closeCombo()}
      >
        <Pressable style={styles.backdrop} onPress={() => closeCombo()} />
        <Animated.View
          style={[styles.sheet, { transform: [{ translateY: comboY }] }]}
        >
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{comboItem?.title} — Combo</Text>
            <TouchableOpacity
              onPress={() => closeCombo()}
              accessibilityLabel="Close combo details"
            >
              <Text style={styles.sheetClose}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.sheetImageRow}>
            <SmartImage
              source={comboItem?.image as any}
              style={styles.sheetImage}
              borderRadius={10}
              accessibilityLabel={`${comboItem?.title} combo image`}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.sheetSubtitle} numberOfLines={2}>
                {comboItem?.subtitle}
              </Text>
            </View>
          </View>

          <Text style={styles.sectionSmall}>Included in this combo</Text>
          <View style={styles.comboItemsWrap}>
            {comboItem?.comboDescription.map((label, idx) => (
              <View
                key={`${comboItem?.id ?? "x"}-c-${idx}`}
                style={styles.comboItemRow}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={COLORS.TEAL}
                />
                <Text style={styles.comboItemText}>{label}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity
            onPress={() => {
              if (!comboItem || cartUpdating) return;
              InteractionManager.runAfterInteractions(() => {
                addToCart(comboItem, comboItem.price);
                showToast("Combo added ✓");
                closeCombo(() => {
                  setTimeout(() => openCart(), 260);
                });
              });
            }}
            disabled={cartUpdating || !comboItem}
            style={[
              styles.primaryBtn,
              (cartUpdating || !comboItem) && styles.btnDisabled,
            ]}
            activeOpacity={0.9}
            accessibilityLabel="Add to cart"
            accessibilityRole="button"
            accessibilityState={{ disabled: cartUpdating || !comboItem }}
          >
            <Text style={styles.primaryBtnText}>Add Combo to Cart</Text>
          </TouchableOpacity>
        </Animated.View>
      </Modal>

      {/* Cart Sheet */}
      <Modal
        transparent
        visible={cartVisible}
        animationType="none"
        onRequestClose={closeCart}
      >
        <Pressable style={styles.backdrop} onPress={closeCart} />
        <Animated.View
          style={[styles.sheet, { transform: [{ translateY: cartY }] }]}
        >
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Your Food Basket</Text>
            <TouchableOpacity
              onPress={closeCart}
              accessibilityLabel="Close cart modal"
              accessibilityRole="button"
            >
              <Ionicons name="close-circle" size={26} color={COLORS.SLATE} />
            </TouchableOpacity>
          </View>

          {!globalCartItems || globalCartItems.length === 0 ? (
            <View style={{ padding: 24, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="cart-outline" size={48} color={COLORS.MUTED} />
              <Text style={{ marginTop: 8, color: COLORS.SLATE, fontSize: 14 }}>Cart is currently empty.</Text>
            </View>
          ) : (
            <FlatList
              data={globalCartItems}
              keyExtractor={(c) => `${c.id}__${c.variantId ?? "base"}`}
              style={{ maxHeight: height * 0.45 }}
              renderItem={({ item: c }) => (
                <View style={styles.cartRow}>
                  <SmartImage
                    source={
                      c.image
                        ? { uri: c.image }
                        : (require("../../assets/sugar.jpg") as any)
                    }
                    style={styles.cartThumb}
                    borderRadius={10}
                    accessibilityLabel={`${c.name} thumbnail`}
                  />
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.cartTitle}>{c.name}</Text>
                    {!!c.variantLabel && (
                      <Text style={styles.cartVariant}>{c.variantLabel}</Text>
                    )}
                    <Text style={styles.cartLinePrice}>
                      ₹{(Number(c.price) || 0).toFixed(2)}
                    </Text>
                  </View>
                  <Stepper
                    qty={c.qty}
                    onDec={() => handleDeltaForCartItem(c, -1)}
                    onInc={() => handleDeltaForCartItem(c, +1)}
                    disabled={cartUpdating}
                  />
                </View>
              )}
              showsVerticalScrollIndicator
            />
          )}

          <View style={styles.cartFooter}>
            <View style={{ flex: 1 }}>
              <Text style={styles.footerLabel}>Subtotal</Text>
              <Text style={styles.footerValue}>
                ₹{(Number(cartTotal) || 0).toFixed(2)}
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.primaryBtnFull,
                cartUpdating && styles.btnDisabled,
              ]}
              disabled={cartUpdating}
              activeOpacity={0.9}
              accessibilityLabel="Proceed to checkout"
              accessibilityState={{ disabled: cartUpdating }}
              onPress={() => {
                closeCart();
                (navigation as any).navigate("CartTab", {
                  screen: "Checkout",
                });
              }}
            >
              <Text style={styles.primaryBtnText} numberOfLines={1}>
                Proceed to Checkout
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Modal>

      {/* Filter Sheet */}
      <Modal
        transparent
        visible={filterVisible}
        animationType="none"
        onRequestClose={closeFilter}
      >
        <Pressable style={styles.backdrop} onPress={closeFilter} />
        <Animated.View
          style={[styles.sheet, { transform: [{ translateY: filterY }] }]}
        >
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Filter & Sort</Text>
            <TouchableOpacity
              onPress={closeFilter}
              accessibilityLabel="Close filter"
            >
              <Text style={styles.sheetClose}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Sort */}
          <Text style={styles.sectionSmall}>Sort by</Text>
          <View style={styles.filterRow}>
            {[
              { key: "default", label: "Default" },
              { key: "priceAsc", label: "Price Low–High" },
              { key: "ratingDesc", label: "Rating High–Low" },
              { key: "prepTime", label: "Prep Time" },
            ].map((s) => {
              const active = sortBy === (s.key as SortKey);
              return (
                <TouchableOpacity
                  key={s.key}
                  onPress={() => setSortBy(s.key as SortKey)}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  activeOpacity={0.9}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      active && styles.filterChipTextActive,
                    ]}
                  >
                    {s.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Diet */}
          <Text style={styles.sectionSmall}>Dietary</Text>
          <View style={styles.filterRow}>
            {(["Veg", "NonVeg", "Vegan", "Jain", "Egg"] as const).map((d) => {
              const active = dietFilters.has(d as DietType);
              return (
                <TouchableOpacity
                  key={d}
                  onPress={() => toggleDiet(d as DietType)}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  activeOpacity={0.9}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: active }}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      active && styles.filterChipTextActive,
                    ]}
                  >
                    {d}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Flags */}
          <Text style={styles.sectionSmall}>Quick filters</Text>
          <View style={styles.filterRow}>
            <TouchableOpacity
              onPress={() => setOffersOnly((p) => !p)}
              style={[styles.filterChip, offersOnly && styles.filterChipActive]}
              activeOpacity={0.9}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: offersOnly }}
            >
              <Text
                style={[
                  styles.filterChipText,
                  offersOnly && styles.filterChipTextActive,
                ]}
              >
                Offers Only
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setCombosOnly((p) => !p)}
              style={[styles.filterChip, combosOnly && styles.filterChipActive]}
              activeOpacity={0.9}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: combosOnly }}
            >
              <Text
                style={[
                  styles.filterChipText,
                  combosOnly && styles.filterChipTextActive,
                ]}
              >
                Combos Only
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setAvailableOnly((p) => !p)}
              style={[
                styles.filterChip,
                availableOnly && styles.filterChipActive,
              ]}
              activeOpacity={0.9}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: availableOnly }}
            >
              <Text
                style={[
                  styles.filterChipText,
                  availableOnly && styles.filterChipTextActive,
                ]}
              >
                Available Only
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.filterFooter}>
            <TouchableOpacity
              style={[styles.secondaryBtn]}
              onPress={clearAllFilters}
              activeOpacity={0.9}
            >
              <Text style={styles.secondaryBtnText}>Clear All</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={closeFilter}
              activeOpacity={0.9}
            >
              <Text style={styles.primaryBtnText}>Apply</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Modal>

      {/* Not Available Info Modal */}
      <Modal
        transparent
        visible={infoVisible}
        animationType="fade"
        onRequestClose={() => setInfoVisible(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setInfoVisible(false)}
        />
        <View style={styles.infoModal}>
          <Text style={styles.infoTitle}>Item Unavailable</Text>
          <Text style={styles.infoText}>{infoText}</Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => setInfoVisible(false)}
            activeOpacity={0.9}
          >
            <Text style={styles.primaryBtnText}>OK</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.SURF },
  listContent: { paddingBottom: 200, paddingTop: 6 },

  // Header container (fixed)
  headerContainer: {
    backgroundColor: COLORS.SURF,
    paddingTop: 4,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    marginBottom: 4,
  },
  backBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
    backgroundColor: COLORS.WHITE,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
  },
  headerInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  headerTextWrap: {
    flex: 1,
    marginLeft: SPACING.SM + 4,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
  },
  logoFrame: {
    borderWidth: 2,
    borderColor: COLORS.GOLD,
    borderRadius: 16,
    padding: 3,
    backgroundColor: COLORS.WHITE,
  },
  logo: { width: 52, height: 52, borderRadius: 14 },
  title: { color: COLORS.NAVY, fontSize: 20, fontWeight: "800" },
  subtitle: { color: COLORS.SLATE, fontSize: 12, marginTop: 2 },
  ratingRow: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    marginTop: 4,
  },
  stars: { color: COLORS.GOLD, letterSpacing: 1.5, fontSize: 13 },
  ratingSmall: { color: COLORS.GOLD, fontWeight: "700", fontSize: 12 },

  // Filters / categories
  filtersRow: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },

  // Search + filter
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    marginTop: 4,
    marginBottom: 4,
  },

  searchIcon: { fontSize: 16, marginRight: 8 },
  smallBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.NAVY,
    backgroundColor: COLORS.WHITE,
    alignItems: "center",
    justifyContent: "center",
  },

  filterIconWrap: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: COLORS.GOLD,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBadgeText: {
    color: COLORS.NAVY,
    fontSize: 9,
    fontWeight: "800",
  },

  // Section head
  sectionHead: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { color: COLORS.NAVY, fontSize: 18, fontWeight: "900" },

  cardDisabled: { opacity: 0.78 },

  naOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.35)",
  },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  metaLeft: { flexDirection: "row", alignItems: "center", flexShrink: 1 },
  dietDot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  ratingText: { color: COLORS.GOLD, fontWeight: "800", fontSize: 11 },
  prepText: { color: COLORS.SLATE, fontSize: 11 },

  distanceText: { color: COLORS.MUTED, fontSize: 11, marginTop: 6 },
  availabilityText: { color: COLORS.MUTED, fontSize: 10, marginTop: 2 },

  priceWrap: { flexShrink: 1, flexGrow: 0, justifyContent: "center" },
  offerPriceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
    flexWrap: "nowrap",
  },
  offerPriceText: { color: COLORS.NAVY, fontWeight: "900", fontSize: 15 },
  oldPriceText: {
    color: COLORS.MUTED,
    fontSize: 12,
    textDecorationLine: "line-through",
    textDecorationColor: COLORS.MUTED,
  },

  ctaBox: {
    minWidth: 140,
    maxWidth: 168,
    minHeight: 36,
    alignItems: "flex-end",
    justifyContent: "center",
    alignSelf: "flex-end",
    flexShrink: 0,
  },
  ctaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "nowrap",
  },

  addPillPlus: {
    color: COLORS.WHITE,
    fontWeight: "900",
    fontSize: 16,
    lineHeight: 16,
  },
  customizeBtn: {
    backgroundColor: COLORS.WHITE,
    borderWidth: 1.2,
    borderColor: COLORS.GOLD,
    borderRadius: 10,
    height: 36,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  soldChip: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: COLORS.CHIP,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  soldChipText: { color: COLORS.NAVY, fontWeight: "800", fontSize: 11 },
  soldOutBtn: {
    backgroundColor: COLORS.CHIP,
    borderRadius: 10,
    height: 36,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  soldOutText: { color: COLORS.NAVY, fontWeight: "800", fontSize: 12 },
  infoBtnInside: {
    width: 32,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.WHITE,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
  },

  stepper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.SURF,
    borderRadius: 10,
    borderWidth: 1.2,
    borderColor: COLORS.GOLD,
    height: 36,
  },
  stepperBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperText: { color: COLORS.NAVY, fontSize: 18, fontWeight: "900" },
  stepperQty: {
    width: 30,
    textAlign: "center",
    color: COLORS.NAVY,
    fontWeight: "900",
  },

  floatCartWrap: { position: "absolute", right: 16 },
  floatCart: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: COLORS.NAVY,
    borderRadius: 18,
    borderWidth: 1.8,
    borderColor: COLORS.GOLD,
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    minWidth: 180,
  },
  floatCartBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.GOLD,
    alignItems: "center",
    justifyContent: "center",
  },
  floatCartBadgeText: { color: COLORS.NAVY, fontWeight: "900", fontSize: 12 },
  floatCartTitle: { color: COLORS.WHITE, fontWeight: "800", fontSize: 13 },
  floatCartSub: { color: COLORS.GOLD, fontWeight: "900", fontSize: 13 },
  floatCartCTA: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.GOLD,
    alignItems: "center",
    justifyContent: "center",
  },
  floatCartCTAText: { color: COLORS.NAVY, fontWeight: "900", fontSize: 16 },

  toast: {
    position: "absolute",
    right: 16,
    backgroundColor: COLORS.NAVY,
    borderColor: COLORS.GOLD,
    borderWidth: 1.2,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  toastText: { color: COLORS.WHITE, fontWeight: "800", fontSize: 12 },

  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.35)",
  },

  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.SURF,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
  },

  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sheetTitle: { color: COLORS.NAVY, fontSize: 18, fontWeight: "900" },
  sheetClose: { color: COLORS.NAVY, fontSize: 20, fontWeight: "900" },

  sheetImageRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    marginBottom: 8,
  },
  sheetImage: { width: 86, height: 86, borderRadius: 10 },
  sheetSubtitle: { color: COLORS.SLATE, fontSize: 12 },
  sheetPrice: {
    marginTop: 6,
    color: COLORS.NAVY,
    fontWeight: "900",
    fontSize: 16,
  },

  sectionSmall: {
    color: COLORS.NAVY,
    fontWeight: "800",
    marginTop: 6,
    marginBottom: 6,
  },
  filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  filterChip: {
    borderWidth: 1.2,
    borderColor: COLORS.GOLD,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.WHITE,
  },
  filterChipActive: { backgroundColor: COLORS.NAVY, borderColor: COLORS.NAVY },
  filterChipText: { color: COLORS.NAVY, fontWeight: "800", fontSize: 12 },
  filterChipTextActive: { color: COLORS.WHITE },

  filterFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  secondaryBtn: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.NAVY,
    backgroundColor: COLORS.WHITE,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    flex: 1,
  },
  secondaryBtnText: { color: COLORS.NAVY, fontWeight: "900" },
  primaryBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.GOLD,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    flex: 1,
    marginLeft: 10,
  },
  primaryBtnFull: {
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.GOLD,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    minWidth: 180,
  },
  primaryBtnText: { color: COLORS.NAVY, fontWeight: "900" },

  cartRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BORDER,
  },
  cartThumb: { width: 56, height: 56, borderRadius: 10, marginRight: 10 },
  cartTitle: { color: COLORS.NAVY, fontWeight: "900" },
  cartVariant: { color: COLORS.MUTED, fontSize: 12, marginTop: 2 },
  cartLinePrice: { marginTop: 4, color: COLORS.NAVY, fontWeight: "900" },

  ribbonBase: {
    position: "absolute",
    top: 10,
    width: 110,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "-45deg" }],
    elevation: 2,
  },
  ribbonLeft: {
    left: -30,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
  },
  ribbonRight: {
    right: -30,
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
    transform: [{ rotate: "45deg" }],
  },
  ribbonGold: { backgroundColor: COLORS.GOLD },
  ribbonNavy: {
    backgroundColor: COLORS.NAVY,
    borderWidth: 1.2,
    borderColor: COLORS.GOLD,
  },
  ribbonGoldText: { color: COLORS.NAVY, fontWeight: "900", fontSize: 11 },
  ribbonNavyText: { color: COLORS.WHITE, fontWeight: "900", fontSize: 11 },

  cartFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderTopWidth: 1.2,
    borderTopColor: COLORS.BORDER,
    backgroundColor: COLORS.WHITE,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -2 },
    elevation: 4,
  },

  infoModal: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: height * 0.3,
    backgroundColor: COLORS.WHITE,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    alignItems: "center",
  },
  infoTitle: {
    color: COLORS.NAVY,
    fontWeight: "900",
    fontSize: 16,
    marginBottom: 6,
  },
  infoText: {
    color: COLORS.SLATE,
    fontSize: 13,
    textAlign: "center",
    marginBottom: 10,
  },

  loadingMore: { paddingVertical: 16 },

  fallbackCenter: { alignItems: "center", justifyContent: "center" },

  comboItemsWrap: {
    backgroundColor: COLORS.WHITE,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    marginBottom: 8,
  },
  comboItemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
  },
  comboItemText: { color: COLORS.NAVY, fontSize: 13 },

  footerLabel: { color: COLORS.SLATE, fontSize: 13, fontWeight: "700" },
  footerValue: { color: COLORS.NAVY, fontSize: 16, fontWeight: "900" },
  variantText: { color: COLORS.NAVY, fontWeight: "800", fontSize: 12 },
  variantTextActive: { color: COLORS.WHITE },
  variantRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  customizeText: { color: COLORS.NAVY, fontWeight: "800", fontSize: 12 },
  variantChip: {
    borderWidth: 1.2,
    borderColor: COLORS.GOLD,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.WHITE,
  },
  variantChipActive: { backgroundColor: COLORS.NAVY, borderColor: COLORS.NAVY },
  btnDisabled: {
    opacity: 0.6,
  },
  searchBox: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
    borderRadius: 12,
    height: 42,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.4,
    borderColor: COLORS.GOLD,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  searchIconPremium: {
    fontSize: 16,
    color: COLORS.GOLD,
    marginRight: 8,
  },

  searchInput: {
    flex: 1,
    marginLeft: 6,
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.NAVY,
  },

  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: COLORS.WHITE,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    borderRadius: RADIUS.MD,
    marginRight: 6,
  },
  chipActive: {
    backgroundColor: COLORS.NAVY,
    borderColor: COLORS.NAVY,
  },
  chipText: {
    color: COLORS.NAVY,
    fontWeight: "600",
    fontSize: 12,
  },
  chipTextActive: {
    color: COLORS.GOLD,
  },

  cardOuter: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },

  card: {
    flexDirection: "row",
    backgroundColor: COLORS.WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(226,192,68,0.24)",
    padding: 10,
    ...ELEVATION.CARD,
    minHeight: 100,
  },

  cardLeft: {
    width: 90,
    marginRight: 10,
  },

  thumb: {
    width: 90,
    height: 72,
    borderRadius: 10,
    overflow: "hidden",
  },

  cardContent: {
    flex: 1,
    justifyContent: "space-between",
  },

  itemTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.NAVY,
  },

  itemSub: {
    fontSize: 11,
    color: COLORS.SLATE,
    marginTop: 2,
  },

  cardFooterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },

  priceText: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.NAVY,
  },

  addPill: {
    backgroundColor: COLORS.NAVY,
    paddingHorizontal: 10,
    height: 30,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  addPillText: {
    color: COLORS.WHITE,
    fontSize: 12,
    fontWeight: "700",
  },
  comboBar: {
    marginTop: 4,
    width: 90,
    minHeight: 20,
    borderRadius: 8,
    backgroundColor: COLORS.GOLD,
    paddingHorizontal: 6,
    paddingVertical: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },

  comboBarText: {
    color: COLORS.NAVY,
    fontWeight: "700",
    fontSize: 10,
  },
  ratingCompactRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },

  ratingCompactText: {
    color: COLORS.NAVY,
    fontSize: 11,
    fontWeight: "700",
    marginLeft: 4,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },

  prepInlineRight: {
    color: COLORS.MUTED,
    fontSize: 11,
    fontWeight: "600",
    marginLeft: 8,
  },

  categorySkeletonRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  categorySkeletonChip: {
    marginRight: 10,
  },
  skeletonCardOuter: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  skeletonCardInner: {
    flexDirection: "row",
    backgroundColor: COLORS.WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(226,192,68,0.24)",
    padding: 10,
    ...ELEVATION.CARD,
    minHeight: 100,
  },
  skeletonCardContent: {
    flex: 1,
    marginLeft: 12,
    justifyContent: "space-between",
  },
});

export interface ApiHookMenuItem {
  id: string;
  name: string;
  description: string | null;
  subtitle: string | null;
  price: number;
  offerPrice?: number | null;
  discountPercent?: number | null;
  isVeg: boolean;
  isPopular: boolean;
  isCustomisable: boolean;
  isSoldOut: boolean;
  isAvailable: boolean;
  preparationTime: number | null;
  image: string | null;
  quantityLabel: string | null;
  tags: string[];
  ratingValue?: number | null;
  ratingCount?: number | null;
  availabilityWindow?: string | null;
  categoryId: string;
  restaurantId: string;
  customizations: Array<{
    name: string;
    price: number;
    quantity: number;
    is_mandatory: boolean;
    is_default: boolean;
  }>;
  isCombo: boolean;
  comboDescription: string[];
}

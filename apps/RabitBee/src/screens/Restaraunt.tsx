import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  Dimensions,
  FlatList,
  Animated as RNAnimated,
  Platform,
  StatusBar,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { BlurView } from '@react-native-community/blur';
import { MotiView, AnimatePresence } from 'moti';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTenantBanners } from '../hooks/useBanner';
import { useScreenCateogory } from '../hooks/useScreenCategory';
import { useCartOrderStore } from '../stores/useCartOderStore';
import { RootTabsParamList } from '../types/RootStack';
import { useRestaurants } from '../hooks/restaurant/useRestaurantList';
import MainLayout from '../components/MainLayout';
import LocationPickerModal from '../components/Restaurant/LocationPickerModal';
import { supabase } from '../../supabaseClient';

const { width } = Dimensions.get('window');

/* ------------------------------------------------------------------------- */
/*                             MAIN COMPONENT                                */
/* ------------------------------------------------------------------------- */

export default function RestaurantScreen() {
  const promoRef = useRef<FlatList<any>>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLocationModalVisible, setIsLocationModalVisible] = useState(false);
  const [userAddress, setUserAddress] = useState('Opposite mangalathu kadavu....');

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [favourites, setFavourites] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'popular' | 'fastest' | 'topRated' | 'nearby' | undefined>('popular');
  const [vegFilter, setVegFilter] = useState<'veg' | 'nonveg' | null>(null);

  // Layout animations
  const [categoryAnim] = useState(new RNAnimated.Value(1));
  const [restaurantAnim] = useState(new RNAnimated.Value(1));
  const scrollY = useRef(new RNAnimated.Value(0)).current;

  const { banners, loading: loadingBanners } = useTenantBanners();
  const { screens, loading: loadingCategories } = useScreenCateogory();
  const setCartDetails = useCartOrderStore((s: any) => s.setDetails);

  type NavigationProp = CompositeNavigationProp<
    BottomTabNavigationProp<RootTabsParamList>,
    NativeStackNavigationProp<any>
  >;
  const navigation = useNavigation<NavigationProp>();

  const {
    restaurants = [],
    loading: loadingRestaurants,
    refresh,
  } = useRestaurants({ sortBy, vegFilter, pageSize: 15 });

  /* ----- Banner Logic ----- */
  const promoBanners = useMemo(
    () =>
      (banners || []).map((banner: any) => ({
        id: banner.id.toString(),
        title: banner.description,
        subtitle: banner.secondaryDescription,
        image: `${banner.imageUrl}?v=${Date.now()}`,
      })),
    [banners]
  );

  useEffect(() => {
    if (promoBanners.length <= 1) return;
    const interval = setInterval(() => {
      const next = (currentIndex + 1) % promoBanners.length;
      promoRef.current?.scrollToIndex({ index: next, animated: true });
      setCurrentIndex(next);
    }, 4500);
    return () => clearInterval(interval);
  }, [currentIndex, promoBanners.length]);

  /* ----- Category Dynamic Realtime (Supabase) ----- */
  const getIconName = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.includes('food') || lower.includes('pizza')) return 'food';
    if (lower.includes('grocer') || lower.includes('mart')) return 'cart-outline';
    if (lower.includes('car')) return 'car-wash';
    if (lower.includes('butchery') || lower.includes('meat')) return 'food-steak';
    if (lower.includes('laundry')) return 'washing-machine';
    if (lower.includes('saloon') || lower.includes('beauty')) return 'content-cut';
    if (lower.includes('pharmacy') || lower.includes('health')) return 'pill';
    return 'storefront-outline';
  };

  const categories = useMemo(() => {
    if (!Array.isArray(screens)) return [];
    return screens
      .filter((screen: any) => screen.is_active)
      .sort((a: any, b: any) => a.display_order - b.display_order)
      .map((screen: any) => ({
        id: screen.id,
        name: screen.name,
        icon: getIconName(screen.name),
      }));
  }, [screens]);

  useEffect(() => {
    // Supabase REALTIME listener for Categories
    const channel = supabase
      .channel('screens-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'screens' }, () => {
        RNAnimated.sequence([
          RNAnimated.timing(categoryAnim, { toValue: 0.3, duration: 150, useNativeDriver: true }),
          RNAnimated.timing(categoryAnim, { toValue: 1, duration: 300, useNativeDriver: true })
        ]).start();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [categoryAnim]);

  /* ----- Restaurant Dynamic Realtime ----- */
  useEffect(() => {
    const channel = supabase
      .channel('restaurants-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'restaurants' }, async (payload) => {
        if (payload.eventType === 'UPDATE' && ('is_open' in payload.new || 'is_active' in payload.new)) {
          RNAnimated.timing(restaurantAnim, { toValue: 0.3, duration: 150, useNativeDriver: true }).start();
          await refresh();
          RNAnimated.timing(restaurantAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [refresh, restaurantAnim]);

  /* ----- Navigation & Interactions ----- */
  const handleCategoryPress = (cat: any) => {
    setSelectedCategory(cat.id);
    const name = cat.name.toLowerCase();

    if (name.includes('car wash')) navigation.navigate('HomeTab', { screen: 'BookCarWash' });
    else if (name.includes('grocer') || name.includes('mart')) navigation.navigate('HomeTab', { screen: 'Groceries' });
    else if (name.includes('saloon')) navigation.navigate('HomeTab', { screen: 'SaloonMain' });
    else if (name.includes('eco')) navigation.navigate('HomeTab', { screen: 'EcoDrop' });
    else if (name.includes('food')) navigation.navigate('HomeTab', { screen: 'FoodMain' });
  };

  const handleFilterPress = (key: string) => {
    if (key === 'veg' || key === 'nonveg') {
      setSortBy(undefined);
      setVegFilter(vegFilter === key ? null : (key as any));
    } else {
      setVegFilter(null);
      setSortBy(sortBy === key ? 'popular' : (key as any));
    }
    setTimeout(refresh, 50); // slight delay for state to sync
  };

  const toggleFavourite = (id: string) => {
    setFavourites(prev => prev.includes(id) ? prev.filter(fid => fid !== id) : [...prev, id]);
  };

  /* ----- Shimmer Logic ----- */
  const shimmerValue = useRef(new RNAnimated.Value(0)).current;
  useEffect(() => {
    RNAnimated.loop(RNAnimated.timing(shimmerValue, { toValue: 1, duration: 1200, useNativeDriver: true })).start();
  }, [shimmerValue]);
  const shimmerTranslate = shimmerValue.interpolate({ inputRange: [0, 1], outputRange: [-200, 400] });

  const renderShimmer = (style: any) => (
    <View style={[style, { overflow: 'hidden', backgroundColor: '#F1F5F9' }]}>
      <RNAnimated.View style={{ width: '100%', height: '100%', transform: [{ translateX: shimmerTranslate }] }}>
        <LinearGradient colors={['transparent', 'rgba(255,255,255,0.6)', 'transparent']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ flex: 1 }} />
      </RNAnimated.View>
    </View>
  );

  /* ----- Dynamic Header Animation ----- */
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 80],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  return (
    <MainLayout>
      <View style={styles.root}>
        {/* ========================================================================= */}
        {/* ZONE 1: FLOATING GLASSMORPHIC HEADER                                      */}
        {/* ========================================================================= */}
        <AnimatedBlurView 
          blurType="light" 
          blurAmount={20} 
          style={[styles.fixedHeader, { backgroundColor: 'rgba(255,255,255,0.85)' }]}
        >
          <View style={styles.headerTopRow}>
            {/* Location Pill */}
            <TouchableOpacity 
              activeOpacity={0.8} 
              onPress={() => navigation.navigate('PremiumLocationSelect' as any)}
              style={styles.locationWrap}
            >
              <View style={styles.locationCircle}>
                <Ionicons name="compass" size={18} color="#FF7A00" />
              </View>
              <View style={styles.locationTextStack}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.locationTitle}>Delivery in 15 mins</Text>
                  <Ionicons name="chevron-down" size={14} color="#0F172A" style={{ marginLeft: 2 }} />
                </View>
                <Text style={styles.locationSubtitle} numberOfLines={1}>{userAddress}</Text>
              </View>
            </TouchableOpacity>

            {/* Profile Avatar */}
            <TouchableOpacity activeOpacity={0.8} style={styles.avatarWrap}>
              <Image source={{ uri: "https://i.pravatar.cc/150?img=68" }} style={styles.avatarImg} />
            </TouchableOpacity>
          </View>

          {/* Majestic Search Bar */}
          <MotiView
            from={{ translateY: -10, opacity: 0 }}
            animate={{ translateY: 0, opacity: 1 }}
            transition={{ type: 'timing', duration: 400, delay: 100 }}
            style={styles.searchBarContainer}
          >
            <View style={styles.searchIconBg}>
              <Feather name="search" size={18} color="#FF7A00" />
            </View>
            <TextInput
              placeholder="Search for restaurants, groceries, or services..."
              placeholderTextColor="#94A3B8"
              style={styles.searchInput}
              onFocus={() => navigation.navigate('SearchResult')}
              returnKeyType="search"
            />
            <View style={styles.searchDivider} />
            <Ionicons name="mic" size={20} color="#FF7A00" />
          </MotiView>
        </AnimatedBlurView>

        {/* ========================================================================= */}
        {/* MAIN SCROLL VIEW                                                          */}
        {/* ========================================================================= */}
        <RNAnimated.ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          onScroll={RNAnimated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
          scrollEventThrottle={16}
        >
          {/* Subtle hero background gradient behind categories */}
          <LinearGradient
            colors={['#FFF5EC', '#F8FAFC']}
            style={styles.heroBackground}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
          />

          {/* ZONE 2: BLINKIT-STYLE CATEGORY GRID */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionHeading}>What are you looking for?</Text>
            {loadingCategories ? (
               <View style={styles.gridContainer}>
                 {Array.from({ length: 8 }).map((_, i) => (
                   <View key={i} style={styles.categoryGridItemSkeleton}>
                     {renderShimmer(styles.skeletonCircle)}
                     {renderShimmer(styles.skeletonLine)}
                   </View>
                 ))}
               </View>
            ) : (
              <RNAnimated.View style={[{ opacity: categoryAnim }]}>
                <View style={styles.gridContainer}>
                  {categories.map((cat, index) => (
                    <MotiView
                      key={cat.id}
                      from={{ opacity: 0, scale: 0.8, translateY: 10 }}
                      animate={{ opacity: 1, scale: 1, translateY: 0 }}
                      transition={{ type: 'spring', delay: index * 50 }}
                      style={styles.categoryGridItem}
                    >
                      <TouchableOpacity activeOpacity={0.8} onPress={() => handleCategoryPress(cat)} style={styles.categoryTouchable}>
                        <View style={styles.categoryIconBox}>
                          <MaterialCommunityIcons name={cat.icon} size={30} color="#FF7A00" />
                        </View>
                        <Text style={styles.categoryText} numberOfLines={2}>{cat.name}</Text>
                      </TouchableOpacity>
                    </MotiView>
                  ))}
                </View>
              </RNAnimated.View>
            )}
          </View>

          {/* ZONE 3: CINEMATIC PROMO REEL */}
          <View style={styles.promoWrapper}>
            {loadingBanners ? (
               renderShimmer(styles.promoSkeleton)
            ) : promoBanners.length > 0 ? (
              <FlatList
                ref={promoRef}
                data={promoBanners}
                keyExtractor={item => item.id}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
                snapToInterval={width - 32 + 16} // card width + margin
                snapToAlignment="start"
                contentContainerStyle={{ paddingHorizontal: 16 }}
                renderItem={({ item }) => (
                  <View style={styles.promoCardMain}>
                    <Image source={{ uri: item.image }} style={styles.promoCardImg} />
                    <LinearGradient colors={['transparent', 'rgba(0,0,0,0.85)']} style={styles.promoGradient}>
                      <Text style={styles.promoTitle}>{item.title}</Text>
                      <Text style={styles.promoSubtitle}>{item.subtitle}</Text>
                      <View style={styles.promoActionBtn}>
                        <Text style={styles.promoActionText}>Order Now</Text>
                      </View>
                    </LinearGradient>
                  </View>
                )}
              />
            ) : null}
          </View>

          {/* ZONE 4: THE MASTER FEED (Filters & Restaurants) */}
          <View style={styles.stickyFilterContainer}>
            <Text style={styles.sectionHeading}>Featured Partners</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterHScroll}>
              {[
                { key: 'popular', label: '🔥 Popular', icon: '' },
                { key: 'topRated', label: '⭐ Top Rated', icon: '' },
                { key: 'nearby', label: '📍 Nearby', icon: '' },
                { key: 'fastest', label: '⚡ Fastest', icon: '' },
                { key: 'veg', label: '🌿 Pure Veg', icon: '' },
                { key: 'nonveg', label: '🍗 Non-Veg', icon: '' },
              ].map(f => {
                const isActive = (f.key === sortBy && !vegFilter) || (f.key === vegFilter && !sortBy);
                return (
                  <TouchableOpacity
                    key={f.key}
                    activeOpacity={0.8}
                    style={[styles.premiumFilterChip, isActive && styles.premiumFilterChipActive]}
                    onPress={() => handleFilterPress(f.key)}
                  >
                    <Text style={[styles.premiumFilterText, isActive && styles.premiumFilterTextActive]}>{f.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {loadingRestaurants ? (
            <View style={{ paddingHorizontal: 16 }}>
              {Array.from({ length: 4 }).map((_, i) => (
                <View key={i} style={styles.restSkeletonBox}>
                  {renderShimmer(styles.restSkeletonImg)}
                  {renderShimmer(styles.restSkeletonTitle)}
                </View>
              ))}
            </View>
          ) : (
            <RNAnimated.View style={{ opacity: restaurantAnim, paddingHorizontal: 16 }}>
              {restaurants.map((rest: any, index: number) => {
                const isClosed = !rest.is_open;
                const isFav = favourites.includes(rest.id);

                return (
                  <MotiView
                    key={rest.id}
                    from={{ opacity: 0, translateY: 30 }}
                    animate={{ opacity: 1, translateY: 0 }}
                    transition={{ type: 'timing', duration: 400, delay: index * 40 }}
                  >
                    <TouchableOpacity
                      activeOpacity={0.95}
                      style={[styles.massiveRestCard, isClosed && { opacity: 0.6 }]}
                      onPress={() => navigation.navigate('GoldenSpoonScreen', { restaurantId: rest.id })}
                    >
                      {/* Edge to Edge Image */}
                      <View style={styles.mRestImgContainer}>
                        <Image source={{ uri: rest.logo_url }} style={styles.mRestImg} />
                        
                        {/* Overlay Gradient for Text Readability */}
                        <LinearGradient colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.85)']} style={styles.mRestImgOverlay} />
                        
                        {/* Floating Badges */}
                        <View style={styles.mRestTopBadgesRow}>
                          {(rest.tags || []).includes('Featured') && (
                            <View style={styles.mBadgePromoted}><Text style={styles.mBadgePromotedTxt}>PROMOTED</Text></View>
                          )}
                          <View style={{ flex: 1 }} />
                          <TouchableOpacity onPress={() => toggleFavourite(rest.id)} style={styles.mFavBtn}>
                            <Ionicons name={isFav ? "heart" : "heart-outline"} size={20} color={isFav ? "#EF4444" : "#1E293B"} />
                          </TouchableOpacity>
                        </View>

                        {/* Internal Discount Floating */}
                        <View style={styles.mRestOfferWrap}>
                           <MaterialCommunityIcons name="brightness-percent" size={16} color="#FFF" />
                           <Text style={styles.mRestOfferText}>
                             {rest.tags?.find((t: string) => t.includes('OFF') || t.includes('Offer')) || "FLAT ₹150 OFF"}
                           </Text>
                        </View>
                      </View>

                      {/* Content Section below image */}
                      <View style={styles.mRestContent}>
                        <View style={styles.mRestTitleRow}>
                          <Text style={styles.mRestHeadline} numberOfLines={1}>{rest.name}</Text>
                          <View style={styles.mRestRatingBox}>
                            <Text style={styles.mRestRatingNum}>{rest.rating?.toFixed(1) ?? 'New'}</Text>
                            <Ionicons name="star" size={12} color="#FFF" />
                          </View>
                        </View>

                        <Text style={styles.mRestMetaText} numberOfLines={1}>
                          {rest.food_type || 'Multiple Cuisines'} • 35-40 mins • 2.5 km
                        </Text>

                        {isClosed && (
                          <View style={styles.mClosedBanner}>
                            <Text style={styles.mClosedBannerTxt}>CURRENTLY UNAVAILABLE</Text>
                          </View>
                        )}
                      </View>
                    </TouchableOpacity>
                  </MotiView>
                );
              })}
            </RNAnimated.View>
          )}

          <View style={{ height: 40 }} />
        </RNAnimated.ScrollView>

      </View>

      <LocationPickerModal
        visible={isLocationModalVisible}
        onClose={() => setIsLocationModalVisible(false)}
        onSelect={(loc) => { setUserAddress(loc.address); setIsLocationModalVisible(false); }}
      />
    </MainLayout>
  );
}

const AnimatedBlurView = RNAnimated.createAnimatedComponent(BlurView);

/* ------------------------------------------------------------------------- */
/*                                STYLES                                     */
/* ------------------------------------------------------------------------- */
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },

  // Header Zone
  fixedHeader: {
    position: 'absolute', top: 0, left: 0, right: 0,
    zIndex: 999,
    paddingTop: Platform.OS === 'ios' ? 48 : 12, // notch safe
    paddingHorizontal: 16,
    paddingBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 4,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E2E8F0'
  },
  headerTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  locationWrap: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 16 },
  locationCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFF3E0', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  locationTextStack: { flex: 1 },
  locationTitle: { fontSize: 13, fontWeight: '800', color: '#0F172A', textTransform: 'uppercase', letterSpacing: 0.5 },
  locationSubtitle: { fontSize: 13, color: '#64748B', marginTop: 2, fontWeight: '500' },
  avatarWrap: { width: 42, height: 42, borderRadius: 21, borderWidth: 2, borderColor: '#FFF', elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4 },
  avatarImg: { width: '100%', height: '100%', borderRadius: 21 },

  // Search
  searchBarContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF',
    height: 52, borderRadius: 16, paddingHorizontal: 14,
    borderWidth: 1, borderColor: '#FAFAFA',
    shadowColor: '#0F172A', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 3
  },
  searchIconBg: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#FFF5EC', justifyContent: 'center', alignItems: 'center' },
  searchInput: { flex: 1, marginLeft: 12, fontSize: 14.5, color: '#0F172A', fontWeight: '500' },
  searchDivider: { width: 1, height: 20, backgroundColor: '#E2E8F0', marginHorizontal: 14 },

  // Main Scroll
  scrollContent: { paddingTop: Platform.OS === 'ios' ? 170 : 150, paddingBottom: 60 },
  heroBackground: { position: 'absolute', top: 0, left: 0, right: 0, height: 320, opacity: 0.7 },

  sectionContainer: { marginTop: 16, paddingHorizontal: 16 },
  sectionHeading: { fontSize: 19, fontWeight: '900', color: '#0F172A', marginBottom: 16, letterSpacing: -0.3 },

  // Blinkit Category Grid
  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 8 },
  categoryGridItem: { width: (width - 32 - 16) / 4, marginBottom: 16, alignItems: 'center' },
  categoryTouchable: { alignItems: 'center', width: '100%' },
  categoryIconBox: {
    width: 64, height: 64, borderRadius: 20,
    backgroundColor: '#FFF',
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#FF7A00', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 3,
    marginBottom: 8
  },
  categoryText: { fontSize: 11.5, fontWeight: '700', color: '#334155', textAlign: 'center', lineHeight: 14 },
  categoryGridItemSkeleton: { width: (width - 48) / 4, marginBottom: 16, alignItems: 'center' },
  skeletonCircle: { width: 64, height: 64, borderRadius: 20, marginBottom: 8 },
  skeletonLine: { width: 50, height: 10, borderRadius: 4 },

  // Cinematic Promo
  promoWrapper: { marginTop: 24, marginBottom: 24 },
  promoCardMain: { width: width - 32, height: 210, borderRadius: 24, overflow: 'hidden', marginRight: 16, backgroundColor: '#FFF', elevation: 5, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  promoCardImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  promoGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '60%', justifyContent: 'flex-end', padding: 20 },
  promoTitle: { fontSize: 24, fontWeight: '900', color: '#FFF', letterSpacing: -0.5 },
  promoSubtitle: { fontSize: 13, color: '#E2E8F0', marginTop: 4, fontWeight: '500', marginBottom: 12 },
  promoActionBtn: { alignSelf: 'flex-start', backgroundColor: '#FFF', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 },
  promoActionText: { color: '#FF7A00', fontWeight: '800', fontSize: 12 },
  promoSkeleton: { width: width - 32, height: 210, borderRadius: 24, alignSelf: 'center', marginHorizontal: 16 },

  // Filters
  stickyFilterContainer: { marginBottom: 16 },
  filterHScroll: { paddingHorizontal: 16, gap: 10, paddingBottom: 10 },
  premiumFilterChip: { backgroundColor: '#FFF', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0', shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1 },
  premiumFilterChipActive: { backgroundColor: '#FFF5EC', borderColor: '#FF7A00' },
  premiumFilterText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  premiumFilterTextActive: { color: '#FF7A00', fontWeight: '800' },

  // Restaurant Massive Cards
  massiveRestCard: {
    backgroundColor: '#FFF', borderRadius: 24, marginBottom: 24,
    shadowColor: '#0F172A', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.06, shadowRadius: 20, elevation: 4,
    borderWidth: 1, borderColor: '#F8FAFC', overflow: 'hidden'
  },
  mRestImgContainer: { width: '100%', height: 180, backgroundColor: '#F1F5F9' },
  mRestImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  mRestImgOverlay: { ...StyleSheet.absoluteFillObject },
  mRestTopBadgesRow: { position: 'absolute', top: 14, left: 14, right: 14, flexDirection: 'row' },
  mBadgePromoted: { backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  mBadgePromotedTxt: { color: '#FFF', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  mFavBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.9)', justifyContent: 'center', alignItems: 'center' },
  
  mRestOfferWrap: { position: 'absolute', bottom: 12, left: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: '#EF4444', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  mRestOfferText: { color: '#FFF', fontSize: 13, fontWeight: '900', marginLeft: 4, letterSpacing: -0.2 },

  mRestContent: { padding: 16 },
  mRestTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  mRestHeadline: { fontSize: 19, fontWeight: '800', color: '#0F172A', flex: 1, marginRight: 10, letterSpacing: -0.3 },
  mRestRatingBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#059669', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  mRestRatingNum: { color: '#FFF', fontSize: 13, fontWeight: '800', marginRight: 3 },
  
  mRestMetaText: { fontSize: 13, color: '#64748B', fontWeight: '500' },
  
  mClosedBanner: { marginTop: 12, backgroundColor: '#F1F5F9', padding: 10, borderRadius: 10, alignItems: 'center' },
  mClosedBannerTxt: { color: '#64748B', fontWeight: '800', fontSize: 11, letterSpacing: 0.5 },

  // Skeletons Rest
  restSkeletonBox: { width: '100%', backgroundColor: '#FFF', borderRadius: 24, padding: 12, marginBottom: 20 },
  restSkeletonImg: { width: '100%', height: 160, borderRadius: 16, marginBottom: 12 },
  restSkeletonTitle: { width: '60%', height: 20, borderRadius: 4 },
});

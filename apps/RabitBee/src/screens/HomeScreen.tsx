import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  Image, Dimensions, Animated as RNAnimated, Platform, StatusBar, ImageBackground, SafeAreaView
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { MotiView } from 'moti';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useRestaurants } from '../hooks/restaurant/useRestaurantList';
import { useScreenCateogory } from '../hooks/useScreenCategory';
import { supabase } from '../../supabaseClient';
import { useDeliveryLocationStore } from '../stores/useDeliveryLocationStore';
import { RootTabsParamList } from '../types/RootStack';
import LocationPickerModal from '../components/Restaurant/LocationPickerModal';

const { width } = Dimensions.get('window');

/* ------------------------------------------------------------------------- */
/*                     ELITE HOMESCREEN / SUPERAPP ROOT                      */
/* ------------------------------------------------------------------------- */
export default function HomeScreen() {
  const [isLocationModalVisible, setIsLocationModalVisible] = useState(false);
  const { location } = useDeliveryLocationStore();
  const userAddress = location?.fullAddress || location?.primaryLabel || 'Select Location';
  
  const scrollY = useRef(new RNAnimated.Value(0)).current;

  type NavigationProp = CompositeNavigationProp<
    BottomTabNavigationProp<RootTabsParamList>,
    NativeStackNavigationProp<any>
  >;
  const navigation = useNavigation<NavigationProp>();

  // Use real-time hooks
  const { restaurants = [], loading: loadingRestaurants } = useRestaurants({ pageSize: 10 });
  const { screens, loading: loadingCategories } = useScreenCateogory();

  /* --- Dynamic Categories Logic --- */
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

  /* --- Navigation Triggers --- */
  const navigateToService = (serviceName: string) => {
    const lower = serviceName.toLowerCase();
    if (lower.includes('food')) navigation.navigate('HomeTab', { screen: 'Restaurant' });
    else if (lower.includes('grocer') || lower.includes('mart')) navigation.navigate('HomeTab', { screen: 'Groceries' });
    else if (lower.includes('car')) navigation.navigate('HomeTab', { screen: 'BookCarWash' });
    else if (lower.includes('saloon')) navigation.navigate('HomeTab', { screen: 'SaloonMain' });
    else if (lower.includes('eco')) navigation.navigate('HomeTab', { screen: 'EcoDrop' });
    else navigation.navigate('HomeTab', { screen: 'Restaurant' }); // Fallback
  };

  /* --- Shimmer Logic --- */
  const shimmerVal = useRef(new RNAnimated.Value(0)).current;
  useEffect(() => {
    RNAnimated.loop(RNAnimated.timing(shimmerVal, { toValue: 1, duration: 1500, useNativeDriver: true })).start();
  }, [shimmerVal]);
  const sTranslate = shimmerVal.interpolate({ inputRange: [0, 1], outputRange: [-width, width] });

  const renderShimmer = (style: any) => (
    <View style={[style, { overflow: 'hidden', backgroundColor: '#F1F5F9' }]}>
      <RNAnimated.View style={{ width: '100%', height: '100%', transform: [{ translateX: sTranslate }] }}>
        <LinearGradient colors={['transparent', 'rgba(255,255,255,0.8)', 'transparent']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ flex: 1 }} />
      </RNAnimated.View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" translucent={false} />
      
      {/* ========================================================= */}
      {/* 1. FIXED HEADER                                           */}
      {/* ========================================================= */}
      <View style={styles.fixedHeader}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity activeOpacity={0.8} onPress={() => setIsLocationModalVisible(true)} style={styles.locationWrap}>
            <View style={styles.locationIconWrap}>
              <Ionicons name="location-sharp" size={24} color="#FF424C" />
            </View>
            <View style={styles.locationTextStack}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.locationTitle}>Delivering to Home</Text>
                <Ionicons name="chevron-down" size={16} color="#0F172A" style={{ marginLeft: 4 }} />
              </View>
              <Text style={styles.locationSubtitle} numberOfLines={1}>{userAddress}</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.8} style={styles.avatarWrap}>
            <Image source={{ uri: "https://i.pravatar.cc/150?img=12" }} style={styles.avatarImg} />
          </TouchableOpacity>
        </View>

        <MotiView from={{ translateY: 10, opacity: 0 }} animate={{ translateY: 0, opacity: 1 }} transition={{ delay: 50, type: 'timing', duration: 400 }} style={styles.searchBarContainer}>
          <Feather name="search" size={20} color="#FF424C" />
          <TextInput
            placeholder="Search 'Burger' or 'Milk'..."
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
            onFocus={() => navigation.navigate('SearchResult')}
          />
          <View style={styles.searchDivider} />
          <Ionicons name="mic" size={22} color="#FF7A00" />
        </MotiView>
      </View>

      {/* ========================================================= */}
      {/* 2. SCROLLABLE CONTENT                                     */}
      {/* ========================================================= */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <LinearGradient colors={['#FFF1EB', '#F8FAFC']} style={styles.heroBackground} />
        
        <View style={styles.mainContainer}>

          {/* FOOD DELIVERY SPOTLIGHT */}
          <MotiView from={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 100, type: 'timing', duration: 500 }} style={styles.featureCardWrap}>
            <TouchableOpacity activeOpacity={0.95} onPress={() => navigateToService('food')} style={styles.foodHeroBox}>
              <ImageBackground
                 source={{ uri: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=2670&auto=format&fit=crop' }}
                 style={styles.foodHeroBg}
              >
                <LinearGradient colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.9)']} style={styles.foodHeroOverlay} />
                <View style={styles.foodHeroContent}>
                   <View style={styles.foodHeroBadge}><Text style={styles.foodHeroBadgeText}>LIVE TRACKING</Text></View>
                   <Text style={styles.foodHeroHeadline}>Craving Food?</Text>
                   <Text style={styles.foodHeroSub}>Best restaurants in 30 mins.</Text>
                   <View style={styles.foodHeroActionRow}>
                     <View style={styles.foodHeroBtn}><Text style={styles.foodHeroBtnTxt}>Order Food</Text><Ionicons name="arrow-forward" size={16} color="#FFF" style={{ marginLeft: 6 }} /></View>
                     <View style={styles.foodHeroOfferBg}><Text style={styles.foodHeroOfferTxt}>UP TO 50% OFF</Text></View>
                   </View>
                </View>
              </ImageBackground>
            </TouchableOpacity>
          </MotiView>

          {/* ========================================================= */}
          {/* DYNAMIC MULTISERVICE GRID (Up to 8 services)              */}
          {/* ========================================================= */}
          <View style={styles.sectionHeaderWrap}>
             <View style={styles.sectionHeaderLine} />
             <Text style={styles.sectionHeaderCenterTxt}>EXPLORE MORE SERVICES</Text>
             <View style={styles.sectionHeaderLine} />
          </View>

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
            <View style={[styles.gridContainer, categories.length <= 2 && { justifyContent: 'space-between', gap: categories.length === 2 ? 12 : 0 }]}>
              {categories.slice(0, 8).map((cat, index) => {
                const total = Math.min(categories.length, 8);
                const isWide = total <= 2;
                const itemWidth = isWide ? (width - 32 - (total === 2 ? 12 : 0)) / total : total === 3 ? (width - 32) / 3 : (width - 32) / 4;
                
                return (
                <MotiView
                  key={cat.id}
                  from={{ opacity: 0, scale: 0.8, translateY: 10 }}
                  animate={{ opacity: 1, scale: 1, translateY: 0 }}
                  transition={{ type: 'spring', delay: index * 50 }}
                  style={[styles.categoryGridItem, { width: itemWidth }]}
                >
                  <TouchableOpacity activeOpacity={0.8} onPress={() => navigateToService(cat.name)} style={[styles.categoryTouchable, isWide && { flexDirection: 'row', backgroundColor: '#FFF', padding: 12, borderRadius: 20, shadowColor: '#FF424C', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3 }]}>
                    <View style={[styles.categoryIconBox, isWide && { width: 44, height: 44, marginBottom: 0, marginRight: 12, elevation: 0, shadowOpacity: 0, backgroundColor: '#FFF5EC' }]}>
                      <MaterialCommunityIcons name={cat.icon} size={24} color="#FF424C" />
                    </View>
                    <Text style={[styles.categoryText, isWide && { fontSize: 13.5, textAlign: 'left', flex: 1, fontWeight: '800' }]} numberOfLines={2}>{cat.name}</Text>
                  </TouchableOpacity>
                </MotiView>
              )})}
            </View>
          )}

          {/* ========================================================= */}
          {/* FAST FOOD FEED                                            */}
          {/* ========================================================= */}
          <View style={styles.feedHeaderRow}>
             <Text style={styles.feedMasterTitle}>Top Meals Near You</Text>
             <TouchableOpacity onPress={() => navigateToService('food')}><Text style={styles.feedSeeAll}>Explore All</Text></TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 16 }}>
            {loadingRestaurants ? (
               Array.from({ length: 4 }).map((_, i) => (
                 <View key={i} style={styles.quickRestCardSkel}>
                   {renderShimmer(styles.quickSkelImg)}
                   {renderShimmer(styles.quickSkelTitle)}
                 </View>
               ))
            ) : (
               restaurants.slice(0, 6).map((rest: any, index: number) => (
                 <MotiView key={rest.id} from={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 300 + (index * 50) }}>
                   <TouchableOpacity activeOpacity={0.95} style={styles.quickRestCard} onPress={() => navigation.navigate('GoldenSpoonScreen', { restaurantId: rest.id })}>
                     <ImageBackground source={{ uri: rest.logo_url }} style={styles.quickRestImg} imageStyle={{ borderRadius: 16 }}>
                        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.85)']} style={styles.quickRestGrad}>
                           <Text style={styles.quickRestOffer}>{rest.tags?.find((t: string) => t.includes('OFF')) || "FLAT 50% OFF"}</Text>
                        </LinearGradient>
                        <View style={styles.quickRestRatingBox}>
                           <Text style={styles.quickRestRatingTxt}>{rest.rating?.toFixed(1) || '4.5'}</Text>
                           <Ionicons name="star" size={10} color="#FFF" style={{ marginLeft: 2 }} />
                        </View>
                     </ImageBackground>
                     <View style={styles.quickRestContent}>
                        <Text style={styles.quickRestTitle} numberOfLines={1}>{rest.name}</Text>
                        <Text style={styles.quickRestMeta} numberOfLines={1}>{rest.food_type || 'Multiple Cuisines'}</Text>
                     </View>
                   </TouchableOpacity>
                 </MotiView>
               ))
            )}
          </ScrollView>

        </View>
      </ScrollView>

      <LocationPickerModal
        visible={isLocationModalVisible}
        onClose={() => setIsLocationModalVisible(false)}
      />
    </SafeAreaView>
  );
}

/* ------------------------------------------------------------------------- */
/*                                  STYLES                                   */
/* ------------------------------------------------------------------------- */
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFF' },
  root: { flex: 1, backgroundColor: '#F8FAFC' },

  fixedHeader: {
    backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12,
    borderBottomWidth: 1, borderBottomColor: '#F1F5F9', zIndex: 10, elevation: 4,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
  },
  headerTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  locationWrap: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 16 },
  locationIconWrap: { marginRight: 8 },
  locationTextStack: { flex: 1 },
  locationTitle: { fontSize: 16, fontWeight: '900', color: '#0F172A', letterSpacing: -0.2 },
  locationSubtitle: { fontSize: 13, color: '#475569', marginTop: 2, fontWeight: '500' },
  avatarWrap: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden', backgroundColor: '#E2E8F0', borderWidth: 2, borderColor: '#FAFAFA' },
  avatarImg: { width: '100%', height: '100%' },

  searchBarContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC',
    height: 50, borderRadius: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: '#E2E8F0',
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 15, fontWeight: '500', color: '#0F172A' },
  searchDivider: { width: 1, height: 24, backgroundColor: '#CBD5E1', marginHorizontal: 12 },

  scrollContent: { paddingBottom: 60 },
  heroBackground: { position: 'absolute', top: 0, left: 0, right: 0, height: 250, opacity: 0.7 },
  mainContainer: { paddingHorizontal: 16, paddingTop: 16, zIndex: 2 },

  featureCardWrap: { marginBottom: 20 },
  foodHeroBox: { width: '100%', height: 220, borderRadius: 24, shadowColor: '#FF424C', shadowOpacity: 0.2, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  foodHeroBg: { width: '100%', height: '100%', overflow: 'hidden', borderRadius: 24 },
  foodHeroOverlay: { ...StyleSheet.absoluteFillObject },
  foodHeroContent: { flex: 1, justifyContent: 'flex-end', padding: 20 },
  foodHeroBadge: { alignSelf: 'flex-start', backgroundColor: '#FF424C', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, marginBottom: 10 },
  foodHeroBadgeText: { color: '#FFF', fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  foodHeroHeadline: { fontSize: 28, fontWeight: '900', color: '#FFF', letterSpacing: -0.5, marginBottom: 4 },
  foodHeroSub: { fontSize: 14, color: 'rgba(255,255,255,0.85)', fontWeight: '500', marginBottom: 16 },
  foodHeroActionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  foodHeroBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
  foodHeroBtnTxt: { color: '#FF424C', fontSize: 14, fontWeight: '800' },
  foodHeroOfferBg: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  foodHeroOfferTxt: { color: '#FFF', fontSize: 12, fontWeight: '900' },

  sectionHeaderWrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 16 },
  sectionHeaderLine: { flex: 1, height: 1, backgroundColor: '#E2E8F0' },
  sectionHeaderCenterTxt: { color: '#94A3B8', fontSize: 11, fontWeight: '800', letterSpacing: 1.2, paddingHorizontal: 10 },

  // Blinkit Dynamic 4x2 Grid
  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', marginBottom: 24 },
  categoryGridItem: { width: (width - 32) / 4, alignItems: 'center', marginBottom: 20 },
  categoryTouchable: { alignItems: 'center', width: '100%' },
  categoryIconBox: {
    width: 64, height: 64, borderRadius: 20, backgroundColor: '#FFF',
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#FF424C', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 3,
    marginBottom: 8
  },
  categoryText: { fontSize: 11.5, fontWeight: '700', color: '#334155', textAlign: 'center', lineHeight: 14, paddingHorizontal: 4 },
  
  // Grid Skeleton
  categoryGridItemSkeleton: { width: (width - 32) / 4, alignItems: 'center', marginBottom: 20 },
  skeletonCircle: { width: 64, height: 64, borderRadius: 20, marginBottom: 8 },
  skeletonLine: { width: 50, height: 10, borderRadius: 4 },

  feedHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  feedMasterTitle: { fontSize: 19, fontWeight: '900', color: '#0F172A', letterSpacing: -0.4 },
  feedSeeAll: { color: '#FF424C', fontWeight: '800', fontSize: 14 },

  quickRestCard: { width: 150, marginRight: 16 },
  quickRestImg: { width: 150, height: 150, borderRadius: 16, backgroundColor: '#E2E8F0' },
  quickRestGrad: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '40%', padding: 12, justifyContent: 'flex-end', borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  quickRestOffer: { color: '#FFF', fontSize: 13, fontWeight: '900' },
  quickRestRatingBox: { position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.7)', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingVertical: 4, borderRadius: 8 },
  quickRestRatingTxt: { color: '#FFF', fontSize: 11, fontWeight: '800' },
  quickRestContent: { marginTop: 8 },
  quickRestTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A', letterSpacing: -0.2 },
  quickRestMeta: { fontSize: 12, color: '#64748B', fontWeight: '500', marginTop: 2 },

  quickRestCardSkel: { width: 150, marginRight: 16 },
  quickSkelImg: { width: 150, height: 150, borderRadius: 16 },
  quickSkelTitle: { height: 18, width: 100, borderRadius: 4, marginTop: 8 },
});

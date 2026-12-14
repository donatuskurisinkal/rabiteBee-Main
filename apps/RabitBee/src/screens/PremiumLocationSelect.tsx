import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Platform,
  PermissionsAndroid,
  TextInput,
  Modal,
  Vibration,
  KeyboardAvoidingView,
  Keyboard,
  FlatList,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import MapView, { Region } from 'react-native-maps';
import Geolocation from 'react-native-geolocation-service';
import { request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import axios from 'axios';
import LinearGradient from 'react-native-linear-gradient';
import Feather from 'react-native-vector-icons/Feather';
import { BlurView } from '@react-native-community/blur';
import { MotiView } from 'moti';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { supabase } from '../../supabaseClient';

import { MAPBOX_TOKEN } from '@env';
import {
  DeliverabilityStatus,
  DeliveryLocationTag,
  useDeliveryLocationStore,
} from '../stores/useDeliveryLocationStore';

// Match Restaurant screen palette
const PALETTE = {
  pageBg: '#F8FAFC',
  surface: '#FFFFFF',
  surface2: '#F1F5F9',
  text: '#0F172A',
  textMuted: '#64748B',
  border: '#E2E8F0',
  lavender: '#FF424C', // Replaced lavender with brand Primary Red
  lavenderSoft: '#FFF5EC',
  danger: '#FF7A00', // Replaced danger with brand Orange Gradient stop
} as const;

// Fallback region so the map can render immediately (prevents blank screen while GPS loads).
// You can customize this to your default service city.
const DEFAULT_REGION: Region = {
  latitude: 20.5937,
  longitude: 78.9629,
  latitudeDelta: 0.25,
  longitudeDelta: 0.25,
};

type MapboxFeature = {
  id: string;
  place_name: string;
  place_type?: string[];
  text?: string;
  center?: [number, number];
};

type FlowStep = 'pick' | 'details';

type PickedDraft = {
  latitude: number;
  longitude: number;
  fullAddress: string;
  primaryLabel: string;
  secondaryLabel: string;
  deliverability: DeliverabilityStatus;
  nearbyLandmark?: string;
};

function splitAddress(placeName: string | undefined | null): {
  fullAddress: string;
  primaryLabel: string;
  secondaryLabel: string;
} {
  const full = (placeName || '').trim();
  if (!full) {
    return {
      fullAddress: '',
      primaryLabel: 'Move pin to select',
      secondaryLabel: 'We’ll update the address in real time',
    };
  }

  const parts = full.split(',').map((p) => p.trim()).filter(Boolean);
  const primary = parts[0] || full;
  const secondary = parts.slice(1).join(', ');
  return { fullAddress: full, primaryLabel: primary, secondaryLabel: secondary };
}

async function requestLocationPermission(): Promise<
  | { ok: true }
  | { ok: false; reason: 'denied' | 'blocked' | 'unavailable' | 'unknown' }
> {
  try {
    if (Platform.OS === 'ios') {
      const status = await request(PERMISSIONS.IOS.LOCATION_WHEN_IN_USE);
      if (status === RESULTS.GRANTED || status === RESULTS.LIMITED) return { ok: true };
      if (status === RESULTS.BLOCKED) return { ok: false, reason: 'blocked' };
      if (status === RESULTS.DENIED) return { ok: false, reason: 'denied' };
      if (status === RESULTS.UNAVAILABLE) return { ok: false, reason: 'unavailable' };
      return { ok: false, reason: 'unknown' };
    }

    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    );

    return granted === PermissionsAndroid.RESULTS.GRANTED
      ? { ok: true }
      : { ok: false, reason: 'denied' };
  } catch {
    return { ok: false, reason: 'unknown' };
  }
}

export default function PremiumLocationSelect() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const mapRef = useRef<MapView | null>(null);
  // Always keep the latest pin (map center) coordinate, even if state updates lag behind a fast tap.
  const latestRegionRef = useRef<Region>(DEFAULT_REGION);
  // Used to detect real user map gestures (to avoid collapsing sheet due to keyboard/layout reflows).
  const didUserGestureRef = useRef(false);
  const reverseDebounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchDebounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialFallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didResolveInitialLocationRef = useRef(false);
  const helperDismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reverseRequestSeq = useRef(0);

  const setLocation = useDeliveryLocationStore((s) => s.setLocation);

  const [region, setRegion] = useState<Region | null>(null);
  const [isMapMoving, setIsMapMoving] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [gpsHelper, setGpsHelper] = useState<string | null>(null);

  const [fullAddress, setFullAddress] = useState('');
  const [primaryLabel, setPrimaryLabel] = useState('Move pin to select');
  const [secondaryLabel, setSecondaryLabel] = useState('We’ll update the address in real time');
  const [nearbyLandmark, setNearbyLandmark] = useState<string | undefined>(undefined);
  const [deliverability, setDeliverability] = useState<DeliverabilityStatus>('unknown');

  const [tag, setTag] = useState<DeliveryLocationTag>('Home');
  const [instructions, setInstructions] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [editText, setEditText] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<MapboxFeature[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [step, setStep] = useState<FlowStep>('pick');
  const [pickedDraft, setPickedDraft] = useState<PickedDraft | null>(null);
  const [houseFlat, setHouseFlat] = useState('');
  const [apartmentArea, setApartmentArea] = useState('');
  const [directions, setDirections] = useState('');

  const mapboxTokenAvailable = Boolean(MAPBOX_TOKEN && MAPBOX_TOKEN.trim().length > 10);

  const deliverabilityBadge = useMemo(() => {
    // UX request: don't show a noisy "Checking…" badge.
    // We'll only show the badge when we have a confident non-unknown status.
    if (isResolving || deliverability === 'unknown') return null;
    if (deliverability === 'deliverable') {
      return { label: 'Deliverable', icon: 'check-circle', color: '#2FE4A7' as const };
    }
    if (deliverability === 'check-access') {
      return { label: 'Check access', icon: 'alert-triangle', color: '#F7B955' as const };
    }
    return null;
  }, [deliverability]);

  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    if (!mapboxTokenAvailable) {
      // Keep UI calm: show coordinates-based labels.
      setDeliverability('unknown');
      setNearbyLandmark(undefined);
      const approx = `Lat ${lat.toFixed(5)}, Lng ${lng.toFixed(5)}`;
      const split = splitAddress(approx);
      setFullAddress(split.fullAddress);
      setPrimaryLabel(split.primaryLabel);
      setSecondaryLabel('Set MAPBOX_TOKEN in .env to enable live address decoding');
      return;
    }

    const reqId = ++reverseRequestSeq.current;
    setIsResolving(true);
    try {
      const res = await axios.get(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json`,
        {
          params: {
            access_token: MAPBOX_TOKEN,
            types: 'address,poi,place,locality,neighborhood',
            limit: 6,
          },
        },
      );

      // If a newer request was fired after this one, ignore this result.
      if (reqId !== reverseRequestSeq.current) return;

      const features: MapboxFeature[] = res.data?.features ?? [];
      const best = features[0];
      const placeName = best?.place_name || '';

      const split = splitAddress(placeName);
      setFullAddress(split.fullAddress);
      setPrimaryLabel(split.primaryLabel);
      setSecondaryLabel(split.secondaryLabel || '');

      const placeType = best?.place_type?.[0] || '';
      const status: DeliverabilityStatus = placeType === 'address' || placeType === 'poi'
        ? 'deliverable'
        : 'check-access';
      setDeliverability(status);

      const poi = features.find((f) => f?.place_type?.includes('poi'));
      setNearbyLandmark(poi?.text ? `Near ${poi.text}` : undefined);

      setGpsHelper(null);
    } catch (e) {
      if (reqId !== reverseRequestSeq.current) return;
      setDeliverability('unknown');
      setNearbyLandmark(undefined);
      // UX request: avoid showing a failure sentence in the sheet.
      // Keep the existing labels instead of overwriting with an error message.
    } finally {
      if (reqId === reverseRequestSeq.current) setIsResolving(false);
    }
  }, [mapboxTokenAvailable]);

  const forwardGeocode = useCallback(async (query: string) => {
    const q = query.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    if (!mapboxTokenAvailable) {
      setGpsHelper('Set MAPBOX_TOKEN in .env to enable search');
      return;
    }

    setIsSearching(true);
    try {
      const proximity = region ? `${region.longitude},${region.latitude}` : undefined;
      const res = await axios.get(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(q)}.json`,
        {
          params: {
            access_token: MAPBOX_TOKEN,
            limit: 6,
            types: 'address,poi,place,locality,neighborhood',
            ...(proximity ? { proximity } : null),
          },
        },
      );
      const features: MapboxFeature[] = res.data?.features ?? [];
      setSearchResults(features);
    } catch {
      setSearchResults([]);
      setGpsHelper('Search is unavailable right now. Try again in a moment.');
    } finally {
      setIsSearching(false);
    }
  }, [mapboxTokenAvailable, region]);

  const debouncedForwardGeocode = useCallback((q: string) => {
    if (searchDebounceTimer.current) clearTimeout(searchDebounceTimer.current);
    searchDebounceTimer.current = setTimeout(() => forwardGeocode(q), 320);
  }, [forwardGeocode]);

  const pickSearchResult = useCallback((f: MapboxFeature) => {
    const center = f.center;
    if (!center || center.length < 2) return;
    const [lng, lat] = center;

    const reg: Region = {
      latitude: lat,
      longitude: lng,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };

    Keyboard.dismiss();
    setSearchResults([]);
    setSearchQuery('');
    setGpsHelper(null);

    setRegion(reg);
    latestRegionRef.current = reg;
    mapRef.current?.animateToRegion(reg, 520);
    reverseGeocode(lat, lng);
  }, [reverseGeocode]);

  const debouncedReverseGeocode = useCallback((lat: number, lng: number) => {
    if (reverseDebounceTimer.current) clearTimeout(reverseDebounceTimer.current);
    reverseDebounceTimer.current = setTimeout(() => reverseGeocode(lat, lng), 450);
  }, [reverseGeocode]);

  const fetchCurrentLocation = useCallback(async () => {
    const perm = await requestLocationPermission();
    if (!perm.ok) {
      // Keep map usable even if permission is denied.
      setRegion((prev) => prev ?? DEFAULT_REGION);
      setGpsHelper(
        perm.reason === 'blocked'
          ? 'Location permission is blocked. Enable it in Settings → RabitBee → Location.'
          : 'Location permission is off. Drag the map or enable GPS to use current location.',
      );
      return;
    }

    setGpsHelper(null);

    Geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const reg: Region = {
          latitude,
          longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        };

        didResolveInitialLocationRef.current = true;
        if (initialFallbackTimer.current) {
          clearTimeout(initialFallbackTimer.current);
          initialFallbackTimer.current = null;
        }

        setRegion(reg);
        latestRegionRef.current = reg;
        mapRef.current?.animateToRegion(reg, 450);
        reverseGeocode(latitude, longitude);
      },
      (err) => {
        // Still show the map with a safe default region.
        setRegion((prev) => prev ?? DEFAULT_REGION);
        setGpsHelper(
          err?.code === 3
            ? 'GPS seems weak right now. You can still drag the map to choose a location.'
            : Platform.OS === 'ios'
              ? 'Unable to access GPS. If you are on Simulator: Features → Location → choose a location.'
              : 'Unable to access GPS. Drag the map or try again in a moment.',
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      },
    );
  }, [reverseGeocode]);

  useEffect(() => {
    // Prefer starting with current location. If GPS is slow/denied, fall back gracefully.
    fetchCurrentLocation();

    // Fallback after a short delay so we don't show a "jump" from DEFAULT → GPS in normal cases.
    initialFallbackTimer.current = setTimeout(() => {
      if (!didResolveInitialLocationRef.current) {
        setRegion((prev) => prev ?? DEFAULT_REGION);
        latestRegionRef.current = DEFAULT_REGION;
        reverseGeocode(DEFAULT_REGION.latitude, DEFAULT_REGION.longitude);
      }
    }, 900);

    return () => {
      if (reverseDebounceTimer.current) clearTimeout(reverseDebounceTimer.current);
      if (searchDebounceTimer.current) clearTimeout(searchDebounceTimer.current);
      if (initialFallbackTimer.current) clearTimeout(initialFallbackTimer.current);
      if (helperDismissTimer.current) clearTimeout(helperDismissTimer.current);
    };
  }, [fetchCurrentLocation, reverseGeocode]);

  useEffect(() => {
    if (!gpsHelper) return;
    if (helperDismissTimer.current) clearTimeout(helperDismissTimer.current);
    helperDismissTimer.current = setTimeout(() => {
      setGpsHelper(null);
    }, 3500);

    return () => {
      if (helperDismissTimer.current) clearTimeout(helperDismissTimer.current);
    };
  }, [gpsHelper]);

  const confirmPinAndContinue = useCallback(() => {
    const selected = region ?? latestRegionRef.current;
    if (!selected) return;

    Vibration.vibrate(10);
    const addr = splitAddress(fullAddress);

    setPickedDraft({
      latitude: selected.latitude,
      longitude: selected.longitude,
      fullAddress: addr.fullAddress || `${selected.latitude}, ${selected.longitude}`,
      primaryLabel: addr.primaryLabel,
      secondaryLabel: addr.secondaryLabel,
      deliverability,
      nearbyLandmark,
    });

    setStep('details');
  }, [deliverability, fullAddress, nearbyLandmark, region]);

  const saveAddressAndProceed = useCallback(async () => {
    if (!pickedDraft) return;

    setIsSaving(true);
    try {
      const hf = houseFlat.trim();
      const area = apartmentArea.trim();
      const dir = directions.trim();

      // Compose a refined address without changing store schema.
      const refinedFullAddress = [hf, area, pickedDraft.fullAddress].filter(Boolean).join(', ');
      const refinedPrimary = hf || pickedDraft.primaryLabel;
      const refinedSecondary = area
        ? [area, pickedDraft.secondaryLabel].filter(Boolean).join(', ')
        : pickedDraft.secondaryLabel;

      // Backend API Integration: Persist the data
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
         const dbTag = tag.toLowerCase() as 'home' | 'work' | 'other';
         await supabase.from('user_addresses').insert({
            user_id: user.id,
            address: refinedFullAddress,
            latitude: pickedDraft.latitude,
            longitude: pickedDraft.longitude,
            tag: dbTag
         });
      }

      setLocation({
        latitude: pickedDraft.latitude,
        longitude: pickedDraft.longitude,
        fullAddress: refinedFullAddress,
        primaryLabel: refinedPrimary,
        secondaryLabel: refinedSecondary,
        tag,
        instructions: [dir, instructions.trim()].filter(Boolean).join(' • ') || undefined,
        deliverability: pickedDraft.deliverability,
        nearbyLandmark: pickedDraft.nearbyLandmark,
      });

      // Close the screen after saving (matches typical delivery apps).
      navigation.goBack();
    } catch (e) {
      console.warn('Backend save error:', e);
      navigation.goBack(); // Still go back so they aren't stuck
    } finally {
      setIsSaving(false);
    }
  }, [apartmentArea, directions, houseFlat, instructions, navigation, pickedDraft, setLocation, tag]);

  const openEdit = () => {
    setEditText(fullAddress || `${primaryLabel}${secondaryLabel ? `, ${secondaryLabel}` : ''}`);
    setEditOpen(true);
  };

  const applyEdit = () => {
    const value = editText.trim();
    const split = splitAddress(value);
    setFullAddress(split.fullAddress);
    setPrimaryLabel(split.primaryLabel);
    setSecondaryLabel(split.secondaryLabel);
    setEditOpen(false);
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 10 : 0}
    >
      <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()} accessible={false}>
        <View style={styles.root}>
      {/* Top chrome */}
      <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
        <View style={styles.topRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              if (step === 'details') {
                setStep('pick');
                return;
              }
              navigation.goBack();
            }}
            style={styles.backBtn}
          >
            <Feather name="arrow-left" size={18} color={PALETTE.text} />
          </TouchableOpacity>

          <View style={styles.topPill}>
            <Feather name="map" size={16} color={PALETTE.text} />
            <Text style={styles.topTitle}>Select delivery location</Text>
          </View>

          <View style={{ width: 40 }} />
        </View>

        {step === 'pick' && (
        <View style={styles.searchWrap}>
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color={PALETTE.textMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={(t) => {
                setSearchQuery(t);
                debouncedForwardGeocode(t);
              }}
              placeholder="Search area, street, landmark"
              placeholderTextColor="#999"
              style={styles.searchInput}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
              selectionColor={PALETTE.lavender}
              onSubmitEditing={() => forwardGeocode(searchQuery)}
              blurOnSubmit={false}
            />

            {!!searchQuery && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                style={styles.clearBtn}
              >
                <Feather name="x" size={16} color={PALETTE.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {(isSearching || searchResults.length > 0) && (
            <View style={styles.searchResultsCard}>
              {isSearching && searchResults.length === 0 ? (
                <Text style={styles.searchHint}>Searching…</Text>
              ) : (
                <FlatList
                  keyboardShouldPersistTaps="handled"
                  data={searchResults}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => {
                    const s = splitAddress(item.place_name);
                    return (
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => pickSearchResult(item)}
                        style={styles.searchResultRow}
                      >
                        <Feather name="map-pin" size={16} color={PALETTE.lavender} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.searchResultTitle} numberOfLines={1}>
                            {s.primaryLabel}
                          </Text>
                          <Text style={styles.searchResultSub} numberOfLines={1}>
                            {s.secondaryLabel}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  }}
                />
              )}
            </View>
          )}
        </View>
        )}
      </View>

      {step === 'pick' && (
      <>
      {/* Map */}
      <View style={styles.mapWrap}>
        <MapView
          ref={(r) => {
            mapRef.current = r;
          }}
          style={StyleSheet.absoluteFill}
          initialRegion={DEFAULT_REGION}
          region={region ?? DEFAULT_REGION}
          // Keep map styling aligned with Restaurant (light UI).
          // On iOS (Apple Maps), customMapStyle is ignored anyway.
          customMapStyle={undefined}
          {...(Platform.OS === 'ios'
            ? ({
                mapType: 'standard',
                userInterfaceStyle: 'light',
              } as any)
            : null)}
          showsUserLocation
          showsMyLocationButton={false}
          onTouchStart={() => {
            didUserGestureRef.current = true;
          }}
          onPanDrag={() => {
            didUserGestureRef.current = true;
            if (!isMapMoving) setIsMapMoving(true);
            if (gpsHelper) setGpsHelper(null);
          }}
          onRegionChange={() => {
            // Some region changes can occur due to layout/keyboard reflow; don't treat those as user drags.
            if (!didUserGestureRef.current) return;
            if (!isMapMoving) setIsMapMoving(true);
            if (gpsHelper) setGpsHelper(null);
          }}
          onRegionChangeComplete={(r) => {
            setRegion(r);
            latestRegionRef.current = r;
            setIsMapMoving(false);
            if (didUserGestureRef.current) {
              debouncedReverseGeocode(r.latitude, r.longitude);
              Vibration.vibrate(6);
            }
            didUserGestureRef.current = false;
          }}
        />

        {/* Center Pin + glow ring */}
        <View pointerEvents="none" style={styles.pinLayer}>
          {isMapMoving && (
            <MotiView
              from={{ opacity: 0.0, scale: 0.85 }}
              animate={{ opacity: 0.85, scale: 1.35 }}
              transition={{ type: 'timing', duration: 420 }}
              style={styles.glowRing}
            />
          )}

          <MotiView
            from={{ translateY: 0, scale: 1 }}
            animate={{ translateY: isMapMoving ? -10 : 0, scale: isMapMoving ? 1.03 : 1 }}
            transition={{ type: 'spring', damping: 16, stiffness: 220 }}
            style={styles.pinWrap}
          >
            <LinearGradient
              colors={[PALETTE.lavender, PALETTE.danger]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.pinCore}
            >
              <Feather name="map-pin" size={22} color="#FFFFFF" />
            </LinearGradient>
            <View style={styles.pinShadow} />
          </MotiView>
        </View>

        {/* Current location button */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={fetchCurrentLocation}
          style={[styles.myLocBtn, { bottom: 16 }]}
        >
          <MotiView
            from={{ opacity: 0.0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'timing', duration: 220 }}
            style={styles.myLocBtnInner}
          >
            <MotiView
              from={{ opacity: 0.25, scale: 1 }}
              animate={{ opacity: 0, scale: 1.6 }}
              transition={{ loop: true, type: 'timing', duration: 1200 }}
              style={styles.myLocPulse}
            />
            <Feather name="crosshair" size={18} color={PALETTE.text} />
          </MotiView>
        </TouchableOpacity>

        {/* Helper (calm) */}
        {!!gpsHelper && (
          <View style={[styles.helperToast, { top: insets.top + 70 }]}>
            <Text style={styles.helperText}>{gpsHelper}</Text>
          </View>
        )}
      </View>

      {/* Step 1 bottom card (location preview) */}
      <View style={[styles.pickCardWrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.pickCard}>
          <View style={styles.pickCardTopRow}>
            <Text style={styles.pickCardTitle}>Select delivery location</Text>
            <TouchableOpacity activeOpacity={0.85} onPress={openEdit} style={styles.changeBtn}>
              <Text style={styles.changeBtnText}>CHANGE</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.pickAddressRow}>
            <Feather name="map-pin" size={16} color={PALETTE.lavender} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.pickPrimary} numberOfLines={1}>
                {primaryLabel}
              </Text>
              <Text style={styles.pickSecondary} numberOfLines={1}>
                {secondaryLabel}
              </Text>
            </View>
          </View>

          {!!deliverabilityBadge && (
            <View style={[styles.pickStatusRow, { borderColor: `${deliverabilityBadge.color}55` }]}>
              <Feather
                name={deliverabilityBadge.icon as any}
                size={14}
                color={deliverabilityBadge.color}
              />
              <Text style={[styles.pickStatusText, { color: deliverabilityBadge.color }]}>
                {deliverabilityBadge.label}
              </Text>
            </View>
          )}

          <TouchableOpacity activeOpacity={0.92} onPress={confirmPinAndContinue} style={styles.pickCtaWrap}>
            <LinearGradient
              colors={[PALETTE.danger, PALETTE.text]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.pickCta}
            >
              <Text style={styles.pickCtaText}>CONFIRM LOCATION</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
      </>
      )}

      {step === 'details' && (
        <View style={[styles.detailsWrap, { paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 24) }]}>
          {/* Location Confirmed Banner */}
          <LinearGradient colors={['#FF424C', '#FF7A00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.locationBanner}>
            <Feather name="map-pin" size={16} color="#FFF" />
            <Text style={styles.locationBannerText} numberOfLines={1}>{pickedDraft?.primaryLabel || primaryLabel}</Text>
          </LinearGradient>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
            {/* Delivery Hint */}
            <View style={styles.hintCard}>
              <View style={styles.hintIconWrap}>
                <Feather name="info" size={16} color="#FF7A00" />
              </View>
              <Text style={styles.hintText}>Add details to help our delivery partner find you faster.</Text>
            </View>

            {/* House / Flat */}
            <View style={styles.inputCard}>
              <View style={styles.inputIconWrap}>
                <Feather name="home" size={18} color="#FF424C" />
              </View>
              <View style={styles.inputBody}>
                <Text style={styles.inputLabel}>House / Flat / Block No.</Text>
                <TextInput
                  value={houseFlat}
                  onChangeText={setHouseFlat}
                  placeholder="e.g. 45-54-A"
                  placeholderTextColor="#CBD5E1"
                  style={styles.inputField}
                  selectionColor="#FF424C"
                  returnKeyType="next"
                />
              </View>
            </View>

            {/* Apartment / Area */}
            <View style={styles.inputCard}>
              <View style={styles.inputIconWrap}>
                <Feather name="map" size={18} color="#FF424C" />
              </View>
              <View style={styles.inputBody}>
                <Text style={styles.inputLabel}>Apartment / Road / Area <Text style={styles.optionalText}>(Optional)</Text></Text>
                <TextInput
                  value={apartmentArea}
                  onChangeText={setApartmentArea}
                  placeholder="e.g. MG Road"
                  placeholderTextColor="#CBD5E1"
                  style={styles.inputField}
                  selectionColor="#FF424C"
                />
              </View>
            </View>

            {/* Directions */}
            <View style={[styles.inputCard, styles.inputCardTall]}>
              <View style={styles.inputIconWrap}>
                <Feather name="navigation" size={18} color="#FF424C" />
              </View>
              <View style={styles.inputBody}>
                <Text style={styles.inputLabel}>Directions to reach <Text style={styles.optionalText}>(Optional)</Text></Text>
                <TextInput
                  value={directions}
                  onChangeText={setDirections}
                  placeholder="e.g. Ring the bell on the red gate"
                  placeholderTextColor="#CBD5E1"
                  style={[styles.inputField, { height: 70, textAlignVertical: 'top', paddingTop: 6 }]}
                  selectionColor="#FF424C"
                  multiline
                  maxLength={200}
                />
                <Text style={styles.charCount}>{directions.length}/200</Text>
              </View>
            </View>

            {/* Save As Tag */}
            <Text style={styles.saveAsLabel}>SAVE THIS ADDRESS AS</Text>
            <View style={styles.tagChipsRow}>
              {([
                { key: 'Home', icon: 'home', color: '#4F7CFF' },
                { key: 'Work', icon: 'briefcase', color: '#22C55E' },
                { key: 'Other', icon: 'map-pin', color: '#FF7A00' },
              ] as const).map((t) => {
                const selected = tag === t.key;
                return (
                  <TouchableOpacity
                    key={t.key}
                    activeOpacity={0.85}
                    onPress={() => setTag(t.key)}
                    style={[styles.tagChipBtn, selected && { borderColor: t.color, backgroundColor: `${t.color}15` }]}
                  >
                    <Feather name={t.icon as any} size={15} color={selected ? t.color : '#94A3B8'} />
                    <Text style={[styles.tagChipText, selected && { color: t.color }]}>{t.key}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          {/* Save CTA */}
          <TouchableOpacity activeOpacity={0.92} onPress={saveAddressAndProceed} style={styles.detailsCtaWrap} disabled={isSaving}>
            <LinearGradient
              colors={['#FF424C', '#FF7A00']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.detailsCta}
            >
              {isSaving ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Feather name="check-circle" size={18} color="#FFF" />
                  <Text style={styles.detailsCtaText}>SAVE & PROCEED</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}

      {/* Manual edit modal */}
      <Modal visible={editOpen} transparent animationType="fade" onRequestClose={() => setEditOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Refine address</Text>
            <Text style={styles.modalSub}>Edit the label shown for this pin.</Text>
            <TextInput
              value={editText}
              onChangeText={setEditText}
              placeholder="Building / POI, street, city"
              placeholderTextColor="#999"
              style={styles.modalInput}
              multiline
            />

            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setEditOpen(false)} style={styles.modalBtn}>
                <Text style={styles.modalBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={applyEdit} style={[styles.modalBtn, styles.modalBtnPrimary]}>
                <Text style={[styles.modalBtnText, styles.modalBtnTextPrimary]}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: PALETTE.pageBg,
  },

  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    paddingHorizontal: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  topPill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  topTitle: {
    color: PALETTE.text,
    fontSize: 14,
    fontWeight: '600',
  },

  searchWrap: {
    marginTop: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 14,
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  searchInput: {
    flex: 1,
    color: PALETTE.text,
    fontSize: 14,
    paddingVertical: 0,
  },
  clearBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PALETTE.surface2,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.04)',
  },
  searchResultsCard: {
    marginTop: 8,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: PALETTE.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
    maxHeight: 220,
  },
  searchHint: {
    padding: 12,
    color: PALETTE.textMuted,
    fontSize: 13,
  },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  searchResultTitle: {
    color: PALETTE.text,
    fontSize: 13,
    fontWeight: '800',
  },
  searchResultSub: {
    marginTop: 2,
    color: PALETTE.textMuted,
    fontSize: 12,
  },

  mapWrap: {
    flex: 0.62,
    minHeight: 320,
  },

  pinLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowRing: {
    position: 'absolute',
    width: 84,
    height: 84,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'rgba(155,135,245,0.55)',
    shadowColor: PALETTE.lavender,
    shadowOpacity: 0.65,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 0 },
  },
  pinWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinCore: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinShadow: {
    marginTop: 10,
    width: 18,
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },

  myLocBtn: {
    position: 'absolute',
    right: 16,
    zIndex: 25,
  },
  myLocBtnInner: {
    width: 52,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: '#EEF2FF',
    overflow: 'hidden',
  },
  myLocPulse: {
    position: 'absolute',
    width: 52,
    height: 52,
    borderRadius: 999,
    backgroundColor: 'rgba(155,135,245,0.18)',
  },

  helperToast: {
    position: 'absolute',
    left: 16,
    right: 16,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 1,
    borderColor: 'rgba(155,135,245,0.25)',
  },
  helperText: {
    color: PALETTE.text,
    fontSize: 13,
    lineHeight: 18,
  },

  // Step 1 (Map) bottom card
  pickCardWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    zIndex: 40,
  },
  pickCard: {
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.10,
    shadowRadius: 18,
    elevation: 8,
  },
  pickCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pickCardTitle: {
    color: PALETTE.textMuted,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  changeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255,87,87,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,87,87,0.22)',
  },
  changeBtnText: {
    color: PALETTE.danger,
    fontSize: 12,
    fontWeight: '900',
  },
  pickAddressRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  pickPrimary: {
    color: PALETTE.text,
    fontSize: 15,
    fontWeight: '900',
  },
  pickSecondary: {
    marginTop: 3,
    color: PALETTE.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  pickStatusRow: {
    marginTop: 10,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  pickStatusText: {
    fontSize: 12,
    fontWeight: '900',
  },
  pickCtaWrap: {
    marginTop: 12,
  },
  pickCta: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickCtaText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.6,
  },

  // Step 2 (Details) form screen
  detailsWrap: {
    flex: 1,
    backgroundColor: PALETTE.pageBg,
    paddingHorizontal: 16,
  },
  detailsCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    padding: 14,
  },
  detailsTitle: {
    color: PALETTE.text,
    fontSize: 18,
    fontWeight: '900',
  },
  detailsSubtitle: {
    marginTop: 6,
    color: PALETTE.textMuted,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  detailsHintBox: {
    marginTop: 12,
    backgroundColor: 'rgba(247,185,85,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(247,185,85,0.30)',
    borderRadius: 14,
    padding: 10,
  },
  detailsHintText: {
    color: PALETTE.text,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  detailsField: {
    marginTop: 14,
  },
  detailsLabel: {
    color: PALETTE.textMuted,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  detailsInput: {
    marginTop: 8,
    height: 44,
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(0,0,0,0.10)',
    color: PALETTE.text,
    fontSize: 14,
    fontWeight: '700',
    paddingVertical: 0,
  },
  detailsTextArea: {
    height: 86,
    paddingTop: 10,
    paddingBottom: 10,
  },
  detailsCount: {
    marginTop: 6,
    color: '#8A8A8A',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'right',
  },
  detailsSaveAs: {
    marginTop: 16,
    color: PALETTE.textMuted,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  detailsCtaWrap: {
    marginTop: 12,
  },
  detailsCta: {
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsCtaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.6,
  },

  // Reused segment control
  segmentWrap: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 8,
    padding: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(31,54,94,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(31,54,94,0.08)',
  },
  segmentItem: {
    flex: 1,
    minHeight: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 10,
  },
  segmentItemSelected: {
    backgroundColor: PALETTE.text,
  },
  segmentText: {
    color: PALETTE.text,
    fontSize: 13,
    fontWeight: '800',
  },
  segmentTextSelected: {
    color: '#FFFFFF',
  },

  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  primaryLabel: {
    color: PALETTE.text,
    fontSize: 18,
    fontWeight: '800',
  },
  secondaryLabel: {
    marginTop: 4,
    color: PALETTE.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  landmark: {
    marginTop: 8,
    color: PALETTE.text,
    fontSize: 13,
    fontWeight: '600',
  },

  coordText: {
    marginTop: 6,
    color: '#7A7A7A',
    fontSize: 12,
    fontWeight: '600',
  },

  badgeCol: {
    alignItems: 'flex-end',
    gap: 10,
  },
  confBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  confText: {
    fontSize: 12,
    fontWeight: '800',
  },
  editBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1,
    borderColor: '#EEF2FF',
  },

  tagsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  tagChipSelected: {
    backgroundColor: PALETTE.lavenderSoft,
    borderColor: PALETTE.lavender,
    shadowColor: PALETTE.lavender,
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  tagText: {
    color: PALETTE.text,
    fontSize: 13,
    fontWeight: '700',
  },
  tagTextSelected: {
    color: PALETTE.text,
  },

  instructionBox: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  instructionInput: {
    flex: 1,
    color: PALETTE.text,
    fontSize: 14,
    paddingVertical: 2,
    minHeight: 38,
  },

  ctaWrap: {
    marginTop: 14,
  },
  cta: {
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    overflow: 'hidden',
  },
  ctaGlow: {
    position: 'absolute',
    left: -30,
    top: -30,
    width: 120,
    height: 120,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },

  microCopy: {
    marginTop: 10,
    color: '#777777',
    fontSize: 12,
    textAlign: 'center',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  modalCard: {
    width: '100%',
    borderRadius: 22,
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 16,
  },
  modalTitle: {
    color: PALETTE.text,
    fontSize: 16,
    fontWeight: '900',
  },
  modalSub: {
    marginTop: 6,
    color: PALETTE.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  modalInput: {
    marginTop: 12,
    minHeight: 90,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PALETTE.border,
    backgroundColor: PALETTE.pageBg,
    color: PALETTE.text,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 14,
  },
  modalBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  modalBtnPrimary: {
    backgroundColor: PALETTE.lavender,
    borderColor: PALETTE.lavender,
  },
  modalBtnText: {
    color: PALETTE.text,
    fontWeight: '800',
    fontSize: 13,
  },
  modalBtnTextPrimary: {
    color: '#FFFFFF',
  },

  // Step 2 Premium Input Form
  locationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 14,
  },
  locationBannerText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  hintCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,122,0,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,122,0,0.2)',
    borderRadius: 14,
    padding: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    gap: 10,
  },
  hintIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255,122,0,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintText: {
    flex: 1,
    color: '#664400',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  inputCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  inputCardTall: {
    alignItems: 'flex-start',
  },
  inputIconWrap: {
    marginTop: 2,
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,66,76,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  inputBody: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  optionalText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#CBD5E1',
  },
  inputField: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    paddingVertical: 0,
  },
  charCount: {
    marginTop: 6,
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'right',
  },
  saveAsLabel: {
    marginHorizontal: 16,
    marginBottom: 10,
    marginTop: 4,
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  tagChipsRow: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 24,
  },
  tagChipBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#FAFAFA',
  },
  tagChipText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#94A3B8',
  },
});


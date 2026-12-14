// ------------------------------------------------------------
// IMPORTS (UPDATED – Expo removed)
// ------------------------------------------------------------
import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  FC,
} from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
  Animated,
  Easing,
  Platform,
  PermissionsAndroid,
} from "react-native";
import MapView, { Region, MapPressEvent } from "react-native-maps";
import Geolocation from "react-native-geolocation-service";
import axios from "axios";

import { SafeAreaView } from "react-native-safe-area-context";

import { BlurView } from "@react-native-community/blur";
import Ionicons from "react-native-vector-icons/Ionicons";
import LinearGradient from "react-native-linear-gradient";
import { MAPBOX_TOKEN as ENV_MAPBOX_TOKEN } from "@env";

// ------------------------------------------------------------
// CONSTANTS
// ------------------------------------------------------------
const MAPBOX_TOKEN = ENV_MAPBOX_TOKEN || "";

const COLORS = {
  NAVY: "#0E1A33",
  NAVY_DARK: "#060B16",
  NAVY_SOFT: "#10192B",
  GOLD: "#F4C542",
  GOLD_DARK: "#D9AA2C",
  WHITE: "#FFFFFF",
  TEXT_SOFT: "#E5E7EB",
  MUTED: "#9CA3AF",
  BORDER_SOFT: "rgba(255,255,255,0.08)",
  GLASS_DARK: "rgba(15,23,42,0.85)",
  GLASS_LIGHT: "rgba(255,255,255,0.12)",
};

const addressTags = ["Home", "Work", "Other"] as const;
type AddressTag = (typeof addressTags)[number];

interface MapboxFeature {
  id: string;
  place_name: string;
  center: [number, number];
  place_type: string[];
}

interface SelectedLocation {
  address: string;
  coordinates: Region;
  tag: AddressTag;
  type: string;
}

interface LocationPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (location: SelectedLocation) => void;
}

// ------------------------------------------------------------
// LOCATION PERMISSION (Android)
// ------------------------------------------------------------
async function requestLocationPermission() {
  if (Platform.OS === "ios") return true;

  const granted = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
  );

  return granted === PermissionsAndroid.RESULTS.GRANTED;
}

// ------------------------------------------------------------
// COMPONENT
// ------------------------------------------------------------
const LocationPicker: FC<LocationPickerProps> = ({
  visible,
  onClose,
  onSelect,
}) => {
  const [region, setRegion] = useState<Region | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<MapboxFeature[]>([]);
  const [selectedAddress, setSelectedAddress] = useState("");
  const [locationType, setLocationType] = useState("");
  const [selectedTag, setSelectedTag] = useState<AddressTag | "">("");
  const [searchHistory, setSearchHistory] = useState<string[]>([]);

  const mapRef = useRef<MapView | null>(null);
 const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const skipGeocodeRef = useRef(false);

  // Present animations (unchanged)
  const pulse = useRef(new Animated.Value(1)).current;
  const pinBounce = useRef(new Animated.Value(0)).current;
  const sheetTranslate = useRef(new Animated.Value(0)).current;
  const [sheetExpanded, setSheetExpanded] = useState(false);

  // ------------------------------------------------------------
  // EFFECTS
  // ------------------------------------------------------------
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.5,
          duration: 1200,
          useNativeDriver: true,
          easing: Easing.out(Easing.ease),
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  useEffect(() => {
    if (visible) {
      sheetTranslate.setValue(40);
      setSheetExpanded(false);
      fetchCurrentLocation();
    }
  }, [visible]);

  // ------------------------------------------------------------
  // BOUNCE
  // ------------------------------------------------------------
  const animatePinBounce = useCallback(() => {
    pinBounce.setValue(0);
    Animated.spring(pinBounce, {
      toValue: 1,
      friction: 4,
      tension: 80,
      useNativeDriver: true,
    }).start();
  }, []);

  // ------------------------------------------------------------
  // DEBOUNCE
  // ------------------------------------------------------------
  const debounce = useCallback(
    (fn: (...args: any[]) => void, delay = 700) => {
      return (...args: any[]) => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => fn(...args), delay);
      };
    },
    []
  );

  // ------------------------------------------------------------
  // REVERSE GEOCODE (Mapbox)
  // ------------------------------------------------------------
  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    try {
      const res = await axios.get(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json`,
        {
          params: {
            access_token: MAPBOX_TOKEN,
            types: "address,poi,place,locality,neighborhood",
          },
        }
      );

      const features = res.data?.features ?? [];
      if (features.length > 0) {
        const place = features[0];
        setSelectedAddress(place.place_name);
        setLocationType(place.place_type?.[0] ?? "");
        setSearchQuery(place.place_name);
      }
    } catch (e) {
      console.log("Reverse geocode error:", e);
    }
  }, []);

  const debouncedReverseGeocode = useRef(
    debounce((lat: number, lng: number) => reverseGeocode(lat, lng))
  ).current;

  // ------------------------------------------------------------
  // GET CURRENT LOCATION (Geolocation)
  // ------------------------------------------------------------
  const fetchCurrentLocation = useCallback(async () => {
    const ok = await requestLocationPermission();
    if (!ok) return;

    Geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const reg: Region = {
          latitude,
          longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        };

        setRegion(reg);
        reverseGeocode(latitude, longitude);
        mapRef.current?.animateToRegion(reg, 450);
        animatePinBounce();
      },
      (err) => console.log(err),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
    );
  }, []);

  // ------------------------------------------------------------
  // SEARCH
  // ------------------------------------------------------------
  const performSearch = useCallback(async (text: string) => {
    if (text.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await axios.get(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
          text
        )}.json`,
        {
          params: {
            access_token: MAPBOX_TOKEN,
            autocomplete: true,
            limit: 6,
          },
        }
      );

      const features = res.data?.features ?? [];
      setSearchResults(features);

      setSearchHistory((prev) => {
        const set = new Set(prev);
        set.add(text.trim());
        return Array.from(set).slice(-5);
      });
    } catch (err) {
      console.log(err);
    }
  }, []);

  const handleSearchChange = (t: string) => {
    setSearchQuery(t);
    skipGeocodeRef.current = true;
    performSearch(t);
  };

  const handleSelectHistory = (item: string) => {
    setSearchQuery(item);
    performSearch(item);
  };

  // ------------------------------------------------------------
  // SELECT RESULT
  // ------------------------------------------------------------
  const selectSearchResult = (place: MapboxFeature) => {
    const [lng, lat] = place.center;

    const reg: Region = {
      latitude: lat,
      longitude: lng,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };

    skipGeocodeRef.current = false;
    setRegion(reg);
    setSelectedAddress(place.place_name);
    setLocationType(place.place_type?.[0] ?? "");
    setSearchQuery(place.place_name);
    setSearchResults([]);

    mapRef.current?.animateToRegion(reg, 450);
    animatePinBounce();
  };

  // ------------------------------------------------------------
  // MAP MOVES
  // ------------------------------------------------------------
  const handleRegionChangeComplete = (r: Region) => {
    setRegion(r);
    if (!skipGeocodeRef.current) {
      debouncedReverseGeocode(r.latitude, r.longitude);
    }
    animatePinBounce();
  };

  const handleMapTap = (ev: MapPressEvent) => {
    const { latitude, longitude } = ev.nativeEvent.coordinate;

    const reg: Region = {
      latitude,
      longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };

    skipGeocodeRef.current = false;

    setRegion(reg);
    reverseGeocode(latitude, longitude);
    mapRef.current?.animateToRegion(reg, 450);
    animatePinBounce();
  };

  // ------------------------------------------------------------
  // CONFIRM
  // ------------------------------------------------------------
  const handleConfirm = () => {
    if (!region || !selectedAddress || !selectedTag) return;

    onSelect({
      address: selectedAddress,
      coordinates: region,
      tag: selectedTag,
      type: locationType,
    });

    onClose();
  };

  const showHistory =
    searchHistory.length > 0 && searchQuery.trim().length === 0;

  // ------------------------------------------------------------
  // UI RENDER
  // ------------------------------------------------------------
  return (
    <Modal visible={visible} animationType="slide">
      <SafeAreaView style={styles.safeArea}>
        {/* MAP */}
        {region && (
          <MapView
            ref={mapRef}
            style={StyleSheet.absoluteFill}
            initialRegion={region}
            onRegionChangeComplete={handleRegionChangeComplete}
            onPress={handleMapTap}
          />
        )}

        {/* TOP BAR */}
        <View style={styles.topBar}>
          <BlurView
            blurType="dark"
            blurAmount={20}
            style={styles.topBarBlur}
          >
            {/* Back + Title + Recenter */}
            <View style={styles.topBarRow}>
              <TouchableOpacity
                onPress={onClose}
                style={styles.iconButton}
              >
                <Ionicons name="chevron-back" size={20} color={COLORS.TEXT_SOFT} />
              </TouchableOpacity>

              <Text style={styles.topTitle}>Select Delivery Location</Text>

              <TouchableOpacity
                onPress={fetchCurrentLocation}
                style={styles.iconButton}
              >
                <Ionicons name="locate" size={20} color={COLORS.GOLD} />
              </TouchableOpacity>
            </View>

            {/* SEARCH INPUT */}
            <View style={styles.searchRow}>
              <Ionicons name="search" size={16} color={COLORS.MUTED} />
              <TextInput
                placeholder="Search area or landmark"
                placeholderTextColor={COLORS.MUTED}
                value={searchQuery}
                onChangeText={handleSearchChange}
                style={styles.searchInput}
              />
            </View>

            {/* SEARCH DROPDOWN */}
            {(searchResults.length > 0 || showHistory) && (
              <View style={styles.searchDropdown}>
                <ScrollView>
                  {showHistory &&
                    searchHistory.map((item) => (
                      <TouchableOpacity
                        key={item}
                        style={styles.searchItem}
                        onPress={() => handleSelectHistory(item)}
                      >
                        <Ionicons
                          name="time-outline"
                          size={16}
                          color={COLORS.MUTED}
                          style={{ marginRight: 6 }}
                        />
                        <Text style={styles.searchItemText}>{item}</Text>
                      </TouchableOpacity>
                    ))}

                  {searchResults.map((place) => (
                    <TouchableOpacity
                      key={place.id}
                      style={styles.searchItem}
                      onPress={() => selectSearchResult(place)}
                    >
                      <Ionicons
                        name="location-outline"
                        size={16}
                        color={COLORS.GOLD}
                        style={{ marginRight: 6 }}
                      />
                      <Text style={styles.searchItemText}>
                        {place.place_name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </BlurView>
        </View>

        {/* PIN */}
        <View pointerEvents="none" style={styles.pinWrapper}>
          <Animated.View
            style={[
              styles.pinPulse,
              { transform: [{ scale: pulse }] },
            ]}
          />
          <Animated.View
            style={{
              transform: [
                {
                  translateY: pinBounce.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -6],
                  }),
                },
              ],
            }}
          >
            <Ionicons name="location-sharp" size={32} color={COLORS.GOLD} />
          </Animated.View>
        </View>

        {/* RECENTER FAB */}
        <TouchableOpacity
          onPress={fetchCurrentLocation}
          style={styles.fab}
        >
          <Ionicons name="locate" size={20} color={COLORS.NAVY_DARK} />
        </TouchableOpacity>

        {/* BOTTOM SHEET */}
        <Animated.View
          style={[
            styles.bottomSheet,
            { transform: [{ translateY: sheetTranslate }] },
          ]}
        >
          <BlurView
            blurType="dark"
            blurAmount={25}
            style={styles.bottomBlur}
          >
            {/* Handle */}
            <TouchableOpacity onPress={() => {
              const toValue = sheetExpanded ? 40 : 0;
              setSheetExpanded(!sheetExpanded);
              Animated.timing(sheetTranslate, {
                toValue,
                duration: 220,
                useNativeDriver: true,
              }).start();
            }}>
              <View style={styles.sheetHandle} />
            </TouchableOpacity>

            {/* ADDRESS */}
            <Text style={styles.sheetLabel}>Selected Location</Text>
            <Text numberOfLines={sheetExpanded ? 3 : 2} style={styles.sheetAddress}>
              {selectedAddress || "Move map or search to pick a location"}
            </Text>

            {!!locationType && (
              <Text style={styles.sheetSubText}>Type detected: {locationType}</Text>
            )}

            {/* TAGS */}
            <Text style={styles.sheetLabel}>Save as</Text>
            <View style={styles.tagRow}>
              {addressTags.map((tag) => {
                const active = tag === selectedTag;
                return (
                  <TouchableOpacity
                    key={tag}
                    style={[styles.tagChip, active && styles.tagChipActive]}
                    onPress={() => setSelectedTag(tag)}
                  >
                    <Ionicons
                      name={
                        tag === "Home"
                          ? "home-outline"
                          : tag === "Work"
                          ? "briefcase-outline"
                          : "bookmark-outline"
                      }
                      size={16}
                      color={active ? COLORS.NAVY_DARK : COLORS.TEXT_SOFT}
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[styles.tagChipText, active && styles.tagChipTextActive]}
                    >
                      {tag}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* CONFIRM BUTTON */}
            <TouchableOpacity
              disabled={!selectedAddress || !selectedTag}
              onPress={handleConfirm}
              style={[
                styles.confirmBtn,
                (!selectedAddress || !selectedTag) && styles.confirmBtnDisabled,
              ]}
            >
              <LinearGradient
                colors={[COLORS.GOLD, COLORS.GOLD_DARK]}
                style={styles.confirmInner}
              >
                <Text style={styles.confirmText}>Confirm Location</Text>
                <Ionicons name="arrow-forward" size={18} color={COLORS.NAVY_DARK} />
              </LinearGradient>
            </TouchableOpacity>
          </BlurView>
        </Animated.View>
      </SafeAreaView>
    </Modal>
  );
};

// ------------------------------------------------------------
// STYLES (unchanged)
// ------------------------------------------------------------
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.NAVY_DARK },

  topBar: {
    position: "absolute",
    top: 12,
    left: 10,
    right: 10,
    zIndex: 20,
  },
  topBarBlur: {
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.GLASS_DARK,
    borderWidth: 1,
    borderColor: COLORS.BORDER_SOFT,
  },
  topBarRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  iconButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(15,23,42,0.7)",
  },
  topTitle: {
    flex: 1,
    textAlign: "center",
    color: COLORS.TEXT_SOFT,
    fontWeight: "600",
    fontSize: 14,
  },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.GLASS_LIGHT,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    color: COLORS.TEXT_SOFT,
    fontSize: 14,
  },

  searchDropdown: {
    marginTop: 8,
    borderRadius: 12,
    backgroundColor: COLORS.GLASS_DARK,
    borderWidth: 1,
    borderColor: COLORS.BORDER_SOFT,
    maxHeight: 220,
    overflow: "hidden",
  },
  searchItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(148,163,184,0.3)",
  },
  searchItemText: {
    color: COLORS.TEXT_SOFT,
    fontSize: 13,
    flexShrink: 1,
  },

  pinWrapper: {
    position: "absolute",
    top: "50%",
    left: "50%",
    marginLeft: -16,
    marginTop: -32,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 5,
  },
  pinPulse: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.GOLD,
    opacity: 0.25,
  },

  fab: {
    position: "absolute",
    right: 16,
    bottom: 210,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.GOLD,
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },

  bottomSheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  bottomBlur: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    paddingBottom: 28,
    backgroundColor: COLORS.GLASS_DARK,
    borderWidth: 1,
    borderColor: COLORS.BORDER_SOFT,
  },

  sheetHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(148,163,184,0.7)",
    marginBottom: 12,
  },
  sheetLabel: {
    color: COLORS.MUTED,
    fontSize: 12,
    marginBottom: 4,
  },
  sheetAddress: {
    color: COLORS.TEXT_SOFT,
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 4,
  },
  sheetSubText: {
    color: COLORS.MUTED,
    fontSize: 12,
    marginBottom: 16,
  },

  tagRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
    marginTop: 8,
  },
  tagChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.BORDER_SOFT,
    backgroundColor: "rgba(15,23,42,0.8)",
    flexBasis: "30%",
    justifyContent: "center",
  },
  tagChipActive: {
    backgroundColor: COLORS.GOLD,
    borderColor: COLORS.GOLD_DARK,
  },
  tagChipText: {
    color: COLORS.TEXT_SOFT,
    fontSize: 13,
  },
  tagChipTextActive: {
    color: COLORS.NAVY_DARK,
    fontWeight: "700",
  },

  confirmBtn: {
    marginTop: 4,
    borderRadius: 999,
    overflow: "hidden",
  },
  confirmBtnDisabled: {
    opacity: 0.5,
  },
  confirmInner: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  confirmText: {
    color: COLORS.NAVY_DARK,
    fontSize: 15,
    fontWeight: "700",
    marginRight: 8,
  },
});

export default LocationPicker;

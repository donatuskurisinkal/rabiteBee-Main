import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  StyleProp,
  ViewStyle,
} from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import Ionicons from "react-native-vector-icons/Ionicons";
import FastImage from "react-native-fast-image";
import LinearGradient from "react-native-linear-gradient";
import { useSearchAPI } from "../hooks/restaurant/useSearchDishes";


const COLORS = {
  BG: "#F8FAFC",
  SURFACE: "#FFFFFF",
  TEXT_PRIMARY: "#0A1A2F",
  TEXT_SECONDARY: "#6B7280",
  ACCENT: "#F4C542",
  BORDER: "#E5E7EB",
};

const SPACING = 8;
const RADIUS = 16;
const DEBOUNCE_DELAY = 350;

const TAGS = ["All", "Chicken", "Biryani", "Indian", "Spicy"];

type ShimmerPlaceholderProps = {
  style?: StyleProp<ViewStyle>;
};

const ShimmerPlaceholder = ({ style }: ShimmerPlaceholderProps) => {
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(shimmer, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [shimmer]);

  const translateX = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [-200, 200],
  });

  return (
    <View style={[styles.shimmerBase, style]}>
      <Animated.View
        style={[
          styles.shimmerOverlay,
          { transform: [{ translateX }] },
        ]}
      >
        <LinearGradient
          colors={["#E5E7EB", "#F3F4F6", "#E5E7EB"]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
};

const DishSkeletonCard = () => (
  <View style={styles.dishCard}>
    <ShimmerPlaceholder style={styles.dishImageSkeleton} />
    <View style={styles.dishSkeletonTextContainer}>
      <ShimmerPlaceholder style={styles.dishSkeletonLinePrimary} />
      <ShimmerPlaceholder style={styles.dishSkeletonLineSecondary} />
      <ShimmerPlaceholder style={styles.dishSkeletonLineTertiary} />
    </View>
    <ShimmerPlaceholder style={styles.dishSkeletonButton} />
  </View>
);

const RestaurantSkeletonCard = () => (
  <View style={styles.restaurantCard}>
    <ShimmerPlaceholder style={styles.restaurantImageSkeleton} />
    <ShimmerPlaceholder style={styles.restaurantSkeletonLinePrimary} />
    <ShimmerPlaceholder style={styles.restaurantSkeletonLineSecondary} />
    <ShimmerPlaceholder style={styles.restaurantSkeletonLineTertiary} />
  </View>
);

const SearchResultsScreen = () => {
  const navigation = useNavigation<any>();

  // Use search API hook (business logic untouched)
  const searchAPI = useSearchAPI();
  const { keyword, setKeyword, dishes, restaurants, loading } = searchAPI;
  const resetAll =
    (searchAPI as any)?.resetAll as (() => void) | undefined;

  const [selectedTag, setSelectedTag] = useState("All");

  // Collapsible + load more state
  const [isDishesExpanded, setIsDishesExpanded] = useState(true);
  const [isRestaurantsExpanded, setIsRestaurantsExpanded] =
    useState(true);

  const [dishLimit, setDishLimit] = useState(2);
  const [restaurantLimit, setRestaurantLimit] = useState(2);

  // Local search input (to debounce API / keyword updates)
  const [searchTerm, setSearchTerm] = useState(keyword ?? "");
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const inputRef = useRef<TextInput | null>(null);

  // Animated image opacity maps
  const dishImageOpacity = useRef<
    Record<string, Animated.Value>
  >({});
  const restaurantImageOpacity = useRef<
    Record<string, Animated.Value>
  >({});

  useEffect(() => {
    dishes.forEach((dish: any) => {
      if (!dishImageOpacity.current[dish.id]) {
        dishImageOpacity.current[dish.id] = new Animated.Value(0);
      }
    });
    restaurants.forEach((r: any) => {
      if (!restaurantImageOpacity.current[r.id]) {
        restaurantImageOpacity.current[r.id] = new Animated.Value(0);
      }
    });
  }, [dishes, restaurants]);

  const handleDishImageLoadEnd = (id: string) => {
    const opacity = dishImageOpacity.current[id];
    if (!opacity) return;
    Animated.timing(opacity, {
      toValue: 1,
      duration: 260,
      useNativeDriver: true,
    }).start();
  };

  const handleRestaurantImageLoadEnd = (id: string) => {
    const opacity = restaurantImageOpacity.current[id];
    if (!opacity) return;
    Animated.timing(opacity, {
      toValue: 1,
      duration: 260,
      useNativeDriver: true,
    }).start();
  };

  // Debounced search handler
  const handleKeywordChange = useCallback(
    (text: string) => {
      setSearchTerm(text);

      const trimmed = text.trim();

      // Clear previous timer
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }

      // If empty, reset & avoid new search calls
      if (!trimmed) {
        setKeyword("");
        if (resetAll) {
          resetAll();
        }
        setDishLimit(2);
        setRestaurantLimit(2);
        setIsDishesExpanded(true);
        setIsRestaurantsExpanded(true);
        return;
      }

      // Debounce API-triggering keyword update
      debounceTimer.current = setTimeout(() => {
        setKeyword(trimmed);
        setDishLimit(2);
        setRestaurantLimit(2);
        setIsDishesExpanded(true);
        setIsRestaurantsExpanded(true);
      }, DEBOUNCE_DELAY);
    },
    [resetAll, setKeyword]
  );

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, []);

  // Sync external keyword → local searchTerm (e.g., if hook updates it elsewhere)
  useEffect(() => {
    if (keyword != null && keyword !== searchTerm) {
      setSearchTerm(keyword);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyword]);

  // Focus the input when the screen is focused
  useFocusEffect(
    React.useCallback(() => {
      // small timeout helps ensure the input is present and keyboard behaves reliably
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }, [])
  );

  // Collapse & load more logic
  const trimmedKeyword = (keyword ?? "").trim();
  const noDishData =
    !loading && !!trimmedKeyword && dishes.length === 0;
  const noRestaurantData =
    !loading && !!trimmedKeyword && restaurants.length === 0;
  const noResults = noDishData && noRestaurantData;
  const initialEmpty = trimmedKeyword.length === 0;

  useEffect(() => {
    if (noDishData) {
      setIsDishesExpanded(false);
    }
    if (noRestaurantData) {
      setIsRestaurantsExpanded(false);
    }
  }, [noDishData, noRestaurantData]);

  const hasMoreDishes = dishes.length > dishLimit;
  const hasMoreRestaurants = restaurants.length > restaurantLimit;

  const displayedDishes = isDishesExpanded
    ? dishes.slice(0, dishLimit)
    : [];
  const displayedRestaurants = isRestaurantsExpanded
    ? restaurants.slice(0, restaurantLimit)
    : [];

  const handleLoadMoreDishes = useCallback(() => {
    if (hasMoreDishes) {
      setDishLimit((prev) => prev + 4);
    }
  }, [hasMoreDishes]);

  const handleLoadMoreRestaurants = useCallback(() => {
    if (hasMoreRestaurants) {
      setRestaurantLimit((prev) => prev + 4);
    }
  }, [hasMoreRestaurants]);

  const handleVoiceSearchMock = () => {
    const voiceResult = "voice result";
    setSearchTerm(voiceResult);
    // For voice, we trigger immediately (no debounce)
    setKeyword(voiceResult);
    setDishLimit(2);
    setRestaurantLimit(2);
    setIsDishesExpanded(true);
    setIsRestaurantsExpanded(true);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.stickyContainer}>
        {/* Sticky Header */}
        <View style={styles.stickyHeader}>
          <View style={styles.searchWrapper}>
            <TouchableOpacity
              style={styles.homeButton}
              onPress={() => navigation.navigate("Home")}
              accessibilityRole="button"
              accessibilityLabel="Go to home"
            >
              <Ionicons
                name="home-outline"
                size={22}
                color={COLORS.TEXT_PRIMARY}
              />
            </TouchableOpacity>

            <View style={styles.searchBar}>
              <Ionicons
                name="search"
                size={20}
                color={COLORS.TEXT_SECONDARY}
              />
              <TextInput
                ref={inputRef}
                value={searchTerm}
                onChangeText={handleKeywordChange}
                placeholder="Search for dishes or restaurants"
                placeholderTextColor={COLORS.TEXT_SECONDARY}
                style={styles.searchInput}
                returnKeyType="search"
                autoCorrect={false}
                autoCapitalize="none"
              />
            </View>

            <TouchableOpacity
              style={styles.micButton}
              onPress={handleVoiceSearchMock}
              accessibilityRole="button"
              accessibilityLabel="Voice search"
            >
              <Ionicons
                name="mic-outline"
                size={20}
                color={COLORS.TEXT_PRIMARY}
              />
            </TouchableOpacity>
          </View>

          {/* Tags */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tagsRow}
          >
            {TAGS.map((tag) => {
              const selected = tag === selectedTag;
              return (
                <TouchableOpacity
                  key={tag}
                  onPress={() => setSelectedTag(tag)}
                  style={[
                    styles.tagChip,
                    selected && styles.tagChipSelected,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Filter by ${tag}`}
                >
                  <Text
                    style={[
                      styles.tagText,
                      selected && styles.tagTextSelected,
                    ]}
                  >
                    {tag}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Content */}
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          {/* Global Empty State (when no dishes & restaurants) */}
          {noResults && (
            <View style={styles.globalEmptyState}>
              <Ionicons
                name="search-outline"
                size={80}
                color={COLORS.TEXT_SECONDARY}
                style={styles.globalEmptyIcon}
              />
              <Text style={styles.globalEmptyTitle}>
                No matches found
              </Text>
              <Text style={styles.globalEmptySubtitle}>
                Try a different keyword, adjust your filters, or check
                your spelling.
              </Text>
            </View>
          )}

          {/* Initial empty (before user types) */}
          {initialEmpty && (
            <View style={styles.initialEmptyState}>
              <Ionicons
                name="search-circle-outline"
                size={72}
                color={COLORS.TEXT_SECONDARY}
              />
              <Text style={styles.initialTitle}>
                Search for dishes, restaurants or cuisines
              </Text>
              <Text style={styles.initialSubtitle}>
                Try these quick suggestions
              </Text>

              <View style={styles.initialTagsRow}>
                {TAGS.map((tag) => (
                  <TouchableOpacity
                    key={`quick-${tag}`}
                    style={styles.initialTag}
                    onPress={() => {
                      setSearchTerm(tag);
                      setKeyword(tag);
                      inputRef.current?.focus();
                    }}
                  >
                    <Text style={styles.initialTagText}>{tag}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.initialPopularRow}>
                {(restaurants.length > 0 ? restaurants.slice(0, 3) : [0, 1, 2]).map((r: any, i: number) => (
                  <View key={`pop-${i}`} style={styles.initialPopularItem}>
                    {typeof r === "object" ? (
                      <FastImage source={{ uri: r.logo_url }} style={styles.initialPopularImage} resizeMode={FastImage.resizeMode.cover} />
                    ) : (
                      <ShimmerPlaceholder style={styles.initialPopularImage} />
                    )}
                    {typeof r === "object" && <Text style={styles.initialPopularName} numberOfLines={1}>{r.name}</Text>}
                  </View>
                ))}
              </View>

              {/* Show restaurants header + preview grid on initial empty */}
              {restaurants.length > 0 && (
                <>
                  <View style={styles.sectionHeaderRow}>
                    <View style={styles.sectionHeaderLeft}>
                      <Text style={styles.sectionTitle}>Restaurants</Text>
                      <Text style={styles.sectionSubtitle}>{restaurants.length} found</Text>
                    </View>
                    <View style={styles.sectionHeaderRight}>
                      <TouchableOpacity
                        onPress={() => setIsRestaurantsExpanded(true)}
                        style={styles.collapseToggleButton}
                        accessibilityRole="button"
                        accessibilityLabel={"View restaurants"}
                      >
                        <Ionicons name="chevron-down" size={18} color={COLORS.TEXT_SECONDARY} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.restaurantGrid}>
                    {restaurants.slice(0, 3).map((r: any) => (
                      <View key={r.id} style={styles.restaurantCard}>
                        <View style={styles.restaurantImageWrapper}>
                          <ShimmerPlaceholder style={styles.restaurantImageSkeleton} />
                          <Animated.View style={[styles.restaurantImageFadeLayer, { opacity: restaurantImageOpacity.current[r.id] ?? new Animated.Value(1) }]}>
                            <FastImage source={{ uri: r.image_url }} style={styles.restaurantImage} resizeMode={FastImage.resizeMode.cover} onLoadEnd={() => handleRestaurantImageLoadEnd(r.id)} />
                          </Animated.View>
                        </View>
                        <Text style={styles.restaurantName} numberOfLines={1}>{r.name}</Text>
                        <View style={styles.ratingRow}>
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Ionicons key={idx} name={idx + 1 <= Math.round(r.rating ?? 0) ? "star" : "star-outline"} size={14} color={COLORS.ACCENT} style={styles.ratingStar} />
                          ))}
                        </View>
                        <Text style={styles.restaurantCuisines} numberOfLines={2}>{r.cuisines}</Text>
                        <Text style={styles.restaurantTime}>{r.time}</Text>
                      </View>
                    ))}
                  </View>
                </>
              )}
            </View>
          )}

          {/* Dishes Section */}
          {!initialEmpty && !noResults && (
            <>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionHeaderLeft}>
                  <Text style={styles.sectionTitle}>Dishes</Text>
                  {!loading && dishes.length > 0 && (
                    <Text style={styles.sectionSubtitle}>
                      {dishes.length} found
                    </Text>
                  )}
                </View>
                <View style={styles.sectionHeaderRight}>
                  {dishes.length > 0 && (
                    <TouchableOpacity
                      onPress={() =>
                        setIsDishesExpanded((prev) => !prev)
                      }
                      style={styles.collapseToggleButton}
                      accessibilityRole="button"
                      accessibilityLabel={
                        isDishesExpanded
                          ? "Collapse dishes section"
                          : "Expand dishes section"
                      }
                    >
                      <Ionicons
                        name={
                          isDishesExpanded
                            ? "chevron-up"
                            : "chevron-down"
                        }
                        size={18}
                        color={COLORS.TEXT_SECONDARY}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {noDishData && !loading && !noResults && (
                <View style={styles.sectionEmptyCard}>
                  <Ionicons
                    name="restaurant-outline"
                    size={32}
                    color={COLORS.TEXT_SECONDARY}
                    style={styles.sectionEmptyIcon}
                  />
                  <Text style={styles.sectionEmptyTitle}>
                    No dishes found
                  </Text>
                  <Text style={styles.sectionEmptySubtitle}>
                    Try another keyword or explore restaurants below.
                  </Text>
                </View>
              )}

              {isDishesExpanded && (
                <>
                  {loading
                    ? [0, 1, 2].map((i) => (
                        <DishSkeletonCard key={`dish-${i}`} />
                      ))
                    : displayedDishes.map((dish: any) => (
                        <View
                          key={dish.id}
                          style={styles.dishCard}
                        >
                          <View style={styles.dishImageWrapper}>
                            <ShimmerPlaceholder
                              style={styles.dishImageSkeleton}
                            />
                            <Animated.View
                              style={[
                                styles.dishImageFadeLayer,
                                {
                                  opacity:
                                    dishImageOpacity.current[
                                      dish.id
                                    ],
                                },
                              ]}
                            >
                              <FastImage
                                source={{ uri: dish.image_url }}
                                style={styles.dishImage}
                                onLoadEnd={() =>
                                  handleDishImageLoadEnd(
                                    dish.id
                                  )
                                }
                                resizeMode={
                                  FastImage.resizeMode.cover
                                }
                              />
                            </Animated.View>
                          </View>

                          <View style={styles.dishInfo}>
                            <Text style={styles.dishName}>
                              {dish.name}
                            </Text>
                            <Text
                              style={styles.dishRestaurant}
                              numberOfLines={1}
                            >
                              {dish.restaurant}
                            </Text>
                            <Text style={styles.dishPrice}>
                              {dish.price != null ? `₹${Number(dish.price).toFixed(2)}` : "--"}
                            </Text>
                          </View>
                        </View>
                      ))}

                  {isDishesExpanded && !loading && hasMoreDishes && (
                    <View style={styles.loadMoreRow}>
                      <TouchableOpacity
                        onPress={handleLoadMoreDishes}
                        style={styles.loadMoreButton}
                        accessibilityRole="button"
                        accessibilityLabel="Load more dishes"
                      >
                        <Text style={styles.loadMoreText}>Load more</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                </>
              )}

              {/* Restaurants header (visible even when dishes present) */}
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionHeaderLeft}>
                  <Text style={styles.sectionTitle}>Restaurants</Text>
                  {!loading && restaurants.length > 0 && (
                    <Text style={styles.sectionSubtitle}>{restaurants.length} found</Text>
                  )}
                </View>
                <View style={styles.sectionHeaderRight}>
                  {restaurants.length > 0 && (
                    <TouchableOpacity
                      onPress={() => setIsRestaurantsExpanded((prev) => !prev)}
                      style={styles.collapseToggleButton}
                      accessibilityRole="button"
                      accessibilityLabel={
                        isRestaurantsExpanded
                          ? "Collapse restaurants section"
                          : "Expand restaurants section"
                      }
                    >
                      <Ionicons
                        name={
                          isRestaurantsExpanded ? "chevron-up" : "chevron-down"
                        }
                        size={18}
                        color={COLORS.TEXT_SECONDARY}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {noRestaurantData && !loading && !noResults && (
                <View style={styles.sectionEmptyCard}>
                  <Ionicons
                    name="business-outline"
                    size={32}
                    color={COLORS.TEXT_SECONDARY}
                    style={styles.sectionEmptyIcon}
                  />
                  <Text style={styles.sectionEmptyTitle}>
                    No restaurants found
                  </Text>
                  <Text style={styles.sectionEmptySubtitle}>
                    Refine your search or try another cuisine.
                  </Text>
                </View>
              )}

              {isRestaurantsExpanded && (
                <View style={styles.restaurantGrid}>
                  {loading
                    ? [0, 1, 2].map((i) => (
                        <RestaurantSkeletonCard
                          key={`rest-${i}`}
                        />
                      ))
                    : displayedRestaurants.map((r: any) => (
                        <View
                          key={r.id}
                          style={styles.restaurantCard}
                        >
                          <View
                            style={
                              styles.restaurantImageWrapper
                            }
                          >
                            <ShimmerPlaceholder
                              style={
                                styles.restaurantImageSkeleton
                              }
                            />
                            <Animated.View
                              style={[
                                styles.restaurantImageFadeLayer,
                                {
                                  opacity:
                                    restaurantImageOpacity
                                      .current[r.id],
                                },
                              ]}
                            >
                              <FastImage
                                source={{ uri: r.image_url }}
                                style={styles.restaurantImage}
                                onLoadEnd={() =>
                                  handleRestaurantImageLoadEnd(
                                    r.id
                                  )
                                }
                                resizeMode={
                                  FastImage.resizeMode.cover
                                }
                              />
                            </Animated.View>
                          </View>

                          <Text
                            style={styles.restaurantName}
                            numberOfLines={1}
                          >
                            {r.name}
                          </Text>

                          <View style={styles.ratingRow}>
                            {Array.from({ length: 5 }).map(
                              (_, idx) => (
                                <Ionicons
                                  key={idx}
                                  name={
                                    idx + 1 <=
                                    Math.round(
                                      r.rating ?? 0
                                    )
                                      ? "star"
                                      : "star-outline"
                                  }
                                  size={14}
                                  color={COLORS.ACCENT}
                                  style={styles.ratingStar}
                                />
                              )
                            )}
                          </View>

                          <Text
                            style={styles.restaurantCuisines}
                            numberOfLines={2}
                          >
                            {r.cuisines}
                          </Text>
                          <Text style={styles.restaurantTime}>
                            {r.time}
                          </Text>
                        </View>
                      ))}
                </View>
              )}
            </>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

export default SearchResultsScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.BG,
  },
  stickyContainer: {
    flex: 1,
  },
  stickyHeader: {
    backgroundColor: COLORS.BG,
    paddingHorizontal: SPACING * 2,
    paddingTop: SPACING,
    paddingBottom: SPACING,
    borderBottomWidth: 1,
    borderColor: COLORS.BORDER,
    zIndex: 10,
  },
  container: {
    paddingHorizontal: SPACING * 2,
    paddingBottom: SPACING * 3,
  },
  searchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING,
  },
  homeButton: {
    width: 46,
    height: 46,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.SURFACE,
    marginRight: SPACING,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
    elevation: 3,
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.SURFACE,
    borderRadius: 999,
    paddingHorizontal: SPACING * 2,
    height: 46,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    marginLeft: SPACING,
    fontSize: 15,
    color: COLORS.TEXT_PRIMARY,
  },
  micButton: {
    marginLeft: SPACING,
    backgroundColor: COLORS.ACCENT,
    borderRadius: 999,
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.ACCENT,
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 4,
  },
  tagsRow: {
    paddingVertical: SPACING / 2,
  },
  tagChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#F3F4F6",
    marginRight: SPACING,
  },
  tagChipSelected: {
    backgroundColor: "#FEF9C3",
    borderWidth: 1,
    borderColor: COLORS.ACCENT,
  },
  tagText: {
    fontSize: 13,
    color: COLORS.TEXT_SECONDARY,
  },
  tagTextSelected: {
    color: COLORS.TEXT_PRIMARY,
    fontWeight: "600",
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: SPACING * 2.25,
    marginBottom: SPACING * 1.25,
  },
  sectionHeaderLeft: {
    flexDirection: "column",
  },
  sectionHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.TEXT_PRIMARY,
  },
  sectionSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: COLORS.TEXT_SECONDARY,
  },
  loadMoreButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    backgroundColor: "#F9FAFB",
    marginRight: SPACING / 2,
  },
  loadMoreText: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.TEXT_SECONDARY,
  },
  loadMoreRow: {
    alignItems: 'center',
    marginVertical: SPACING,
  },
  collapseToggleButton: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EEF2FF",
  },
  seeAll: {
    fontSize: 13,
    color: COLORS.TEXT_SECONDARY,
    fontWeight: "500",
  },
  seeAllDisabled: {
    opacity: 0.5,
  },
  dishCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.SURFACE,
    borderRadius: RADIUS + 2,
    padding: SPACING * 1.25,
    marginBottom: SPACING * 1.5,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 7,
    elevation: 2,
  },
  shimmerBase: {
    overflow: "hidden",
    backgroundColor: "#E5E7EB",
  },
  shimmerOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  dishImageWrapper: {
    width: 72,
    height: 72,
    borderRadius: 16,
    overflow: "hidden",
    marginRight: SPACING * 1.25,
    position: "relative",
  },
  dishImageSkeleton: {
    flex: 1,
  },
  dishImageFadeLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  dishImage: {
    width: "100%",
    height: "100%",
    borderRadius: 16,
  },
  dishInfo: {
    flex: 1,
  },
  dishName: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.TEXT_PRIMARY,
  },
  dishRestaurant: {
    fontSize: 12,
    color: COLORS.TEXT_SECONDARY,
    marginTop: 2,
  },
  dishPrice: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.ACCENT,
  },
  dishSkeletonTextContainer: {
    flex: 1,
    marginRight: SPACING,
  },
  dishSkeletonLinePrimary: {
    height: 14,
    borderRadius: 8,
    marginBottom: 6,
  },
  dishSkeletonLineSecondary: {
    height: 10,
    borderRadius: 8,
    marginBottom: 6,
    width: "70%",
  },
  dishSkeletonLineTertiary: {
    height: 10,
    borderRadius: 8,
    width: "50%",
  },
  dishSkeletonButton: {
    width: 50,
    height: 22,
    borderRadius: 999,
  },
  restaurantGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: SPACING / 2,
  },
  restaurantCard: {
    width: "48%",
    backgroundColor: COLORS.SURFACE,
    borderRadius: RADIUS,
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginTop: 10,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 2,
  },
  restaurantImageWrapper: {
    width: "100%",
    height: 90,
    borderRadius: 14,
    overflow: "hidden",
    marginBottom: SPACING,
    position: "relative",
  },
  restaurantImageSkeleton: {
    flex: 1,
  },
  restaurantImageFadeLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  restaurantImage: {
    width: "100%",
    height: "100%",
  },
  restaurantSkeletonLinePrimary: {
    height: 14,
    borderRadius: 8,
    marginBottom: 6,
    width: "65%",
  },
  restaurantSkeletonLineSecondary: {
    height: 10,
    borderRadius: 8,
    marginBottom: 6,
    width: "90%",
  },
  restaurantSkeletonLineTertiary: {
    height: 10,
    borderRadius: 8,
    width: "40%",
  },
  restaurantName: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.TEXT_PRIMARY,
  },
  ratingRow: {
    flexDirection: "row",
    marginTop: 4,
  },
  ratingStar: {
    marginRight: 1,
  },
  restaurantCuisines: {
    fontSize: 11,
    color: COLORS.TEXT_SECONDARY,
    marginTop: 4,
  },
  restaurantTime: {
    fontSize: 11,
    color: COLORS.TEXT_SECONDARY,
    marginTop: 2,
  },
  globalEmptyState: {
    marginTop: SPACING * 4,
    marginBottom: SPACING * 3,
    paddingVertical: SPACING * 4,
    paddingHorizontal: SPACING * 3,
    borderRadius: RADIUS * 1.25,
    backgroundColor: COLORS.SURFACE,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 3,
  },
  globalEmptyIcon: {
    marginBottom: SPACING * 1.5,
  },
  globalEmptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.TEXT_PRIMARY,
    marginBottom: SPACING / 2,
  },
  globalEmptySubtitle: {
    fontSize: 13,
    color: COLORS.TEXT_SECONDARY,
    textAlign: "center",
    lineHeight: 18,
  },
  sectionEmptyCard: {
    marginTop: SPACING / 2,
    marginBottom: SPACING * 2,
    paddingVertical: SPACING * 2,
    paddingHorizontal: SPACING * 2,
    borderRadius: RADIUS,
    backgroundColor: "#F9FAFB",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.BORDER,
  },
  sectionEmptyIcon: {
    marginBottom: SPACING,
  },
  sectionEmptyTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.TEXT_PRIMARY,
    marginBottom: SPACING / 2,
  },
  sectionEmptySubtitle: {
    fontSize: 12,
    color: COLORS.TEXT_SECONDARY,
    textAlign: "center",
  },

  /* initial empty state */
  initialEmptyState: {
    alignItems: 'center',
    paddingVertical: 18,
  },
  initialTitle: {
    color: COLORS.TEXT_PRIMARY,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 12,
  },
  initialSubtitle: {
    color: COLORS.TEXT_SECONDARY,
    fontSize: 13,
    marginTop: 6,
  },
  initialTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
    justifyContent: 'center',
  },
  initialTag: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginHorizontal: 4,
    marginVertical: 4,
  },
  initialTagText: {
    color: COLORS.TEXT_PRIMARY,
    fontSize: 13,
    fontWeight: '600',
  },
  initialPopularRow: {
    flexDirection: 'row',
    marginTop: 14,
    justifyContent: 'center',
  },
  initialPopularItem: {
    width: 90,
    alignItems: 'center',
    marginHorizontal: 8,
  },
  initialPopularImage: {
    width: 80,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  initialPopularName: {
    marginTop: 8,
    color: COLORS.TEXT_PRIMARY,
    fontSize: 12,
  },
});

import LinearGradient from 'react-native-linear-gradient';

import React from "react";
import { View, Text, Image, StyleSheet } from "react-native";

export const RestaurantCard = () => {
  const tags = ["Arabian", "Arabian", "Arabian"];
  return (
    <View style={styles.restaurantCard}>
      <View style={styles.restaurantImageContainer}>
        <Image
          source={{
            uri: "https://images.pexels.com/photos/262978/pexels-photo-262978.jpeg",
          }}
          style={styles.restaurantImage}
          resizeMode="cover" // Ensures the image covers the area nicely
        />
        <Text style={styles.timingText}>13654</Text>
      </View>

      <View style={styles.restaurantDetails}>
        <View style={styles.restaurantTextBlock}>
          <View style={styles.restaurantTitleBlock}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View style={styles.rating}>
                <Text style={styles.ratingText}>4.2</Text>
              </View>
              <Text style={styles.restaurantName}> Kaifan Kuzhimandhi</Text>
            </View>

            <Text style={styles.restaurantLocation}>
              Mangattukavala, Thodupuzha
            </Text>
            <Text style={styles.recommended}>Recommended</Text>
          </View>
          {/* <View style={styles.restaurantStatusBlock}>
            <Text style={styles.badgeNew}>New</Text>
            <Text style={styles.rating}>⭐ 4.2</Text>
            <Text style={styles.reviewCount}>36 reviews</Text>
          </View> */}
        </View>
        <View style={styles.restaurantMetaBlock}>
          <View style={styles.tagsContainer}>
            {tags.map((tag, index) => (
              <LinearGradient
                colors={["#d9dcf7", "#d9dcf7"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.tagContainer} // 93deg approximates to horizontal right
              >
                <Text style={styles.tag}>{tag}</Text>
              </LinearGradient>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
};

export const RestaurantsSection = () => {
  return (
    <View style={styles.sectionWrapper}>
      <View style={styles.restaurantHeader}>
        <Text style={styles.sectionTitle}> Restaurants near you</Text>
        <Text style={styles.vegModeText}>Veg Mode</Text>
      </View>
      {[1, 2].map((_, index) => (
        <RestaurantCard key={index} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  restaurantCard: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#fff",
    display: "flex",
    padding: 10,
    flexDirection: "row",
    borderColor: "#e5e5e529",
    borderWidth: 1,
    elevation: 3,
  },
  restaurantImageContainer: {
    width: 120,
    height: 130,
    marginRight: 10,
  },

  restaurantImage: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
  },
  restaurantDetails: {
    display: "flex",
    justifyContent: "space-between",
    marginLeft: 10,
  },
  timingText: {
    position: "absolute",
    bottom: 10,
    color: "red",
  },
  recommended: {
    backgroundColor: "#def8d6",
    padding: 2,
    paddingHorizontal: 9,
    width: 90,
    fontSize: 12,
    marginVertical: 8,
    borderRadius: 15,
    borderColor: "#bfdbb68d",
    borderWidth: 1,
  },
  tagsContainer: {
    display: "flex",
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 8,
    gap: 8,
  },
  restaurantTextBlock: {},
  restaurantTitleBlock: {},
  restaurantStatusBlock: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  restaurantName: {
    fontSize: 18,
    fontWeight: "600",
  },
  restaurantLocation: {
    fontSize: 14,
  },
  badgeNew: {
    backgroundColor: "#ff7f7f",
    padding: 4,
    borderRadius: 4,
    marginRight: 8,
  },

  rating: {
    backgroundColor: "#2c724b",
    color: "#fff",
    padding: 4,
    borderRadius: 4,
  },
  ratingText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  reviewCount: {},
  restaurantMetaBlock: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
  },
  timeText: {
    marginRight: 8,
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  tagContainer: {
    borderRadius: 8,
    padding: 4,
    paddingHorizontal: 8,
    fontSize: 12,
  },
  tag: {
    fontSize: 12,
  },
  sectionWrapper: {
    marginBottom: 24,
    padding: 16,
    marginTop: 18,
  },
  restaurantHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  vegModeText: {
    color: "#666",
    fontSize: 14,
  },
});

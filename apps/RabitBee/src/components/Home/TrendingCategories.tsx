import React from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";

const TrendingCategory = () => {
  return (
    <View style={styles.categoryContainer}>
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: "https://picsum.photos/200/300" }}
          style={styles.image}
        />
      </View>
      <Text style={styles.title}>Dummy Title</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionWrapper: {
    marginTop: 100,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 30,
  },
  scrollContainer: {
    paddingHorizontal: 4,
  },
  delicacyRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    gap: 12,
  },
  delicacyItem: {
    alignItems: "center",
    marginHorizontal: 10,
  },
  categoryContainer: {
    alignItems: "center",
  },
  imageContainer: {
    width: 60,
    height: 60,
    borderRadius: 9999,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    marginBottom: 6,
  },
  image: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  title: {
    fontSize: 14,
    color: "#333",
  },
});

const TrendingCategories = () => {
  return (
    <View style={styles.sectionWrapper}>
      <Text style={styles.sectionTitle}>Explore delicacies</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.delicacyRow}
      >
        {Array(8)
          .fill(0)
          .map((_, index) => (
            <View key={index} style={styles.delicacyItem}>
              <TrendingCategory />
            </View>
          ))}
      </ScrollView>
    </View>
  );
};

export default TrendingCategories;

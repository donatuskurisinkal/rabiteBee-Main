import React, { useRef, useEffect, useState } from "react";
import {
  View,
  Text,
  Animated,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import LinearGradient from 'react-native-linear-gradient';


const banners = [
  { title: "MALABAR VILLAGE", subtitle: "FLAT 50% OFF ON SELECT ITEMS" },
  { title: "SPICE GARDEN", subtitle: "BUY 1 GET 1 FREE" },
];

const autoSlideInterval = 4000;

export default function OffersSlider() {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [bannerIndex, setBannerIndex] = useState(0);

  useEffect(() => {
    const fadeIn = () => {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    };

    const fadeOut = () => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start(() => {
        setBannerIndex((prevIndex) => (prevIndex + 1) % banners.length);
        fadeIn();
      });
    };

    const interval = setInterval(fadeOut, autoSlideInterval);
    fadeIn(); // Start with fade-in

    return () => clearInterval(interval);
  }, [fadeAnim]);

  const currentBanner = banners[bannerIndex] || {};

  return (
    <View style={styles.sliderWrapper}>
      <View style={styles.bannerContainer}>
        <Animated.View style={[styles.banner, { opacity: fadeAnim }]}>
          <LinearGradient colors={["#0a1f33", "#0a1f33"]} style={styles.banner}>
            <Text style={styles.bannerTitle}>{currentBanner.title || ""}</Text>
            <Text style={styles.bannerSubtitle}>
              {currentBanner.subtitle || ""}
            </Text>
          </LinearGradient>
        </Animated.View>
      </View>
      <View style={styles.dotsContainer}>
        {banners.map((_, index) => (
          <TouchableOpacity
            key={index}
            onPress={() => setBannerIndex(index)}
            style={[styles.dot, index === bannerIndex && styles.activeDot]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sliderWrapper: {
    overflow: "hidden",
    width: "100%",
    position: "absolute",
    bottom: -100,
    padding: 16,
    borderRadius: 8,
  },
  bannerContainer: {
    backgroundColor: "#0a1f33",
    padding: 15,
    width: "100%",
    borderRadius: 8,
    elevation: 5,
  },
  banner: {
    padding: 20,
    width: "100%",
  },
  bannerTitle: {
    fontSize: 18,
    color: "#fff",
    fontWeight: "bold",
  },
  bannerSubtitle: {
    fontSize: 14,
    color: "#fff",
  },
  dotsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 10,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#888",
    marginHorizontal: 5,
  },
  activeDot: {
    backgroundColor: "#e05454",
  },
});

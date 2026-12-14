import React from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import { BlurView } from '@react-native-community/blur';

import LottieView from "lottie-react-native";

const { width, height } = Dimensions.get('window');

interface OverlayLoaderProps {
  visible: boolean;
}

const OverlayLoader: React.FC<OverlayLoaderProps> = ({ visible }) => {
  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      <BlurView
  blurType="light"        // light | dark | xlight | extraDark | prominent
  blurAmount={20}         // 0–100 (controls strength)
  style={StyleSheet.absoluteFill}
/>

      <LottieView
        source={require('../../assets/lottie/bee_flying.json')}
        autoPlay
        loop
        style={styles.lottie}
      />
    </View>
  );
};

export default OverlayLoader;

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width,
    height,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  lottie: {
    width: 150,
    height: 150,
  },
});

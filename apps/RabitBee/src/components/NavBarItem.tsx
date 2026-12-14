import { FeatherIcon } from "lucide-react-native";
import React, { useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  GestureResponderEvent,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
} from "react-native-reanimated";
import Feather from "react-native-vector-icons/Feather";


interface NavBarItemProps {
  label?: string;
  iconName: keyof typeof FeatherIcon;
  isSelected: boolean;
  onPress: (event: GestureResponderEvent) => void;
}

const NavBarItem: React.FC<NavBarItemProps> = ({
  label,
  iconName,
  isSelected,
  onPress,
}) => {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (isSelected) {
      scale.value = withRepeat(withTiming(1.2, { duration: 1000 }), -1, true);
    } else {
      scale.value = withTiming(1);
    }
  }, [isSelected]);

  const animatedGlowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    backgroundColor: isSelected ? "rgba(244, 197, 66, 0.2)" : "transparent",
  }));

  return (
    <TouchableOpacity onPress={onPress} style={styles.container}>
      <Animated.View style={[styles.glowCircle, animatedGlowStyle]}>
        <Feather
          name={iconName}
          size={24}
          color={isSelected ? "#F4C542" : "#fff"}
        />
        {isSelected && <View style={styles.badgeDot} />}
      </Animated.View>
      {label ? (
        <Text style={[styles.label, isSelected && styles.activeLabel]}>
          {label}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
};

export default NavBarItem;

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  glowCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
  },
  badgeDot: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#F4C542",
  },
  label: {
    color: "#fff",
    marginTop: 4,
    fontSize: 12,
  },
  activeLabel: {
    color: "#F4C542",
    fontWeight: "600",
  },
});

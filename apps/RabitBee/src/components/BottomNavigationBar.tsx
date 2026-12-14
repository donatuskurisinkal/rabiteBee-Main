import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import NavBarItem from "./NavBarItem";

const iconMap: Record<string, string> = {
  HomeTab: "home",
  OffersTab: "tag",
  OrdersTab: "clipboard",
  CartTab: "shopping-bag",
  AccountTab: "user", // better than "bell" for profile
};

const BottomNavigation: React.FC<BottomTabBarProps> = ({
  state,
  descriptors,
  navigation,
}) => {
  return (
    <View style={styles.bottomNav}>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const { options } = descriptors[route.key];

        const label =
          options.tabBarLabel ?? options.title ?? route.name.replace("Tab", "");

        const onPress = () => {
          if (!isFocused) {
            navigation.navigate(route.name);
          }
        };

        return (
          <Pressable key={route.key} onPress={onPress} style={{ flex: 1 }}>
            <NavBarItem
            //@ts-ignore
              iconName={iconMap[route.name] || "circle"} // ✅ dynamic icons
              label={label as string}
              isSelected={isFocused}
              onPress={onPress}
            />
          </Pressable>
        );
      })}
    </View>
  );
};

export default BottomNavigation;

const styles = StyleSheet.create({
  bottomNav: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 10,
    backgroundColor: "#0E1A33",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
});

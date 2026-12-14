// import React, { useEffect, useState } from "react";
// import {
//   View,
//   Text,
//   TextInput,
//   ScrollView,
//   Image,
//   StyleSheet,
//   SafeAreaView,
//   TouchableOpacity,
// } from "react-native";
// import Animated, {
//   FadeInUp,
//   useSharedValue,
//   useAnimatedStyle,
//   withTiming,
//   withRepeat,
// } from "react-native-reanimated";
// import { CompositeNavigationProp, useNavigation } from "@react-navigation/native";
// import ServiceCard from "../../components/ServiceCard";
// import { RootTabsParamList } from "../../types/RootStack";
// import { NativeStackNavigationProp } from "@react-navigation/native-stack";
// import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";

// const NAVY = "#1F365E";
// const LIGHT_BG = "#F4F7FB";
// const NOTIF_DOT = "#FF3B30";

// const services = [
//   { id: "all", label: "All", icon: "apps" },
//   { id: "hair", label: "Hair Cut", icon: "content-cut" },
//   { id: "style", label: "Styling", icon: "account" },
//   { id: "color", label: "Coloring", icon: "brush" },
// ];

// const items: any = {
//   hair: [
//     {
//       name: "Chandelier Layers",
//       duration: "15–20 min",
//       price: "$30",
//       rating: 4,
//       gender: "women",
//       tags: ["NEW"],
//       image: require("../../assets/female.png"),
//     },
//     {
//       name: "Strong Bob",
//       duration: "20–25 min",
//       price: "$40",
//       rating: 5,
//       gender: "men",
//       tags: ["POPULAR", "OFFER"],
//       image: require("../../assets/male.png"),
//     },
//   ],
//   style: [
//     {
//       name: "Classic Updo",
//       duration: "20 min",
//       price: "$35",
//       rating: 4,
//       gender: "women",
//       tags: ["RECOMMENDED"],
//       image: require("../../assets/female.png"),
//     },
//     {
//       name: "Messy Braid",
//       duration: "15 min",
//       price: "$28",
//       rating: 5,
//       gender: "women",
//       tags: ["NEW"],
//       image: require("../../assets/female.png"),
//     },
//   ],
//   color: [
//     {
//       name: "Balayage",
//       duration: "45 min",
//       price: "$70",
//       rating: 5,
//       gender: "women",
//       tags: ["OFFER"],
//       image: require("../../assets/female.png"),
//     },
//     {
//       name: "Root Touch-up",
//       duration: "30 min",
//       price: "$40",
//       rating: 4,
//       gender: "men",
//       tags: ["POPULAR"],
//       image: require("../../assets/male.png"),
//     },
//   ],
// };
// items.all = [...items.hair, ...items.style, ...items.color];

// export default function SaloonServicesScreen() {
//   const [activeCategory, setActiveCategory] = useState("all");
//   const [genderFilter, setGenderFilter] = useState("all");
//   const [selectedItems, setSelectedItems] = useState<any[]>([]);

//     type NavigationProp = CompositeNavigationProp<
//     BottomTabNavigationProp<RootTabsParamList>,
//     NativeStackNavigationProp<any>
//   >;
  
//   const navigation = useNavigation<NavigationProp>();

// const toggleSelection = (item: any) => {
//   setSelectedItems((prev) => {
//     const exists = prev.find((i) => i.name === item.name);
//     return exists ? prev.filter((i) => i.name !== item.name) : [...prev, item];
//   });
// };

//   const filteredItems = (list: any[]) =>
//     list.filter((item) =>
//       genderFilter === "all" ? true : item.gender === genderFilter
//     );
//   const selectedCategory =
//     activeCategory === "all"
//       ? services.filter((s) => s.id !== "all")
//       : services.find((s) => s.id === activeCategory)
//       ? [services.find((s) => s.id === activeCategory)!]
//       : [];


//       const totalPrice = selectedItems.reduce((sum, item) => {
//         const price = parseFloat(item.price.replace("$", ""));
//         return sum + (isNaN(price) ? 0 : price);
//       }, 0);

//       const handleProceedPress = (cat: any) => {
       
//           navigation.navigate("HomeTab", {
//             screen: "Saloon", // This must match the screen name in OrdersStack
//           });
      
//       };
      

      

//   return (
//     <SafeAreaView style={{ flex: 1, backgroundColor: LIGHT_BG }}>
//       <ScrollView contentContainerStyle={{ padding: 16 }}>
//         <View style={styles.header}>
//           <TouchableOpacity
//             onPress={() => navigation.goBack()}
//             style={{ marginRight: 8 }}
//           >
//             <MaterialCommunityIcons name="arrow-left" size={24} color={NAVY} />
//           </TouchableOpacity>
//           <Text style={styles.title}>Services</Text>
//           <View style={styles.avatarWrapper}>
//             <View style={styles.notifDot} />
//             <Image
//               source={require("../../assets/male.png")}
//               style={styles.avatar}
//             />
//           </View>
//         </View>

//         <TextInput
//           placeholder="Search"
//           placeholderTextColor="#999"
//           style={styles.searchBar}
//         />

//         <View style={{ flexDirection: "row", gap: 12, marginVertical: 10 }}>
//           {["all", "men", "women"].map((g) => (
//             <TouchableOpacity
//               key={g}
//               onPress={() => setGenderFilter(g)}
//               style={{
//                 backgroundColor: genderFilter === g ? NAVY : "#fff",
//                 paddingVertical: 8,
//                 paddingHorizontal: 16,
//                 borderRadius: 20,
//                 borderWidth: 1,
//                 borderColor: NAVY,
//               }}
//             >
//               <Text
//                 style={{
//                   color: genderFilter === g ? "#fff" : NAVY,
//                   fontWeight: "600",
//                 }}
//               >
//                 {g.charAt(0).toUpperCase() + g.slice(1)}
//               </Text>
//             </TouchableOpacity>
//           ))}
//         </View>

//         <ScrollView
//           horizontal
//           showsHorizontalScrollIndicator={false}
//           contentContainerStyle={styles.categoryRow}
//         >
//           {services.map((s) => {
//             const isActive = activeCategory === s.id;
//             return (
//               <TouchableOpacity
//                 key={s.id}
//                 style={[
//                   styles.categoryIcon,
//                   isActive && {
//                     backgroundColor: NAVY,
//                   },
//                 ]}
//                 onPress={() => setActiveCategory(s.id)}
//               >
//                 <MaterialCommunityIcons
//                   //@ts-ignore
//                   name={s.icon}
//                   size={20}
//                   color={isActive ? "#fff" : NAVY}
//                 />
//                 <Text
//                   style={[styles.categoryLabel, isActive && { color: "#fff" }]}
//                 >
//                   {s.label}
//                 </Text>
//               </TouchableOpacity>
//             );
//           })}
//         </ScrollView>

//         {selectedCategory.map((section) => (
//           <View key={section?.id} style={{ marginTop: 12 }}>
//             <Text style={styles.sectionTitle}>{section?.label}</Text>
//             {filteredItems(items[section.id] || []).map(
//               (item: any, i: number) => (
//                 <ServiceCard
//   key={item.name}
//   item={item}
//   index={i}
//   selected={!!selectedItems.find((i) => i.name === item.name)}
//   onToggleSelect={() => toggleSelection(item)}
// />
//               )
//             )}
//           </View>
//         ))}
//       </ScrollView>
//       {selectedItems.length > 0 && (
//   <View style={styles.proceedBar}>
//     <TouchableOpacity
//       onPress={handleProceedPress}

//       style={styles.proceedButton}
//     >
//       <Text style={styles.proceedText}>
//         Proceed ({selectedItems.length} selected) • ${totalPrice}
//       </Text>
//     </TouchableOpacity>
//   </View>
// )}

//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   header: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//   },
//   avatarWrapper: {
//     position: "relative",
//   },
//   notifDot: {
//     position: "absolute",
//     top: -2,
//     right: -2,
//     backgroundColor: NOTIF_DOT,
//     borderRadius: 10,
//     height: 10,
//     width: 10,
//     zIndex: 1,
//   },
//   avatar: {
//     height: 36,
//     width: 36,
//     borderRadius: 18,
//     backgroundColor: "#ccc",
//   },
//   title: {
//     fontSize: 20,
//     fontWeight: "bold",
//     color: NAVY,
//   },
//   searchBar: {
//     backgroundColor: "#fff",
//     padding: 10,
//     borderRadius: 12,
//     marginTop: 14,
//     marginBottom: 10,
//     shadowColor: "#000",
//     shadowOpacity: 0.05,
//     shadowRadius: 10,
//   },
//   categoryRow: {
//     flexDirection: "row",
//     gap: 12,
//     marginVertical: 12,
//   },
//   categoryIcon: {
//     backgroundColor: "#fff",
//     paddingVertical: 10,
//     paddingHorizontal: 12,
//     borderRadius: 10,
//     alignItems: "center",
//     width: 80,
//     elevation: 2,
//   },
//   categoryLabel: {
//     fontSize: 12,
//     color: NAVY,
//     marginTop: 4,
//     textAlign: "center",
//   },
//   sectionTitle: {
//     fontSize: 16,
//     fontWeight: "bold",
//     color: NAVY,
//     marginBottom: 8,
//     marginTop: 10,
//   },
//   cardWrapper: {
//     marginBottom: 20,
//     position: "relative",
//     backgroundColor: "#fff",
//     borderRadius: 16,
//     padding: 14,
//     paddingRight: 80,
//     shadowColor: "#000",
//     shadowOpacity: 0.06,
//     shadowRadius: 6,
//     elevation: 3,
//   },
//   cardContent: {
//     flexDirection: "column",
//   },
//   cardTitle: {
//     fontSize: 14,
//     fontWeight: "600",
//     color: NAVY,
//   },
//   cardSubtitle: {
//     fontSize: 11,
//     color: "#666",
//     marginTop: 2,
//   },
//   ratingRow: {
//     flexDirection: "row",
//     marginTop: 4,
//     gap: 2,
//   },
//   cardPrice: {
//     fontSize: 15,
//     fontWeight: "bold",
//     color: NAVY,
//     marginTop: 4,
//   },
//   cardAvatar: {
//     position: "absolute",
//     right: 12,
//     top: -14,
//     height: 60,
//     width: 60,
//     resizeMode: "contain",
//     zIndex: 10,
//   },
//   proceedBar: {
//     position: "absolute",
//     bottom: 16,
//     left: 16,
//     right: 16,
//     backgroundColor: "#fff",
//     borderRadius: 12,
//     shadowColor: "#000",
//     shadowOpacity: 0.1,
//     shadowRadius: 6,
//     elevation: 4,
//   },
//   proceedButton: {
//     paddingVertical: 14,
//     borderRadius: 12,
//     backgroundColor: "#1F365E",
//     alignItems: "center",
//   },
//   proceedText: {
//     color: "#fff",
//     fontWeight: "bold",
//     fontSize: 16,
//   },
  
// });

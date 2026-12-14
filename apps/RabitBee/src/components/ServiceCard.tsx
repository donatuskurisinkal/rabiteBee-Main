// import React, { useEffect } from "react";
// import {
//   View,
//   Text,
//   Image,
//   StyleSheet,
//   TouchableOpacity,
// } from "react-native";
// import Animated, {
//   useSharedValue,
//   useAnimatedStyle,
//   withTiming,
//   withRepeat,
//   FadeInUp,
// } from "react-native-reanimated";


// const NAVY = "#1F365E";
// const SELECTED_BG = "#FF3B30";

// interface Props {
//   item: any;
//   index: number;
//   selected: boolean;
//   onToggleSelect: () => void;
// }

// export default function ServiceCard({
//   item,
//   index,
//   selected,
//   onToggleSelect,
// }: Props) {
//   const animatedBorder = useSharedValue(0);

//   const animatedStyle = useAnimatedStyle(() => ({
//     borderColor: item.tags?.includes("OFFER")
//       ? `rgba(255, 179, 71, ${0.4 + 0.6 * animatedBorder.value})`
//       : item.tags?.includes("NEW")
//       ? `rgba(163, 228, 215, ${0.4 + 0.6 * animatedBorder.value})`
//       : "transparent",
//     borderWidth:
//       item.tags?.includes("OFFER") || item.tags?.includes("NEW") ? 2 : 0,
//   }));

//   useEffect(() => {
//     if (item.tags?.includes("OFFER") || item.tags?.includes("NEW")) {
//       animatedBorder.value = withRepeat(withTiming(1, { duration: 1000 }), -1, true);
//     }
//   }, []);

//   return (
//     <TouchableOpacity
//     activeOpacity={0.9}
//     onPress={onToggleSelect}
//     style={{ borderRadius: 16, overflow: "visible" }} // ← this allows avatar to float
//   >
  
//       <Animated.View
//         entering={FadeInUp.delay(index * 80)}
//         style={[
//           styles.cardContainer,
//           animatedStyle,
//           selected && { backgroundColor: SELECTED_BG },
//         ]}
//       >
//         {/* ✅ Checkbox bottom-right */}
//         <View style={styles.checkboxWrapper}>
//           <MaterialCommunityIcons
//             name={selected ? "checkbox-marked-circle" : "checkbox-blank-circle-outline"}
//             size={22}
//             color={selected ? "#fff" : "#ccc"}
//           />
//         </View>

//         <View>
//           <Text style={[styles.title, selected && styles.selectedText]}>{item.name}</Text>
//           <Text style={[styles.duration, selected && styles.selectedText]}>{item.duration}</Text>
//           <View style={styles.ratingRow}>
//             {Array(item.rating)
//               .fill(0)
//               .map((_, j) => (
//                 <MaterialCommunityIcons
//                   key={j}
//                   name="star"
//                   size={14}
//                   color={selected ? "#fff" : "#FFD700"}
//                 />
//               ))}
//           </View>
//           <Text style={[styles.price, selected && styles.selectedText]}>{item.price}</Text>

//           <View style={styles.tagRow}>
//             {item.tags?.map((tag: string, k: number) => (
//               <Animated.View
//                 key={k}
//                 entering={FadeInUp.delay(index * 100 + k * 50)}
//                 style={[
//                   styles.tag,
//                   {
//                     backgroundColor:
//                       tag === "OFFER"
//                         ? "#FFB347"
//                         : tag === "NEW"
//                         ? "#A3E4D7"
//                         : tag === "POPULAR"
//                         ? "#F9C74F"
//                         : "#D3A4F9",
//                   },
//                 ]}
//               >
//                 <Text style={[styles.tagText, selected && styles.selectedText]}>
//                   {tag === "OFFER"
//                     ? "🏱"
//                     : tag === "NEW"
//                     ? "🆕"
//                     : tag === "POPULAR"
//                     ? "🔥"
//                     : "⭐"}{" "}
//                   {tag}
//                 </Text>
//               </Animated.View>
//             ))}
//           </View>
//         </View>
//         <Image source={item.image} style={styles.image} />
//       </Animated.View>
//     </TouchableOpacity>
//   );
// }

// const styles = StyleSheet.create({
//     cardContainer: {
//         marginBottom: 20,
//         backgroundColor: "#fff",
//         borderRadius: 16,
//         padding: 14,
//         paddingRight: 80,
//         position: "relative",
//         overflow: "visible", // ← this is crucial
//       },
      
//   checkboxWrapper: {
//     position: "absolute",
//     bottom: 10,
//     right: 10,
//     zIndex: 2,
//     backgroundColor: "transparent",
//     borderRadius: 12,
//   },
//   title: {
//     fontSize: 14,
//     fontWeight: "600",
//     color: NAVY,
//   },
//   duration: {
//     fontSize: 11,
//     color: "#666",
//     marginTop: 2,
//   },
//   ratingRow: {
//     flexDirection: "row",
//     marginTop: 4,
//   },
//   price: {
//     fontSize: 15,
//     fontWeight: "bold",
//     color: NAVY,
//     marginTop: 4,
//   },
//   tagRow: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     marginTop: 6,
//   },
//   tag: {
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 6,
//     marginRight: 6,
//     marginBottom: 4,
//   },
//   tagText: {
//     fontSize: 10,
//     fontWeight: "600",
//     color: NAVY,
//   },
//   selectedText: {
//     color: "#fff",
//   },
//   image: {
//     position: "absolute",
//     right: 12,
//     top: -14,
//     height: 60,
//     width: 60,
//     resizeMode: "contain",
//     zIndex: 3, // ← ensures it's above red background
//   },
  
// });

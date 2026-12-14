// import React, { useState } from "react";
// import {
//   View,
//   Text,
//   TouchableOpacity,
//   ScrollView,
//   SafeAreaView,
//   StyleSheet,
//   Dimensions,
// } from "react-native";
// import Icon from "react-native-vector-icons/Ionicons";

// const screenWidth = Dimensions.get("window").width;

// type ItemKey = "Shirts" | "Pants" | "Bedsheets" | "Towels";
// type ServiceType = "Wash & Fold" | "Dry Cleaning" | "Ironing" | "Premium";
// type DateOption = "Fastest" | "April 20" | "April 21";
// type TimeSlot =
//   | "10:00 AM - 12:00 PM"
//   | "12:00 PM - 2:00 PM"
//   | "4:00 PM - 6:00 PM";

// const LaundryBookingScreen: React.FC = () => {
//   const [items, setItems] = useState<Record<ItemKey, number>>({
//     Shirts: 1,
//     Pants: 0,
//     Bedsheets: 0,
//     Towels: 0,
//   });

//   const [selectedService, setSelectedService] =
//     useState<ServiceType>("Wash & Fold");
//   const [selectedDate, setSelectedDate] = useState<DateOption>("April 20");
//   const [selectedTime, setSelectedTime] =
//     useState<TimeSlot>("10:00 AM - 12:00 PM");

//   const increment = (key: ItemKey) => {
//     setItems((prev) => ({ ...prev, [key]: prev[key] + 1 }));
//   };

//   const decrement = (key: ItemKey) => {
//     setItems((prev) => ({ ...prev, [key]: Math.max(0, prev[key] - 1) }));
//   };

//   const getPrice = (item: ItemKey): number => {
//     switch (item) {
//       case "Shirts":
//         return 40;
//       case "Pants":
//         return 50;
//       case "Bedsheets":
//         return 100;
//       case "Towels":
//         return 30;
//     }
//   };

//   return (
//     <SafeAreaView style={styles.safe}>
//       <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
//         {/* Location Box */}
//         <View style={styles.sectionCard}>
//           <View style={styles.rowBetween}>
//             <View>
//               <Text style={styles.sectionHeading}>Pickup Address</Text>
//               <Text style={styles.addressText}>123 Main Fold</Text>
//               <Text style={styles.subText}>Wash a Fold</Text>
//             </View>
//             <TouchableOpacity>
//               <Text style={styles.changeBtn}>Change</Text>
//             </TouchableOpacity>
//           </View>
//         </View>

//         {/* Services */}
//         <Text style={styles.sectionLabel}>Select Service</Text>
//         <View style={styles.serviceRow}>
//           {(["Wash & Fold", "Dry Cleaning", "Ironing", "Premium"] as ServiceType[]).map(
//             (service) => (
//               <TouchableOpacity
//                 key={service}
//                 style={[
//                   styles.serviceBtn,
//                   selectedService === service && styles.activeServiceBtn,
//                 ]}
//                 onPress={() => setSelectedService(service)}
//               >
//                 <Text
//                   style={[
//                     styles.serviceText,
//                     selectedService === service && styles.activeServiceText,
//                   ]}
//                 >
//                   {service}
//                 </Text>
//                 <Text style={styles.serviceSub}>
//                   from ₹{getPrice(service as ItemKey)}
//                 </Text>
//               </TouchableOpacity>
//             )
//           )}
//         </View>

//         {/* Items */}
//         <Text style={styles.sectionLabel}>Choose Items</Text>
//         <View style={styles.sectionCard}>
//           {(Object.keys(items) as ItemKey[]).map((item) => (
//             <View key={item} style={styles.itemRow}>
//               <Text style={styles.itemText}>{item}</Text>
//               <Text style={styles.priceText}>
//                 {items[item]} × ₹{getPrice(item)}
//               </Text>
//               <View style={styles.counter}>
//                 <TouchableOpacity onPress={() => decrement(item)}>
//                   <Text style={styles.counterBtn}>−</Text>
//                 </TouchableOpacity>
//                 <Text style={styles.counterValue}>{items[item]}</Text>
//                 <TouchableOpacity onPress={() => increment(item)}>
//                   <Text style={styles.counterBtn}>+</Text>
//                 </TouchableOpacity>
//               </View>
//             </View>
//           ))}
//         </View>

//         {/* Date & Time */}
//        <Text style={styles.sectionLabel}>Pickup & Delivery Slot</Text>

// <View style={styles.sectionCard}>
//   <View style={styles.slotRow}>
//     {(["Fastest", "April 20", "April 21"] as DateOption[]).map((date) => (
//       <TouchableOpacity
//         key={date}
//         style={[
//           styles.slotBtn,
//           selectedDate === date && styles.activeSlotBtn,
//         ]}
//         onPress={() => setSelectedDate(date)}
//       >
//         <Text
//           style={[
//             styles.slotText,
//             selectedDate === date && styles.activeSlotText,
//           ]}
//         >
//           {date}
//         </Text>
//       </TouchableOpacity>
//     ))}
//   </View>

//   {selectedDate !== "Fastest" && (
//     <>
//       <Text style={styles.subSlotLabel}>Select Time Slot</Text>
//       <View style={styles.slotRow}>
//         {([
//           "10:00 AM - 12:00 PM",
//           "12:00 PM - 2:00 PM",
//           "4:00 PM - 6:00 PM",
//         ] as TimeSlot[]).map((slot) => (
//           <TouchableOpacity
//             key={slot}
//             style={[
//               styles.slotBtn,
//               selectedTime === slot && styles.activeSlotBtn,
//             ]}
//             onPress={() => setSelectedTime(slot)}
//           >
//             <Text
//               style={[
//                 styles.slotText,
//                 selectedTime === slot && styles.activeSlotText,
//               ]}
//             >
//               {slot}
//             </Text>
//           </TouchableOpacity>
//         ))}
//       </View>
//     </>
//   )}
// </View>

//       </ScrollView>

//       {/* Book Now Button */}
//       <View style={styles.bookNowWrapper}>
//         <TouchableOpacity style={styles.bookNowBtn}>
//           <Text style={styles.bookNowText}>Book Now</Text>
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// };

// export default LaundryBookingScreen;

// const styles = StyleSheet.create({
//   safe: { flex: 1, backgroundColor: "#F8F9FB" },
//   container: { padding: 16, paddingBottom: 120 },

//   sectionLabel: {
//     marginTop: 24,
//     marginBottom: 8,
//     fontSize: 14,
//     fontWeight: "600",
//     color: "#4B5563",
//   },
//   sectionCard: {
//     backgroundColor: "#fff",
//     borderRadius: 18,
//     padding: 16,
//     shadowColor: "#000",
//     shadowOpacity: 0.06,
//     shadowRadius: 10,
//     elevation: 4,
//     marginBottom: 12,
//   },
//   sectionHeading: {
//     fontSize: 13,
//     color: "#9CA3AF",
//     fontWeight: "600",
//   },
//   addressText: {
//     fontSize: 16,
//     fontWeight: "600",
//     color: "#111827",
//     marginTop: 2,
//   },
//   subText: {
//     color: "#9CA3AF",
//     fontSize: 12,
//   },
//   changeBtn: {
//     color: "#6366F1",
//     fontWeight: "600",
//     fontSize: 13,
//   },
//   rowBetween: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//   },

//   serviceRow: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     gap: 12,
//   },
//   serviceBtn: {
//     backgroundColor: "#fff",
//     borderRadius: 16,
//     paddingVertical: 14,
//     paddingHorizontal: 20,
//     minWidth: (screenWidth - 60) / 2,
//     marginBottom: 12,
//     alignItems: "center",
//     justifyContent: "center",
//     borderWidth: 1,
//     borderColor: "#E5E7EB",
//   },
//   activeServiceBtn: {
//     backgroundColor: "#1E293B",
//     borderColor: "#1E293B",
//   },
//   serviceText: {
//     fontWeight: "600",
//     color: "#1E293B",
//   },
//   serviceSub: {
//     fontSize: 12,
//     color: "#9CA3AF",
//   },
//   activeServiceText: {
//     color: "#fff",
//   },

//   itemRow: {
//     flexDirection: "row",
//     alignItems: "center",
//     marginBottom: 14,
//   },
//   itemText: { flex: 1, fontSize: 15, fontWeight: "500", color: "#111827" },
//   priceText: { fontSize: 13, color: "#9CA3AF", marginRight: 12 },
//   counter: {
//     flexDirection: "row",
//     backgroundColor: "#E5E7EB",
//     borderRadius: 12,
//   },
//   counterBtn: { paddingHorizontal: 12, fontSize: 18, fontWeight: "bold" },
//   counterValue: { paddingHorizontal: 8, alignSelf: "center" },

//   slotRow: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     gap: 10,
//     marginTop: 8,
//   },
//   slotBtn: {
//     backgroundColor: "#F3F4F6",
//     paddingHorizontal: 16,
//     paddingVertical: 10,
//     borderRadius: 20,
//   },
//   activeSlotBtn: {
//     backgroundColor: "#1E293B",
//   },
//   slotText: {
//     color: "#374151",
//     fontWeight: "500",
//   },
//   activeSlotText: {
//     color: "#fff",
//   },

//   bookNowWrapper: {
//     position: "absolute",
//     bottom: 0,
//     left: 0,
//     right: 0,
//     backgroundColor: "#F8F9FB",
//     padding: 16,
//     borderTopWidth: 1,
//     borderColor: "#E5E7EB",
//   },
//   bookNowBtn: {
//     backgroundColor: "#111827",
//     borderRadius: 16,
//     paddingVertical: 16,
//     alignItems: "center",
//   },
//   bookNowText: {
//     color: "#fff",
//     fontSize: 16,
//     fontWeight: "bold",
//   },
//   subSlotLabel: {
//   marginTop: 16,
//   marginBottom: 4,
//   fontSize: 13,
//   fontWeight: "600",
//   color: "#4B5563",
// },

// });

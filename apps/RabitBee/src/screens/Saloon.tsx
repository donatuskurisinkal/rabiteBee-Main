// import React, { useState } from "react";
// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   ScrollView,
//   Image,
//   Dimensions,
// } from "react-native";
// import Animated, { FadeInUp, useAnimatedStyle, withTiming } from "react-native-reanimated";
// import { SafeAreaView } from "react-native-safe-area-context";
// import Feather from "react-native-vector-icons/Feather";

// const { width } = Dimensions.get("window");

// const NAVY = "#1F365E";
// const LIGHT_BG = "#F4F7FB";
// const NOTIF_DOT = "#FF3B30";

// const stylists = [
//   {
//     name: "Anna Roy",
//     experience: "5 years experience",
//     rating: 5,
//     avatar: require("../../assets/female.png"),
//   },
//   {
//     name: "George Sebo",
//     experience: "4 years experience",
//     rating: 4,
//     avatar: require("../../assets/male.png"),
//   },
//   {
//     name: "Lisa Green",
//     experience: "6 years experience",
//     rating: 5,
//     avatar: require("../../assets/female.png"),
//   },
// ];

// const dates = [
//   { label: "10", day: "SAT" },
//   { label: "11", day: "SUN" },
//   { label: "12", day: "MON" },
//   { label: "13", day: "TUE" },
//   { label: "14", day: "WED" },
//   { label: "15", day: "THU" },
// ];

// const timeSlots:any = {
//   Morning: ["9am-10am", "10am-10:30am"],
//   Afternoon: ["10:30am-11am", "11am-12pm"],
// };

// export default function BookHairStylistScreen() {
//   const [selectedDate, setSelectedDate] = useState("11");
//   const [selectedSlot, setSelectedSlot] = useState("9am-10am");
//   const [selectedStylist, setSelectedStylist] = useState<string | null>(null);

//   const [promoApplied, setPromoApplied] = useState(false);
//   const [discountAmount, setDiscountAmount] = useState(0);
//   const [selectedPromo, setSelectedPromo] = useState<string | null>(null);


//   const availablePromos = [
//     { code: "WASH20", amount: 20, description: "Save ₹20 on wash" },
//     { code: "FREESTYLE", amount: 50, description: "₹50 off on hair styling" },
//     { code: "FIRST10", amount: 10, description: "First time user discount" },
//   ];
  

//   const serviceCharge = 200;
//   const gst = 0.18 * serviceCharge;
//   const total = serviceCharge + gst - discountAmount;

//   return (
//     <SafeAreaView style={styles.safeArea}>
//       <ScrollView contentContainerStyle={styles.scrollContainer}>
//         <View style={styles.headerWrapper}>
//           <View style={styles.headerRow}>
//             <Feather name="arrow-left" size={24} color="#fff" style={{ marginRight: 8 }} />
//             <View>
//               <Text style={styles.header}>Book a car wash</Text>
//               <Text style={styles.subText}>Choose your preferences below</Text>
//             </View>
//           </View>
//         </View>

//         <View style={styles.sectionWrapper}>
//           <Text style={styles.sectionTitle}>Schedule</Text>
//           <ScrollView horizontal showsHorizontalScrollIndicator={false}>
//             {dates.map((date) => {
//               const isSelected = selectedDate === date.label;
//               return (
//                 <TouchableOpacity
//                   key={date.label}
//                   style={[styles.dateCard, isSelected && styles.dateCardActive]}
//                   onPress={() => setSelectedDate(date.label)}
//                 >
//                   {isSelected && <View style={styles.notifDot} />}
//                   <Text style={[styles.dateNumber, isSelected && styles.dateNumberActive]}>
//                     {date.label}
//                   </Text>
//                   <Text style={[styles.dateDay, isSelected && styles.dateDayActive]}>
//                     {date.day}
//                   </Text>
//                   {isSelected && (
//                     <Feather name="bell" size={14} color="#fff" style={styles.bellIcon} />
//                   )}
//                 </TouchableOpacity>
//               );
//             })}
//           </ScrollView>
//         </View>

//         <View style={styles.sectionWrapper}>
//           <Text style={styles.sectionTitle}>Stylists</Text>
//           <ScrollView horizontal showsHorizontalScrollIndicator={false}>
//             {stylists.map((stylist) => {
//               const isActive = selectedStylist === stylist.name;
//               const animatedStyle = useAnimatedStyle(() => {
//                 return {
//                   transform: [{ scale: withTiming(isActive ? 1.1 : 1) }],
//                   zIndex: isActive ? 10 : 1,
//                 };
//               });

//               return (
//                 <TouchableOpacity
//                   key={stylist.name}
//                   onPress={() => setSelectedStylist(stylist.name)}
//                 >
//                   <Animated.View
//                     style={[styles.card, animatedStyle, isActive && styles.activeCard]}
//                   >
//                     <Image source={stylist.avatar} style={styles.avatar} />
//                     <Text style={styles.name}>{stylist.name}</Text>
//                     <View style={styles.ratingRow}>
//                       {Array.from({ length: 5 }).map((_, index) => (
//                         // <MaterialCommunityIcons
//                         //   key={index}
//                         //   name={index < stylist.rating ? "star" : "star-outline"}
//                         //   size={16}
//                         //   color="#FFB800"
//                         // />
//                       ))}
//                     </View>
//                     <Text style={styles.experience}>{stylist.experience}</Text>
//                     <View style={styles.iconRow}>
//                       <Feather name="phone" size={16} color={NAVY} />
//                       <Feather name="mail" size={16} color={NAVY} />
//                     </View>
//                   </Animated.View>
//                 </TouchableOpacity>
//               );
//             })}
//           </ScrollView>
//         </View>

//         <View style={styles.sectionWrapper}>
//           <Text style={styles.sectionTitle}>Available Slots</Text>
//           {Object.keys(timeSlots).map((period) => (
//             <View key={period} style={styles.slotSectionContainer}>
//               <Text style={styles.timeSectionLabel}>{period}</Text>
//               <ScrollView horizontal showsHorizontalScrollIndicator={false}>
//                 {timeSlots[period].map((slot:any) => (
//                   <TouchableOpacity
//                     key={slot}
//                     style={[styles.slotButton, selectedSlot === slot && styles.slotButtonActive]}
//                     onPress={() => setSelectedSlot(slot)}
//                   >
//                     <Text
//                       style={[styles.slotText, selectedSlot === slot && styles.slotTextActive]}
//                     >
//                       {slot}
//                     </Text>
//                   </TouchableOpacity>
//                 ))}
//               </ScrollView>
//             </View>
//           ))}
//         </View>

//         <ScrollView
//   horizontal
//   showsHorizontalScrollIndicator={false}
//   contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16 }}
// >
//   {availablePromos.map((promo) => (
//     <TouchableOpacity
//       key={promo.code}
//       style={styles.promoCard}
//       onPress={() => {
//         setPromoApplied(true);
//         setDiscountAmount(promo.amount);
//         setSelectedPromo(promo.code);
//       }}
//     >
//       <Animated.View entering={FadeInUp}>
//         <Text style={styles.promoText}>🎁 {promo.description}</Text>
//         <Text style={styles.promoCode}>Use Code: {promo.code}</Text>
//       </Animated.View>
//     </TouchableOpacity>
//   ))}
// </ScrollView>
// {promoApplied && selectedPromo && (
//   <View style={styles.promoAppliedCard}>
//     <Text style={styles.promoText}>✅ Promo Applied: {selectedPromo}</Text>
//     <TouchableOpacity
//       onPress={() => {
//         setPromoApplied(false);
//         setDiscountAmount(0);
//         setSelectedPromo(null);
//       }}
//     >
//       <Text style={styles.removePromo}>Remove</Text>
//     </TouchableOpacity>
//   </View>
// )}



//         <View style={styles.paymentSummaryWrapper}>
//           <Text style={styles.sectionTitle}>Payment Summary</Text>

//           <View style={styles.paymentRow}>
//             <Text style={styles.paymentLabel}>Service Charge</Text>
//             <Text style={styles.paymentValue}>₹{serviceCharge}</Text>
//           </View>

//           <View style={styles.paymentRow}>
//             <Text style={styles.paymentLabel}>GST (18%)</Text>
//             <Text style={styles.paymentValue}>₹{gst.toFixed(2)}</Text>
//           </View>

//           <View style={styles.paymentRow}>
//             <Text style={styles.paymentLabel}>Discount</Text>
//             <Text style={[styles.paymentValue, { color: "green" }]}>-₹{discountAmount}</Text>
//           </View>

//           <View style={styles.paymentRowTotal}>
//             <Text style={styles.paymentTotalLabel}>Total Payable</Text>
//             <Text style={styles.paymentTotalValue}>₹{total.toFixed(2)}</Text>
//           </View>
//         </View>

//         <TouchableOpacity style={styles.bookNow}>
//           <Text style={styles.bookNowText}>Book Now</Text>
//         </TouchableOpacity>
//       </ScrollView>
//     </SafeAreaView>
//   );
// }

// // Add style definitions for promo and payment to the existing StyleSheet...
// // (Already provided in earlier responses or can be appended based on need)


// const styles = StyleSheet.create({
//   safeArea: {
//     flex: 1,
//     backgroundColor: LIGHT_BG,
//   },
//   scrollContainer: {
//     paddingBottom: 30,
//   },
//   headerWrapper: {
//     paddingHorizontal: 16,
//     paddingBottom: 16,
//     paddingTop: 24,
//     backgroundColor: NAVY,
//     borderBottomLeftRadius: 24,
//     borderBottomRightRadius: 24,
//   },
//   headerRow: {
//     flexDirection: "row",
//     alignItems: "center",
//     paddingTop: 10,
//   },  
//   header: {
//     fontSize: 22,
//     fontWeight: "700",
//     color: "#fff",
//   },
//   subText: {
//     fontSize: 14,
//     color: "#D0D6E0",
//     marginTop: 4,
//   },
//   sectionWrapper: {
//     paddingHorizontal: 16,
//     marginTop: 20,
//   },
//   sectionTitle: {
//     fontSize: 16,
//     fontWeight: "600",
//     color: NAVY,
//     marginBottom: 12,
//   },
//   dateCard: {
//     width: 60,
//     height: 80,
//     backgroundColor: "#E5E8F0",
//     borderRadius: 16,
//     marginRight: 12,
//     alignItems: "center",
//     justifyContent: "center",
//     position: "relative",
//     paddingTop: 6,
//   },
//   dateCardActive: {
//     backgroundColor: NAVY,
//   },
//   notifDot: {
//     position: "absolute",
//     top: 6,
//     right: 6,
//     width: 8,
//     height: 8,
//     backgroundColor: NOTIF_DOT,
//     borderRadius: 4,
//     zIndex: 2,
//   },
//   bellIcon: {
//     marginTop: 6,
//   },
//   dateNumber: {
//     fontWeight: "700",
//     fontSize: 16,
//     color: NAVY,
//   },
//   dateDay: {
//     fontSize: 12,
//     color: NAVY,
//   },
//   dateNumberActive: {
//     color: "#fff",
//   },
//   dateDayActive: {
//     color: "#fff",
//   },
//   card: {
//     width: width * 0.5,
//     backgroundColor: "#fff",
//     borderRadius: 18,
//     paddingVertical: 16,
//     paddingHorizontal: 12,
//     alignItems: "center",
//     marginRight: 16,
//     borderWidth: 1,
//     borderColor: "#ccc",
//     shadowColor: "#000",
//     shadowOpacity: 0.1,
//     shadowOffset: { width: 0, height: 4 },
//     shadowRadius: 6,
//     elevation: 4,
//   },
//   activeCard: {
//     borderColor: NAVY,
//     borderWidth: 2,
//   },
//   avatar: {
//     width: 64,
//     height: 64,
//     resizeMode: "contain",
//     marginBottom: 10,
//   },
//   name: {
//     fontWeight: "600",
//     fontSize: 14,
//     color: NAVY,
//     marginBottom: 4,
//   },
//   ratingRow: {
//     flexDirection: "row",
//     marginBottom: 4,
//   },
//   experience: {
//     fontSize: 12,
//     color: "#777",
//     marginBottom: 8,
//   },
//   iconRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     width: "50%",
//     marginTop: 4,
//   },
//   slotSectionContainer: {
//     backgroundColor: "#fff",
//     borderRadius: 10,
//     padding: 10,
//     marginVertical: 8,
//   },
//   slotGroupWrapper: {
//     flexDirection: "row",
//   },
//   slotButton: {
//     borderWidth: 1,
//     borderColor: NAVY,
//     borderRadius: 10,
//     paddingHorizontal: 14,
//     paddingVertical: 8,
//     marginRight: 10,
//     marginVertical: 6,
//   },
//   slotButtonActive: {
//     backgroundColor: NAVY,
//   },
//   slotText: {
//     color: NAVY,
//     fontWeight: "500",
//   },
//   slotTextActive: {
//     color: "#fff",
//   },
//   bookNow: {
//     backgroundColor: NAVY,
//     paddingVertical: 14,
//     marginHorizontal: 16,
//     marginTop: 24,
//     borderRadius: 10,
//     alignItems: "center",
//   },
//   bookNowText: {
//     color: "#fff",
//     fontSize: 16,
//     fontWeight: "600",
//   },
//   timeSectionLabel: {
//     fontSize: 13,
//     fontWeight: "600",
//     marginBottom: 4,
//     color: NAVY,
//   },
//   paymentSummaryWrapper: {
//     backgroundColor: '#fff',
//     padding: 16,
//     borderRadius: 12,
//     marginHorizontal: 16,
//     marginTop: 20,
//     marginBottom: 16,
//     shadowColor: "#000",
//     shadowOpacity: 0.05,
//     shadowOffset: { width: 0, height: 2 },
//     shadowRadius: 4,
//     elevation: 2,
//   },
//   paymentRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     marginBottom: 6,
//   },
//   paymentRowTotal: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     marginTop: 10,
//     borderTopWidth: 1,
//     borderColor: '#ddd',
//     paddingTop: 10,
//   },
//   paymentLabel: {
//     color: '#444',
//   },
//   paymentValue: {
//     color: '#444',
//     fontWeight: '500',
//   },
//   paymentTotalLabel: {
//     fontWeight: '700',
//     fontSize: 16,
//     color: NAVY,
//   },
//   paymentTotalValue: {
//     fontWeight: '700',
//     fontSize: 16,
//     color: NAVY,
//   },
//   promoAppliedCard: {
//     backgroundColor: "#E3F2FD",
//     borderLeftColor: "#0D47A1",
//     borderLeftWidth: 4,
//     marginHorizontal: 16,
//     padding: 10,
//     borderRadius: 10,
//     marginTop: 16,
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//   },
//   removePromo: {
//     color: 'red',
//     fontWeight: '500',
//   },
//   promoCard: {
//     backgroundColor: "#EDF7ED",
//     borderLeftColor: "#28a745",
//     borderLeftWidth: 4,
//     marginRight: 12,
//     padding: 12,
//     borderRadius: 10,
//     width: width * 0.6,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 4,
//     elevation: 3,
//   },
//   promoText: {
//     fontWeight: "500",
//     color: NAVY,
//     fontSize: 14,
//   },
//   promoCode: {
//     fontWeight: "bold",
//     color: NAVY,
//     marginTop: 4,
//     fontSize: 16,
//   },
// });

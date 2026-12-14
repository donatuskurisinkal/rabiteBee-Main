// import React, { useState, useEffect } from "react";
// import {
//   View,
//   Text,
//   ScrollView,
//   TouchableOpacity,
//   StyleSheet,
//   Pressable,
//   FlatList,
//   Image,
// } from "react-native";
// import LinearGradient from 'react-native-linear-gradient';


// import { Bike, Car, Bus } from "lucide-react-native";
// import { getWashServices } from "../../hooks/carwash/useCarWashDetail";
// import { useUserAddresses } from "../../hooks/useUserAddress";
// import MainLayout from "../../components/MainLayout";
// import OverlayLoader from "../../components/AppLoader";

// export default function BookCarWash() {
//   const [vehicleTypes, setVehicleTypes] = useState<any[]>([]);
//   const [washTypes, setWashTypes] = useState<any[]>([]);
//   const [timeSlots, setTimeSlots] = useState<any[]>([]);

//   const [vehicleType, setVehicleType] = useState<string>("");
//   const [vehicleModel, setVehicleModel] = useState<string>("");
//   const [selectedWashType, setSelectedWashType] = useState<any>(null);
//   const [selectedSlot, setSelectedSlot] = useState<string>("");

//   const [washTypeInfoVisible, setWashTypeInfoVisible] = useState(false);
//   const [currentWashInfo, setCurrentWashInfo] = useState("");
//   const {
//     addresses,
//     loading: addressLoading,
//     error,
//     refetch,
//   } = useUserAddresses();
//   const [selectedAddress, setSelectedAddress] = useState("");

//   const [isLoading, setIsLoading] = useState(false);

//   const today = new Date();
//   const dateList = Array.from({ length: 7 }).map((_, i) => {
//     const date = new Date();
//     date.setDate(today.getDate() + i);
//     return {
//       label: {
//         dayMonth: `${date.toLocaleDateString("en-US", {
//           weekday: "short",
//         })} ${date.toLocaleDateString("en-US", { month: "short" })}`,
//         date: date.getDate(),
//       },
//       key: i.toString(),
//     };
//   });
//   const [selectedDate, setSelectedDate] = useState(dateList[0]);

//   useEffect(() => {
//     const fetchData = async () => {
//       const response = await getWashServices();
//       if (response.success) {
//         setVehicleTypes(response.data.vehicle_types);
//         setWashTypes(response.data.wash_types);
//         setTimeSlots(response.data.time_slots);
//       } else {
//         console.error("Failed to load wash services", response.error);
//       }
//     };
//     fetchData();
//   }, [selectedDate]);

//   useEffect(() => {
//     if (addresses && addresses.length > 0) {
//       // Find the address marked as default
//       const defaultAddress = addresses.find((addr) => addr.is_default);

//       if (defaultAddress) {
//         setSelectedAddress(defaultAddress.address); // Set default address by ID
//       } else {
//         setSelectedAddress(addresses[0].address); // Fallback to first address
//       }
//     }
//   }, [addresses]);

//   const getVehicleIcon = (label: string, iconUrl: string) => {
//     if (label.toLowerCase().includes("car"))
//       return <Car size={28} color="#fff" />;
//     if (label.toLowerCase().includes("two wheeler"))
//       return <Bike size={28} color="#fff" />;
//     if (label.toLowerCase().includes("others"))
//       return <Bus size={28} color="#fff" />;
//     return (
//       <Image
//         source={{ uri: iconUrl }}
//         style={{ width: 28, height: 28, tintColor: "#fff" }}
//       />
//     );
//   };

//   const getModelList = () => {
//     const selected = vehicleTypes.find((v) => v.name === vehicleType);
//     return selected
//       ? selected.models.filter((m: any) => m.is_active).map((m: any) => m.name)
//       : [];
//   };

//   // Get wash options for selected model
//   const availableWashOptions =
//     washTypes.find((wt) => wt.vehicle_model_name === vehicleModel)
//       ?.wash_options || [];

//   // Calculate dynamic pricing
//   const basePrice =
//     typeof selectedWashType?.base_price === "number"
//       ? selectedWashType.base_price
//       : 0;
//   const offerPrice =
//     typeof selectedWashType?.offer_price === "number"
//       ? selectedWashType.offer_price
//       : 0;
//   const discountPercent =
//     typeof selectedWashType?.discount_percent === "number"
//       ? selectedWashType.discount_percent
//       : 0;
//   const gstPercent =
//     typeof selectedWashType?.gst_percent === "number"
//       ? selectedWashType.gst_percent
//       : 0;
//   const serviceCharge =
//     typeof selectedWashType?.service_charge === "number"
//       ? selectedWashType.service_charge
//       : 0;

//   const hasOffer = selectedWashType && offerPrice > 0 && offerPrice < basePrice;

//   const effectivePrice = hasOffer ? offerPrice : basePrice;
//   const discountAmount = hasOffer ? basePrice - offerPrice : 0;
//   const gst = Math.round((effectivePrice * gstPercent) / 100);
//   const total = effectivePrice + gst + serviceCharge;

//   return (
//     <MainLayout>
//       <View style={styles.container}>
//         <ScrollView contentContainerStyle={styles.scrollContent}>
//           {/* Header */}
//           <LinearGradient
//             colors={["#344765", "#1C3051"]}
//             style={styles.headerGradient}
//           >
//             <View style={styles.headerRow}>
//               <TouchableOpacity>
//                 <Ionicons name="arrow-back" size={24} color="#fff" />
//               </TouchableOpacity>
//               <Ionicons name="car" size={32} color="#fff" />
//             </View>
//             <Text style={styles.headerTitle}>Book a car wash</Text>
//             <Text style={styles.headerSubtitle}>
//               Choose your preferences below
//             </Text>
//           </LinearGradient>

//           {/* Date Picker */}
//           <ScrollView
//             horizontal
//             showsHorizontalScrollIndicator={false}
//             contentContainerStyle={styles.dateScroll}
//           >
//             {dateList.map((item) => (
//               <Pressable
//                 key={item.key}
//                 onPress={() => setSelectedDate(item)}
//                 style={[
//                   styles.dateBox,
//                   item.key === selectedDate.key && styles.dateBoxActive,
//                 ]}
//               >
//                 <View style={styles.dateBoxContent}>
//                   <Text
//                     style={[
//                       styles.dateDayMonth,
//                       item.key === selectedDate.key && styles.dateTextActive,
//                     ]}
//                   >
//                     {item.label.dayMonth}
//                   </Text>
//                   <Text
//                     style={[
//                       styles.dateNumber,
//                       item.key === selectedDate.key && styles.dateNumberActive,
//                     ]}
//                   >
//                     {item.label.date}
//                   </Text>
//                 </View>
//               </Pressable>
//             ))}
//           </ScrollView>

//           {/* Vehicle Type */}
//           <View style={styles.section}>
//             <Text style={styles.sectionTitle}>Select a vehicle type</Text>
//             <View style={styles.rowBetween}>
//               {vehicleTypes.map((item) => (
//                 <Pressable
//                   key={item.id}
//                   style={[
//                     styles.vehicleBox,
//                     vehicleType === item.name
//                       ? styles.vehicleBoxActive
//                       : styles.vehicleBoxInactive,
//                   ]}
//                   onPress={() => {
//                     setVehicleType(item.name);
//                     setVehicleModel("");
//                     setSelectedWashType(null);
//                   }}
//                 >
//                   {getVehicleIcon(item.name, item.icon_url)}
//                   <Text
//                     style={[
//                       styles.vehicleLabel,
//                       vehicleType === item.name && styles.vehicleLabelActive,
//                     ]}
//                   >
//                     {item.name}
//                   </Text>
//                 </Pressable>
//               ))}
//             </View>
//           </View>

//           {/* Vehicle Model */}
//           {vehicleType !== "" && (
//             <View style={styles.section}>
//               <Text style={styles.sectionTitle}>Select a model</Text>
//               <View style={styles.rowBetween}>
//                 {getModelList().map((model: string) => (
//                   <TouchableOpacity
//                     key={model}
//                     onPress={() => {
//                       setVehicleModel(model);
//                       setSelectedWashType(null);
//                     }}
//                     style={[
//                       styles.modelBox,
//                       model === vehicleModel && styles.modelBoxActive,
//                     ]}
//                   >
//                     <Text
//                       style={[
//                         styles.modelText,
//                         model === vehicleModel && styles.modelTextActive,
//                       ]}
//                     >
//                       {model}
//                     </Text>
//                   </TouchableOpacity>
//                 ))}
//               </View>
//             </View>
//           )}

//           {/* Wash Type */}
//           {vehicleModel !== "" && (
//             <View style={styles.section}>
//               <Text style={styles.sectionTitle}>Select Wash Type</Text>
//               <View style={styles.rowBetween}>
//                 {availableWashOptions.map((option: any) => (
//                   <View key={option.id} style={styles.washTypeWrapper}>
//                     <TouchableOpacity
//                       onPress={() => setSelectedWashType(option)}
//                       style={[
//                         styles.modelBox,
//                         selectedWashType?.id === option.id &&
//                           styles.modelBoxActive,
//                       ]}
//                     >
//                       <Text
//                         style={[
//                           styles.modelText,
//                           selectedWashType?.id === option.id &&
//                             styles.modelTextActive,
//                         ]}
//                       >
//                         {option.name}
//                       </Text>
//                     </TouchableOpacity>
//                     <TouchableOpacity
//                       style={styles.infoButton}
//                       onPress={() => {
//                         setCurrentWashInfo(
//                           option.description || "No description available."
//                         );
//                         setWashTypeInfoVisible(true);
//                       }}
//                     >
//                       <Ionicons
//                         name="information-circle-outline"
//                         size={16}
//                         color="#555"
//                       />
//                     </TouchableOpacity>
//                   </View>
//                 ))}
//               </View>
//             </View>
//           )}
// {/* Time Slots */}
// <View style={styles.section}>
//   <Text style={styles.sectionTitle}>Choose time slot</Text>

//   {(() => {
//     const now = new Date();

//     const baseToday = new Date();
//     const selectedDateObj = new Date(baseToday);
//     selectedDateObj.setDate(baseToday.getDate() + Number(selectedDate.key));
//     selectedDateObj.setHours(0, 0, 0, 0);

//     const isToday =
//       new Date().toDateString() === selectedDateObj.toDateString();

//     const bookingBufferMinutes = 5;

//     const filteredData = timeSlots.filter((item) => {
//       const [startHour, startMin] = item.start_time.split(":").map(Number);
//       const [endHour, endMin] = item.end_time.split(":").map(Number);

//       const slotEnd = new Date(selectedDateObj);
//       slotEnd.setHours(endHour, endMin, 0, 0);

//       const latestAllowedBookingTime = new Date(
//         slotEnd.getTime() - bookingBufferMinutes * 60000
//       );

//       const isFullyBooked = item.booked_count >= item.max_bookings;
//       const isExpired = isToday && now > latestAllowedBookingTime;

//       return !isExpired && !isFullyBooked;
//     });

//     const formatTo12Hr = (timeStr: string) => {
//       const [hour, min] = timeStr.split(":").map(Number);
//       const period = hour >= 12 ? "PM" : "AM";
//       const hour12 = hour % 12 || 12;
//       return `${hour12}:${min.toString().padStart(2, "0")} ${period}`;
//     };

//     // 🔁 Render fallback if no available slots
//     if (filteredData.length === 0) {
//       return (
//         <Text style={styles.noSlotsText}>
//           No available slots for the selected day.
//         </Text>
//       );
//     }

//     return (
//       <FlatList
//         horizontal
//         showsHorizontalScrollIndicator={false}
//         data={filteredData}
//         keyExtractor={(item) => item.id}
//         renderItem={({ item }) => {
//           const isSelected = selectedSlot === item.id;

//           return (
//             <View style={styles.slotContainer}>
//               <TouchableOpacity
//                 onPress={() => setSelectedSlot(item.id)}
//                 style={[
//                   styles.slotButton,
//                   isSelected && styles.slotSelected,
//                 ]}
//               >
//                 <Text
//                   style={[
//                     styles.slotText,
//                     isSelected && styles.slotTextSelected,
//                   ]}
//                 >
//                   {`${formatTo12Hr(item.start_time)} - ${formatTo12Hr(item.end_time)}`}
//                 </Text>
//               </TouchableOpacity>
//             </View>
//           );
//         }}
//       />
//     );
//   })()}
// </View>




//           {/* Service Address */}
//           <View style={styles.section}>
//             <Text style={styles.sectionTitle}>Service Address</Text>
//             <View style={styles.addressBox}>
//               <Text style={styles.addressText}>{selectedAddress}</Text>
//               <TouchableOpacity onPress={() => alert("Change address tapped")}>
//                 <Text style={styles.changeText}>Change</Text>
//               </TouchableOpacity>
//             </View>
//           </View>

//           {/* Payment Details */}
//           {selectedWashType && (
//             <View style={styles.section}>
//               <Text style={styles.sectionTitle}>Payment Details</Text>

//               <View style={styles.chargeCompact}>
//                 <Text style={styles.chargeLabelSmall}>Base Price</Text>
//                 <Text style={styles.chargeValueSmall}>₹{basePrice}</Text>
//               </View>

//               {hasOffer && (
//                 <>
//                   <View style={styles.chargeCompact}>
//                     <Text style={styles.chargeLabelSmall}>
//                       Discount ({discountPercent}%)
//                     </Text>
//                     <Text style={styles.chargeValueSmall}>
//                       - ₹{discountAmount}
//                     </Text>
//                   </View>

//                   <View style={styles.chargeCompact}>
//                     <Text style={styles.chargeLabelSmall}>Offer Price</Text>
//                     <Text style={styles.chargeValueSmall}>
//                       ₹{effectivePrice}
//                     </Text>
//                   </View>
//                 </>
//               )}

//               <View style={styles.chargeCompact}>
//                 <Text style={styles.chargeLabelSmall}>
//                   GST ({selectedWashType?.gst_percent}%)
//                 </Text>
//                 <Text style={styles.chargeValueSmall}>+ ₹{gst}</Text>
//               </View>

//               <View style={styles.chargeCompact}>
//                 <Text style={styles.chargeLabelSmall}>Service Charge</Text>
//                 <Text style={styles.chargeValueSmall}>+ ₹{serviceCharge}</Text>
//               </View>

//               <View style={[styles.chargeCompact, { marginTop: 6 }]}>
//                 <Text style={styles.totalLabelCompact}>Total</Text>
//                 <Text style={styles.totalValueBig}>₹{total}</Text>
//               </View>
//             </View>
//           )}
//         </ScrollView>

//         {/* Book Now */}
//         <View style={styles.footer}>
//           <TouchableOpacity style={styles.bookButton}>
//             <Text style={styles.bookButtonText}>Book Now</Text>
//           </TouchableOpacity>
//         </View>

//         {/* Info Modal */}
//         {washTypeInfoVisible && (
//           <View style={styles.modalOverlay}>
//             <View style={styles.modalContent}>
//               <Text style={styles.modalTitle}>Wash Type Info</Text>
//               <Text style={styles.modalDescription}>{currentWashInfo}</Text>
//               <TouchableOpacity
//                 style={styles.modalCloseButton}
//                 onPress={() => setWashTypeInfoVisible(false)}
//               >
//                 <Text style={styles.modalCloseText}>Got it</Text>
//               </TouchableOpacity>
//             </View>
//           </View>
//         )}
//       </View>
//       <OverlayLoader visible={isLoading} />
//     </MainLayout>
//   );
// }

// // Keep using your existing styles object.

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: "#fff" },
//   scrollContent: { paddingBottom: 100 },
//   headerGradient: {
//     padding: 24,
//     paddingBottom: 32,
//     borderBottomLeftRadius: 24,
//     borderBottomRightRadius: 24,
//   },
//   headerRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     marginBottom: 16,
//   },
//   headerTitle: { fontSize: 22, fontWeight: "bold", color: "#fff" },
//   headerSubtitle: { color: "rgba(255, 255, 255, 0.8)", marginTop: 4 },
//   section: { paddingHorizontal: 16, paddingVertical: 12 },
//   sectionTitle: {
//     fontSize: 16,
//     fontWeight: "600",
//     color: "#1c1c1e",
//     marginBottom: 12,
//   },
//   rowBetween: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     gap: 8,
//     justifyContent: "space-between",
//   },
//   dateScroll: { paddingHorizontal: 16, paddingVertical: 12 },
//   dateBox: {
//     padding: 8,
//     borderRadius: 16,
//     backgroundColor: "#f3f4f6",
//     marginRight: 10,
//     minWidth: 72,
//   },
//   dateBoxActive: { backgroundColor: "#344765" },
//   dateBoxContent: { alignItems: "center" },
//   dateDayMonth: { fontSize: 12, color: "#4b5563" },
//   dateNumber: { fontSize: 18, fontWeight: "bold", color: "#111" },
//   dateTextActive: { color: "#fff" },
//   dateNumberActive: { color: "#fff" },
//   vehicleBox: {
//     width: "30%",
//     padding: 12,
//     borderRadius: 16,
//     alignItems: "center",
//     marginVertical: 6,
//   },
//   vehicleBoxActive: { backgroundColor: "#344765" },
//   vehicleBoxInactive: { backgroundColor: "#e5e7eb" },
//   vehicleLabel: {
//     marginTop: 8,
//     fontSize: 12,
//     color: "#333",
//     textAlign: "center",
//   },
//   vehicleLabelActive: { color: "#fff" },
//   modelBox: {
//     paddingHorizontal: 16,
//     paddingVertical: 10,
//     borderRadius: 16,
//     backgroundColor: "#f3f4f6",
//     marginBottom: 8,
//   },
//   modelBoxActive: { backgroundColor: "#344765" },
//   modelText: { fontSize: 13, color: "#333" },
//   modelTextActive: { color: "#fff", fontWeight: "500" },
//   washTypeWrapper: {
//     alignItems: "center",
//   },
//   infoButton: {
//     marginTop: 4,
//   },
//   slotButton: {
//     paddingVertical: 10,
//     paddingHorizontal: 16,
//     borderRadius: 16,
//     borderWidth: 1,
//     borderColor: "#e5e7eb",
//     backgroundColor: "#f8fafc",
//     marginRight: 8,
//   },
//   slotSelected: {
//     backgroundColor: "#bbf7d0",
//     borderColor: "#059669",
//   },
//   slotText: { color: "#065f46", fontWeight: "500" },
//   chargeCompact: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     marginBottom: 6,
//   },
//   chargeLabelSmall: {
//     color: "#4b5563",
//     fontSize: 13,
//   },
//   chargeValueSmall: {
//     color: "#111827",
//     fontSize: 13,
//     fontWeight: "500",
//   },
//   totalLabelCompact: {
//     fontSize: 14,
//     fontWeight: "bold",
//     color: "#1c1c1e",
//   },
//   totalValueBig: {
//     fontSize: 22,
//     fontWeight: "bold",
//     color: "#1c1c1e",
//   },
//   footer: {
//     position: "absolute",
//     bottom: 0,
//     left: 0,
//     right: 0,
//     padding: 16,
//     backgroundColor: "#fff",
//     borderTopWidth: 1,
//     borderTopColor: "#eee",
//   },
//   bookButton: {
//     backgroundColor: "#344765",
//     paddingVertical: 14,
//     borderRadius: 12,
//     alignItems: "center",
//   },
//   bookButtonText: {
//     color: "#fff",
//     fontWeight: "bold",
//     fontSize: 16,
//   },
//   modalOverlay: {
//     position: "absolute",
//     top: 0,
//     left: 0,
//     right: 0,
//     bottom: 0,
//     backgroundColor: "rgba(0,0,0,0.4)",
//     justifyContent: "center",
//     alignItems: "center",
//     paddingHorizontal: 32,
//   },
//   modalContent: {
//     backgroundColor: "#fff",
//     borderRadius: 16,
//     padding: 20,
//     width: "100%",
//     elevation: 10,
//   },
//   modalTitle: {
//     fontSize: 16,
//     fontWeight: "bold",
//     marginBottom: 8,
//     textAlign: "center",
//   },
//   modalDescription: {
//     fontSize: 14,
//     color: "#333",
//     textAlign: "center",
//     marginBottom: 16,
//   },
//   modalCloseButton: {
//     backgroundColor: "#344765",
//     paddingVertical: 10,
//     borderRadius: 8,
//   },
//   modalCloseText: {
//     color: "#fff",
//     textAlign: "center",
//     fontWeight: "bold",
//   },
//   addressBox: {
//     padding: 12,
//     backgroundColor: "#f3f4f6",
//     borderRadius: 12,
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//   },
//   addressText: {
//     fontSize: 14,
//     color: "#1f2937",
//     flex: 1,
//     marginRight: 8,
//   },
//   changeText: {
//     fontSize: 14,
//     color: "#2563eb",
//     fontWeight: "600",
//   },
//   slotContainer: {
//   alignItems: "center",
//   marginRight: 8,
// },

// slotDisabled: {
//   backgroundColor: "#e5e7eb",
//   borderColor: "#d1d5db",
// },

// slotTextDisabled: {
//   color: "#9ca3af",
// },

// slotTextSelected: {
//   color: "#065f46",
//   fontWeight: "bold",
// },

// slotInfoText: {
//   fontSize: 10,
//   color: "#9ca3af",
//   marginTop: 4,
// },

// noSlotsText: {
//   marginTop: 10,
//   fontSize: 14,
//   color: "#888",
//   fontStyle: "italic",
//   textAlign: "center",
// },


// });

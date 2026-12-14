// import React, { useState } from "react";
// import {
//   View,
//   Text,
//   TextInput,
//   ScrollView,
//   TouchableOpacity,
//   StyleSheet,
//   Modal,
//   FlatList,
//   Image,
// } from "react-native";

// interface CartItem {
//   name: string;
//   price: number;
// }

// export default function BookSalonAppointment() {
//   const [selectedDate, setSelectedDate] = useState<{
//     label: { dayMonth: string; date: number };
//     key: string;
//   } | null>(null);
//   const [selectedSalon, setSelectedSalon] = useState<string | null>(null);
//   const [searchText, setSearchText] = useState("");
//   const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
//   const [cartItems, setCartItems] = useState<CartItem[]>([]);
//   const [selectedSlot, setSelectedSlot] = useState("");
//   const [selectedAddress, setSelectedAddress] = useState("Near City Center, Thodupuzha");
//   const [modalVisible, setModalVisible] = useState(false);
//   const [modalItems, setModalItems] = useState<CartItem[]>([]);

//   const basePrice = cartItems.reduce((sum, item) => sum + item.price, 0);
//   const discount = 0;
//   const gst = Math.round(basePrice * 0.18);
//   const serviceCharge = 25;
//   const total = basePrice - discount + gst + serviceCharge;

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

//   const salonList = [
//     { name: "Urban Styles", image: "https://picsum.photos/200?1" },
//     { name: "Glow & Shine", image: "https://picsum.photos/200?2" },
//     { name: "Royal Touch", image: "https://picsum.photos/200?3" },
//     { name: "Beardo Bros", image: "https://picsum.photos/200?4" },
//   ];

//   const categories = ["Hair Styles", "Facial", "Massage"];
//   const itemsPerCategory: Record<string, CartItem[]> = {
//     "Hair Styles": [
//       { name: "Layer Cut", price: 200 },
//       { name: "U Cut", price: 180 },
//     ],
//     Facial: [
//       { name: "Fruit Facial", price: 300 },
//       { name: "Gold Facial", price: 400 },
//     ],
//     Massage: [
//       { name: "Head Massage", price: 150 },
//       { name: "Back Massage", price: 250 },
//     ],
//   };

//   const handleAddItem = (item: CartItem) => {
//     setCartItems((prev) => [...prev, item]);
//     setModalVisible(false);
//   };

//   const handleRemoveItem = (index: number) => {
//     const updated = [...cartItems];
//     updated.splice(index, 1);
//     setCartItems(updated);
//   };

//   const openCategoryModal = (category: string) => {
//     setModalItems(itemsPerCategory[category]);
//     setModalVisible(true);
//   };

//   return (
//     <ScrollView style={styles.container}>
//       {/* Date Selection */}
//       <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
//         {dateList.map((item) => (
//           <TouchableOpacity
//             key={item.key}
//             onPress={() => setSelectedDate(item)}
//             style={[styles.dateBox, selectedDate?.key === item.key && styles.dateBoxActive]}
//           >
//             <Text style={[styles.dateText, selectedDate?.key === item.key && styles.dateTextActive]}>
//               {item.label.dayMonth}
//             </Text>
//             <Text style={[styles.dateNumber, selectedDate?.key === item.key && styles.dateTextActive]}>
//               {item.label.date}
//             </Text>
//           </TouchableOpacity>
//         ))}
//       </ScrollView>

//       {/* Salon Cards */}
//       <View style={styles.section}>
//         <TextInput
//           value={searchText}
//           onChangeText={setSearchText}
//           placeholder="Search salon"
//           style={styles.input}
//         />
//         <ScrollView horizontal showsHorizontalScrollIndicator={false}>
//           {salonList
//             .filter((s) => s.name.toLowerCase().includes(searchText.toLowerCase()))
//             .map((salon, i) => (
//               <TouchableOpacity
//                 key={i}
//                 onPress={() => setSelectedSalon(salon.name)}
//                 style={[styles.salonCard, selectedSalon === salon.name && styles.salonCardActive]}
//               >
//                 <Image source={{ uri: salon.image }} style={styles.salonImage} />
//                 <Text style={styles.salonName}>{salon.name}</Text>
//               </TouchableOpacity>
//             ))}
//         </ScrollView>
//       </View>

//       {/* Categories */}
//       <View style={styles.section}>
//         <Text style={styles.sectionTitle}>Select Services</Text>
//         <View style={styles.categoryWrapper}>
//           {categories.map((cat) => (
//             <TouchableOpacity
//               key={cat}
//               onPress={() => openCategoryModal(cat)}
//               style={styles.categoryBox}
//             >
//               <Text style={styles.categoryText}>{cat}</Text>
//             </TouchableOpacity>
//           ))}
//         </View>
//       </View>

//       {/* Modal for Items */}
//       <Modal visible={modalVisible} transparent animationType="slide">
//         <View style={styles.modalContainer}>
//           <View style={styles.modalContent}>
//             <Text style={styles.modalTitle}>Select Items</Text>
//             <FlatList
//               data={modalItems}
//               keyExtractor={(item) => item.name}
//               renderItem={({ item }) => (
//                 <TouchableOpacity style={styles.modalItem} onPress={() => handleAddItem(item)}>
//                   <Text>{item.name}</Text>
//                   <Text style={{ fontWeight: "bold" }}>₹{item.price}</Text>
//                 </TouchableOpacity>
//               )}
//             />
//             <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.modalCloseBtn}>
//               <Text style={{ color: "#fff" }}>Close</Text>
//             </TouchableOpacity>
//           </View>
//         </View>
//       </Modal>

//       {/* Cart Items */}
//       <View style={styles.section}>
//         <Text style={styles.sectionTitle}>Selected Services</Text>
//         {cartItems.length === 0 && <Text>No items selected yet.</Text>}
//         {cartItems.map((item, idx) => (
//           <View key={idx} style={styles.cartItemRow}>
//             <Text>{item.name}</Text>
//             <View style={{ flexDirection: "row", alignItems: "center" }}>
//               <Text style={{ marginRight: 8 }}>₹{item.price}</Text>
//               <TouchableOpacity onPress={() => handleRemoveItem(idx)}>
//                 <Text style={{ color: "red" }}>Remove</Text>
//               </TouchableOpacity>
//             </View>
//           </View>
//         ))}
//       </View>

//       {/* Booking Info */}
//       <View style={styles.section}>
//         <Text style={styles.sectionTitle}>Booking Info</Text>
//         <Text>Currently Serving Token: #A105</Text>
//         <Text>Your Last Booking: #A125</Text>
//       </View>

//       {/* Time Slot Selection */}
//       <View style={styles.section}>
//         <Text style={styles.sectionTitle}>Select Time Slot</Text>
//         <ScrollView horizontal showsHorizontalScrollIndicator={false}>
//           {["9 AM - 10 AM", "10 AM - 11 AM", "11 AM - 12 PM", "12 PM - 1 PM", "1 PM - 2 PM"].map((slot, i) => (
//             <TouchableOpacity
//               key={i}
//               onPress={() => setSelectedSlot(slot)}
//               style={[styles.slotButton, selectedSlot === slot && styles.slotSelected]}
//             >
//               <Text>{slot}</Text>
//             </TouchableOpacity>
//           ))}
//         </ScrollView>
//       </View>

//       {/* Address */}
//       <View style={styles.section}>
//         <Text style={styles.sectionTitle}>Salon Location</Text>
//         <View style={styles.addressBox}>
//           <Text>{selectedAddress}</Text>
//           <TouchableOpacity onPress={() => alert("Change address tapped")}>
//             <Text style={styles.changeText}>Change</Text>
//           </TouchableOpacity>
//         </View>
//       </View>

//       {/* Payment Summary */}
//       <View style={styles.section}>
//         <Text style={styles.sectionTitle}>Payment Details</Text>
//         <View style={styles.chargeRow}><Text>Base Price</Text><Text>₹{basePrice}</Text></View>
//         <View style={styles.chargeRow}><Text>Discount</Text><Text>- ₹{discount}</Text></View>
//         <View style={styles.chargeRow}><Text>GST</Text><Text>+ ₹{gst}</Text></View>
//         <View style={styles.chargeRow}><Text>Service Charge</Text><Text>+ ₹{serviceCharge}</Text></View>
//         <View style={[styles.chargeRow, { marginTop: 6 }]}><Text style={{ fontWeight: "bold" }}>Total</Text><Text style={{ fontWeight: "bold" }}>₹{total}</Text></View>
//       </View>

//       {/* Book Now Button */}
//       <View style={styles.bookButtonWrapper}>
//         <TouchableOpacity style={styles.bookButton}>
//           <Text style={styles.bookButtonText}>Book Now</Text>
//         </TouchableOpacity>
//       </View>
//     </ScrollView>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: "#fff" },
//   horizontalScroll: { padding: 16 },
//   section: { padding: 16 },
//   input: { borderWidth: 1, borderColor: "#ccc", padding: 10, borderRadius: 12, marginBottom: 12 },
//   dateBox: { padding: 12, borderRadius: 16, backgroundColor: "#f3f4f6", marginRight: 10, minWidth: 70, alignItems: "center" },
//   dateBoxActive: { backgroundColor: "#344765" },
//   dateText: { color: "#333" },
//   dateTextActive: { color: "#fff" },
//   dateNumber: { fontSize: 18, fontWeight: "bold" },
//   salonCard: { backgroundColor: "#f3f4f6", borderRadius: 12, marginRight: 12, padding: 8, alignItems: "center", width: 120 },
//   salonCardActive: { backgroundColor: "#344765" },
//   salonImage: { width: 100, height: 80, borderRadius: 8 },
//   salonName: { marginTop: 6, color: "#111", fontWeight: "600", textAlign: "center" },
//   categoryWrapper: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
//   categoryBox: { backgroundColor: "#e5e7eb", padding: 10, borderRadius: 12, marginRight: 10, marginBottom: 10 },
//   categoryText: { color: "#333" },
//   cartItemRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
//   slotButton: { backgroundColor: "#f3f4f6", paddingVertical: 10, paddingHorizontal: 16, borderRadius: 16, marginRight: 8 },
//   slotSelected: { backgroundColor: "#86efac" },
//   addressBox: { backgroundColor: "#f3f4f6", padding: 12, borderRadius: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
//   changeText: { color: "#2563eb", fontWeight: "600" },
//   chargeRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
//   bookButtonWrapper: { paddingHorizontal: 16, paddingBottom: 32 },
//   bookButton: { backgroundColor: "#344765", paddingVertical: 14, borderRadius: 12, alignItems: "center" },
//   bookButtonText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
//   modalContainer: {
//     flex: 1,
//     backgroundColor: "rgba(0,0,0,0.5)",
//     justifyContent: "center",
//     alignItems: "center",
//     paddingHorizontal: 16,
//   },
//   modalContent: {
//     backgroundColor: "#fff",
//     borderRadius: 16,
//     width: "100%",
//     padding: 20,
//     maxHeight: "80%",
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.25,
//     shadowRadius: 4,
//     elevation: 5,
//   },
//   modalTitle: {
//     fontWeight: "700",
//     fontSize: 20,
//     color: "#1c1c1e",
//     marginBottom: 16,
//     textAlign: "center",
//   },
//   modalItem: {
//     backgroundColor: "#f9fafb",
//     borderRadius: 12,
//     padding: 12,
//     marginBottom: 12,
//     borderColor: "#ddd",
//     borderWidth: 1,
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//   },
//   modalItemText: {
//     flex: 1,
//   },
//   modalAddButton: {
//     backgroundColor: "#344765",
//     paddingVertical: 6,
//     paddingHorizontal: 12,
//     borderRadius: 8,
//   },
//   modalAddButtonText: {
//     color: "#fff",
//     fontWeight: "600",
//   },
//   modalCloseBtn: {
//     marginTop: 16,
//     backgroundColor: "#1c1c1e",
//     padding: 12,
//     borderRadius: 10,
//     alignItems: "center",
//   },
//   sectionTitle: {
//     fontWeight: "600",
//     fontSize: 16,
//     marginBottom: 8,
//     color: "#1c1c1e",
//   },
  
// });

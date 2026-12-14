// import React, { useState } from 'react';
// import { View, Text, TouchableOpacity, ScrollView, FlatList, StyleSheet, Pressable, SafeAreaView } from 'react-native';

// import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
// import { useSafeAreaInsets } from 'react-native-safe-area-context';

// const categories = [
//   'All',
//   'Wash & Fold',
//   'Dry Cleaning',
//   'Ironing',
//   'Premium Treatment',
// ];

// const laundries = [
//   {
//     name: 'Fresh Wave',
//     distance: '2.5 km',
//     rating: '4.8',
//     services: ['Wash & Fold', 'Dry Cleaning'],
//     minOrder: '₹40 min. order',
//   },
//   {
//     name: 'Blue Bubbles',
//     distance: '1.8 km',
//     rating: '4.6',
//     services: ['Wash & Fold', 'Ironing'],
//     minOrder: '₹50 min. order',
//   },
//   {
//     name: 'Easy Clean',
//     distance: '3.0 km',
//     rating: '4.7',
//     services: ['Dry Cleaning', 'Ironing'],
//     minOrder: '₹60 min. order',
//   },
//   {
//     name: 'Laundry Hub',
//     distance: '2.2 km',
//     rating: '4.5',
//     services: ['Wash & Fold', 'Dry Cleaning'],
//     minOrder: '₹45 min. order',
//   },
// ];

// export default function LaundryBookingScreen() {
//   const [selectedCategory, setSelectedCategory] = useState('All');
//   const insets = useSafeAreaInsets();

//   const filteredLaundries = laundries.filter((laundry) =>
//     selectedCategory === 'All' || laundry.services.includes(selectedCategory)
//   );

//   const navigateToBooking = () => {
//     console.log('Navigating to booking screen');
//   };

//   return (
//     <SafeAreaView style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
//       <Animated.View entering={ZoomIn.duration(500)} style={styles.header}>
//         <Text style={styles.headerTitle}>Laundry</Text>
//         <Ionicons name="person-circle-outline" size={30} color="#222" />
//       </Animated.View>

//       <Animated.View entering={FadeIn.duration(700)} style={styles.currentPickup}>
//         <View style={styles.pickupContent}>
//           <View style={{ flex: 1 }}>
//             <Text style={styles.pickupTitle}>CURRENT PICKUP</Text>
//             <Text style={styles.pickupDetail}>Premium Treatment · 1 item · In progress</Text>
//           </View>
//           <TouchableOpacity style={styles.pickupButton} onPress={navigateToBooking}>
//             <Text style={styles.pickupButtonText}>View</Text>
//           </TouchableOpacity>
//         </View>
//       </Animated.View>

//       <FlatList
//         contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
//         data={filteredLaundries}
//         keyExtractor={(item) => item.name}
//         ListHeaderComponent={() => (
//           <ScrollView
//             horizontal
//             showsHorizontalScrollIndicator={false}
//             style={[styles.categories, { marginBottom: 20 }]}
//             contentContainerStyle={{ paddingRight: 16 }}
//           >
//             {categories.map((cat) => (
//               <TouchableOpacity
//                 key={cat}
//                 style={[styles.category, selectedCategory === cat && styles.selectedCategory]}
//                 onPress={() => setSelectedCategory(cat)}
//               >
//                 <Text style={[styles.categoryText, selectedCategory === cat && styles.selectedCategoryText]}>{cat}</Text>
//               </TouchableOpacity>
//             ))}
//           </ScrollView>
//         )}
//         stickyHeaderIndices={[0]}
//         renderItem={({ item, index }) => (
//           <Animated.View entering={FadeInDown.delay(index * 50)}>
//             <View style={styles.laundryCard}>
//               <MaterialIcons name="dry-cleaning" size={28} color="#3b3b98" style={{ marginRight: 12 }} />
//               <View style={{ flex: 1 }}>
//                 <Text style={styles.laundryName}>{item.name}</Text>
//                 <Text style={styles.laundryDetails}>{item.distance} · {item.services.join(' · ')}</Text>
//                 <Text style={styles.laundryMinOrder}>{item.minOrder}</Text>
//               </View>
//               <Text style={styles.rating}>⭐ {item.rating}</Text>
//             </View>
//           </Animated.View>
//         )}
//       />
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     paddingHorizontal: 16,
//     backgroundColor: '#f8f9ff',
//   },
//   header: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 16,
//   },
//   headerTitle: {
//     fontSize: 28,
//     fontWeight: '800',
//     color: '#222',
//   },
//   currentPickup: {
//     backgroundColor: '#cddfff',
//     padding: 16,
//     borderRadius: 16,
//     marginBottom: 16,
//     shadowColor: '#000',
//     shadowOpacity: 0.15,
//     shadowRadius: 12,
//     elevation: 5,
//   },
//   pickupContent: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//   },
//   pickupTitle: {
//     fontSize: 12,
//     color: '#555',
//   },
//   pickupDetail: {
//     fontSize: 15,
//     fontWeight: '600',
//     marginTop: 4,
//     color: '#1a1a1a',
//   },
//   pickupButton: {
//     backgroundColor: '#001f5b',
//     borderRadius: 20,
//     paddingVertical: 8,
//     paddingHorizontal: 18,
//   },
//   pickupButtonText: {
//     color: 'white',
//     fontWeight: '600',
//     fontSize: 13,
//   },
//   categories: {
//     backgroundColor: '#f8f9ff',
//     paddingVertical: 8,
//     flexDirection: 'row',
//   },
//   category: {
//     paddingVertical: 6,
//     paddingHorizontal: 16,
//     borderRadius: 20,
//     backgroundColor: '#ddd',
//     marginRight: 10,
//     minHeight: 36,
//     justifyContent: 'center',
//   },
//   selectedCategory: {
//     backgroundColor: '#001f5b',
//   },
//   categoryText: {
//     fontSize: 14,
//     color: '#333',
//   },
//   selectedCategoryText: {
//     color: '#fff',
//     fontWeight: '600',
//   },
//   laundryCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#fff',
//     padding: 16,
//     borderRadius: 16,
//     marginBottom: 12,
//     shadowColor: '#000',
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 3,
//   },
//   laundryName: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: '#1a1a1a',
//   },
//   laundryDetails: {
//     fontSize: 13,
//     color: '#555',
//     marginVertical: 4,
//   },
//   laundryMinOrder: {
//     fontSize: 12,
//     color: '#777',
//   },
//   rating: {
//     fontSize: 14,
//     fontWeight: '600',
//     color: '#3b3b98',
//     marginLeft: 8,
//   },
// });
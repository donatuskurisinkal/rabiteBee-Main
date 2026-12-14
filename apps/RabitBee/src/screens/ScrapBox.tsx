// import React, { useState } from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   Dimensions,
//   FlatList,
//   TouchableOpacity,
//   Pressable,
//   ScrollView,
// } from 'react-native';
// import Animated, { useAnimatedStyle, useSharedValue, Layout, FadeInUp } from 'react-native-reanimated';
// import Ionicons from 'react-native-vector-icons/Ionicons';
// import { BlurView } from '@react-native-community/blur';

// const { width, height } = Dimensions.get('window');

// type ScrapItem = {
//   label: string;
//   icon: string;
// };

// const scrapItems: ScrapItem[] = [
//   { label: 'Tyres', icon: 'car-sport' },
//   { label: 'Needles', icon: 'medkit' },
//   { label: 'Explosives', icon: 'alert-circle' },
//   { label: 'Chemicals', icon: 'flask' },
//   { label: 'Electrical', icon: 'flash' },
//   { label: 'Oil, Paints', icon: 'color-palette' },
//   { label: 'Batteries', icon: 'battery-full' },
//   { label: 'Canisters', icon: 'cube' },
//   { label: 'Glass', icon: 'apps' },
//   { label: 'Plastic', icon: 'cube-outline' },
// ];

// export default function ScrapCollectionDrag(): JSX.Element {
//   const [showHelper, setShowHelper] = useState(true);
//   const [addedItems, setAddedItems] = useState<string[]>([]);
//   const [selectedItems, setSelectedItems] = useState<string[]>([]);

//   const updateCount = (label: string) => {
//     setAddedItems((prev) => [...prev, label]);
//   };

//   const removeItemFromBox = (label: string) => {
//     setAddedItems((prev) => prev.filter((item) => item !== label));
//   };

//   const toggleSelect = (label: string) => {
//     setSelectedItems((prev) =>
//       prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
//     );
//   };

//   const addToBox = () => {
//     setAddedItems((prev) => [...prev, ...selectedItems]);
//     setSelectedItems([]);
//   };

//   const renderItem = ({ item }: { item: ScrapItem }) => (
//     <DraggableItem
//       icon={item.icon}
//       label={item.label}
//       isDisabled={addedItems.includes(item.label)}
//       isSelected={selectedItems.includes(item.label)}
//       toggleSelect={() => toggleSelect(item.label)}
//       onDropSuccess={() => {
//         if (!addedItems.includes(item.label)) {
//           setAddedItems((prev) => [...prev, item.label]);
//         }
//       }}
//     />
//   );

//   return (
//     <View style={styles.container}>
//       <View style={styles.header}>
//         <TouchableOpacity onPress={() => console.log('Back')} style={styles.backButton}>
//           <Ionicons name="arrow-back" size={24} color="#1e293b" />
//         </TouchableOpacity>
//         <Text style={styles.title}>SCRAP COLLECTION</Text>
//       </View>

//       {showHelper && (
//         <View style={styles.helperBanner}>
//           <Text style={styles.helperText}>
//             💡 Drag any item into the bin or tap multiple items to select. Then press 'Add Selected to Box'.
//           </Text>
//           <TouchableOpacity onPress={() => setShowHelper(false)}>
//             <Ionicons name="close" size={18} color="#475569" />
//           </TouchableOpacity>
//         </View>
//       )}

//       <View style={{ flex: 1 }}>
//         <FlatList
//           contentContainerStyle={[styles.grid, { paddingBottom: 200 }]}
//           data={scrapItems}
//           numColumns={3}
//           keyExtractor={(item, index) => index.toString()}
//           renderItem={renderItem}
//         />
//       </View>

//       <View style={styles.scrapBoxWrapper}>
//         <View style={styles.scrapBoxContainer}>
//           <Ionicons name="archive-outline" size={64} color="#FF5757" style={styles.scrapBoxIcon} />
//           {addedItems.length > 0 && (
//             <View style={styles.scrapBoxBadge}>
//               <Text style={styles.scrapBoxBadgeText}>{addedItems.length}</Text>
//             </View>
//           )}
//           <ScrollView contentContainerStyle={styles.scrapBoxList} horizontal showsHorizontalScrollIndicator={false}>
//             {addedItems.map((label, index) => (
//               <Animated.View
//                 entering={FadeInUp}
//                 layout={Layout.springify()}
//                 key={index}
//                 style={styles.scrapBoxItemWrapper}
//               >
//                 <BlurView style={styles.scrapBoxBlur} blurType="light" blurAmount={10}>
//                   <Pressable
//                     onPress={() => removeItemFromBox(label)}
//                     style={styles.scrapBoxItem}
//                   >
//                     <Text style={styles.scrapBoxItemText}>{label}</Text>
//                     <Ionicons name="close-circle" size={16} color="#f87171" style={{ marginLeft: 4 }} />
//                   </Pressable>
//                 </BlurView>
//               </Animated.View>
//             ))}
//           </ScrollView>
//         </View>

//         <TouchableOpacity style={styles.addButton} onPress={addToBox}>
//           <Text style={styles.addButtonText}>ADD SELECTED TO BOX</Text>
//         </TouchableOpacity>
//       </View>
//     </View>
//   );
// }

// type DraggableItemProps = {
//   icon: string;
//   label: string;
//   onDropSuccess: () => void;
//   toggleSelect: () => void;
//   isSelected: boolean;
//   isDisabled: boolean;
// };

// function DraggableItem({ icon, label, onDropSuccess, toggleSelect, isSelected, isDisabled }: DraggableItemProps): JSX.Element {
//   const translateX = useSharedValue(0);
//   const translateY = useSharedValue(0);

  

//   const animatedStyle = useAnimatedStyle(() => ({
//     transform: [
//       { translateX: translateX.value },
//       { translateY: translateY.value },
//     ],
//   }));

//   return (
//     <Animated.View
//         style={[styles.itemBox, animatedStyle,
//           isDisabled && { opacity: 0.3 },
//           isSelected && !isDisabled && { backgroundColor: '#FF5757' }
//         ]}
//       >
//         <TouchableOpacity onPress={!isDisabled ? toggleSelect : undefined} disabled={isDisabled}>
//           <Ionicons name={icon} size={28} color="#ffffff" />
//           <Text style={styles.itemLabel}>{label}</Text>
//         </TouchableOpacity>
//       </Animated.View>
//   );
// }

// const styles = StyleSheet.create({
//   header: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'flex-start',
//     gap: 8,
//     marginBottom: 12,
//   },
//   backButton: {
//     marginRight: 12,
//   },
//   helperBanner: {
//     backgroundColor: '#e5e7eb',
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     marginBottom: 16,
//     borderRadius: 12,
//     marginHorizontal: 8,
//   },
//   helperText: {
//     fontSize: 13,
//     textAlign: 'left',
//     color: '#334155',
//     flex: 1,
//   },
//   container: {
//     flex: 1,
//     backgroundColor: '#f3f4f6',
//     paddingTop: 48,
//     paddingHorizontal: 16,
//   },
//   title: {
//     color: '#1e293b',
//     fontSize: 20,
//     fontWeight: '700',
//     textAlign: 'left',
//   },
//   grid: {
//     justifyContent: 'center',
//     alignItems: 'center',
//     paddingBottom: 180,
//   },
//   itemBox: {
//     backgroundColor: '#344765',
//     padding: 16,
//     borderRadius: 18,
//     alignItems: 'center',
//     margin: 10,
//     width: width / 3.2,
//     elevation: 4,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.2,
//     shadowRadius: 4,
//   },
//   itemLabel: {
//     color: '#e5e7eb',
//     fontSize: 13,
//     marginTop: 6,
//     textAlign: 'center',
//   },
//   scrapBoxWrapper: {
//     position: 'absolute',
//     bottom: 0,
//     left: 0,
//     right: 0,
//     backgroundColor: '#ffffff',
//     paddingVertical: 16,
//     paddingHorizontal: 16,
//     borderTopLeftRadius: 24,
//     borderTopRightRadius: 24,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: -3 },
//     shadowOpacity: 0.3,
//     shadowRadius: 8,
//     elevation: 12,
//   },
//   scrapBoxContainer: {
//     alignItems: 'center',
//     justifyContent: 'center',
//     maxHeight: 140,
//     width: '100%',
//     paddingTop: 4,
//   },
//   scrapBoxIcon: {
//     marginBottom: 8,
//   },
//   scrapBoxBadge: {
//     position: 'absolute',
//     top: -8,
//     right: -12,
//     backgroundColor: '#FF5757',
//     borderRadius: 20,
//     paddingHorizontal: 8,
//     paddingVertical: 2,
//   },
//   scrapBoxBadgeText: {
//     color: '#fff',
//     fontWeight: 'bold',
//     fontSize: 12,
//   },
//   scrapBoxList: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     justifyContent: 'center',
//     alignItems: 'center',
//     minHeight: 40,
//     gap: 6,
//   },
//   scrapBoxItemWrapper: {
//     marginRight: 8,
//     borderRadius: 20,
//     overflow: 'hidden',
//   },
//   scrapBoxBlur: {
//     paddingHorizontal: 12,
//     paddingVertical: 6,
//     borderRadius: 20,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   scrapBoxItem: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 10,
//     paddingVertical: 6,
//     backgroundColor: '#FF5757',
//     borderRadius: 20,
//     marginVertical: 4,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.2,
//     shadowRadius: 2,
//     elevation: 2,
//   },
//   scrapBoxItemText: {
//     color: '#ffffff',
//     fontSize: 12,
//   },
//   addButton: {
//     backgroundColor: '#344765',
//     paddingVertical: 14,
//     borderRadius: 16,
//     alignItems: 'center',
//     marginTop: 12,
//   },
//   addButtonText: {
//     color: '#ffffff',
//     fontSize: 16,
//     fontWeight: '700',
//   },
// });

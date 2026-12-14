// // Next screen: Scrap Booking Form UI
// import React, { useState } from 'react';
// import {
//   View,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   Image,
//   StyleSheet,
//   ScrollView,
// } from 'react-native';
// import * as ImagePicker from 'expo-image-picker';
// import Ionicons from 'react-native-vector-icons/Ionicons';

// export default function ScrapBookingScreen() {
//   const [description, setDescription] = useState('');
//   const [photo, setPhoto] = useState(null);
//   const [quantity, setQuantity] = useState('medium');
//   const [location, setLocation] = useState('Home');

//   const pickImage = async () => {
//     let result = await ImagePicker.launchImageLibraryAsync({
//       allowsEditing: true,
//       quality: 0.4,
//       base64: false,
//     });
//     if (!result.canceled) {
//         //@ts-ignore
//       setPhoto(result.assets[0]);
//     }
//   };

//   return (
//     <ScrollView contentContainerStyle={styles.container}>
//       <Text style={styles.heading}>Book Scrap Pickup</Text>

//       <Text style={styles.label}>Description</Text>
//       <TextInput
//         style={styles.input}
//         multiline
//         placeholder="Describe your scrap..."
//         value={description}
//         onChangeText={setDescription}
//       />

//       <Text style={styles.label}>Upload Image</Text>
//       <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
//         {photo ? (
//             //@ts-ignore
//           <Image source={{ uri: photo.uri }} style={styles.preview} />
//         ) : (
//           <Text style={styles.uploadText}>Tap to Upload</Text>
//         )}
//       </TouchableOpacity>

//       <Text style={styles.label}>Quantity</Text>
//       <View style={styles.radioGroup}>
//         {['small', 'medium', 'large', 'extra large'].map((size) => (
//           <TouchableOpacity
//             key={size}
//             style={[styles.radioButton, quantity === size && styles.radioSelected]}
//             onPress={() => setQuantity(size)}
//           >
//             <Text style={[styles.radioLabel, quantity === size && styles.radioLabelSelected]}>
//               {size.toUpperCase()}
//             </Text>
//           </TouchableOpacity>
//         ))}
//       </View>

//       <Text style={styles.label}>Location</Text>
//       <TouchableOpacity style={styles.locationBox} onPress={() => alert('Change location')}>
//         <Ionicons name="location" size={20} color="#344765" />
//         <Text style={styles.locationText}>{location}</Text>
//         <Ionicons name="chevron-down" size={18} color="#aaa" />
//       </TouchableOpacity>

//       <TouchableOpacity style={styles.bookButton} onPress={() => alert('Booked!')}>
//         <Text style={styles.bookButtonText}>BOOK</Text>
//       </TouchableOpacity>
//     </ScrollView>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     padding: 16,
//     backgroundColor: '#f3f4f6',
//   },
//   heading: {
//     fontSize: 24,
//     fontWeight: '700',
//     color: '#1e293b',
//     marginBottom: 16,
//   },
//   label: {
//     fontSize: 14,
//     fontWeight: '600',
//     color: '#344765',
//     marginTop: 16,
//     marginBottom: 6,
//   },
//   input: {
//     backgroundColor: '#fff',
//     borderRadius: 10,
//     padding: 12,
//     borderWidth: 1,
//     borderColor: '#ccc',
//   },
//   imagePicker: {
//     backgroundColor: '#fff',
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: '#ccc',
//     padding: 20,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   uploadText: {
//     color: '#aaa',
//     fontSize: 14,
//   },
//   preview: {
//     width: 120,
//     height: 120,
//     borderRadius: 8,
//     resizeMode: 'cover',
//   },
//   radioGroup: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 8,
//   },
//   radioButton: {
//     paddingVertical: 8,
//     paddingHorizontal: 12,
//     borderRadius: 20,
//     borderWidth: 1,
//     borderColor: '#ccc',
//     backgroundColor: '#fff',
//   },
//   radioSelected: {
//     borderColor: '#FF5757',
//     backgroundColor: '#ffecec',
//   },
//   radioLabel: {
//     fontSize: 12,
//     color: '#344765',
//   },
//   radioLabelSelected: {
//     fontWeight: 'bold',
//     color: '#FF5757',
//   },
//   locationBox: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     backgroundColor: '#fff',
//     padding: 12,
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: '#ccc',
//   },
//   locationText: {
//     flex: 1,
//     fontSize: 14,
//     color: '#344765',
//   },
//   bookButton: {
//     marginTop: 32,
//     backgroundColor: '#344765',
//     paddingVertical: 14,
//     borderRadius: 12,
//     alignItems: 'center',
//   },
//   bookButtonText: {
//     color: '#fff',
//     fontWeight: '700',
//     fontSize: 16,
//   },
// });

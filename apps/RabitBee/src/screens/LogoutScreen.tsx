// // src/screens/LogoutScreen.tsx

// import React from 'react';
// import { View, Text, Button, StyleSheet, Alert } from 'react-native';
// import { useNavigation } from '@react-navigation/native';
// import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
// import { RootStack } from '../types/RootStack';
// import { logout } from '../../hooks/useLogout';

// export default function LogoutScreen() {
//   const navigation = useNavigation<NativeStackNavigationProp<RootStack>>();

//   const handleLogout = async () => {
//     const result = await logout();

//     if (result.success) {
//       navigation.reset({
//         index: 0,
//         routes: [{ name: 'Login' }],
//       });
//     } else {
//       Alert.alert('Error', 'Failed to log out');
//     }
//   };

//   return (
//     <View style={styles.container}>
//       <Text style={styles.title}>Are you sure you want to log out?</Text>
//       <Button title="Logout" onPress={handleLogout} />
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     padding: 20,
//     backgroundColor: '#f9f9f9',
//   },
//   title: {
//     fontSize: 20,
//     marginBottom: 20,
//     fontWeight: 'bold',
//   },
// });

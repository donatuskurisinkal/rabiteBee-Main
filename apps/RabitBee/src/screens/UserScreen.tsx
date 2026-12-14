import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import LocationPicker from '../components/LocationPicker';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuthStore } from '../stores/useAuthStore';
import { useUserProfile } from '../hooks/user/useUserProfile';
import { supabase } from '../../supabaseClient';
import { checkUserLocation } from '../hooks/user/checkUserLocation';


// Define types
type Coordinates = {
  latitude: number;
  longitude: number;
};

type SelectedLocation = {
  address: string;
  coordinates: Coordinates;
  tag: 'home' | 'work' | 'other'; // ensure you match AddressTag type
};

export default function User() {
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [locationModalVisible, setLocationModalVisible] = useState<boolean>(false);
  const [selectedLocation, setSelectedLocation] = useState<SelectedLocation | null>(null);

  const { updateUserProfile, isLoading } = useUserProfile(); // ✅ from your hook
  const user = useAuthStore((state) => state.user);
  const setTenantId = useAuthStore((state) => state.setTenantId);
  //@ts-ignore
  const navigation = useNavigation<NativeStackNavigationProp<RootStack>>();

  const handleConfirm = async () => {
    if (!firstName || !lastName || !selectedLocation) {
      Alert.alert('Missing Info', 'Please fill in all fields and select a location.');
      return;
    }

    const userData = {
      firstName,
      lastName,
      address: {
        address: selectedLocation.address,
        latitude: selectedLocation.coordinates.latitude,
        longitude: selectedLocation.coordinates.longitude,
        tag: selectedLocation.tag,
        isDefault: true,
      },
    };

    const result = await updateUserProfile(userData);

    if (result.success) {
     
      if(user)
      {
        const userLocationData = await checkUserLocation({
          userId: user.id,
          latitude: selectedLocation.coordinates.latitude,
          longitude: selectedLocation.coordinates.longitude,
        });

        if(userLocationData.success)  
        {
          if (userLocationData?.data) {
            await supabase.auth.updateUser({
              data: { tenantId: userLocationData?.data?.tenant?.id ?? null }
            });
            setTenantId(userLocationData?.data?.tenant?.id ?? null);
          }
        }
        navigation.replace('Home'); // ✅ Navigate to Home screen
      }
    } else {
      Alert.alert('Error', 'Failed to save user profile.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>First Name</Text>
      <TextInput
        value={firstName}
        onChangeText={setFirstName}
        placeholder="Enter first name"
        style={styles.input}
        placeholderTextColor="#999"
      />

      <Text style={styles.label}>Last Name</Text>
      <TextInput
        value={lastName}
        onChangeText={setLastName}
        placeholder="Enter last name"
        style={styles.input}
        placeholderTextColor="#999"
      />

      <Text style={styles.label}>Location</Text>
      <TouchableOpacity
        style={styles.locationBox}
        onPress={() => setLocationModalVisible(true)}
      >
        <Text style={styles.locationText}>
          {selectedLocation?.address || 'Tap to select location'}
        </Text>
        {selectedLocation?.tag && (
          <Text style={styles.locationSubtext}>Tag: {selectedLocation.tag}</Text>
        )}
        {selectedLocation?.coordinates && (
          <Text style={styles.locationSubtext}>
            Lat: {selectedLocation.coordinates.latitude.toFixed(5)} | Lng: {selectedLocation.coordinates.longitude.toFixed(5)}
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.confirmButton} onPress={handleConfirm} disabled={isLoading}>
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.confirmText}>Confirm</Text>
        )}
      </TouchableOpacity>

      <LocationPicker
        visible={locationModalVisible}
        onClose={() => setLocationModalVisible(false)}
        //@ts-ignore
       onSelect={(data: SelectedLocation) => setSelectedLocation(data)}
      

      />
    </ScrollView>
  );
}


const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#191d48',
    flexGrow: 1,
  },
  label: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 6,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 12,
    fontSize: 16,
  },
  locationBox: {
    backgroundColor: '#e5e5e5',
    padding: 16,
    borderRadius: 12,
    marginTop: 6,
  },
  locationText: {
    color: '#333',
    fontSize: 16,
  },
  locationSubtext: {
    marginTop: 4,
    color: '#666',
    fontSize: 14,
  },
  confirmButton: {
    backgroundColor: '#9b87f5',
    padding: 16,
    marginTop: 30,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

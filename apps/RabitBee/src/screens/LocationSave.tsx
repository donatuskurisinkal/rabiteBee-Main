import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
  Alert,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import MapView, { Region } from 'react-native-maps';
import Geolocation from 'react-native-geolocation-service';
import axios from 'axios';

const MAPBOX_TOKEN = ''; // Replace with your Mapbox token
const addressTags = ['Home', 'Work', 'Other'];

interface MapboxFeature {
  id: string;
  place_name: string;
  center: [number, number];
}

export default function LocationSave() {
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [region, setRegion] = useState<Region | null>(null);
  const [selectedAddress, setSelectedAddress] = useState<string>('');
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<MapboxFeature[]>([]);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** ----------------------------------------------
   *  LOCATION PERMISSION (Android + iOS)
   * ----------------------------------------------*/
  const requestLocationPermission = async () => {
    if (Platform.OS === 'ios') return true;

    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );

      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn(err);
      return false;
    }
  };

  /** ----------------------------------------------
   *  DEBOUNCE FUNCTION
   * ----------------------------------------------*/
  const debounce = (func: (...args: any[]) => void, delay = 800) => {
    return (...args: any[]) => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => func(...args), delay);
    };
  };

  /** ----------------------------------------------
   *  REVERSE GEOCODE (Mapbox)
   * ----------------------------------------------*/
  const reverseGeocode = async (latitude: number, longitude: number) => {
    try {
      const response = await axios.get(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${longitude},${latitude}.json`,
        {
          params: { access_token: MAPBOX_TOKEN },
        }
      );

      if (response.data.features.length > 0) {
        setSelectedAddress(response.data.features[0].place_name);
      }
    } catch (error) {
      console.error('Reverse geocoding error:', error);
    }
  };

  const debouncedReverseGeocode = useRef(debounce(reverseGeocode)).current;

  /** ----------------------------------------------
   *  OPEN LOCATION MODAL & GET CURRENT LOCATION
   * ----------------------------------------------*/
  const openLocationModal = async () => {
    setModalVisible(true);

    const hasPermission = await requestLocationPermission();
    if (!hasPermission) {
      Alert.alert('Permission denied', 'Location access is required.');
      setModalVisible(false);
      return;
    }

    Geolocation.getCurrentPosition(
      (pos: any) => {
        const { latitude, longitude } = pos.coords;

        const newRegion: Region = {
          latitude,
          longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        };

        setRegion(newRegion);
        reverseGeocode(latitude, longitude);
      },
      (error: any) => {
        console.log('Location error:', error);
        Alert.alert('Error', 'Unable to fetch current location.');
        setModalVisible(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      }
    );
  };

  /** ----------------------------------------------
   *  SAVE ADDRESS
   * ----------------------------------------------*/
  const handleSave = () => {
    if (!firstName || !lastName || !selectedAddress || !selectedTag) {
      Alert.alert('Missing Info', 'Please fill in all fields and select a tag');
      return;
    }

    const userData = {
      firstName,
      lastName,
      address: selectedAddress,
      tag: selectedTag,
      coordinates: region,
    };

    console.log('✅ Saved:', userData);
    Alert.alert('Success', 'Address saved!');
  };

  /** ----------------------------------------------
   *  SEARCH MAPBOX ADDRESS
   * ----------------------------------------------*/
  const searchMapboxAddress = async (query: string) => {
    setSearchQuery(query);
    if (query.length < 3) {
      setSearchResults([]);
      return;
    }

    try {
      const response = await axios.get(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json`,
        {
          params: {
            access_token: MAPBOX_TOKEN,
            autocomplete: true,
            limit: 5,
          },
        }
      );

      setSearchResults(response.data.features);
    } catch (error) {
      console.error('Mapbox search error:', error);
    }
  };

  /** ----------------------------------------------
   *  UI
   * ----------------------------------------------*/
  return (
    <ScrollView style={styles.container}>
      {/* FIRST NAME */}
      <Text style={styles.label}>First Name</Text>
      <TextInput
        style={styles.input}
        placeholder="First Name"
        value={firstName}
        onChangeText={setFirstName}
      />

      {/* LAST NAME */}
      <Text style={styles.label}>Last Name</Text>
      <TextInput
        style={styles.input}
        placeholder="Last Name"
        value={lastName}
        onChangeText={setLastName}
      />

      {/* LOCATION SELECT */}
      <Text style={styles.label}>Location</Text>
      <TouchableOpacity style={styles.locationBox} onPress={openLocationModal}>
        <Text style={styles.locationText}>
          {selectedAddress || 'Tap to select location'}
        </Text>
      </TouchableOpacity>

      {/* ADDRESS (READ ONLY) */}
      <Text style={styles.label}>Address</Text>
      <TextInput
        style={styles.input}
        placeholder="Address"
        editable={false}
        value={selectedAddress}
      />

      {/* TAGS */}
      <Text style={styles.label}>Tag this address</Text>
      <View style={styles.tagContainer}>
        {addressTags.map((tag) => (
          <TouchableOpacity
            key={tag}
            onPress={() => setSelectedTag(tag)}
            style={[
            styles.tagButton,
            selectedTag === tag && styles.tagButtonSelected,
          ]}>
            <Text style={[
              styles.tagText,
              selectedTag === tag && styles.tagTextSelected,
            ]}>
              {tag}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* SAVE BTN */}
      <TouchableOpacity style={styles.button} onPress={handleSave}>
        <Text style={styles.buttonText}>Save Address</Text>
      </TouchableOpacity>

      {/* MODAL */}
      <Modal visible={modalVisible} animationType="slide">
        <View style={{ flex: 1 }}>
          <View style={{ padding: 10, backgroundColor: '#fff' }}>
            {/* SEARCH */}
            <TextInput
              placeholder="Search location"
              value={searchQuery}
              onChangeText={searchMapboxAddress}
              style={{
                height: 50,
                backgroundColor: '#f0f0f0',
                paddingHorizontal: 12,
                borderRadius: 10,
                fontSize: 16,
              }}
            />

            {/* SEARCH RESULTS */}
            {searchResults.length > 0 && (
              <ScrollView style={{ maxHeight: 200, marginTop: 10 }}>
                {searchResults.map((place) => (
                  <TouchableOpacity
                    key={place.id}
                    onPress={() => {
                      const [lng, lat] = place.center;
                      const updatedRegion: Region = {
                        latitude: lat,
                        longitude: lng,
                        latitudeDelta: 0.01,
                        longitudeDelta: 0.01,
                      };

                      setRegion(updatedRegion);
                      reverseGeocode(lat, lng);
                      setSelectedAddress(place.place_name);
                      setSearchResults([]);
                      setSearchQuery(place.place_name);
                    }}
                    style={{
                      padding: 12,
                      borderBottomColor: '#ccc',
                      borderBottomWidth: 1,
                    }}
                  >
                    <Text>{place.place_name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>

          {/* MAP VIEW */}
          {region && (
            <View style={{ flex: 1 }}>
              <MapView
                key={`${region.latitude}-${region.longitude}`}
                style={styles.map}
                region={region}
                onRegionChangeComplete={(newRegion) => {
                  setRegion(newRegion);
                  debouncedReverseGeocode(newRegion.latitude, newRegion.longitude);
                }}
              />

              {/* Center Marker */}
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  marginLeft: -24,
                  marginTop: -48,
                }}
              >
                <Text style={{ fontSize: 36 }}>📍</Text>
              </View>
            </View>
          )}

          <TouchableOpacity
            style={[styles.button, { margin: 20 }]}
            onPress={() => setModalVisible(false)}
          >
            <Text style={styles.buttonText}>Confirm & Close</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </ScrollView>
  );
}

/** ----------------------------------------------
 *  STYLES
 * ----------------------------------------------*/
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#191d48',
    padding: 20,
  },
  label: {
    color: 'white',
    fontSize: 16,
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#333',
  },
  locationBox: {
    backgroundColor: '#e5e5e5',
    borderRadius: 16,
    padding: 20,
    marginTop: 6,
  },
  locationText: {
    color: '#666',
    fontSize: 16,
  },
  button: {
    backgroundColor: '#9b87f5',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 24,
    shadowColor: '#9b87f5',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  map: {
    flex: 1,
  },
  tagContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  tagButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
    borderRadius: 10,
    marginRight: 10,
    alignItems: 'center',
  },
  tagButtonSelected: {
    backgroundColor: '#9b87f5',
    borderColor: '#9b87f5',
  },
  tagText: {
    color: '#333',
    fontWeight: 'bold',
  },
  tagTextSelected: {
    color: '#fff',
  },
});

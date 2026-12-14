import React, { useState } from 'react';
import {
  View,
  Text,
  SectionList,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';

const MENU_DATA = [
  {
    title: 'Mutton',
    data: [
      { name: 'Mutton Chops', price: 190 },
      { name: 'Mutton Chukka', price: 130 },
      { name: 'Mutton Fry', price: 120 },
      { name: 'Mutton Boti Fry', price: 80 },
    ],
  },
  {
    title: 'Fish',
    data: [
      { name: 'Fish Fry', price: 100 },
      { name: 'Fish Curry', price: 100 },
      { name: 'Fish 65', price: 100 },
      { name: 'Fish Masala', price: 120 },
    ],
  },
  {
    title: 'Dinner',
    data: [
      { name: 'Parotta', price: 15 },
      { name: 'Veechu Parotta', price: 25 },
      { name: 'Veechu Egg Parotta', price: 70 },
      { name: 'Kothu Parotta', price: 70 },
    ],
  },
  // Add more sections as per the image...
];

export default function MenuScreen() {
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  const toggleSelect = (itemName: string) => {
    setSelectedItems((prev) =>
      prev.includes(itemName)
        ? prev.filter((i) => i !== itemName)
        : [...prev, itemName]
    );
  };

  return (
    <SectionList
      sections={MENU_DATA}
      keyExtractor={(item, index) => item.name + index}
      renderItem={({ item }) => {
        const selected = selectedItems.includes(item.name);
        return (
          <TouchableOpacity
            onPress={() => toggleSelect(item.name)}
            style={[
              styles.itemRow,
              selected && { backgroundColor: '#FF3B30' },
            ]}
          >
            <Text style={[styles.itemText, selected && { color: 'white' }]}>
              {item.name}
            </Text>
            <Text style={[styles.priceText, selected && { color: 'white' }]}>
              ₹{item.price}
            </Text>
          </TouchableOpacity>
        );
      }}
      renderSectionHeader={({ section: { title } }) => (
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionText}>{title}</Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    backgroundColor: '#1F365E',
    padding: 10,
  },
  sectionText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    borderBottomWidth: 0.5,
    borderColor: '#ccc',
    backgroundColor: '#fff',
  },
  itemText: {
    fontSize: 16,
    color: '#333',
  },
  priceText: {
    fontSize: 16,
    color: '#555',
  },
});

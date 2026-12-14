import React from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet } from 'react-native';

// Define the shape of each category option
export interface CategoryOption {
  id: string;
  name: string;
}

interface CategoryHeaderProps {
  /**
   * List of categories to display
   */
  categories: CategoryOption[];
  /**
   * Currently selected category ID
   */
  selected: string;
  /**
   * Callback when a category is tapped, receives the category ID
   */
  onSelect: (categoryId: string) => void;
}

export default function CategoryHeader({
  categories,
  selected,
  onSelect,
}: CategoryHeaderProps): React.ReactElement {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {categories.map((cat) => (
        <TouchableOpacity
          key={cat.id}
          onPress={() => onSelect(cat.id)}
          style={[
            styles.button,
            selected === cat.id && styles.selectedButton,
          ]}
        >
          <Text
            style={[
              styles.text,
              selected === cat.id && styles.selectedText,
            ]}
          >
            {cat.name}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: '#FFF4E3',
  },
  button: {
    backgroundColor: '#FFDA5A',
    paddingVertical: 6,
    paddingHorizontal: 18,
    borderRadius: 20,
    marginRight: 10,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedButton: {
    backgroundColor: '#FF3B30',
  },
  text: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2B2B2B',
  },
  selectedText: {
    color: '#fff',
  },
});

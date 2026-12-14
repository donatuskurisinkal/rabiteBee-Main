import React from 'react';
import { Text } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

interface DynamicIconProps {
  name: string;
  family: string;
  size?: number;
  color?: string;
}

const DynamicIcon: React.FC<DynamicIconProps> = ({ name, family, size = 24, color = '#000' }) => {
  switch (family) {
    case 'Feather':
      return <Feather name={name} size={size} color={color} />;
    case 'FontAwesome':
      return <FontAwesome name={name} size={size} color={color} />;
    case 'MaterialIcons':
      return <MaterialIcons name={name} size={size} color={color} />;
    case 'emoji':
      return <Text style={{ fontSize: size }}>{name}</Text>;
    default:
      return <Feather name="tag" size={size} color={color} />;
  }
};

export default DynamicIcon;

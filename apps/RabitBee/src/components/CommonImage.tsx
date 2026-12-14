import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Image,
  Animated,
  StyleProp,
  ImageStyle,
} from 'react-native';
import FastImage from 'react-native-fast-image';

interface CommonImageProps {
  uri: string;
  blurUri?: string;
  style?: StyleProp<ImageStyle>;
  resizeMode?: keyof typeof FastImage.resizeMode;
}

const CommonImage: React.FC<CommonImageProps> = ({
  uri,
  blurUri,
  style,
  resizeMode = 'cover',
}) => {
  const [loaded] = useState(new Animated.Value(0));

  const onImageLoad = () => {
    Animated.timing(loaded, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={[style, styles.container]}>
      {blurUri && (
        <Image
          source={{ uri: blurUri }}
          style={StyleSheet.absoluteFill}
          resizeMode={resizeMode}
          blurRadius={15}
        />
      )}

      <Animated.View style={[StyleSheet.absoluteFill, { opacity: loaded }]}>
        <FastImage
          source={{
            uri,
            priority: FastImage.priority.high,
            cache: FastImage.cacheControl.immutable,
          }}
          style={StyleSheet.absoluteFill}
          resizeMode={FastImage.resizeMode[resizeMode]}
          onLoad={onImageLoad}
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: '#f0f0f0',
  },
});

export default CommonImage;

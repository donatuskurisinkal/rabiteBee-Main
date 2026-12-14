import React, { useEffect, useRef } from 'react'
import { Animated } from 'react-native'

export default function AnimatedCard({ children }: any) {
  const fadeAnim = useRef(new Animated.Value(0)).current

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start()
  }, [])

  return (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: fadeAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [30, 0],
    }) }] }}>
      {children}
    </Animated.View>
  )
}

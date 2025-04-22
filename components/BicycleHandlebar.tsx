import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, G, Defs, LinearGradient, Stop } from 'react-native-svg';
import Animated, { SharedValue, useAnimatedStyle, interpolate } from 'react-native-reanimated';

interface BicycleHandlebarProps {
  width: number;
  height: number;
  primaryColor: string;
  secondaryColor: string;
  tiltAngle: SharedValue<number>;
}

const BicycleHandlebar: React.FC<BicycleHandlebarProps> = ({
  width,
  height,
  primaryColor,
  secondaryColor,
  tiltAngle,
}) => {
  const handlebarStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { rotateZ: `${interpolate(tiltAngle.value, [-2, 2], [-1, 1])}deg` },
      ],
    };
  });

  return (
    <Animated.View style={[styles.container, handlebarStyle]}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="handlebarGrip" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#222" />
            <Stop offset="0.5" stopColor="#444" />
            <Stop offset="1" stopColor="#222" />
          </LinearGradient>
          <LinearGradient id="handlebarFrame" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={primaryColor} />
            <Stop offset="1" stopColor={secondaryColor} />
          </LinearGradient>
        </Defs>
      </Svg>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default BicycleHandlebar;

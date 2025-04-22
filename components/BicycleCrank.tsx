import React from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Line, Rect } from 'react-native-svg';

interface CrankProps {
  size: number;
  animatedValue: Animated.SharedValue<number>;
  crankColor?: string;
  pedalColor?: string;
}

const BicycleCrank: React.FC<CrankProps> = ({
  size,
  animatedValue,
  crankColor = '#444',
  pedalColor = '#222',
}) => {
  // Create animated rotation style for the crank
  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ rotate: `${animatedValue.value}deg` }],
    };
  });

  const centerPoint = size / 2;
  const crankLength = size * 0.4;
  const pedalSize = size * 0.12;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Animated.View style={[styles.crankContainer, animatedStyle]}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Crank arm */}
          <Line
            x1={centerPoint}
            y1={centerPoint}
            x2={centerPoint}
            y2={centerPoint + crankLength}
            stroke={crankColor}
            strokeWidth={4}
            strokeLinecap="round"
          />
          
          {/* Pedal */}
          <Rect
            x={centerPoint - pedalSize / 2}
            y={centerPoint + crankLength - pedalSize / 2}
            width={pedalSize}
            height={pedalSize}
            fill={pedalColor}
            rx={2}
            ry={2}
          />
          
          {/* Crank center */}
          <Circle
            cx={centerPoint}
            cy={centerPoint}
            r={size * 0.08}
            fill={crankColor}
          />
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  crankContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});

export default BicycleCrank;
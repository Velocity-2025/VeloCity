import React from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, withRepeat, Easing } from 'react-native-reanimated';
import Svg, { Circle, Line, G } from 'react-native-svg';

interface WheelProps {
  size: number;
  animatedValue: Animated.SharedValue<number>;
  spokesColor?: string;
  rimColor?: string;
  tireColor?: string;
}

const BicycleWheel: React.FC<WheelProps> = ({
  size,
  animatedValue,
  spokesColor = '#555',
  rimColor = '#DDD',
  tireColor = '#333',
}) => {
  // Create animated rotation style for the spokes
  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ rotate: `${animatedValue.value}deg` }],
    };
  });

  // Create spokes for the wheel
  const renderSpokes = () => {
    const spokes = [];
    const numSpokes = 12;
    const centerPoint = size / 2;
    const spokeLength = (size / 2) * 0.8;

    for (let i = 0; i < numSpokes; i++) {
      const angle = (i * 360) / numSpokes;
      spokes.push(
        <Line
          key={i}
          x1={centerPoint}
          y1={centerPoint}
          x2={centerPoint + spokeLength * Math.cos((angle * Math.PI) / 180)}
          y2={centerPoint + spokeLength * Math.sin((angle * Math.PI) / 180)}
          stroke={spokesColor}
          strokeWidth={1.5}
        />
      );
    }

    return spokes;
  };

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Tire */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={size / 2 - 1}
          fill="none"
          stroke={tireColor}
          strokeWidth={3}
        />
        
        {/* Rim */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={(size / 2) * 0.85}
          fill="none"
          stroke={rimColor}
          strokeWidth={2}
        />
      </Svg>

      <Animated.View style={[styles.spokesContainer, animatedStyle]}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <G>
            {renderSpokes()}
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={size / 10}
              fill={rimColor}
              stroke={spokesColor}
              strokeWidth={2}
            />
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  spokesContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});

export default BicycleWheel;
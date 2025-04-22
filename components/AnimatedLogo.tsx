import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  withSpring,
  Easing,
  withDelay,
} from 'react-native-reanimated';
import Svg, { Path, Circle, G } from 'react-native-svg';
import { useEffect, useState } from 'react';

interface ModernLogoProps {
  size?: number;
  color?: string;
  borderColor?: string;  // New border color prop
  borderWidth?: number;  // New border width prop
}

export default function ModernLogo({ size = 120, color = '#FF4B4B',borderColor = '#3498db', 
    borderWidth = 4  }: ModernLogoProps) {
  const AnimatedSvg = Animated.createAnimatedComponent(Svg);
  const AnimatedPath = Animated.createAnimatedComponent(Path);
  const AnimatedG = Animated.createAnimatedComponent(G);

  const wheelRotation = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: withRepeat(
          withTiming('360deg', {
            duration: 10000,
            easing: Easing.linear,
          }),
          -1,
          true
        ),
      },
    ],
  }));

  const pedalRotation = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: withRepeat(
          withTiming('360deg', {
            duration: 4000,
            easing: Easing.linear,
          }),
          -1,
          true
        ),
      },
    ],
  }));

  const frameAnimation = useAnimatedStyle(() => ({
    transform: [
      {
        scale: withRepeat(
          withSequence(
            withTiming(1, { duration: 1000 }),
            withSpring(1.03),
            withTiming(1, { duration: 1000 })
          ),
          -1,
          true
        ),
      },
    ],
  }));

  return (
    <Animated.View style={[styles.container, frameAnimation]}>
      <AnimatedSvg width={size} height={size} viewBox="0 0 120 120">
        {/* Back Wheel */}
        <AnimatedG animatedProps={wheelRotation}>
          <Circle
            cx="30"
            cy="85"
            r="20"
            stroke={color}
            strokeWidth="3"
            fill="none"
          />
          {/* Back Wheel Spokes */}
          {[0, 60, 120].map((angle) => (
            <Path
              key={`back-${angle}`}
              d={`M30 85 L${30 + 18 * Math.cos((angle * Math.PI) / 180)} ${
                85 + 18 * Math.sin((angle * Math.PI) / 180)
              }`}
              stroke={color}
              strokeWidth="2"
              strokeLinecap="round"
            />
          ))}
        </AnimatedG>

        {/* Front Wheel */}
        <AnimatedG animatedProps={wheelRotation}>
          <Circle
            cx="90"
            cy="85"
            r="20"
            stroke={color}
            strokeWidth="3"
            fill="none"
          />
          {/* Front Wheel Spokes */}
          {[0, 60, 120].map((angle) => (
            <Path
              key={`front-${angle}`}
              d={`M90 85 L${90 + 18 * Math.cos((angle * Math.PI) / 180)} ${
                85 + 18 * Math.sin((angle * Math.PI) / 180)
              }`}
              stroke={color}
              strokeWidth="2"
              strokeLinecap="round"
            />
          ))}
        </AnimatedG>

        {/* Bicycle Frame */}
        <Path
          d="M30 85 L60 45 L90 85 M60 45 L75 25 M75 25 L90 85"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        {/* Handlebar */}
        <Path
          d="M75 25 C80 25, 85 30, 85 35"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />

        {/* Pedal System */}
        <AnimatedG animatedProps={pedalRotation}>
          <Circle
            cx="60"
            cy="65"
            r="8"
            stroke={color}
            strokeWidth="3"
            fill="none"
          />
          <Path
            d="M60 57 L60 73"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </AnimatedG>

        {/* Seat */}
        <Path
          d="M60 45 L55 40"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
        />
      </AnimatedSvg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
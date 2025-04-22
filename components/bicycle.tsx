import React, { useEffect } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withRepeat, 
  withTiming, 
  Easing,
  withSequence,
  withDelay
} from 'react-native-reanimated';
import Svg, { Path, G } from 'react-native-svg';
import BicycleWheel from './BicycleWheel';
import BicycleCrank from './BicycleCrank';


const { width } = Dimensions.get('window');

interface BicycleAnimationProps {
  width?: number;
  height?: number;
  primaryColor?: string;
  secondaryColor?: string;
}

const BicycleAnimation: React.FC<BicycleAnimationProps> = ({
  width: propWidth = width * 0.7,
  height: propHeight = 180,
  primaryColor = '#2980b9',
  secondaryColor = '#3498db',
}) => {
  const rotation = useSharedValue(0);
  const bounceY = useSharedValue(0);
  const tiltAngle = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 2000, easing: Easing.linear }), 
      -1,
      false
    );

    bounceY.value = withRepeat(
      withSequence(
        withTiming(5, { duration: 1000, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 1000, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      true
    );

    tiltAngle.value = withRepeat(
      withSequence(
        withTiming(2, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        withTiming(-2, { duration: 1500, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
  }, []);

  const bicycleStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateY: bounceY.value },
        { rotate: `${tiltAngle.value}deg` }
      ],
    };
  });

  const wheelSize = Math.min(propHeight * 0.7, propWidth * 0.35);
  const frameHeight = propHeight * 0.9;
  const frameWidth = propWidth * 0.8;

  return (
    <View style={[styles.container, { width: propWidth, height: propHeight }]}>
      <Animated.View style={[styles.bicycleContainer, bicycleStyle]}>
        <Svg width={frameWidth} height={frameHeight} viewBox={`0 0 ${frameWidth} ${frameHeight}`}>
          <G>
            {/* Frame components */}
            <Path
              d={`M${frameWidth * 0.32} ${frameHeight * 0.35} L${frameWidth * 0.7} ${frameHeight * 0.35}`}
              stroke={primaryColor}
              strokeWidth={4}
              strokeLinecap="round"
            />
            
            <Path
              d={`M${frameWidth * 0.32} ${frameHeight * 0.35} L${frameWidth * 0.5} ${frameHeight * 0.67}`}
              stroke={primaryColor}
              strokeWidth={4}
              strokeLinecap="round"
            />
            
            <Path
              d={`M${frameWidth * 0.5} ${frameHeight * 0.67} L${frameWidth * 0.7} ${frameHeight * 0.35}`}
              stroke={primaryColor}
              strokeWidth={4}
              strokeLinecap="round"
            />
            
            <Path
              d={`M${frameWidth * 0.7} ${frameHeight * 0.35} L${frameWidth * 0.78} ${frameHeight * 0.67}`}
              stroke={primaryColor}
              strokeWidth={3}
              strokeLinecap="round"
            />
            
            <Path
              d={`M${frameWidth * 0.5} ${frameHeight * 0.67} L${frameWidth * 0.78} ${frameHeight * 0.67}`}
              stroke={primaryColor}
              strokeWidth={3}
              strokeLinecap="round"
            />
            
            <Path
              d={`M${frameWidth * 0.32} ${frameHeight * 0.35} L${frameWidth * 0.25} ${frameHeight * 0.51}`}
              stroke={primaryColor}
              strokeWidth={4}
              strokeLinecap="round"
            />
            
            {/* Handlebar */}
            <G transform="translate(40, -5)">
            <Path
              d={`
                M${frameWidth * 0.05} ${frameHeight * 0.35}
                C${frameWidth * 0.2} ${frameHeight * 0.32},
                  ${frameWidth * 0.27} ${frameHeight * 0.33},
                  ${frameWidth * 0.15} ${frameHeight * 0.37}
                L${frameWidth * 0.13} ${frameHeight * 0.4}
                C${frameWidth * 0.12} ${frameHeight * 0.42},
                  ${frameWidth * 0.11} ${frameHeight * 0.44},
                  ${frameWidth * 0.12} ${frameHeight * 0.46}
              `}
              stroke={secondaryColor}
              strokeWidth={3}
              strokeLinecap="round"
            />
            
            <Path
              d={`
                M${frameWidth * 0.12} ${frameHeight * 0.46}
                C${frameWidth * 0.115} ${frameHeight * 0.47},
                  ${frameWidth * 0.11} ${frameHeight * 0.48},
                  ${frameWidth * 0.11} ${frameHeight * 0.49}
              `}
              stroke="#333"
              strokeWidth={4}
              strokeLinecap="round"
            />
            </G>
            
            {/* Enhanced Racing Bike Seat */}
            {/* Seat Post */}
            <Path
              d={`
                M${frameWidth * 0.7} ${frameHeight * 0.35}
                L${frameWidth * 0.7} ${frameHeight * 0.32}
              `}
              stroke="#333"
              strokeWidth={3}
              strokeLinecap="round"
            />
            
            {/* Main Seat Body */}
            <Path
              d={`
                M${frameWidth * 0.68} ${frameHeight * 0.32}
                C${frameWidth * 0.69} ${frameHeight * 0.31},
                  ${frameWidth * 0.71} ${frameHeight * 0.305},
                  ${frameWidth * 0.73} ${frameHeight * 0.305}
                L${frameWidth * 0.8} ${frameHeight * 0.305}
                C${frameWidth * 0.82} ${frameHeight * 0.305},
                  ${frameWidth * 0.84} ${frameHeight * 0.31},
                  ${frameWidth * 0.85} ${frameHeight * 0.315}
                C${frameWidth * 0.86} ${frameHeight * 0.32},
                  ${frameWidth * 0.86} ${frameHeight * 0.325},
                  ${frameWidth * 0.85} ${frameHeight * 0.33}
                L${frameWidth * 0.83} ${frameHeight * 0.335}
                C${frameWidth * 0.81} ${frameHeight * 0.34},
                  ${frameWidth * 0.79} ${frameHeight * 0.34},
                  ${frameWidth * 0.77} ${frameHeight * 0.34}
                L${frameWidth * 0.7} ${frameHeight * 0.34}
                C${frameWidth * 0.69} ${frameHeight * 0.34},
                  ${frameWidth * 0.68} ${frameHeight * 0.335},
                  ${frameWidth * 0.68} ${frameHeight * 0.32}
              `}
              stroke="#1a1a1a"
              strokeWidth={2}
              fill="#2c2c2c"
            />
            
            {/* Seat Padding Details */}
            <Path
              d={`
                M${frameWidth * 0.73} ${frameHeight * 0.308}
                C${frameWidth * 0.95} ${frameHeight * 0.315},
                  ${frameWidth * 0.77} ${frameHeight * 0.318},
                  ${frameWidth * 0.79} ${frameHeight * 0.315}
              `}
              stroke="#404040"
              strokeWidth={1}
              fill="none"
            />
            
            <Path
              d={`
                M${frameWidth * 0.75} ${frameHeight * 0.312}
                C${frameWidth * 0.77} ${frameHeight * 0.319},
                  ${frameWidth * 0.79} ${frameHeight * 0.322},
                  ${frameWidth * 0.81} ${frameHeight * 0.319}
              `}
              stroke="#404040"
              strokeWidth={1}
              fill="none"
            />
            
            {/* Seat Rails */}
            <Path
              d={`
                M${frameWidth * 0.7} ${frameHeight * 0.335}
                L${frameWidth * 0.83} ${frameHeight * 0.335}
              `}
              stroke="#666"
              strokeWidth={1}
            />
          </G>
        </Svg>

        <View style={[styles.wheel, { left: frameWidth * 0.1, bottom: frameHeight * 0.08 }]}>
          <BicycleWheel size={wheelSize} animatedValue={rotation} />
        </View>

        <View style={[styles.wheel, { right: frameWidth * 0.1, bottom: frameHeight * 0.08 }]}>
          <BicycleWheel size={wheelSize} animatedValue={rotation} />
        </View>

        <View style={[styles.crank, { left: frameWidth * 0.4, bottom: frameHeight * 0.28 }]}>
          <BicycleCrank size={wheelSize * 0.8} animatedValue={rotation} />
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  bicycleContainer: {
    position: 'relative',
    width: '100%',
    height: '100%',
  },
  wheel: {
    position: 'absolute',
  },
  crank: {
    position: 'absolute',
  },
});

export default BicycleAnimation;
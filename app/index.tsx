import { useCallback, useEffect } from 'react';
import { StyleSheet, View, Text, Image, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, {
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withSequence,
  withTiming,
  useSharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts, Poppins_700Bold, Poppins_500Medium } from '@expo-google-fonts/poppins';
import { TouchableOpacity } from 'react-native-gesture-handler';
// import AnimatedLogo from '../components/AnimatedLogo';



const { width, height } = Dimensions.get('window');

export default function Welcome() {
  const [fontsLoaded] = useFonts({
    'Poppins-Bold': Poppins_700Bold,
    'Poppins-Medium': Poppins_500Medium,
  });

  const titleScale = useSharedValue(1);
  const buttonScale = useSharedValue(1);
  const bikePosition = useSharedValue(0);

  useEffect(() => {
    // Animate title with a subtle pulse
    titleScale.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 1000 }),
        withTiming(1, { duration: 1000 })
      ),
      -1,
      true
    );

    // Animate bike position
    bikePosition.value = withRepeat(
      withSequence(
        withSpring(-20),
        withSpring(20)
      ),
      -1,
      true
    );
  }, []);

  const titleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: titleScale.value }],
  }));

  const bikeStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: bikePosition.value },
      { translateY: withSpring(Math.sin(Date.now() / 1000) * 10) },
    ],
  }));

  const handleGetStarted = useCallback(() => {
    buttonScale.value = withSequence(
      withSpring(0.95),
      withSpring(1)
    );
    setTimeout(() => router.push('/auth'), 200);
  }, []);

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  if (!fontsLoaded) {
    return null;
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Image
        //source={require('../assets/images/cycling.jpeg')}
        style={styles.backgroundImage}
      />
      <LinearGradient
        colors={['rgba(0,0,0,0.7)', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.7)']}
        style={styles.gradient}
      />

      <View style={styles.content}>
        <Animated.View style={[styles.titleContainer, titleStyle]}>
          {/* <AnimatedLogo size={120} color="#e8f48c" borderColor='#0ff' borderWidth={4} /> */}
          <Text style={styles.title}>VeloCity</Text>
          <Text style={styles.caption}>Ride the Future</Text>
        </Animated.View>

        <Animated.Image
          source={require('../assets/images/bike.png')}
          style={[styles.bikeImage, bikeStyle]}
        />

        <TouchableOpacity onPress={handleGetStarted} activeOpacity={0.8}>
          <Animated.View style={[styles.button, buttonStyle]}>
            <Text style={styles.buttonText}>Get Started</Text>
          </Animated.View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#00bfff',
  },
  backgroundImage: {
    position: 'absolute',
    width,
    height,
    resizeMode: 'cover',
  },
  gradient: {
    position: 'absolute',
    width,
    height,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 100,
  },
  titleContainer: {
    alignItems: 'center',
  },
  title: {
    fontFamily: 'Poppins-Bold',
    fontSize: 48,
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 5,
  },
  caption: {
    fontFamily: 'Poppins-Medium',
    fontSize: 20,
    color: '#fff',
    marginTop: 10,
    opacity: 0.9,
  },
  bikeImage: {
    width: width * 0.8,
    height: height * 0.3,
    resizeMode: 'contain',
  },
  button: {
    backgroundColor: '#e8f48c',
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  buttonText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 18,
    color: '#000',
    textAlign: 'center',
  },
});
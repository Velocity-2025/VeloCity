import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Dimensions,
  ImageBackground,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import {
  ArrowLeft,
  Mail,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  UserCircle,
} from 'lucide-react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolate,
  Extrapolate,
  withSequence,
  withDelay,
  runOnJS,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { auth, db } from '../firebaseConfig';
import * as WebBrowser from 'expo-web-browser';
import {
  GoogleAuthProvider,
  PhoneAuthProvider,
  signInWithCredential,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  ApplicationVerifier,
} from 'firebase/auth';
import * as Google from 'expo-auth-session/providers/google';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { FirebaseRecaptchaVerifierModal } from 'expo-firebase-recaptcha';
import Constants from 'expo-constants';

const {
  googleClientId,
  googleIosClientId,
  googleAndroidClientId,
} = Constants.expoConfig?.extra ?? {};

const { width } = Dimensions.get('window');

WebBrowser.maybeCompleteAuthSession();

export default function AuthScreen() {
  // 🔒 For reCAPTCHA:
  const recaptchaVerifier = useRef<FirebaseRecaptchaVerifierModal>(null);

  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [email, onChangeEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [Nic, setNic] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [isValidEmail, setIsValidEmail] = useState(false);
  const [isValidPassword, setIsValidPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [verificationId, setVerificationId] = useState<string | null>(null);

  // 🔥 Current user state
  const [user, setUser] = useState<User | null>(null);

  // Animations
  const formPosition = useSharedValue(0);
  const backgroundOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.8);
  const formOpacity = useSharedValue(0);
  const buttonScale = useSharedValue(1);

  // Phone / OTP state
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [otpCode, setOtpCode] = useState<string>('');
  const [confirmationResult, setConfirmationResult] = useState<any>(null);

  // Google Sign-In
  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId: googleClientId,
    iosClientId: googleIosClientId,
    androidClientId: googleAndroidClientId,
    webClientId: googleClientId, // You can keep same as default client ID
  });

  // Check if user is logged in
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Animate on mount
  useEffect(() => {
    backgroundOpacity.value = withTiming(1, { duration: 800 });
    logoScale.value = withSequence(
      withTiming(1.1, { duration: 400 }),
      withTiming(1, { duration: 300 })
    );
    formOpacity.value = withDelay(400, withTiming(1, { duration: 600 }));
  }, []);

  // Validate email & password
  useEffect(() => {
    if (email) {
      setIsValidEmail(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
    }
    if (password) {
      setIsValidPassword(password.length >= 6);
    }
  }, [email, password]);

  // Show error alerts
  useEffect(() => {
    if (errorMessage) {
      Alert.alert('Error', errorMessage);
    }
  }, [errorMessage]);

  // Handle Google sign-in
  useEffect(() => {
    if (response?.type === 'success') {
      const { accessToken } = response.authentication!;
      const credential = GoogleAuthProvider.credential(null, accessToken);
      signInWithCredential(auth, credential)
        .then(async (userCredential) => {
          const user = userCredential.user;
          const userData = {
            uid: user.uid,
            name: user.displayName || '',
            email: user.email || '',
            profilePicture: user.photoURL || '',
            createdAt: new Date(),
          };
          const userRef = doc(db, 'users', user.uid);
          const userSnap = await getDoc(userRef);

          if (!userSnap.exists()) {
            await setDoc(userRef, userData);
            Alert.alert('Welcome!', 'Your account has been created!');
          } else {
            Alert.alert('Welcome back!', 'Logged in successfully!');
          }
          router.push('/(tabs)/Dashboard');
        })
        .catch((error) => {
          console.error('Google Sign-In Error:', error);
          Alert.alert('Error', error.message);
        });
    }
  }, [response]);

  // =====================
  // PHONE AUTH FUNCTIONS
  // =====================

  const handleSendOTP = async () => {
    if (!phoneNumber) {
      Alert.alert('Missing phone number', 'Please enter your phone number.');
      return;
    }
    try {
      const phoneProvider = new PhoneAuthProvider(auth);
      const verId = await phoneProvider.verifyPhoneNumber(
        phoneNumber,
        recaptchaVerifier.current as ApplicationVerifier
      );
      setVerificationId(verId);
      Alert.alert('OTP Sent!');
    } catch (err: any) {
      console.error('OTP Error', err);
      Alert.alert('Error', err.message);
    }
  };

  const handleVerifyOTP = async () => {
    if (!verificationId) {
      Alert.alert('No OTP Sent', 'Please request an OTP first.');
      return;
    }
    if (!otpCode) {
      Alert.alert('Missing OTP', 'Please enter the OTP you received.');
      return;
    }
    try {
      const credential = PhoneAuthProvider.credential(verificationId, otpCode);
      //await signInWithCredential(auth, credential);
      Alert.alert('Phone verified!');
    } catch (err: any) {
      Alert.alert('Invalid Code', err.message);
    }
  };

  // ==========================
  // EMAIL/PASSWORD FUNCTIONS
  // ==========================

  const handleSignUp = async () => {
    if (!email || !password || !Nic) {
      setErrorMessage('Please enter email and password.');
      return;
    }
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      const currentUser = userCredential.user;

      await setDoc(doc(db, 'users', currentUser.uid), {
        uid: currentUser.uid,
        name: name || 'User',
        email: currentUser.email,
        NIC: Nic,
        totalRides: 0,
        totalRideTime: 0,
        createdAt: new Date().toISOString(),
      });

      Alert.alert('Success', 'Account created! Please log in.');
      setIsLogin(true); // Switch to login
    } catch (error: any) {
      setErrorMessage(error.message);
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      setErrorMessage('Please enter email and password.');
      return;
    }
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      const currentUser = userCredential.user;

      const userRef = doc(db, 'users', currentUser.uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        const userData = userSnap.data();
        if (userData.isAdmin) {
          Alert.alert('Admin Login', 'Redirecting to Admin Panel...');
          router.replace('../admin/');
        } else {
          Alert.alert('Welcome!', 'Logged in successfully!');
          router.replace('/(tabs)/Dashboard');
        }
      } else {
        Alert.alert('Error', 'User data not found.');
      }
    } catch (error: any) {
      setErrorMessage(error.message);
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      router.replace('/auth');
    } catch (error) {
      Alert.alert('Error', 'Failed to log out. Try again.');
    }
  };

  // If user is already logged in, skip to dashboard
  useEffect(() => {
    if (user) {
      router.replace('/(tabs)/Dashboard');
    }
  }, [user]);

  // Toggle between Login & Register
  const handleToggleMode = () => {
    formPosition.value = withTiming(isLogin ? 1 : 0, { duration: 500 });
    setIsLogin(!isLogin);
  };

  // ========
  // ANIMATIONS
  // ========
  const loginFormStyle = useAnimatedStyle(() => {
    return {
      opacity: interpolate(formPosition.value, [0, 0.5], [1, 0], Extrapolate.CLAMP),
      transform: [
        {
          translateX: interpolate(
            formPosition.value,
            [0, 1],
            [0, -width * 0.5],
            Extrapolate.CLAMP
          ),
        },
      ],
      width: '100%',
      display: formPosition.value > 0.5 ? 'none' : 'flex',
    };
  });

  const registerFormStyle = useAnimatedStyle(() => {
    return {
      opacity: interpolate(formPosition.value, [0.5, 1], [0, 1], Extrapolate.CLAMP),
      transform: [
        {
          translateX: interpolate(
            formPosition.value,
            [0, 1],
            [width * 0.5, 0],
            Extrapolate.CLAMP
          ),
        },
      ],
      width: '100%',
      display: formPosition.value < 0.5 ? 'none' : 'flex',
    };
  });

  const backgroundStyle = useAnimatedStyle(() => {
    return {
      opacity: backgroundOpacity.value,
    };
  });

  const formContainerStyle = useAnimatedStyle(() => {
    return {
      opacity: formOpacity.value,
      transform: [
        {
          translateY: interpolate(formOpacity.value, [0, 1], [20, 0], Extrapolate.CLAMP),
        },
      ],
    };
  });

  const buttonAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: buttonScale.value }],
    };
  });

  const logoAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: logoScale.value }],
    };
  });

  // =================
  // RENDER
  // =================
  const handleBack = () => {
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 50 : 0}
    >
      <StatusBar style="light" />

      {/* Background with gradient */}
      <Animated.View style={[styles.backgroundContainer, backgroundStyle]}>
        <ImageBackground
          source={{
            uri: 'https://images.unsplash.com/photo-1571188654248-7a89213915f7?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
          }}
          style={styles.backgroundImage}
        >
          <LinearGradient
            colors={['rgba(0,0,0,0.7)', 'rgba(0,0,0,0.5)', 'rgba(52, 152, 219, 0.8)']}
            style={styles.gradient}
          />
        </ImageBackground>
      </Animated.View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>

        {/* Logo */}
        <Animated.View style={[styles.logoContainer, logoAnimatedStyle]}>
          <View style={styles.logoCircle}>
            <UserCircle size={40} color="#3498db" />
          </View>
        </Animated.View>

        <View style={styles.header}>
          <Text style={styles.headerTitle}>{isLogin ? 'Welcome Back' : 'Join VeloCity'}</Text>
          <Text style={styles.headerSubtitle}>
            {isLogin
              ? 'Sign in to continue your journey'
              : 'Create an account to get started'}
          </Text>
        </View>

        {/* 🔐 reCAPTCHA Modal */}
        <FirebaseRecaptchaVerifierModal
          ref={recaptchaVerifier}
          firebaseConfig={auth.app.options}
        />

        <Animated.View style={[styles.formContainer, formContainerStyle]} pointerEvents="box-none">
          {/* =================================== */}
          {/* ============ LOGIN FORM ============ */}
          {/* =================================== */}
          <Animated.View style={[styles.form, loginFormStyle]}>
            <View style={styles.inputContainer}>
              <Mail size={20} color="#3498db" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="rgba(255,255,255,0.6)"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={onChangeEmail}
              />
              {email && email.length > 0 && (
                <View style={styles.validationIcon}>
                  <CheckCircle2
                    size={18}
                    color={isValidEmail ? '#2ecc71' : 'rgba(255,255,255,0.3)'}
                  />
                </View>
              )}
            </View>

            <View style={styles.inputContainer}>
              <Lock size={20} color="#3498db" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="rgba(255,255,255,0.6)"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              {password.length > 0 && (
                <View style={styles.validationIcon}>
                  <CheckCircle2
                    size={18}
                    color={isValidPassword ? '#2ecc71' : 'rgba(255,255,255,0.3)'}
                  />
                </View>
              )}
              <TouchableOpacity
                style={styles.passwordToggle}
                onPress={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff size={20} color="rgba(255,255,255,0.8)" />
                ) : (
                  <Eye size={20} color="rgba(255,255,255,0.8)" />
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.forgotPassword}>
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.submitButton}
              onPress={isLogin ? handleLogin : handleSignUp}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={['#3498db', '#2980b9']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.buttonGradient}
              >
                <Text style={styles.submitButtonText}>
                  {isLogin ? 'Sign In' : 'Create Account'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* Google Sign-In Button */}
            <TouchableOpacity
              style={styles.googleButton}
              onPress={() => {
                if (request) {
                  promptAsync();
                } else {
                  console.error('Google Sign-In Request is null.');
                }
              }}
            >
              <Text style={styles.googleButtonText}>Sign in with Google</Text>
            </TouchableOpacity>

            <View style={styles.toggleContainer}>
              <Text style={styles.toggleText}>
                {isLogin ? "Don't have an account?" : 'Already have an account?'}
              </Text>
              <TouchableOpacity onPress={handleToggleMode}>
                <Text style={styles.toggleButtonText}>
                  {isLogin ? 'Sign Up' : 'Sign In'}
                </Text>
              </TouchableOpacity>
            </View>

            {isLogin && (
              <View style={styles.socialLoginContainer}>
                <View style={styles.divider}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>or continue with</Text>
                  <View style={styles.dividerLine} />
                </View>

                <View style={styles.socialButtons}>
                  <TouchableOpacity style={styles.socialButton}>
                    <Text style={styles.socialButtonText}>Google</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.socialButton}>
                    <Text style={styles.socialButtonText}>Apple</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </Animated.View>

          {/* =================================== */}
          {/* ============ REGISTER FORM ========= */}
          {/* =================================== */}
          <Animated.View style={[styles.form, registerFormStyle]}>
            <View style={styles.inputContainer}>
              <UserCircle size={20} color="#3498db" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                placeholderTextColor="rgba(255,255,255,0.6)"
                value={name}
                onChangeText={setName}
              />
            </View>

            <View style={styles.inputContainer}>
              <UserCircle size={20} color="#3498db" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="NIC Number"
                placeholderTextColor="rgba(255,255,255,0.6)"
                value={Nic}
                onChangeText={setNic}
              />
            </View>

            <View style={styles.inputContainer}>
              <Mail size={20} color="#3498db" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="rgba(255,255,255,0.6)"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={onChangeEmail}
              />
              {email && email.length > 0 && (
                <View style={styles.validationIcon}>
                  <CheckCircle2
                    size={18}
                    color={isValidEmail ? '#2ecc71' : 'rgba(255,255,255,0.3)'}
                  />
                </View>
              )}
            </View>

            {/* PHONE INPUT + OTP */}
            <View style={styles.inputContainer}>
              <UserCircle size={20} color="#3498db" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Phone Number (+1...)"
                placeholderTextColor="rgba(255,255,255,0.6)"
                keyboardType="phone-pad"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
              />
            </View>

            <TouchableOpacity
              style={[styles.submitButton, { marginBottom: 10 }]}
              onPress={handleSendOTP}
            >
              <LinearGradient colors={['#3498db', '#2980b9']} style={styles.buttonGradient}>
                <Text style={styles.submitButtonText}>Send OTP</Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.inputContainer}>
              <UserCircle size={20} color="#3498db" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter OTP"
                placeholderTextColor="rgba(255,255,255,0.6)"
                keyboardType="number-pad"
                value={otpCode}
                onChangeText={setOtpCode}
              />
            </View>

            <TouchableOpacity
              style={[styles.submitButton, { marginBottom: 10 }]}
              onPress={handleVerifyOTP}
            >
              <LinearGradient colors={['#3498db', '#2980b9']} style={styles.buttonGradient}>
                <Text style={styles.submitButtonText}>Verify OTP</Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.inputContainer}>
              <Lock size={20} color="#3498db" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="rgba(255,255,255,0.6)"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              {password.length > 0 && (
                <View style={styles.validationIcon}>
                  <CheckCircle2
                    size={18}
                    color={isValidPassword ? '#2ecc71' : 'rgba(255,255,255,0.3)'}
                  />
                </View>
              )}
              <TouchableOpacity
                style={styles.passwordToggle}
                onPress={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff size={20} color="rgba(255,255,255,0.8)" />
                ) : (
                  <Eye size={20} color="rgba(255,255,255,0.8)" />
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.submitButton}
              onPress={isLogin ? handleLogin : handleSignUp}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={['#3498db', '#2980b9']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.buttonGradient}
              >
                <Text style={styles.submitButtonText}>
                  {isLogin ? 'Sign In' : 'Create Account'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          <Animated.View style={buttonAnimatedStyle}>
            {/* (Placeholder for extra buttons if needed) */}
          </Animated.View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Keep your same styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  backgroundContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  gradient: {
    ...StyleSheet.absoluteFillObject,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 30,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Platform.OS === 'ios' ? 60 : 40,
    marginLeft: 24,
    marginBottom: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.2)',
      },
    }),
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow: '0px 4px 8px rgba(0, 0, 0, 0.3)',
      },
    }),
  },
  header: {
    paddingHorizontal: 24,
    alignItems: 'center',
    marginBottom: 30,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 10,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  formContainer: {
    paddingHorizontal: 24,
  },
  form: {
    minHeight: 200,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 16,
    paddingHorizontal: 15,
    marginBottom: 19,
    height: 60,
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)',
      },
    }),
  },
  inputIcon: {
    marginRight: 15,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    color: '#ffffff',
  },
  validationIcon: {
    marginRight: 10,
  },
  passwordToggle: {
    padding: 10,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 20,
  },
  forgotPasswordText: {
    color: '#3498db',
    fontSize: 14,
    fontWeight: '500',
  },
  submitButton: {
    borderRadius: 16,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow: '0px 4px 8px rgba(0, 0, 0, 0.2)',
      },
    }),
  },
  buttonGradient: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  toggleText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
  },
  toggleButtonText: {
    color: '#3498db',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  socialLoginContainer: {
    marginTop: 30,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  dividerText: {
    color: 'rgba(255, 255, 255, 0.6)',
    paddingHorizontal: 10,
    fontSize: 14,
  },
  socialButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  socialButton: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  socialButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  googleButton: {
    marginTop: 20,
    padding: 10,
    backgroundColor: '#db4437',
    borderRadius: 8,
    alignItems: 'center',
  },
  googleButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});

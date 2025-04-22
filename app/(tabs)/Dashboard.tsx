import React, { useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  Platform,
  RefreshControl,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';

import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withTiming,
  interpolate,
  Extrapolate,
  withDelay,
} from 'react-native-reanimated';
import { Navigation, Battery, Wifi, MapPin, Clock, Sun, BellElectric, CloudLightning, Zap, Lock } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { auth, db } from "../../firebaseConfig";
import { useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { getDatabase, ref, onValue } from "firebase/database";
import { Timestamp } from 'firebase/firestore';
import { registerForPushNotificationsAsync } from "../../utils/notifications";
import BicycleAnimation from '../../components/bicycle';



const { width } = Dimensions.get('window');



export default function HomeScreen() {
  const router = useRouter();
  const scrollY = useSharedValue(0);
  const bikeRotation = useSharedValue(0);
  const bikeScale = useSharedValue(1);
  const featuresOpacity = useSharedValue(0);
  const nearbyOpacity = useSharedValue(0);
  const statsOpacity = useSharedValue(0);

  // 🔥 Store User Data
  const [userName, setUserName] = useState("User");
  const [totalRides, setTotalRides] = useState(0);
  const [totalKm, setTotalKm] = useState(0);
  const [TotalRideTime, setTotalRideTime] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [stations, setStations] = useState<any[]>([]);
  const [hasActiveSubscription, setHasActiveSubscription] = useState(false);
  const [currentPlan, setCurrentPlan] = useState<string | null>(null);
  const [subscriptionEnds, setSubscriptionEnds] = useState<Date | null>(null);


  // const bicycleStations = [
  //   { id: '1', name: 'University of Moratuwa Station', latitude: 6.7952, longitude: 79.9005 },
  //   { id: '2', name: 'Piliyandala Station', latitude: 6.7999, longitude: 79.9249 },
  //   { id: '3', name: 'Moratuwa Station', latitude: 6.7730, longitude: 79.8816 },
  //   { id: '4', name: 'Katubedda Junction Station', latitude: 6.7974, longitude: 79.8890 },
  // ];

  // Animation for the bike
  useEffect(() => {
    bikeRotation.value = withRepeat(
      withTiming(10, { duration: 2000 }),
      -1,
      true
    );
    bikeScale.value = withRepeat(
      withTiming(1.05, { duration: 1500 }),
      -1,
      true
    );
    featuresOpacity.value = withDelay(300, withTiming(1, { duration: 800 }));
    nearbyOpacity.value = withDelay(600, withTiming(1, { duration: 800 }));
    statsOpacity.value = withDelay(900, withTiming(1, { duration: 800 }));
  }, []);

  useEffect(() => {
    const dbRef = ref(getDatabase(), "stations");
  
    const unsubscribe = onValue(dbRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const parsed = Object.entries(data).map(([id, station]: [string, any]) => {
          const locks = station.locks || {};
          const available = Object.values(locks).filter(
            (lock: any) => lock.bicycleId !== null && lock.bicycleId !== undefined
          ).length;
  
          return {
            id,
            name: station.name || "Unnamed Station",
            latitude: station.latitude,
            longitude: station.longitude,
            availableBicycles: available,
          };
        });
        setStations(parsed);
      }
    });
  
    return () => unsubscribe();
  }, []);
  


  const fetchUserData = async () => {
    const user = auth.currentUser;
    if (user) {
      const userDocRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userDocRef);

      if (userSnap.exists()) {
        const userData = userSnap.data();
        setUserName(userData.name || "User");
        setTotalRides(userData.totalRides || 0);
        setTotalKm(userData.totalKm || 0);
        setTotalRideTime(userData.totalRideTime || 0);

        const now = new Date();
        const expiry = userData.subscriptionEnds?.toDate?.() || userData.subscriptionEnds;
        if (expiry && expiry > now) {
          setHasActiveSubscription(true);
          setCurrentPlan(userData.currentPlan || null);
          setSubscriptionEnds(new Date(expiry));
        } else {
          setHasActiveSubscription(false);
          setCurrentPlan(null);
          setSubscriptionEnds(null);
        }
      }
    }
  };

  // 🛑 Fetch user details from Firestore
  useEffect(() => {
    fetchUserData();
    registerForPushNotificationsAsync();
  }, []);

  // Refresh function for pull-to-refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchUserData();
    setRefreshing(false);
  }, []);

  const bikeAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { rotate: `${bikeRotation.value}deg` },
        { scale: bikeScale.value },
      ],
    };
  });

  const featuresAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: featuresOpacity.value,
      transform: [
        { translateY: interpolate(featuresOpacity.value, [0, 1], [20, 0]) },
      ],
    };
  });

  const nearbyAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: nearbyOpacity.value,
      transform: [
        { translateY: interpolate(nearbyOpacity.value, [0, 1], [20, 0]) },
      ],
    };
  });

  const formatTime = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  const statsAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: statsOpacity.value,
      transform: [
        { translateY: interpolate(statsOpacity.value, [0, 1], [20, 0]) },
      ],
    };
  });

  const headerAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: interpolate(
        scrollY.value,
        [0, 100],
        [1, 0.8],
        Extrapolate.CLAMP
      ),
      transform: [
        {
          translateY: interpolate(
            scrollY.value,
            [0, 100],
            [0, -20],
            Extrapolate.CLAMP
          ),
        },
      ],
    };
  });

  const handleScroll = (event: { nativeEvent: { contentOffset: { y: number; }; }; }) => {
    scrollY.value = event.nativeEvent.contentOffset.y;
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />} // ✅ Fixed placement
      >
        
        <LinearGradient
          colors={['#3498db', '#2980b9']}
          style={styles.header}
        >
          <Animated.View style={[styles.headerContent, headerAnimatedStyle]}>
            <Text style={styles.greeting}>Good Morning,</Text>
            <Text style={styles.userName}>{userName}</Text>

            {currentPlan && subscriptionEnds && (
                <View style={{
                  backgroundColor: "#ecf0f1",
                  borderRadius: 12,
                  padding: 12,
                  marginTop: 10,
                }}>
                  <Text style={{ fontWeight: "bold", color: "#2c3e50" }}>
                    🛡️ Active Plan: {currentPlan}
                  </Text>
                  <Text style={{ color: "#34495e", marginTop: 4 }}>
                    Expires on: {subscriptionEnds.toDateString()}
                  </Text>

                  {Math.ceil((subscriptionEnds.getTime() - Date.now()) / (1000 * 60 * 60 * 24)) <= 2 && (
                    <Text style={{ marginTop: 6, color: "#e74c3c", fontWeight: "bold" }}>
                      ⚠️ Your plan expires soon. Renew now to avoid interruption.
                    </Text>
                  )}
                </View>
              )}


            <TouchableOpacity
              style={{
                alignSelf: 'flex-start',
                marginTop: 10,
                paddingVertical: 6,
                paddingHorizontal: 14,
                backgroundColor: '#ffffff',
                borderRadius: 20,
              }}
              onPress={() => router.push('/Subscriptions')}
            >
              <Text style={{ color: '#3498db', fontWeight: 'bold' }}>Subscriptions</Text>
            </TouchableOpacity>

            
            <View style={styles.heroContainer}>
              {/* <Animated.View style={[styles.bikeImageContainer, bikeAnimatedStyle]}>
                <Image
                  source={require("../../assets/images/svgviewer-output-2.svg")}
                  style={styles.bikeImage}
                  resizeMode="contain"
                />
              </Animated.View> */}
              <BicycleAnimation />
              
              
              <TouchableOpacity
                style={styles.rentButton}
                onPress={() => {
                  if (hasActiveSubscription) {
                    router.push("/explore");
                  } else {
                    router.push("/Subscriptions");
                  }
                }}
              >
                <Text style={styles.rentButtonText}>Rent Now</Text>
              </TouchableOpacity>

            </View>
          </Animated.View>
        </LinearGradient>

        <View style={styles.content}>
          <Animated.View style={[styles.section, featuresAnimatedStyle]}>
            <Text style={styles.sectionTitle}>Smart Features</Text>
            <View style={styles.featuresGrid}>
              <View style={styles.featureItem}>
                <View style={styles.featureIconContainer}>
                  <Wifi size={24} color="#3498db" />
                </View>
                <Text style={styles.featureText}>IoT Connected</Text>
              </View>
              <View style={styles.featureItem}>
                <View style={styles.featureIconContainer}>
                  <Zap size={24} color="#3498db" />
                </View>
                <Text style={styles.featureText}>Solar Powered</Text>
              </View>
              <View style={styles.featureItem}>
                <View style={styles.featureIconContainer}>
                  <Navigation size={24} color="#3498db" />
                </View>
                <Text style={styles.featureText}>GPS Tracking</Text>
              </View>
              <View style={styles.featureItem}>
                <View style={styles.featureIconContainer}>
                  <Lock size={24} color="#3498db" />
                </View>
                <Text style={styles.featureText}>Smart Lock</Text>
              </View>
            </View>
          </Animated.View>

          <Animated.View style={[styles.section, nearbyAnimatedStyle]}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Nearby Bicycle Stations</Text>
              <TouchableOpacity onPress={() => router.push("/explore")}>
                <Text style={styles.seeAllText}>See All</Text>
              </TouchableOpacity>
            </View>
            
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContainer} style={styles.stationScroll}>
  {stations.map((station) => (
    <TouchableOpacity
      key={station.id}
      style={styles.stationCard}
      onPress={() => router.push(`/explore?stationId=${station.id}`)} // Navigate to Explore with station ID
    >
      <Image
        source={require("../../assets/images/moratuwa.jpeg")}
        style={styles.stationImage}
      />
      <View style={styles.stationContent}>
        <Text style={styles.stationTitle}>{station.name}</Text>
        <View style={styles.stationDetails}>
          {/* <MapPin size={14} color="#3498db" />
          <Text style={styles.stationDetailText}>
            {station.latitude !== undefined && station.longitude !== undefined
              ? `${station.latitude.toFixed(4)}, ${station.longitude.toFixed(4)}`
              : "Location not available"}
          </Text> */}
        </View>
        <Text style={[styles.stationDetailText, { marginTop: 4 }]}>
          🚲 {station.availableBicycles} Available
        </Text>
      </View>
    </TouchableOpacity>
  ))}
</ScrollView>

          </Animated.View>

          <Animated.View style={[styles.section, statsAnimatedStyle]}>
            <Text style={styles.sectionTitle}>Your Stats</Text>
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
              <Text style={styles.statValue}>{totalRides}</Text>
                <Text style={styles.statLabel}>Total Rides</Text>
              </View>
              {/* <View style={styles.statDivider} />
              <View style={styles.statItem}>
              <Text style={styles.statValue}>{TotalRideTime}</Text>
                <Text style={styles.statLabel}>Kilometers</Text>
              </View> */}
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatTime(TotalRideTime)}</Text>
                <Text style={styles.statLabel}>Total Ride Time</Text>
              </View>
            </View>
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 30,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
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
  headerContent: {
    paddingHorizontal: 20,
  },
  greeting: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  userName: {
    fontSize: 28,
    color: '#ffffff',
    fontWeight: 'bold',
    marginBottom: 20,
  },
  heroContainer: {
    alignItems: 'center',
    marginTop: 10,
  },
  bikeImageContainer: {
    width: width * 0.7,
    height: 180,
    marginBottom: 20,
  },
  bikeImage: {
    width: '100%',
    height: '100%',
  },
  rentButton: {
    backgroundColor: '#ffffff',
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 30,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)',
      },
    }),
  },
  rentButtonText: {
    color: '#3498db',
    fontSize: 16,
    fontWeight: 'bold',
  },
  content: {
    padding: 20,
  },
  section: {
    marginBottom: 25,
    backgroundColor: '#f9fcf6',
    borderRadius: 20,
    padding: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.05)',
      },
    }),
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 15,
  },
  seeAllText: {
    color: '#3498db',
    fontWeight: '600',
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  featureItem: {
    width: '48%',
    marginBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },
  featureIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(52, 152, 219, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  featureText: {
    fontSize: 14,
    color: '#34495e',
    fontWeight: '500',
  },
  nearbyBikesScroll: {
    marginLeft: -5,
  },
  stationScroll: {
    paddingVertical: 10,
  },
  scrollContainer: {
    paddingHorizontal: 15,
  },
  stationCard: {
    width: 150,
    marginRight: 15,
    borderRadius: 16,
    backgroundColor: "#ffffff",
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: "0px 2px 4px rgba(0, 0, 0, 0.1)",
      },
    }),
  },
  stationImage: {
    width: "100%",
    height: 100,
  },
  stationContent: {
    padding: 12,
  },
  stationTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#2c3e50",
    marginBottom: 6,
  },
  stationDetails: {
    flexDirection: "row",
    alignItems: "center",
  },
  stationDetailText: {
    fontSize: 12,
    color: "#3498db",
    fontWeight: 'bold',
    marginLeft: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#3498db',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 12,
    color: '#7f8c8d',
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#ecf0f1',
  },
});
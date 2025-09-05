import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Alert, BackHandler } from "react-native";
import { useRouter, useLocalSearchParams, useFocusEffect } from "expo-router";
import { Timer, Bike } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import * as Location from "expo-location";
import { getDatabase, ref, onValue, get } from "firebase/database";
import { doc, updateDoc, increment, collection, addDoc } from "firebase/firestore";
import { db, auth } from "../firebaseConfig";
import { getDoc } from "firebase/firestore";
import NetInfo from "@react-native-community/netinfo";
import AsyncStorage from "@react-native-async-storage/async-storage";



// FIX: Moved dynamic pricing function near top for clarity
function calculateDynamicFare(elapsedTime: number): number {
  // 0–5 min => $0.10/s; 5–10 => $0.08/s; 10+ => $0.05/s
  if (elapsedTime <= 300) {
    return elapsedTime * 0.1; 
  } else if (elapsedTime <= 600) {
    return elapsedTime * 0.08;
  } else {
    return elapsedTime * 0.05;
  }
}

export default function RideScreen() {
  const { bikeId, startStationName } = useLocalSearchParams(); 
  const router = useRouter();

  // FIX: Keep track of ride state
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isRiding, setIsRiding] = useState(true);

  // FIX: Keep region, path, stops 
  const [region, setRegion] = useState<null | {
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
  }>(null);
  const [path, setPath] = useState<{ latitude: number; longitude: number }[]>([]);
  const [stops, setStops] = useState<{ latitude: number; longitude: number; timestamp: string }[]>([]);
  const [isConnected, setIsConnected] = useState(true);


  // Stop detection
  const lastMovementTime = useRef(Date.now());
  const lastPosition = useRef<any>(null);

  // Watch references
  const locationWatchRef = useRef<Location.LocationSubscription | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    
    // If no bike => quit
    if (!bikeId) {
      Alert.alert("Error", "No bike selected.");
      //router.replace("/(tabs)/Dashboard");
      return;
    }
    //checkSubscription();
    const unsubsribeBikeLocking = listenForBikeLocking(elapsedTime);
    startLocationTracking();

    // Cleanup watchers if user leaves
    return () => {
      if (locationWatchRef.current) locationWatchRef.current.remove();
      unsubsribeBikeLocking();
    };
  }, [bikeId, elapsedTime]);

  useEffect(()=>{
    // FIX: Start interval for rideTime
    intervalRef.current = setInterval(() => {
      if (isRiding) {
        setElapsedTime((prev) => prev + 1);
      }
    }, 1000);

    // Cleanup watchers if user leaves
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(async (state) => {
      const online = !!(state.isConnected && state.isInternetReachable);
      setIsConnected(online);
  
      if (online) {
        const saved = await AsyncStorage.getItem("offlinePath");
        if (saved) {
          const parsed = JSON.parse(saved);
          setPath((prev) => [...prev, ...parsed]);
          await AsyncStorage.removeItem("offlinePath");
        }
      }
    });
  
    return () => unsubscribe();
  }, []);
  


  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        return true; // 🚫 Prevent default back behavior
      };

      BackHandler.addEventListener('hardwareBackPress', onBackPress);

      return () =>
        BackHandler.removeEventListener('hardwareBackPress', onBackPress);
    }, [])
  );



  // Called whenever the bike state changes => if locked => end
  function listenForBikeLocking(elapsedTime: number) {
    const db = getDatabase();
    const bikeStateRef = ref(db, `bicycles/${bikeId}/state`);
    return onValue(bikeStateRef, (snapshot) => {
      if (snapshot.exists() && snapshot.val() === "locked") {
        findEndStationName().then((endName) => {
          completeRide(endName, elapsedTime);
        });
      }
    });
  }

  // FIX: find which station has the bicycle => return station name
  const findEndStationName = async (): Promise<string> => {
    const db = getDatabase();
    const stationsRef = ref(db, "stations");
    try {
      const snap = await get(stationsRef);
      if (!snap.exists()) return "unknown";

      const data = snap.val();
      for (const stId in data) {
        const locks = data[stId].locks || {};
        for (const lkId in locks) {
          if (locks[lkId].bicycleId === bikeId) {
            return data[stId].name || "unknown";
          }
        }
      }
    } catch (err) {
      console.error("Error finding end station:", err);
    }
    return "unknown";
  };

  // Called to finish ride => store in Firestore => Payment
  async function completeRide(endStationName: string, elapsedTime: number) {
    // FIX: stop the ride
    setIsRiding(false);

    // Stop watchers
    if (locationWatchRef.current) locationWatchRef.current.remove();
    if (intervalRef.current) clearInterval(intervalRef.current);

    const user = auth.currentUser;
    if (!user) return;

    await updateUserStats(user.uid, elapsedTime);

    // Compute final dynamic fare
    const finalFare =  Number(calculateDynamicFare(elapsedTime).toFixed(2));

    // Build ride doc
    const rideData = {
      bikeId,
      startStation: startStationName || "unknown",
      endStation: endStationName || "unknown",
      rideTime: elapsedTime, // final time
      fare: 20 + finalFare + 0.20,
      stops,
      path,
      rideDate: new Date().toISOString(),
    };

    try {
      const ridesRef = collection(db, "users", user.uid, "rides");
      await addDoc(ridesRef, rideData);

      // Alert.alert(
      //   "Ride Complete!",
      //   `Time: ${formatTime(elapsedTime)}\nFare: $${finalFare}`
      // );

      // Navigate => pass raw seconds + finalFare
      router.replace({
        pathname: "/rideSummary",
        params: {
          totalTime: String(elapsedTime),
          endStation: endStationName,
          ridePath: JSON.stringify(path.filter(p => p.latitude && p.longitude)), // must pass path as JSON string
        },
      });
    } catch (err) {
      console.error("Error saving ride doc:", err);
    }
  }

  // Start location => track => add to path => detect stops
  const startLocationTracking = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Required", "Enable location services to track your ride.");
        return;
      }
      locationWatchRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Highest,
          timeInterval: 2000,
          distanceInterval: 1,
        },
        (loc) => {
          const coords = loc.coords;
          // update region
          const newRegion = {
            latitude: coords.latitude,
            longitude: coords.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          };
          setRegion(newRegion);

          // push new coords to path
          setPath((prev) => {
            const newPoint = {
              latitude: coords.latitude,
              longitude: coords.longitude,
            };
          
            if (
              typeof newPoint.latitude === "number" &&
              typeof newPoint.longitude === "number" &&
              !isNaN(newPoint.latitude) &&
              !isNaN(newPoint.longitude)
            ) {
              const updated = [...prev, newPoint];
          
              if (!isConnected) {
                AsyncStorage.setItem("offlinePath", JSON.stringify(updated)).catch((err) =>
                  console.error("Offline path save failed:", err)
                );
              }
          
              return updated;
            }
          
            return prev;
          });
          
          
          
          detectStop(coords);
        }
      );
    } catch (error) {
      console.error("startLocationTracking error:", error);
    }
  };

  // If user stands still 5+ min => record stop
  const detectStop = (coords: any) => {
    if (!lastPosition.current) {
      lastPosition.current = coords;
      lastMovementTime.current = Date.now();
      return;
    }

    const distanceMoved = getDistance(lastPosition.current, coords);
    if (distanceMoved < 0.005) {
      const now = Date.now();
      if (now - lastMovementTime.current >= 5 * 60 * 1000) {
        const stopInfo = {
          latitude: coords.latitude,
          longitude: coords.longitude,
          timestamp: new Date().toISOString(),
        };
        setStops((prev) => [...prev, stopInfo]);
        lastMovementTime.current = now;
      }
    } else {
      lastPosition.current = coords;
      lastMovementTime.current = Date.now();
    }
  };

  // Distance formula
  const getDistance = (loc1: any, loc2: any) => {
    const R = 6371;
    const dLat = ((loc2.latitude - loc1.latitude) * Math.PI) / 180;
    const dLon = ((loc2.longitude - loc1.longitude) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((loc1.latitude * Math.PI) / 180) *
        Math.cos((loc2.latitude * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Update user doc (global stats)
  const updateUserStats = async (userId: string, rideDuration: number) => {
    const userDocRef = doc(db, "users", userId);
    await updateDoc(userDocRef, {
      totalRides: increment(1),
      totalRideTime: increment(rideDuration),
    });
  };

  // Format time => HH:MM:SS
  const formatTime = (sec: number) => {
    const hours = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const secs = sec % 60;
    return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  // const checkSubscription = async () => {
  //   const user = auth.currentUser;
  //   if (!user) return;
  
  //   const userRef = doc(db, "users", user.uid);
  //   const userSnap = await getDoc(userRef);
  
  //   if (userSnap.exists()) {
  //     const data = userSnap.data();
  //     const now = new Date();
  //     const expiry = data.subscriptionEnds?.toDate?.() || data.subscriptionEnds;
  
  //     if (!expiry || new Date(expiry) < now) {
  //       Alert.alert(
  //         "Subscription Required",
  //         "Your subscription has expired. Please renew to start a ride.",
  //         [{ text: "Go to Plans", onPress: () => router.replace("/buy") }]
  //       );
  //     }
  //   }
  // };

  return (
    <View style={styles.container}>
      {region && path.length > 1 ? (
  <MapView
    provider={PROVIDER_GOOGLE}
    style={styles.mapImage}
    region={region}
    showsUserLocation={true}
    followsUserLocation={true}
  >
    <Marker coordinate={region} title="You" />

    {path.every(
      (p) =>
        p &&
        typeof p.latitude === "number" &&
        typeof p.longitude === "number" &&
        !isNaN(p.latitude) &&
        !isNaN(p.longitude)
    ) && (
      <Polyline coordinates={path} strokeColor="#FFD700" strokeWidth={5} />
    )}
  </MapView>
) : (
  <View style={styles.mapImage} />
)}


      <LinearGradient colors={["transparent", "#1a1b1e"]} style={styles.gradient} />
      <View style={styles.content}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Bike size={24} color="#60a5fa" />
            <Text style={styles.title}>Current Ride</Text>
          </View>

          <View style={styles.infoContainer}>
            <View style={styles.infoItem}>
              <Timer size={20} color="#60a5fa" />
              <View style={styles.infoText}>
                <Text style={styles.label}>Duration</Text>
                {/* Show HH:MM:SS in UI */}
                <Text style={styles.value}>{formatTime(elapsedTime)}</Text>
              </View>
            </View>
          </View>

          {/* <View style={styles.priceContainer}>
            <Text style={styles.priceLabel}>Estimated Cost</Text> */}
            {/* Show dynamic fare in UI */}
            {/* <Text style={styles.price}> */}
              {/* LKR {calculateDynamicFare(elapsedTime).toFixed(2)}
            </Text>
          </View> */}
        </View>
      </View>
    </View>
  );
}

// Keep existing design
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1a1b1e",
  },
  mapImage: {
    ...StyleSheet.absoluteFillObject,
    height: "60%",
  },
  gradient: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 200,
  },
  content: {
    flex: 1,
    justifyContent: "flex-end",
    padding: 20,
  },
  card: {
    backgroundColor: "#27282b",
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#ff9f45",
    marginLeft: 12,
  },
  infoContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 24,
  },
  infoItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  infoText: {
    marginLeft: 12,
  },
  label: {
    fontSize: 14,
    color: "#9ca3af",
    marginBottom: 4,
  },
  value: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#0ff",
  },
  priceContainer: {
    borderTopWidth: 1,
    borderTopColor: "#374151",
    paddingTop: 20,
    marginBottom: 20,
  },
  priceLabel: {
    fontSize: 14,
    color: "#9ca3af",
    marginBottom: 8,
  },
  price: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#60a5fa",
  },
});

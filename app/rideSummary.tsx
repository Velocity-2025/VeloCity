import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { PartyPopper, Timer, Bike, Leaf, Trophy } from "lucide-react-native";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import ConfettiCannon from "react-native-confetti-cannon";
import { auth, db } from "../firebaseConfig";
import { doc, getDoc } from "firebase/firestore";

const { width } = Dimensions.get("window");

export default function RideSummary() {
  const { totalTime, endStation, ridePath } = useLocalSearchParams();
  const router = useRouter();

  const [totalRides, setTotalRides] = useState<number | null>(null);
  const [animatedPath, setAnimatedPath] = useState<any[]>([]);
  const [fullPath, setFullPath] = useState<any[]>([]);

  const seconds = +totalTime || 0;

  useEffect(() => {
    getUserStats();

    if (ridePath) {
        try {
          const parsedPath = JSON.parse(ridePath as string);
      
          // 🧼 Filter out invalid entries
          const cleaned = parsedPath.filter(
            (point: any) =>
              point &&
              typeof point.latitude === "number" &&
              typeof point.longitude === "number" &&
              !isNaN(point.latitude) &&
              !isNaN(point.longitude)
          );
          //console.log("Path received:", parsedPath);

          setFullPath(cleaned);
        } catch (err) {
          console.log("Failed to parse path:", err);
        }
      }
      
  }, []);

  useEffect(() => {
    if (fullPath.length > 0) {
      let i = 0;
      const interval = setInterval(() => {
        if (i < fullPath.length) {
          setAnimatedPath((prev) => [...prev, fullPath[i]]);
          i++;
        } else {
          clearInterval(interval);
        }
      }, 100); // controls animation speed
      return () => clearInterval(interval);
    }
  }, [fullPath]);

  const getUserStats = async () => {
    const user = auth.currentUser;
    if (!user) return;

    const snap = await getDoc(doc(db, "users", user.uid));
    if (snap.exists()) {
      setTotalRides(snap.data().totalRides || 0);
    }
  };

  const formatTime = (sec: number) => {
    const hours = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const secs = sec % 60;
    return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const calculateCO2Saved = (seconds: number) => {
    const distance = (seconds / 60 / 60) * 12;
    const grams = distance * 120;
    return grams.toFixed(0);
  };

  const region = fullPath.length > 0
    ? {
        latitude: fullPath[0].latitude,
        longitude: fullPath[0].longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }
    : undefined;

  return (
    <View style={styles.container}>
      <ConfettiCannon count={80} origin={{ x: -10, y: 0 }} fadeOut />

      <Text style={styles.title}>🎉 Ride Complete!</Text>
      <Text style={styles.subtitle}>Thanks for riding with VeloCity 💙</Text>

      {/* {region && animatedPath.length > 1 && (
        <MapView
          style={styles.map}
          region={region}
          provider={PROVIDER_GOOGLE}
        >
          <Polyline
            coordinates={animatedPath}
            strokeColor="#60a5fa"
            strokeWidth={4}
          />
          <Marker coordinate={animatedPath[0]} title="Start" />
          <Marker coordinate={animatedPath[animatedPath.length - 1]} title="End" />
        </MapView>
      )} */}





      <View style={styles.card}>
        <View style={styles.row}>
          <Timer size={20} color="#60a5fa" />
          <Text style={styles.label}>Duration:</Text>
          <Text style={styles.value}>{formatTime(seconds)}</Text>
        </View>
        <View style={styles.row}>
          <Bike size={20} color="#60a5fa" />
          <Text style={styles.label}>Ended at:</Text>
          <Text style={styles.value}>{endStation}</Text>
        </View>
        <View style={styles.row}>
          <Leaf size={20} color="#60a5fa" />
          <Text style={styles.label}>CO₂ Saved:</Text>
          <Text style={styles.value}>{calculateCO2Saved(seconds)}g</Text>
        </View>
      </View>

      {totalRides !== null && (
        <View style={styles.rideBadge}>
          <Trophy size={20} color="#facc15" />
          <Text style={styles.rideText}>🎖️ {totalRides} Total Rides</Text>
        </View>
      )}

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.replace("/Dashboard")}
      >
        <Text style={styles.buttonText}>Back to Dashboard</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f0fdf4",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#166534",
    marginTop: 12,
  },
  subtitle: {
    fontSize: 16,
    color: "#4b5563",
    marginBottom: 12,
    textAlign: "center",
  },
  map: {
    width: width - 32,
    height: 200,
    borderRadius: 12,
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    width: "100%",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  label: {
    fontSize: 16,
    color: "#374151",
    marginLeft: 8,
  },
  value: {
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 4,
    color: "#2563eb",
  },
  rideBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fef08a",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  rideText: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
    color: "#92400e",
  },
  button: {
    backgroundColor: "#2563eb",
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});

import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { collection, getDocs } from "firebase/firestore";
import { db, auth } from "../firebaseConfig";
import { Clock, Leaf, MapPin, Timer, Trophy } from "lucide-react-native";

export default function RideHistoryStats() {
  const [loading, setLoading] = useState(true);
  const [totalRides, setTotalRides] = useState(0);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [longestRide, setLongestRide] = useState(0);
  const [topStations, setTopStations] = useState<string[]>([]);

  useEffect(() => {
    loadRideStats();
  }, []);

  const formatTime = (sec: number) => {
    const hours = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const secs = sec % 60;
    return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const loadRideStats = async () => {
    const user = auth.currentUser;
    if (!user) return;

    const snap = await getDocs(collection(db, "users", user.uid, "rides"));
    const rides = snap.docs.map((d) => d.data());
    setTotalRides(rides.length);

    let totalTime = 0;
    let maxTime = 0;
    const stationCount: Record<string, number> = {};

    rides.forEach((r: any) => {
      const time = r.rideTime || 0;
      totalTime += time;
      if (time > maxTime) maxTime = time;

      if (r.endStation) {
        const name = r.endStation;
        stationCount[name] = (stationCount[name] || 0) + 1;
      }
    });

    const top = Object.entries(stationCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name]) => name);

    setTotalSeconds(totalTime);
    setLongestRide(maxTime);
    setTopStations(top);
    setLoading(false);
  };

  const estimateDistance = (seconds: number) => {
    const km = (seconds / 3600) * 12;
    return km.toFixed(2);
  };

  const estimateCO2Saved = (seconds: number) => {
    const km = (seconds / 3600) * 12;
    return (km * 120).toFixed(0);
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>📈 Ride History Stats</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 40 }} />
      ) : (
        <>
          <View style={styles.card}>
            <Text style={styles.label}>🔁 Total Rides</Text>
            <Text style={styles.value}>{totalRides}</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>🕐 Longest Ride</Text>
            <Text style={styles.value}>{formatTime(longestRide)}</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>⏱️ Average Time</Text>
            <Text style={styles.value}>
              {formatTime(Math.round(totalSeconds / totalRides))}
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>📏 Estimated Distance</Text>
            <Text style={styles.value}>{estimateDistance(totalSeconds)} km</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>🌱 Total CO₂ Saved</Text>
            <Text style={styles.value}>{estimateCO2Saved(totalSeconds)} g</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>📍 Top 3 Stations</Text>
            {topStations.map((station, idx) => (
              <Text key={station} style={styles.stationText}>
                {idx + 1}. {station}
              </Text>
            ))}
            {topStations.length === 0 && (
              <Text style={styles.stationText}>No rides yet</Text>
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc", padding: 16 },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1e293b",
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderColor: "#e2e8f0",
    borderWidth: 1,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1e293b",
    marginBottom: 10,
  },
  value: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#2563eb",
  },
  stationText: {
    fontSize: 16,
    color: "#334155",
    marginTop: 4,
  },
});

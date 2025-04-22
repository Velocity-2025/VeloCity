import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { collection, onSnapshot } from "firebase/firestore";
import { ref, getDatabase, onValue } from "firebase/database";
import { db } from "../../firebaseConfig";

export default function AdminAnalytics() {
  const [loading, setLoading] = useState(true);
  const [activeCount, setActiveCount] = useState(0);
  const [expiredUsers, setExpiredUsers] = useState<any[]>([]);
  const [popularPlan, setPopularPlan] = useState<string | null>(null);
  const [revenueMap, setRevenueMap] = useState<{ [month: string]: number }>({});
  const [stations, setStations] = useState<any[]>([]);

  type User = {
    id: string;
    subscriptionEnds?: Date | { toDate: () => Date };
    currentPlan?: string;
    previousPlans?: { boughtAt: Date | { toDate: () => Date }; price?: number }[];
    name?: string;
  };

  useEffect(() => {
    const unsubscribeUsers = onSnapshot(collection(db, "users"), (snapshot) => {
      const users: User[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));

      const now = new Date();

      const activeUsers = users.filter(
        (u) =>
          u.subscriptionEnds &&
          ((typeof (u.subscriptionEnds as any).toDate === "function"
            ? (u.subscriptionEnds as any).toDate()
            : new Date(
                typeof u.subscriptionEnds === "object" &&
                "toDate" in u.subscriptionEnds
                  ? u.subscriptionEnds.toDate()
                  : u.subscriptionEnds
              )) > now)
      );

      const expired = users.filter(
        (u) =>
          !u.subscriptionEnds ||
          ((typeof u.subscriptionEnds === "object" && "toDate" in u.subscriptionEnds
            ? u.subscriptionEnds.toDate()
            : new Date(u.subscriptionEnds)) <= now)
      );

      setActiveCount(activeUsers.length);
      setExpiredUsers(expired);

      const planCount: Record<string, number> = {};
      for (const u of users) {
        if (u.currentPlan) {
          planCount[u.currentPlan] = (planCount[u.currentPlan] || 0) + 1;
        }
      }

      const sortedPlans = Object.entries(planCount).sort((a, b) => b[1] - a[1]);
      if (sortedPlans.length > 0) setPopularPlan(sortedPlans[0][0]);

      const monthlyRevenue: Record<string, number> = {};
      users.forEach((u) => {
        const plans = u.previousPlans || [];
        plans.forEach((p: any) => {
          const date = p.boughtAt?.toDate?.() || new Date(p.boughtAt);
          const month = `${date.getFullYear()}-${String(
            date.getMonth() + 1
          ).padStart(2, "0")}`;
          monthlyRevenue[month] = (monthlyRevenue[month] || 0) + (p.price || 0);
        });
      });

      setRevenueMap(monthlyRevenue);
      setLoading(false);
    });

    const realtime = getDatabase();
    const stationRef = ref(realtime, "stations");

    const unsubscribeStations = onValue(stationRef, (snap) => {
      const stationList: any[] = [];
      if (snap.exists()) {
        const data = snap.val();
        for (const id in data) {
          stationList.push({
            id,
            name: data[id].name || "Unnamed",
            available: data[id].available_bicycles || 0,
          });
        }
      }
      setStations(stationList);
    });

    return () => {
      unsubscribeUsers();
      unsubscribeStations();
    };
  }, []);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>📊 Admin Analytics Dashboard</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 40 }} />
      ) : (
        <>
          {/* Active Subs */}
          <View style={styles.card}>
            <Text style={styles.metricTitle}>🟢 Active Subscriptions</Text>
            <Text style={styles.metricValue}>{activeCount}</Text>
          </View>

          {/* Expired */}
          <View style={styles.card}>
            <Text style={styles.metricTitle}>🔴 Users with Expired Plans</Text>
            <Text style={styles.metricValue}>{expiredUsers.length}</Text>
            <Text style={styles.subText}>
              {expiredUsers.map((u) => u.name || u.id.substring(0, 6)).join(", ")}
            </Text>
          </View>

          {/* Popular Plan */}
          <View style={styles.card}>
            <Text style={styles.metricTitle}>🏆 Most Popular Plan</Text>
            <Text style={styles.metricValue}>{popularPlan || "None"}</Text>
          </View>

          {/* Revenue */}
          <View style={styles.card}>
            <Text style={styles.metricTitle}>💰 Revenue per Month</Text>
            {Object.entries(revenueMap)
              .sort()
              .map(([month, total]) => (
                <Text key={month} style={styles.subText}>
                  {month}: LKR {total}
                </Text>
              ))}
          </View>

          {/* Heatmap */}
          <View style={styles.card}>
            <Text style={styles.metricTitle}>📍 Station Usage (Available Bikes)</Text>
            {stations.map((s) => (
              <Text key={s.id} style={styles.subText}>
                {s.name}: {s.available} available
              </Text>
            ))}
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
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderColor: "#e2e8f0",
    borderWidth: 1,
  },
  metricTitle: { fontSize: 16, fontWeight: "600", color: "#1e293b", marginBottom: 8 },
  metricValue: { fontSize: 32, fontWeight: "bold", color: "#2563eb" },
  subText: { color: "#64748b", fontSize: 14, marginTop: 4 },
});

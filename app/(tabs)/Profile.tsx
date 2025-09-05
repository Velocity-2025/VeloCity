import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useAuth } from "../../contexts/AuthContext";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { auth } from "../../firebaseConfig"; // Adjust the path to your Firebase configuration file

export default function ProfileScreen() {
  const { user, userDetails, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.replace("/auth");
  };

  useEffect(() => {
    //const user = auth.currentUser;
    if (!user) {
      router.replace('/auth'); 
    }
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Profile</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Email:</Text>
        <Text style={styles.value}>{user?.email ?? "No email available"}</Text>

        <Text style={styles.label}>Name:</Text>
        <Text style={styles.value}>
          {userDetails?.name ?? user?.displayName ?? "No name available"}
        </Text>

        <Text style={styles.label}>Total Rides:</Text>
        <Text style={styles.value}>{userDetails?.totalRides ?? 0}</Text>

        <Text style={styles.label}>Total Km:</Text>
        <Text style={styles.value}>{userDetails?.totalKm ?? 0}</Text>
      </View>

      {/* 🚴 Ride History Button */}
      <TouchableOpacity
        style={styles.historyButton}
        onPress={() => router.push("/rideHistory")}
      >
        <Text style={styles.historyButtonText}>View Ride History</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutButtonText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1a1b1e",
    padding: 16,
  },
  heading: {
    fontSize: 28,
    color: "#fff",
    marginBottom: 24,
    fontWeight: "bold",
  },
  card: {
    backgroundColor: "#27282b",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    color: "#9ca3af",
    marginBottom: 4,
  },
  value: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 12,
  },
  historyButton: {
    backgroundColor: "#22c55e",
    borderRadius: 12,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  historyButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  logoutButton: {
    backgroundColor: "#60a5fa",
    borderRadius: 12,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  logoutButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});

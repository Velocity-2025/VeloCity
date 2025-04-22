import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { AlertCircle } from "lucide-react-native";

export default function SubscriptionRequired() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <AlertCircle size={64} color="#f87171" />
      <Text style={styles.title}>No Active Subscription</Text>
      <Text style={styles.message}>
        You need to purchase a subscription plan to rent a bicycle.
      </Text>

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push("/Subscriptions")}
      >
        <Text style={styles.buttonText}>View Subscription Plans</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => router.back()}
        style={{ marginTop: 16 }}
      >
        <Text style={{ color: "#60a5fa" }}>← Go Back</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 16,
    color: "#1e293b",
  },
  message: {
    fontSize: 16,
    color: "#475569",
    textAlign: "center",
    marginTop: 12,
    marginBottom: 24,
    lineHeight: 22,
  },
  button: {
    backgroundColor: "#2563eb",
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 8,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});

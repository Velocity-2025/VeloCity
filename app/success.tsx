import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { CheckCircle } from "lucide-react-native";

export default function PaymentSuccessScreen() {
  const router = useRouter();

  useEffect(() => {
    const timeout = setTimeout(() => {
      router.replace("/(tabs)/Dashboard");
    }, 2500); // 2.5 sec delay

    return () => clearTimeout(timeout);
  }, []);

  return (
    <View style={styles.container}>
      <CheckCircle color="#2ecc71" size={80} />
      <Text style={styles.text}>Subscription Activated!</Text>
      <ActivityIndicator size="small" color="#2ecc71" style={{ marginTop: 12 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ecf0f1",
    justifyContent: "center",
    alignItems: "center",
  },
  text: {
    marginTop: 20,
    fontSize: 20,
    fontWeight: "bold",
    color: "#34495e",
  },
});

import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { auth, db } from '../firebaseConfig';
import { doc, updateDoc, arrayUnion } from 'firebase/firestore';

export default function BuySubscriptionPage() {
  const router = useRouter();
  const { name, price, duration } = useLocalSearchParams();

  const handlePayment = async () => {
    const user = auth.currentUser;
    if (!user) {
      Alert.alert("Error", "User not logged in.");
      return;
    }

    const durationDays = parseInt(duration as string);
    const now = new Date();
    const end = new Date(now);
    end.setDate(now.getDate() + durationDays);

    const userDocRef = doc(db, "users", user.uid);

    try {
      await updateDoc(userDocRef, {
        currentPlan: name,
        subscriptionEnds: end,
        previousPlans: arrayUnion({
          name,
          price: Number(price),
          startDate: now,
          endDate: end,
        }),
      });

      //Alert.alert("Payment Successful", "Subscription activated!");
      router.replace("/success");
    } catch (error) {
      console.error("Failed to update Firestore:", error);
      Alert.alert("Error", "Failed to save subscription. Please try again.");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Confirm Your Subscription</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Plan:</Text>
        <Text style={styles.value}>{name}</Text>

        <Text style={styles.label}>Price:</Text>
        <Text style={styles.value}>LKR {price}</Text>

        <Text style={styles.label}>Duration:</Text>
        <Text style={styles.value}>{duration} days</Text>
      </View>

      <TouchableOpacity style={styles.payButton} onPress={handlePayment}>
        <Text style={styles.payButtonText}>Pay Now</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, flex: 1, backgroundColor: "#f8f9fa" },
  heading: { fontSize: 22, fontWeight: "bold", marginBottom: 20 },
  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 10,
    elevation: 2,
    marginBottom: 30,
  },
  label: { fontSize: 14, color: "#7f8c8d", marginTop: 10 },
  value: { fontSize: 16, fontWeight: "bold", color: "#2c3e50" },
  payButton: {
    backgroundColor: "#3498db",
    padding: 14,
    borderRadius: 8,
  },
  payButtonText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "bold",
    fontSize: 16,
  },
});

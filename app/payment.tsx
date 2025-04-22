import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, BackHandler, Alert } from "react-native";
import { CreditCard, Clock, CalendarDays } from "lucide-react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useState, useEffect, useCallback } from "react";
import { doc,addDoc, setDoc, Timestamp, collection } from "firebase/firestore";
import { auth, db } from "../firebaseConfig"; // adjust your import
//import { useAuthState } from "react-firebase-hooks/auth"; // optional

export default function PaymentScreen() {
  const { totalTime , TotalCost } = useLocalSearchParams();

  const rideTime = Number(totalTime);
  const finalFare = Number(TotalCost);

  // 1) store raw seconds & final cost
  // const [rideTime, setRideTime] = useState<number>(0);
  // const [finalFare, setFinalFare] = useState<number>(0);

  // useEffect(() => {
  //   // 2) parse them from route params
  //   if (totalTime && TotalCost) {
  //     setRideTime(Number(totalTime));
  //     setFinalFare(Number(TotalCost));
  //   }
  // }, [totalTime, TotalCost]);

  // Convert raw seconds => HH:MM:SS
  const formatTime = (sec: number) => {
    const hours = Math.floor(sec / 3600);
    const minutes = Math.floor((sec % 3600) / 60);
    const seconds = sec % 60;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  useFocusEffect(
      useCallback(() => {
        const onBackPress = () => {
          router.replace('/Dashboard'); // 🔄 Redirect to a specific page
          return true; // 🚫 Prevent default back behavior
          
        };
  
        BackHandler.addEventListener('hardwareBackPress', onBackPress);
  
        return () =>
          BackHandler.removeEventListener('hardwareBackPress', onBackPress);
      }, [])
    );

    const handlePayNow = async () => {
      try {
        // // 1) Generate an ID or doc ref to store payment
        // const paymentRef = doc(db, "payments", /* your custom ID or use something like: */ crypto.randomUUID());
  
        // 2) Payment data to store
        const paymentData = {
          userId: auth.currentUser?.uid || "guest",
          createdAt: Timestamp.now(),
          rideTimeInSeconds: rideTime,
          cost: finalFare,
          total: 20 + finalFare + 0.20,
          status: "PAID (DEMO)",
        };

        const docRef = doc(collection(db, "payments")); // Create a document reference
  
        // 3) Save to Firestore
        await setDoc(docRef, paymentData);
  
        Alert.alert("Payment Successful", "Demo payment recorded in Firestore!");
        router.replace("/Dashboard"); // if you want to navigate away
      } catch (error: any) {
        Alert.alert("Payment Error", error.message);
      }
    }
  

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Image
          source={require("../assets/images/moratuwa.jpeg")}
          style={styles.bikeImage}
        />
        <View style={styles.overlay} />
        <View style={styles.headerContent}>
          <Text style={styles.title}>Ride Summary</Text>
          <Text style={styles.subtitle}>Thank you for choosing our service!</Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.summaryCard}>
          <View style={styles.summaryItem}>
            <Clock size={20} color="#60a5fa" />
            <View style={styles.summaryText}>
              <Text style={styles.label}>Duration</Text>
              {/* 3) Show HH:MM:SS from rideTime */}
              <Text style={styles.value}>{formatTime(rideTime)}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.summaryItem}>
            <CalendarDays size={20} color="#60a5fa" />
            <View style={styles.summaryText}>
              <Text style={styles.label}>Date</Text>
              <Text style={styles.value}>{new Date().toDateString()}</Text>
            </View>
          </View>
        </View>

        <View style={styles.priceBreakdown}>
          <Text style={styles.sectionTitle}>Price Breakdown</Text>
          <View style={styles.priceItem}>
            <Text style={styles.priceLabel}>Base fare</Text>
            <Text style={styles.priceValue}>LKR 20.00</Text>
          </View>

          <View style={styles.priceItem}>
            <Text style={styles.priceLabel}>Ride Time Cost</Text>
            {/* 4) finalFare from dynamic pricing */}
            <Text style={styles.priceValue}>LKR {finalFare.toFixed(2)}</Text>
          </View>

          <View style={styles.priceItem}>
            <Text style={styles.priceLabel}>Service fee</Text>
            <Text style={styles.priceValue}>LKR 0.20</Text>
          </View>

          <View style={[styles.priceItem, styles.totalItem]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>
              LKR {(20 + finalFare + 0.20 ).toFixed(2)}
            </Text>
          </View>
        </View>

        <View style={styles.paymentMethods}>
          <Text style={styles.sectionTitle}>Payment Method</Text>
          <TouchableOpacity style={styles.paymentCard}>
            <CreditCard size={24} color="#60a5fa" />
            <View style={styles.cardDetails}>
              <Text style={styles.cardNumber}>•••• •••• •••• 4242</Text>
              <Text style={styles.cardExpiry}>Expires 12/25</Text>
            </View>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.payButton} onPress={handlePayNow}>
          <Text style={styles.payButtonText}>Pay Now</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// Keep design
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1a1b1e",
  },
  header: {
    height: 200,
    position: "relative",
  },
  bikeImage: {
    width: "100%",
    height: "100%",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  headerContent: {
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#d1d5db",
  },
  content: {
    padding: 20,
  },
  summaryCard: {
    backgroundColor: "#27282b",
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    flexDirection: "row",
  },
  summaryItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  summaryText: {
    marginLeft: 12,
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
  },
  divider: {
    width: 1,
    backgroundColor: "#374151",
    marginHorizontal: 20,
  },
  priceBreakdown: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 16,
  },
  priceItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  priceLabel: {
    fontSize: 16,
    color: "#9ca3af",
  },
  priceValue: {
    fontSize: 16,
    color: "#fff",
  },
  totalItem: {
    borderTopWidth: 1,
    borderTopColor: "#374151",
    marginTop: 12,
    paddingTop: 12,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
  },
  totalValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#60a5fa",
  },
  paymentMethods: {
    marginBottom: 24,
  },
  paymentCard: {
    backgroundColor: "#27282b",
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  cardDetails: {
    marginLeft: 16,
  },
  cardNumber: {
    fontSize: 16,
    color: "#fff",
    marginBottom: 4,
  },
  cardExpiry: {
    fontSize: 14,
    color: "#9ca3af",
  },
  payButton: {
    backgroundColor: "#60a5fa",
    borderRadius: 12,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  payButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});

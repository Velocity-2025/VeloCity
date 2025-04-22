import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';

const plans = [
  {
    name: "Daily Flex",
    price: 20,
    durationDays: 1,
    description: "Unlimited rides for 24 hours.",
  },
  {
    name: "Weekly Pass",
    price: 40,
    durationDays: 7,
    description: "Unlimited rides for 7 days.",
  },
  {
    name: "Monthly Rider",
    price: 200,
    durationDays: 30,
    description: "Unlimited rides for 30 days.",
    popular: true,
  },
];

export default function PaymentPlansScreen() {
  const router = useRouter();

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.heading}>Choose a Subscription Plan</Text>
      {plans.map((plan, index) => (
        <View key={index} style={styles.card}>
          <Text style={styles.planName}>{plan.name}</Text>
          <Text style={styles.planPrice}>LKR {plan.price}</Text>
          <Text style={styles.planDescription}>{plan.description}</Text>
          {plan.popular && <Text style={styles.popularTag}>Most Popular</Text>}
          <TouchableOpacity
            style={styles.selectButton}
            onPress={() =>
              router.push({
                pathname: "/buy",
                params: {
                  name: plan.name,
                  price: plan.price.toString(),
                  duration: plan.durationDays.toString(),
                },
              })
            }
          >
            <Text style={styles.selectButtonText}>Select</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: "#f8f8f8" },
  heading: { fontSize: 22, fontWeight: "bold", marginBottom: 20 },
  card: {
    backgroundColor: "#fff",
    padding: 16,
    marginBottom: 20,
    borderRadius: 10,
    elevation: 2,
  },
  planName: { fontSize: 18, fontWeight: "bold" },
  planPrice: { fontSize: 16, color: "#3498db", marginVertical: 4 },
  planDescription: { fontSize: 14, color: "#555" },
  popularTag: {
    color: "#fff",
    backgroundColor: "#e67e22",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 6,
  },
  selectButton: {
    backgroundColor: "#3498db",
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  selectButtonText: {
    color: "#fff",
    fontWeight: "bold",
    textAlign: "center",
  },
});

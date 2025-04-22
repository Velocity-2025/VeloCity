import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

export default function Layout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          switch (route.name) {
            case "Dashboard": // Home Screen
              iconName = focused ? "home" : "home-outline";
              break;
            case "explore":
              iconName = focused ? "compass" : "compass-outline";
              break;
            case "Scan":
              iconName = focused ? "scan-circle" : "scan-circle-outline";
              break;
            case "Profile":
              iconName = focused ? "person" : "person-outline";
              break;
            default:
              iconName = "help-circle-outline"; // Fallback icon
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: "#4CAF50",
        tabBarInactiveTintColor: "gray",
        headerShown: false,
      })}
    >
      {/* ✅ Updated tab order */}
      <Tabs.Screen name="Dashboard" options={{ title: "Home" }} />
      
      <Tabs.Screen name="explore" options={{ title: "Explore" }} />
      <Tabs.Screen name="Scan" options={{ title: "Scan" }} />
      <Tabs.Screen name="Profile" options={{ title: "Profile" }} />
      
    </Tabs>
  );
}

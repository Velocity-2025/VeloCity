import React, { useEffect, useState, useRef, useCallback } from "react";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import {
  StyleSheet,
  View,
  ActivityIndicator,
  TouchableOpacity,
  Text,
  Image,
  Platform,
  Dimensions,
  BackHandler,
} from "react-native";
import MapViewDirections from "react-native-maps-directions";
import * as Location from "expo-location";
import { Navigation, Bike, X, MapPin, Navigation2, Clock } from "lucide-react-native";
import { getDatabase, ref, onValue } from "firebase/database";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import Constants from 'expo-constants';
import { useLocalSearchParams } from "expo-router";



const SCREEN_WIDTH = Dimensions.get("window").width;
const googleMapsApiKey = Constants.expoConfig?.extra?.googleMapsApiKey;


interface Station {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  available_bicycles: number;
  image: string;
}

export default function ExploreScreen() {
  const mapRef = useRef<MapView>(null);
  
  const [stations, setStations] = useState<Station[]>([]);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [showDirections, setShowDirections] = useState(false);
  const { stationId } = useLocalSearchParams();
  const [selectedStationCard, setSelectedStationCard] = useState<Station | null>(null);

  


  useEffect(() => {
    fetchStations();
    if (stationId && Array.isArray(stations)) {
      const match = stations.find((s) => s.id === stationId);
      if (match) {
        setSelectedStation(match);
        setShowDirections(false); // optional
      }
    }
    getCurrentLocation();
  }, []);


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



  const fetchStations = () => {
    const db = getDatabase();
    const stationsRef = ref(db, "stations");

    onValue(stationsRef, (snapshot) => {
      if (snapshot.exists()) {
        const stationsData = snapshot.val();
        const stationsArray = Object.keys(stationsData).map((key) => ({
          id: key,
          name: stationsData[key].name,
          latitude: stationsData[key].location.latitude,
          longitude: stationsData[key].location.longitude,
          available_bicycles: stationsData[key].available_bicycles || 0,
          image: stationsData[key].image || "https://images.unsplash.com/photo-1565871430669-f95c2cb06614",
        }));
        setStations(stationsArray);
      }
    });
  };

  const getCurrentLocation = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLoading(false);
        return;
      }

      let location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setUserLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
      setLoading(false);
    } catch (error) {
      setLoading(false);
    }
  };

  const getDistance = (loc1: { latitude: number; longitude: number }, loc2: { latitude: number; longitude: number }) => {
    const R = 6371;
    const dLat = ((loc2.latitude - loc1.latitude) * Math.PI) / 180;
    const dLon = ((loc2.longitude - loc1.longitude) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((loc1.latitude * Math.PI) / 180) *
      Math.cos((loc2.latitude * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const findNearestStation = () => {
    if (!userLocation || stations.length === 0) return;

    const nearest = stations.reduce((prev, curr) => {
      return getDistance(userLocation, curr) < getDistance(userLocation, prev)
        ? curr
        : prev;
    });

    setSelectedStation(nearest);
    setShowDirections(true);

    mapRef.current?.fitToCoordinates(
      [userLocation, nearest],
      {
        edgePadding: { top: 100, right: 100, bottom: 300, left: 100 },
        animated: true,
      }
    );
  };

  const showUserLocation = () => {
    if (!userLocation || !mapRef.current) return;
    mapRef.current.animateToRegion({
      ...userLocation,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={styles.loadingText}>Finding nearby stations...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {userLocation && (
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          initialRegion={{
            ...userLocation,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          showsUserLocation
          showsMyLocationButton={false}
        >
          {showDirections && selectedStation && (
            <MapViewDirections
              origin={userLocation}
              destination={{
                latitude: selectedStation.latitude,
                longitude: selectedStation.longitude,
              }}
              apikey={googleMapsApiKey}
              strokeWidth={4}
              strokeColor="#3B82F6"
              mode="WALKING"
            />
          )}

          {stations.map((station) => (
            <Marker
              key={station.id}
              coordinate={{
                latitude: station.latitude,
                longitude: station.longitude,
              }}
              onPress={() => {
                setSelectedStation(station);
                setShowDirections(false);
                setSelectedStationCard(station);
              }}
            >
              <View style={styles.markerContainer}>
                <BlurView intensity={60} style={styles.markerBlur}>
                  <Bike size={35} color="#ff0000" />
                  {/* <Text style={styles.markerText}>{station.available_bicycles}</Text> */}
                </BlurView>
              </View>
            </Marker>
          ))}
        </MapView>
      )}

      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.floatingButton } onPress={findNearestStation}>
          <Navigation2 size={24} color="white" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.floatingButton} onPress={showUserLocation}>
          <MapPin size={24} color="white" />
        </TouchableOpacity>
      </View>

      {selectedStation && (
        <View style={styles.stationDetailsContainer}>
          <LinearGradient
            colors={['rgba(255,255,255,0.95)', '#ffffff']}
            style={styles.stationCard}
          >
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setSelectedStation(null)}
            >
              <X size={24} color="#64748B" />
            </TouchableOpacity>

            <Image 
              source={require("../../assets/images/moratuwa.jpeg")} 
              style={styles.stationImage}
            />

            <View style={styles.stationInfo}>
              <Text style={styles.stationName}>{selectedStation.name}</Text>
              
              <View style={styles.statsContainer}>
                <View style={styles.statItem}>
                  <Bike size={20} color="#3B82F6" />
                  <Text style={styles.statText}>
                    {selectedStation.available_bicycles} Available
                  </Text>
                </View>

                {userLocation && (
                  <View style={styles.statItem}>
                    <Navigation size={20} color="#3B82F6" />
                    <Text style={styles.statText}>
                      {getDistance(userLocation, selectedStation).toFixed(1)} km
                    </Text>
                  </View>
                )}

                {/* <View style={styles.statItem}>
                  <Clock size={20} color="#3B82F6" />
                  <Text style={styles.statText}>Open 24/7</Text>
                </View> */}
              </View>

              <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.halfButton, { marginRight: 8 }]}
            onPress={() => setShowDirections(true)}
          >
            <Text style={styles.buttonText}>Get Directions</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.halfButton, { marginLeft: 8 }]}
            onPress={() => router.push('/(tabs)/Scan')}
          >
            <Text style={styles.buttonText}>Scan QR</Text>
          </TouchableOpacity>
        </View>
            </View>
          </LinearGradient>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: "#64748B",
  },
  buttonContainer: {
    position: "absolute",
    left: 16,
    bottom: 16,
    gap: 12,
  },
  floatingButton: {
    backgroundColor: "#1BC207",
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  markerContainer: {
    alignItems: "center",
  },
  markerBlur: {
  
    flexDirection: "column",
    alignItems: "center",
    padding: 2,
    borderRadius: 12,
    gap: 4,
    overflow: "hidden",
  },
  markerText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#3B82F6",
  },
  stationDetailsContainer: {
    position: "absolute",
    bottom: 32,
    left: 16,
    right: 16,
    alignItems: "center",
  },
  stationCard: {
    width: SCREEN_WIDTH - 32,
    height: 400,
    backgroundColor: "white",
    borderRadius: 24,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  closeButton: {
    position: "absolute",
    right: 16,
    top: 16,
    zIndex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 20,
    padding: 8,
  },
  stationImage: {
    width: "100%",
    height: 200,
    resizeMode: "cover",
  },
  stationInfo: {
    padding: 20,
  },
  stationName: {
    fontSize: 24,
    fontWeight: "700",
    color: "#1F2937",
    marginBottom: 16,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F3F4F6",
    padding: 12,
    borderRadius: 12,
    width: "45%",
  },
  statText: {
    fontSize: 14,
    color: "#4B5563",
    fontWeight: "600",
  },
  buttonRow: {
    flexDirection: 'row',
    marginTop: 10,
  },
  halfButton: {
    flex: 1,
    backgroundColor: "#3B82F6",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
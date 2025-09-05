import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Image, ScrollView, Dimensions, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { getDatabase, ref, onValue, update, get } from 'firebase/database';
import { Bike, MapPin, Lock, ArrowRight, Navigation, Clock, Shield } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Animated, { FadeInDown, FadeInUp, Layout } from 'react-native-reanimated';
import { useFonts, Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');
const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

export default function StationBikes() {
  const [fontsLoaded] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-SemiBold': Inter_600SemiBold,
    'Inter-Bold': Inter_700Bold,
  });

  const { stationId } = useLocalSearchParams();
  const router = useRouter();
  const [locks, setLocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stationName, setStationName] = useState<string>("");
  const [selectedBikeId, setSelectedBikeId] = useState<string | null>(null);

  useEffect(() => {
    if (!stationId) return;

    const db = getDatabase();
    const stationLocksRef = ref(db, `stations/${stationId}/locks`);
    const unsub = onValue(stationLocksRef, (snapshot) => {
      if (snapshot.exists()) {
        setLocks(Object.entries(snapshot.val()));
      } else {
        setLocks([]);
      }
      setLoading(false);
    });

    const stationRef = ref(db, `stations/${stationId}/name`);
    onValue(stationRef, (snap) => {
      if (snap.exists()) {
        setStationName(snap.val());
      }
    });

    return () => unsub();
  }, [stationId]);

  const handleUnlock = async (lockId: string, bicycleId: string) => {
    const db = getDatabase();
    
    const updates: any = {};
    updates[`stations/${stationId}/locks/${lockId}/bicycleId`] = null;
    updates[`bicycles/${bicycleId}/state`] = "riding";
    updates[`stations/${stationId}/locks/${lockId}/state`] = 0;
    
    await update(ref(db), updates);
  
    if (typeof stationId === 'string') {
      await updateAvailableBicycles(stationId);
    }
  
    //Alert.alert("Success", `Bicycle "${bicycleId}" unlocked!`);
  
    router.replace({
      pathname: "/ride",
      params: { bikeId: bicycleId, startStationName: stationName },
    });
  };

  const updateAvailableBicycles = async (stationId: string) => {
    const db = getDatabase();
    const locksRef = ref(db, `stations/${stationId}/locks`);

    const snapshot = await get(locksRef);
    if (snapshot.exists()) {
      const locks = snapshot.val();
      let lockedBicycleCount = 0;

      Object.values(locks).forEach((lock: any) => {
        if (lock.bicycleId) {
          lockedBicycleCount++;
        }
      });

      await update(ref(db, `stations/${stationId}`), {
        available_bicycles: lockedBicycleCount
      });
    }
  };

  if (!fontsLoaded) {
    return null;
  }

  if (!stationId) {
    return (
      <View style={styles.center}>
        <Text style={[styles.errorText, { fontFamily: 'Inter-Regular' }]}>No station ID provided.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  const lockedBikes = locks.filter(([_, lockData]: any) => lockData.bicycleId);

  return (
    
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Image
        source={require("../assets/images/moratuwa.jpeg")}
        style={styles.headerImage}
      />
      
      <LinearGradient
        colors={['rgba(0,0,0,0.2)', '#111827']}
        style={styles.gradientOverlay}
      />

      <Animated.View entering={FadeInDown.delay(200)} style={styles.content}>
        <View style={styles.stationHeader}>
          <View style={styles.locationContainer}>
            <Navigation color="#3b82f6" size={24} />
            <Text style={[styles.stationName, { fontFamily: 'Inter-Bold' }]}>{stationName || `Station ${stationId}`}</Text>
          </View>
          <Text style={[styles.stationAddress, { fontFamily: 'Inter-Regular' }]}>VeloCity Bicycle Station</Text>
        </View>

        <View style={styles.statsContainer}>
          <Animated.View entering={FadeInUp.delay(400)} style={styles.statItem}>
            <Bike color="#3b82f6" size={28} />
            <Text style={[styles.statValue, { fontFamily: 'Inter-Bold' }]}>{lockedBikes.length}</Text>
            <Text style={[styles.statLabel, { fontFamily: 'Inter-Regular' }]}>Available Bikes</Text>
          </Animated.View>
          <Animated.View entering={FadeInUp.delay(500)} style={styles.statItem}>
            <Clock color="#3b82f6" size={28} />
            <Text style={[styles.statValue, { fontFamily: 'Inter-Bold' }]}>24/7</Text>
            <Text style={[styles.statLabel, { fontFamily: 'Inter-Regular' }]}>Operating Hours</Text>
          </Animated.View>
          <Animated.View entering={FadeInUp.delay(600)} style={styles.statItem}>
            <Shield color="#3b82f6" size={28} />
            <Text style={[styles.statValue, { fontFamily: 'Inter-Bold' }]}>Safe</Text>
            <Text style={[styles.statLabel, { fontFamily: 'Inter-Regular' }]}>Security</Text>
          </Animated.View>
        </View>

        {lockedBikes.length === 0 ? (
          <Animated.View entering={FadeInUp.delay(700)} style={styles.emptyState}>
            <Image
              source={require("../assets/images/empty.jpg")}
              style={styles.emptyStateImage}
            />
            <Text style={[styles.emptyStateText, { fontFamily: 'Inter-Bold' }]}>No bicycles available</Text>
            <Text style={[styles.emptyStateSubtext, { fontFamily: 'Inter-Regular' }]}>Check back later or try another station</Text>
          </Animated.View>
        ) : (
          <View style={styles.bikesList}>
            <Text style={[styles.sectionTitle, { fontFamily: 'Inter-Bold' }]}>Available Bicycles</Text>
            {lockedBikes.map(([lockId, lockData]: any, index) => {
              const bikeId = lockData.bicycleId;
              return (
                <Animated.View
                  key={lockId}
                  entering={FadeInUp.delay(400 + index * 100)}
                  layout={Layout.springify()}
                >
                  <BlurView intensity={Platform.OS === 'ios' ? 30 : 100} tint="dark" style={styles.bikeCard}>
                    <View style={styles.bikeInfo}>
                      <View style={styles.bikeIconContainer}>
                        <Bike color="#3b82f6" size={24} />
                      </View>
                      <View style={styles.bikeDetails}>
                        <Text style={[styles.bikeId, { fontFamily: 'Inter-SemiBold' }]}>Bike #{bikeId}</Text>
                        <Text style={[styles.lockId, { fontFamily: 'Inter-Regular' }]}>Lock #{lockId}</Text>
                      </View>
                    </View>
                    <AnimatedTouchableOpacity
                      style={styles.unlockButton}
                      onPress={() => handleUnlock(lockId, bikeId)}
                    >
                      <Text style={[styles.unlockButtonText, { fontFamily: 'Inter-SemiBold' }]}>Unlock</Text>
                      <ArrowRight color="#ffffff" size={20} />
                    </AnimatedTouchableOpacity>
                  </BlurView>
                </Animated.View>
              );
            })}
          </View>
        )}
      </Animated.View>
    </ScrollView>
    
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
  },
  contentContainer: {
    flexGrow: 1,
  },
  headerImage: {
    width: width,
    height: 300,
    position: 'absolute',
    top: 0,
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 300,
  },
  content: {
    flex: 1,
    paddingTop: 220,
    paddingHorizontal: 20,
  },
  stationHeader: {
    marginBottom: 24,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  stationName: {
    fontSize: 32,
    color: '#ffffff',
    marginLeft: 12,
  },
  stationAddress: {
    fontSize: 16,
    color: '#9ca3af',
    marginLeft: 36,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  statItem: {
    alignItems: 'center',
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderRadius: 20,
    padding: 16,
    width: width * 0.28,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  statValue: {
    fontSize: 24,
    color: '#ffffff',
    marginVertical: 8,
  },
  statLabel: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 24,
    color: '#ffffff',
    marginBottom: 16,
  },
  bikesList: {
    flex: 1,
  },
  bikeCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  bikeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bikeIconContainer: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  bikeDetails: {
    marginLeft: 16,
  },
  bikeId: {
    fontSize: 18,
    color: '#ffffff',
  },
  lockId: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 4,
  },
  unlockButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3b82f6',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
  },
  unlockButtonText: {
    color: '#FCFF0F',
    fontSize: 15,
    marginRight: 8,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
  },
  emptyStateImage: {
    width: width * 0.8,
    height: width * 0.6,
    borderRadius: 24,
    marginBottom: 24,
  },
  emptyStateText: {
    fontSize: 24,
    color: '#ffffff',
    textAlign: 'center',
  },
  emptyStateSubtext: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 8,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111827',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 18,
  },
});
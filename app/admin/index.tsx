import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
  RefreshControl
} from 'react-native';
import { getDatabase, ref, onValue, set, push, update } from 'firebase/database';
import { realtimeDB } from '../../firebaseConfig';
import { ChevronDown, ChevronUp, MapPin, Lock, Bike, Plus } from 'lucide-react-native';
import { useEffect } from 'react';
import { useRouter } from 'expo-router';


export default function AdminScreen() {
  const [stations, setStations] = useState<any[]>([]);
  const [bicycles, setBicycles] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  // Form states
  const [stationName, setStationName] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [lockStationId, setLockStationId] = useState('');
  const [newLockId, setNewLockId] = useState('');
  const [newLockState, setNewLockState] = useState('1');
  const [newBicycleId, setNewBicycleId] = useState('');
  const [expandedSections, setExpandedSections] = useState({
    station: false,
    lock: false,
    bicycle: false
  });
  const [bikeLockInputs, setBikeLockInputs] = useState<{ [bikeId: string]: string }>({});

  useEffect(() => {
    const db = getDatabase();

    // Subscribe to stations
    const stationsRef = ref(db, 'stations');
    const unsubscribeStations = onValue(stationsRef, (snapshot) => {
      if (snapshot.exists()) {
        setStations(Object.entries(snapshot.val()));
      } else {
        setStations([]);
      }
    });

    // Subscribe to bicycles
    const bicyclesRef = ref(db, 'bicycles');
    const unsubscribeBicycles = onValue(bicyclesRef, (snapshot) => {
      if (snapshot.exists()) {
        setBicycles(Object.entries(snapshot.val()));
      } else {
        setBicycles([]);
      }
    });

    // Cleanup subscriptions
    return () => {
      unsubscribeStations();
      unsubscribeBicycles();
    };
  }, []);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    const db = getDatabase();
    
    Promise.all([
      new Promise(resolve => {
        onValue(ref(db, 'stations'), snapshot => {
          if (snapshot.exists()) {
            setStations(Object.entries(snapshot.val()));
          } else {
            setStations([]);
          }
          resolve(true);
        }, { onlyOnce: true });
      }),
      new Promise(resolve => {
        onValue(ref(db, 'bicycles'), snapshot => {
          if (snapshot.exists()) {
            setBicycles(Object.entries(snapshot.val()));
          } else {
            setBicycles([]);
          }
          resolve(true);
        }, { onlyOnce: true });
      })
    ]).then(() => setRefreshing(false));
  }, []);

  const addStation = () => {
    if (!stationName || !latitude || !longitude) {
      Alert.alert('Error', 'Please fill station name, latitude, and longitude.');
      return;
    }
    const stationRef = push(ref(realtimeDB, 'stations'));
    set(stationRef, {
      name: stationName,
      location: {
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
      },
      available_bicycles: 0,
      locks: {}
    })
      .then(() => {
        Alert.alert('Success', 'Station added!');
        setStationName('');
        setLatitude('');
        setLongitude('');
      })
      .catch((err) => Alert.alert('Error', err.message));
  };

  const addLockToStation = () => {
    if (!lockStationId || !newLockId) {
      Alert.alert('Error', 'Please enter Station ID and Lock ID.');
      return;
    }
    const lockRef = ref(realtimeDB, `stations/${lockStationId}/locks/${newLockId}`);
    set(lockRef, {
      bicycleId: null,
      state: parseInt(newLockState) || 1
    })
      .then(() => {
        Alert.alert('Success', `Lock "${newLockId}" added to station!`);
        setNewLockId('');
        setNewLockState('1');
      })
      .catch((err) => Alert.alert('Error', err.message));
  };

  const addBicycle = () => {
    if (!newBicycleId) {
      Alert.alert('Error', 'Please enter a Bicycle ID.');
      return;
    }
    set(ref(realtimeDB, `bicycles/${newBicycleId}`), { state: 'riding' })
      .then(() => {
        Alert.alert('Success', `Bicycle "${newBicycleId}" added!`);
        setNewBicycleId('');
      })
      .catch((err) => Alert.alert('Error', err.message));
  };

  const lockBicycleInLock = (bicycleId: string, lockId: string) => {
    const bikeObj = bicycles.find((b) => b[0] === bicycleId);
    if (!bikeObj) {
      Alert.alert('Error', `Bicycle "${bicycleId}" not found.`);
      return;
    }
    if (bikeObj[1].state !== 'riding') {
      Alert.alert('Error', `Bicycle "${bicycleId}" is already locked.`);
      return;
    }

    let foundStationId: string | null = null;
    let foundLock: any = null;

    for (const [stId, stData] of stations) {
      const stationLocks = stData.locks || {};
      if (stationLocks[lockId]) {
        foundStationId = stId;
        foundLock = stationLocks[lockId];
        break;
      }
    }

    if (!foundStationId || !foundLock) {
      Alert.alert('Error', `Lock "${lockId}" not found in any station.`);
      return;
    }

    if (foundLock.bicycleId) {
      Alert.alert('Error', `Lock "${lockId}" already has a bicycle.`);
      return;
    }

    const updates: any = {};
    updates[`stations/${foundStationId}/locks/${lockId}/bicycleId`] = bicycleId;
    updates[`bicycles/${bicycleId}/state`] = 'locked';
    updates[`stations/${foundStationId}/locks/${lockId}/state`] = 1;

    update(ref(realtimeDB), updates)
      .then(() => {
        recalcAvailableBicycles(foundStationId!);
        Alert.alert('Success', `Bicycle "${bicycleId}" locked in lock "${lockId}".`);
      })
      .catch((err) => Alert.alert('Error', err.message));
  };

  const unlockBicycle = (bicycleId: string) => {
    const bikeObj = bicycles.find((b) => b[0] === bicycleId);
    if (!bikeObj) {
      Alert.alert('Error', `Bicycle "${bicycleId}" not found.`);
      return;
    }
    if (bikeObj[1].state !== 'locked') {
      Alert.alert('Error', `Bicycle "${bicycleId}" is not locked.`);
      return;
    }

    let foundStationId: string | null = null;
    let foundLockId: string | null = null;

    for (const [stId, stData] of stations) {
      const stationLocks = stData.locks || {};
      for (const [lkId, lkVal] of Object.entries(stationLocks) as [string, { bicycleId?: string }][]) {
        if (lkVal.bicycleId === bicycleId) {
          foundStationId = stId;
          foundLockId = lkId;
          break;
        }
      }
      if (foundStationId) break;
    }

    if (!foundStationId || !foundLockId) {
      Alert.alert('Error', `Could not find station+lock for bicycle "${bicycleId}".`);
      return;
    }

    const updates: any = {};
    updates[`stations/${foundStationId}/locks/${foundLockId}/bicycleId`] = null;
    updates[`bicycles/${bicycleId}/state`] = 'riding';
    updates[`stations/${foundStationId}/locks/${foundLockId}/state`] = 0;

    update(ref(realtimeDB), updates)
      .then(() => {
        recalcAvailableBicycles(foundStationId!);
        Alert.alert('Success', `Bicycle "${bicycleId}" unlocked.`);
      })
      .catch((err) => Alert.alert('Error', err.message));
  };

  function recalcAvailableBicycles(stationId: string) {
    const db = getDatabase();
    const stationLocksRef = ref(db, `stations/${stationId}/locks`);
    onValue(
      stationLocksRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const locksData = snapshot.val();
          let lockedCount = 0;
          Object.values(locksData).forEach((lock: any) => {
            if (lock && lock.bicycleId) lockedCount++;
          });
          update(ref(db, `stations/${stationId}`), {
            available_bicycles: lockedCount
          }).catch((err) => console.error('Error updating available_bicycles:', err));
        } else {
          update(ref(db, `stations/${stationId}`), {
            available_bicycles: 0
          }).catch((err) => console.error('Error updating available_bicycles:', err));
        }
      },
      { onlyOnce: true }
    );
  }

  const FormSection = ({ 
    title, 
    expanded, 
    onToggle, 
    children 
  }: { 
    title: string; 
    expanded: boolean; 
    onToggle: () => void; 
    children: React.ReactNode;
  }) => (
    <View style={styles.formSection}>
      <TouchableOpacity style={styles.sectionHeader} onPress={onToggle}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {expanded ? (
          <ChevronUp size={20} color="#64748b" />
        ) : (
          <ChevronDown size={20} color="#64748b" />
        )}
      </TouchableOpacity>
      {expanded && <View style={styles.sectionContent}>{children}</View>}
    </View>
  );

  const renderStation = (station: any) => {
    const stationId = station[0];
    const stationData = station[1];
    const lockEntries = stationData.locks ? Object.entries(stationData.locks) : [];

    return (
      <View style={styles.stationCard} key={stationId}>
        <View style={styles.stationHeader}>
          <MapPin size={20} color="#2563eb" />
          <Text style={styles.stationTitle}>
            {stationData.name}
          </Text>
          <View style={styles.stationBadge}>
            <Text style={styles.stationBadgeText}>ID: {stationId}</Text>
          </View>
        </View>
        <View style={styles.stationStats}>
          <Text style={styles.availableText}>
            Available Bicycles: {stationData.available_bicycles || 0}
          </Text>
          <Text style={styles.coordsText}>
            ({stationData.location?.latitude}, {stationData.location?.longitude})
          </Text>
        </View>
        {lockEntries.length > 0 && (
          <View style={styles.locksContainer}>
            {lockEntries.map(([lkId, lkVal]: any) => (
              <View key={lkId} style={styles.lockItem}>
                <Lock size={16} color="#64748b" />
                <Text style={styles.lockText}>
                  Lock {lkId} • State: {lkVal.state}
                </Text>
                {lkVal.bicycleId ? (
                  <View style={styles.occupiedBadge}>
                    <Text style={styles.occupiedText}>Occupied</Text>
                  </View>
                ) : (
                  <View style={styles.availableBadge}>
                    <Text style={styles.availableText}>Available</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
    >
      <ScrollView
        style={styles.scrollView}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Bicycle Admin</Text>
          <Text style={styles.headerSubtitle}>Manage stations, locks, and bicycles</Text>

          <TouchableOpacity
            style={{
              backgroundColor: '#2563eb',
              padding: 12,
              borderRadius: 8,
              marginBottom: 16,
              alignSelf: 'flex-start',
            }}
            onPress={() => router.push('./admin/notifications')}
          >
            <Text style={{ color: '#fff', fontWeight: 'bold' }}>🔔 Manage Notifications</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              backgroundColor: "#14b8a6",
              padding: 10,
              borderRadius: 8,
              marginTop: 10,
            }}
            onPress={() => router.push("/admin/analytics")}
          >
            <Text style={{ color: "#fff", fontWeight: "bold" }}>📊 Analytics</Text>
          </TouchableOpacity>



          <FormSection
            title="Add New Station"
            expanded={expandedSections.station}
            onToggle={() => setExpandedSections(prev => ({ ...prev, station: !prev.station }))}
          >
            <TextInput
              style={styles.input}
              placeholder="Station Name"
              value={stationName}
              onChangeText={setStationName}
              placeholderTextColor="#94a3b8"
            />
            <TextInput
              style={styles.input}
              placeholder="Latitude"
              value={latitude}
              onChangeText={setLatitude}
              keyboardType="numeric"
              placeholderTextColor="#94a3b8"
            />
            <TextInput
              style={styles.input}
              placeholder="Longitude"
              value={longitude}
              onChangeText={setLongitude}
              keyboardType="numeric"
              placeholderTextColor="#94a3b8"
            />
            <TouchableOpacity style={styles.actionButton} onPress={addStation}>
              <Plus size={20} color="#fff" />
              <Text style={styles.buttonText}>Add Station</Text>
            </TouchableOpacity>
          </FormSection>

          <FormSection
            title="Add New Lock"
            expanded={expandedSections.lock}
            onToggle={() => setExpandedSections(prev => ({ ...prev, lock: !prev.lock }))}
          >
            <TextInput
              style={styles.input}
              placeholder="Station ID"
              value={lockStationId}
              onChangeText={setLockStationId}
              placeholderTextColor="#94a3b8"
            />
            <TextInput
              style={styles.input}
              placeholder="Lock ID"
              value={newLockId}
              onChangeText={setNewLockId}
              placeholderTextColor="#94a3b8"
            />
            <TextInput
              style={styles.input}
              placeholder="State (1 or 0)"
              value={newLockState}
              onChangeText={setNewLockState}
              keyboardType="numeric"
              placeholderTextColor="#94a3b8"
            />
            <TouchableOpacity style={styles.actionButton} onPress={addLockToStation}>
              <Plus size={20} color="#fff" />
              <Text style={styles.buttonText}>Add Lock</Text>
            </TouchableOpacity>
          </FormSection>

          <FormSection
            title="Add New Bicycle"
            expanded={expandedSections.bicycle}
            onToggle={() => setExpandedSections(prev => ({ ...prev, bicycle: !prev.bicycle }))}
          >
            <TextInput
              style={styles.input}
              placeholder="Bicycle ID"
              value={newBicycleId}
              onChangeText={setNewBicycleId}
              placeholderTextColor="#94a3b8"
            />
            <TouchableOpacity style={styles.actionButton} onPress={addBicycle}>
              <Plus size={20} color="#fff" />
              <Text style={styles.buttonText}>Add Bicycle</Text>
            </TouchableOpacity>
          </FormSection>

          <View style={styles.divider} />
          <Text style={styles.sectionTitle}>Stations Overview</Text>
        </View>

        {stations.map(renderStation)}

        <View style={styles.bicyclesSection}>
          <Text style={styles.sectionTitle}>Bicycles Overview</Text>
          {bicycles.map(([bikeId, bikeData]) => {
            const isLocked = bikeData.state === "locked";
            const lockInputValue = bikeLockInputs[bikeId] || "";

            return (
              <View key={bikeId} style={styles.bicycleCard}>
                <View style={styles.bicycleInfo}>
                  <Bike size={20} color="#2563eb" />
                  <Text style={styles.bicycleId}>ID: {bikeId}</Text>
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: isLocked ? '#dcfce7' : '#fee2e2' }
                  ]}>
                    <Text style={[
                      styles.statusText,
                      { color: isLocked ? '#166534' : '#991b1b' }
                    ]}>
                      {bikeData.state}
                    </Text>
                  </View>
                </View>
                
                {!isLocked ? (
                  <View style={styles.lockControls}>
                    <TextInput
                      style={styles.lockInput}
                      placeholder="Lock ID"
                      value={lockInputValue}
                      onChangeText={(val) =>
                        setBikeLockInputs((prev) => ({ ...prev, [bikeId]: val }))
                      }
                      placeholderTextColor="#94a3b8"
                    />
                    <TouchableOpacity
                      style={[styles.controlButton, styles.lockButton]}
                      onPress={() => {
                        if (!lockInputValue) {
                          Alert.alert("Error", "Please enter a lock ID.");
                          return;
                        }
                        lockBicycleInLock(bikeId, lockInputValue);
                      }}
                    >
                      <Lock size={20} color="#fff" />
                      <Text style={styles.buttonText}>Lock</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={[styles.controlButton, styles.unlockButton]}
                    onPress={() => unlockBicycle(bikeId)}
                  >
                    <Lock size={20} color="#fff" />
                    <Text style={styles.buttonText}>Unlock</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc'
  },
  scrollView: {
    flex: 1
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0'
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1e293b'
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#64748b',
    marginTop: 4
  },
  formSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginTop: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b'
  },
  sectionContent: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0'
  },
  input: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    fontSize: 16,
    color: '#1e293b'
  },
  actionButton: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600'
  },
  divider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 24
  },
  stationCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    margin: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  stationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  stationTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    flex: 1
  },
  stationBadge: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  stationBadgeText: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: '500'
  },
  stationStats: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  availableText: {
    color: '#64748b',
    fontSize: 14
  },
  coordsText: {
    color: '#94a3b8',
    fontSize: 14
  },
  locksContainer: {
    marginTop: 16,
    gap: 8
  },
  lockItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 8
  },
  lockText: {
    flex: 1,
    color: '#1e293b',
    fontSize: 14
  },
  occupiedBadge: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  occupiedText: {
    color: '#991b1b',
    fontSize: 12,
    fontWeight: '500'
  },
  availableBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  bicyclesSection: {
    padding: 16
  },
  bicycleCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  bicycleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12
  },
  bicycleId: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1e293b',
    flex: 1
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500'
  },
  lockControls: {
    flexDirection: 'row',
    gap: 8
  },
  lockInput: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    fontSize: 16,
    color: '#1e293b'
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8
  },
  lockButton: {
    backgroundColor: '#2563eb'
  },
  unlockButton: {
    backgroundColor: '#ea580c'
  }
});
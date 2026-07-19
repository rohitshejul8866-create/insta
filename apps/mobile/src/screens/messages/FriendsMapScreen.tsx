import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  Switch,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import MapboxGL from '@rnmapbox/maps';
import { useNavigation } from '@react-navigation/native';
import api from '../../services/api';
import { getSocket } from '../../services/socket';

MapboxGL.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? '');

interface FriendLocation {
  userId: string;
  username: string;
  avatarUrl: string | null;
  latitude: number;
  longitude: number;
  lastUpdated: number;
}

export default function FriendsMapScreen() {
  const [friends, setFriends] = useState<FriendLocation[]>([]);
  const [locationEnabled, setLocationEnabled] = useState(false);
  const [myLocation, setMyLocation] = useState<[number, number] | null>(null);
  const navigation = useNavigation();

  useEffect(() => {
    fetchFriendsLocations();
    const interval = setInterval(fetchFriendsLocations, 15000); // refresh every 15s
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!locationEnabled) return;

    let subscription: Location.LocationSubscription | null = null;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Location permission is required for Friends Map.');
        setLocationEnabled(false);
        return;
      }

      subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, timeInterval: 10000, distanceInterval: 50 },
        (location) => {
          const { latitude, longitude } = location.coords;
          setMyLocation([longitude, latitude]);

          // Emit via WebSocket for realtime updates
          const socket = getSocket();
          socket?.emit('update-location', { lat: latitude, lng: longitude });

          // Also persist via REST as fallback
          api.post('/messages/map/location', { lat: latitude, lng: longitude }).catch(() => {});
        },
      );
    })();

    return () => { subscription?.remove(); };
  }, [locationEnabled]);

  const fetchFriendsLocations = async () => {
    try {
      const { data } = await api.get('/messages/map/friends');
      setFriends(data);
    } catch (e) {
      console.error('Friends map error:', e);
    }
  };

  const toggleLocation = async (enabled: boolean) => {
    setLocationEnabled(enabled);
    try {
      await api.post('/messages/map/toggle', { enabled });
    } catch (e) {
      console.error('Location toggle error:', e);
    }
  };

  const initialCenter = myLocation
    ?? (friends.length > 0 ? [friends[0].longitude, friends[0].latitude] : [-74.006, 40.7128]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#000" />
        </TouchableOpacity>
        <Text style={styles.title}>Friends Map</Text>
        <View style={styles.locationToggle}>
          <Text style={styles.toggleLabel}>Share</Text>
          <Switch value={locationEnabled} onValueChange={toggleLocation} />
        </View>
      </View>

      {/* Map */}
      <MapboxGL.MapView style={styles.map} styleURL={MapboxGL.StyleURL.Street}>
        <MapboxGL.Camera
          zoomLevel={11}
          centerCoordinate={initialCenter as [number, number]}
          animationMode="flyTo"
        />

        {/* My location */}
        {myLocation && (
          <MapboxGL.MarkerView coordinate={myLocation} id="me">
            <View style={styles.myMarker}>
              <Ionicons name="person" size={16} color="#fff" />
            </View>
          </MapboxGL.MarkerView>
        )}

        {/* Friends */}
        {friends.map((friend) => (
          <MapboxGL.MarkerView
            key={friend.userId}
            coordinate={[friend.longitude, friend.latitude]}
            id={friend.userId}
          >
            <TouchableOpacity style={styles.friendMarker}>
              {friend.avatarUrl ? (
                <View style={styles.avatarMarker} />
              ) : (
                <View style={styles.avatarMarker}>
                  <Text style={styles.markerInitial}>{friend.username[0].toUpperCase()}</Text>
                </View>
              )}
              <View style={styles.usernameLabel}>
                <Text style={styles.usernameText}>{friend.username}</Text>
              </View>
            </TouchableOpacity>
          </MapboxGL.MarkerView>
        ))}
      </MapboxGL.MapView>

      {/* Friend count */}
      {friends.length > 0 && (
        <View style={styles.friendCount}>
          <Ionicons name="people" size={14} color="#fff" />
          <Text style={styles.friendCountText}>{friends.length} friend{friends.length !== 1 ? 's' : ''} nearby</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 12 },
  backBtn: { padding: 4 },
  title: { flex: 1, fontSize: 18, fontWeight: '700' },
  locationToggle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toggleLabel: { fontSize: 13, color: '#666' },
  map: { flex: 1 },
  myMarker: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#3897f0',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: '#fff',
  },
  friendMarker: { alignItems: 'center', gap: 2 },
  avatarMarker: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#e0245e',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: '#fff',
  },
  markerInitial: { color: '#fff', fontWeight: '700', fontSize: 16 },
  usernameLabel: { backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 4, paddingHorizontal: 4, paddingVertical: 1 },
  usernameText: { color: '#fff', fontSize: 10, fontWeight: '600' },
  friendCount: {
    position: 'absolute', bottom: 24, alignSelf: 'center',
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  friendCountText: { color: '#fff', fontSize: 13, fontWeight: '600' },
});

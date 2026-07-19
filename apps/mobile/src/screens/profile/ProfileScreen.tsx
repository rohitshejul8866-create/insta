import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Dimensions,
  Alert,
  ScrollView,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DraggableFlatList, { RenderItemParams, ScaleDecorator } from 'react-native-draggable-flatlist';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import { useAppSelector } from '../../store';

const { width: W } = Dimensions.get('window');
const CELL_SIZE = (W - 3) / 3;

export default function ProfileScreen() {
  const user = useAppSelector((s) => s.auth.user);
  const [profile, setProfile] = useState<any>(null);
  const [gridItems, setGridItems] = useState<any[]>([]);
  const [isReordering, setIsReordering] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  useEffect(() => {
    if (user?.username) loadProfile();
  }, [user]);

  const loadProfile = async () => {
    try {
      const [profileRes, gridRes] = await Promise.all([
        api.get(`/profile/${user!.username}`),
        api.get('/profile/me/grid'),
      ]);
      setProfile(profileRes.data);
      setGridItems(gridRes.data);
    } catch (e) {
      console.error('Profile load error:', e);
    }
  };

  const saveGridOrder = async () => {
    setSavingOrder(true);
    try {
      await api.patch('/profile/me/grid/reorder', {
        orderedPostIds: gridItems.map((item) => item.postId),
      });
      Alert.alert('Saved', 'Grid order updated.');
      setIsReordering(false);
    } catch (e) {
      Alert.alert('Error', 'Could not save grid order.');
    } finally {
      setSavingOrder(false);
    }
  };

  const renderGridItem = useCallback(
    ({ item, drag, isActive }: RenderItemParams<any>) => (
      <ScaleDecorator>
        <TouchableOpacity
          style={[styles.gridCell, isActive && styles.gridCellActive]}
          onLongPress={isReordering ? drag : undefined}
          activeOpacity={isReordering ? 0.8 : 1}
        >
          <Image
            source={{ uri: item.post?.slides?.[0]?.mediaUrl ?? item.post?.slides?.[0]?.thumbnailUrl }}
            style={styles.gridImage}
            resizeMode="cover"
          />
          {isReordering && (
            <View style={styles.dragHandle}>
              <Ionicons name="reorder-three" size={18} color="#fff" />
            </View>
          )}
          {item.post?.slides?.length > 1 && !isReordering && (
            <View style={styles.multiSliceBadge}>
              <Ionicons name="copy-outline" size={12} color="#fff" />
            </View>
          )}
        </TouchableOpacity>
      </ScaleDecorator>
    ),
    [isReordering],
  );

  if (!profile) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <Image
              source={{ uri: profile.avatarUrl ?? 'https://via.placeholder.com/80' }}
              style={styles.avatar}
            />
            <View style={styles.stats}>
              {[
                { label: 'Posts', value: profile._count?.posts ?? 0 },
                { label: 'Followers', value: profile._count?.followers ?? 0 },
                { label: 'Following', value: profile._count?.following ?? 0 },
              ].map(({ label, value }) => (
                <View key={label} style={styles.statItem}>
                  <Text style={styles.statValue}>{value.toLocaleString()}</Text>
                  <Text style={styles.statLabel}>{label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Bio */}
          <View style={styles.bioSection}>
            <View style={styles.usernameRow}>
              <Text style={styles.displayName}>{profile.displayName}</Text>
              {profile.isVerified && <Ionicons name="checkmark-circle" size={16} color="#3897f0" />}
              {profile.subscriptionTier === 'PLUS' && (
                <View style={styles.plusBadge}><Text style={styles.plusText}>PLUS</Text></View>
              )}
            </View>
            {profile.bio && <Text style={styles.bio}>{profile.bio}</Text>}
          </View>

          {/* Grid reorder toggle */}
          <View style={styles.gridToolbar}>
            <Text style={styles.gridTitle}>Posts</Text>
            <View style={styles.gridActions}>
              {isReordering ? (
                <>
                  <TouchableOpacity onPress={() => { setIsReordering(false); loadProfile(); }} style={styles.cancelBtn}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.saveBtn, savingOrder && { opacity: 0.6 }]}
                    onPress={saveGridOrder}
                    disabled={savingOrder}
                  >
                    <Text style={styles.saveBtnText}>{savingOrder ? 'Saving...' : 'Save Order'}</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity style={styles.reorderBtn} onPress={() => setIsReordering(true)}>
                  <Ionicons name="reorder-three" size={18} color="#000" />
                  <Text style={styles.reorderText}>Reorder</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {isReordering ? (
            <Text style={styles.reorderHint}>Long-press and drag posts to reorder your grid</Text>
          ) : null}
        </ScrollView>

        {/* Drag-and-drop grid */}
        <DraggableFlatList
          data={gridItems}
          keyExtractor={(item) => item.id}
          renderItem={renderGridItem}
          onDragEnd={({ data }) => setGridItems(data)}
          numColumns={3}
          activationDistance={isReordering ? 5 : 999}
          style={styles.grid}
          columnWrapperStyle={styles.gridRow}
        />
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 16 },
  avatar: { width: 80, height: 80, borderRadius: 40, borderWidth: 2, borderColor: '#eee' },
  stats: { flex: 1, flexDirection: 'row', justifyContent: 'space-around' },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: 17, fontWeight: '700' },
  statLabel: { fontSize: 12, color: '#666', marginTop: 2 },
  bioSection: { paddingHorizontal: 16, marginBottom: 12 },
  usernameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  displayName: { fontSize: 15, fontWeight: '700' },
  bio: { fontSize: 14, lineHeight: 20, color: '#333' },
  plusBadge: { backgroundColor: '#f0c040', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 1 },
  plusText: { fontSize: 10, fontWeight: '800', color: '#000' },
  gridToolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 0.5, borderColor: '#eee' },
  gridTitle: { fontSize: 14, fontWeight: '600' },
  gridActions: { flexDirection: 'row', gap: 8 },
  reorderBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#f0f0f0', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  reorderText: { fontSize: 13 },
  cancelBtn: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1, borderColor: '#ccc' },
  cancelBtnText: { fontSize: 13, color: '#666' },
  saveBtn: { backgroundColor: '#000', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  saveBtnText: { fontSize: 13, color: '#fff', fontWeight: '600' },
  reorderHint: { textAlign: 'center', fontSize: 12, color: '#888', paddingBottom: 8 },
  grid: { flex: 1 },
  gridRow: { gap: 1.5 },
  gridCell: { width: CELL_SIZE, height: CELL_SIZE, position: 'relative' },
  gridCellActive: { opacity: 0.85, transform: [{ scale: 0.96 }] },
  gridImage: { width: '100%', height: '100%' },
  dragHandle: {
    position: 'absolute', top: 4, right: 4,
    backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 4, padding: 2,
  },
  multiSliceBadge: {
    position: 'absolute', top: 6, right: 6,
  },
});

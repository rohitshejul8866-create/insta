import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import api from '../../services/api';

export default function MessagesScreen() {
  const [inbox, setInbox] = useState<{ pinned: any[]; conversations: any[] }>({
    pinned: [],
    conversations: [],
  });
  const [refreshing, setRefreshing] = useState(false);
  const navigation = useNavigation<any>();

  const fetchInbox = useCallback(async () => {
    try {
      const { data } = await api.get('/messages/inbox');
      setInbox(data);
    } catch (e) {
      console.error('Inbox fetch error:', e);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchInbox(); }, []);

  const pinConversation = async (conversationId: string) => {
    try {
      await api.post('/messages/pin', { conversationId });
      fetchInbox();
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.message ?? 'Could not pin conversation.');
    }
  };

  const unpinConversation = async (conversationId: string) => {
    await api.delete(`/messages/pin/${conversationId}`);
    fetchInbox();
  };

  const renderConversation = ({ item, isPinned }: { item: any; isPinned: boolean }) => {
    const otherUser = item.participants?.[0]?.user;
    const lastMessage = item.messages?.[0];

    return (
      <TouchableOpacity
        style={styles.conversationRow}
        onPress={() => navigation.navigate('ChatScreen', { conversation: item })}
        onLongPress={() => {
          Alert.alert('Options', '', [
            isPinned
              ? { text: 'Unpin', onPress: () => unpinConversation(item.id) }
              : { text: 'Pin to Top', onPress: () => pinConversation(item.id) },
            { text: 'Cancel', style: 'cancel' },
          ]);
        }}
      >
        <View style={styles.avatarWrapper}>
          <Image
            source={{ uri: otherUser?.avatarUrl ?? 'https://via.placeholder.com/50' }}
            style={styles.avatar}
          />
          {isPinned && (
            <View style={styles.pinBadge}>
              <Ionicons name="pin" size={10} color="#fff" />
            </View>
          )}
        </View>

        <View style={styles.conversationInfo}>
          <Text style={styles.conversationName} numberOfLines={1}>
            {item.isGroup ? item.groupName : otherUser?.username ?? 'Unknown'}
          </Text>
          <Text style={styles.lastMessage} numberOfLines={1}>
            {lastMessage?.isScheduled
              ? `⏰ Scheduled: ${lastMessage.text}`
              : lastMessage?.text ?? 'No messages yet'}
          </Text>
        </View>

        <Ionicons name="chevron-forward" size={16} color="#ccc" />
      </TouchableOpacity>
    );
  };

  const allConversations = [
    ...inbox.pinned.map((c) => ({ ...c, isPinned: true })),
    ...inbox.conversations.map((c) => ({ ...c, isPinned: false })),
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Messages</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={() => navigation.navigate('FriendsMap')} style={styles.headerBtn}>
            <Ionicons name="map-outline" size={24} color="#000" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn}>
            <Ionicons name="create-outline" size={24} color="#000" />
          </TouchableOpacity>
        </View>
      </View>

      {inbox.pinned.length > 0 && (
        <View style={styles.sectionLabel}>
          <Text style={styles.sectionLabelText}>📌 Pinned</Text>
        </View>
      )}

      <FlatList
        data={allConversations}
        keyExtractor={(c) => c.id}
        renderItem={({ item }) => renderConversation({ item, isPinned: item.isPinned })}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchInbox(); }} />}
        ItemSeparatorComponent={() => <View style={styles.divider} />}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="chatbubble-outline" size={48} color="#ccc" />
            <Text style={styles.emptyText}>No messages yet</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  title: { fontSize: 22, fontWeight: '700' },
  headerActions: { flexDirection: 'row', gap: 8 },
  headerBtn: { padding: 4 },
  sectionLabel: { paddingHorizontal: 16, paddingVertical: 6, backgroundColor: '#f9f9f9' },
  sectionLabelText: { fontSize: 12, fontWeight: '600', color: '#666' },
  conversationRow: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 12 },
  avatarWrapper: { position: 'relative' },
  avatar: { width: 50, height: 50, borderRadius: 25 },
  pinBadge: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: '#3897f0', borderRadius: 8, width: 16, height: 16,
    justifyContent: 'center', alignItems: 'center',
  },
  conversationInfo: { flex: 1 },
  conversationName: { fontSize: 15, fontWeight: '600', marginBottom: 2 },
  lastMessage: { fontSize: 13, color: '#8e8e8e' },
  divider: { height: 0.5, backgroundColor: '#f0f0f0', marginLeft: 74 },
  empty: { alignItems: 'center', marginTop: 80, gap: 12 },
  emptyText: { fontSize: 15, color: '#aaa' },
});

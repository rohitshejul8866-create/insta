import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  TextInput,
  FlatList,
  TouchableOpacity,
  Text,
  Image,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { FlashList } from '@shopify/flash-list';
import api from '../../services/api';
import { useDebouncedCallback } from 'use-debounce';

const { width: W } = Dimensions.get('window');
const GRID_SIZE = (W - 4) / 3;

type SearchTab = 'all' | 'posts' | 'reels' | 'users';

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [trending, setTrending] = useState<any[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<SearchTab>('all');
  const [loading, setLoading] = useState(false);
  const navigation = useNavigation<any>();

  // Debounce search by 350ms
  const doSearch = useDebouncedCallback(async (q: string, tab: SearchTab) => {
    if (!q.trim()) {
      setResults([]);
      loadExplorePage();
      return;
    }
    setLoading(true);
    try {
      const type = tab === 'all' ? undefined : tab === 'users' ? 'user' : tab;
      const params = `q=${encodeURIComponent(q)}&page=1&limit=30${type ? `&type=${type}` : ''}`;
      const { data } = await api.get(`/search?${params}`);
      setResults(data);
    } catch (e) {
      console.error('Search error:', e);
    } finally {
      setLoading(false);
    }
  }, 350);

  const loadExplorePage = async () => {
    try {
      const [trendingRes, suggestionsRes] = await Promise.all([
        api.get('/search/trending?limit=10'),
        api.get('/search/suggestions?limit=8'),
      ]);
      setTrending(trendingRes.data);
      setSuggestions(suggestionsRes.data);
    } catch {}
  };

  const onQueryChange = (text: string) => {
    setQuery(text);
    doSearch(text, activeTab);
  };

  const renderResultItem = ({ item }: { item: any }) => {
    if (item.type === 'user') {
      return (
        <TouchableOpacity style={styles.userRow}>
          <Image
            source={{ uri: item.data.avatarUrl ?? 'https://via.placeholder.com/40' }}
            style={styles.userAvatar}
          />
          <View>
            <Text style={styles.username}>{item.data.username} {item.data.isVerified ? '✓' : ''}</Text>
            <Text style={styles.displayName}>{item.data.displayName}</Text>
          </View>
        </TouchableOpacity>
      );
    }

    // Post / Reel grid thumbnail
    const thumb = item.data.thumbnailUrl ?? item.data.slides?.[0]?.thumbnailUrl ?? item.data.slides?.[0]?.mediaUrl;
    return (
      <TouchableOpacity style={styles.gridCell}>
        <Image source={{ uri: thumb }} style={styles.gridImage} resizeMode="cover" />
        {item.type === 'reel' && (
          <View style={styles.reelBadge}>
            <Ionicons name="film" size={12} color="#fff" />
          </View>
        )}
        {item.data.highlights?.caption && (
          <View style={styles.captionOverlay}>
            <Text style={styles.captionOverlayText} numberOfLines={2}>
              {item.data.highlights.caption[0]?.replace(/<\/?em>/g, '')}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const tabs: SearchTab[] = ['all', 'posts', 'reels', 'users'];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Search bar */}
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color="#8e8e8e" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search captions, topics, people..."
          value={query}
          onChangeText={onQueryChange}
          returnKeyType="search"
          clearButtonMode="while-editing"
          autoCorrect={false}
        />
        {loading && <ActivityIndicator size="small" color="#8e8e8e" />}
      </View>

      {/* Filter tabs */}
      <View style={styles.tabs}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => { setActiveTab(tab); doSearch(query, tab); }}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {!query && (
        <>
          {/* Trending hashtags */}
          {trending.length > 0 && (
            <View style={styles.trendingSection}>
              <Text style={styles.sectionTitle}>Trending</Text>
              <FlatList
                data={trending}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(t) => t.id}
                contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.hashtagChip} onPress={() => onQueryChange(`#${item.tag}`)}>
                    <Text style={styles.hashtagText}>#{item.tag}</Text>
                    <Text style={styles.hashtagCount}>{item.postCount.toLocaleString()}</Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          )}

          {/* Suggested users */}
          {suggestions.length > 0 && (
            <View style={styles.suggestSection}>
              <Text style={styles.sectionTitle}>Suggested</Text>
              {suggestions.map((u) => (
                <TouchableOpacity key={u.id} style={styles.userRow}>
                  <Image source={{ uri: u.avatarUrl ?? 'https://via.placeholder.com/40' }} style={styles.userAvatar} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.username}>{u.username} {u.isVerified ? '✓' : ''}</Text>
                    <Text style={styles.displayName}>{u.displayName}</Text>
                  </View>
                  <TouchableOpacity style={styles.followBtn}>
                    <Text style={styles.followBtnText}>Follow</Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </>
      )}

      {query.length > 0 && (
        <FlashList
          data={results}
          keyExtractor={(item) => item.id}
          renderItem={renderResultItem}
          estimatedItemSize={120}
          numColumns={activeTab === 'users' ? 1 : 3}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 1 }}
          ListEmptyComponent={
            !loading ? (
              <View style={styles.noResults}>
                <Ionicons name="search-outline" size={40} color="#ccc" />
                <Text style={styles.noResultsText}>No results for "{query}"</Text>
                <Text style={styles.noResultsSub}>Try different words or check spelling</Text>
              </View>
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  searchBar: { flexDirection: 'row', alignItems: 'center', margin: 12, backgroundColor: '#f0f0f0', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, gap: 8 },
  searchIcon: {},
  searchInput: { flex: 1, fontSize: 15 },
  tabs: { flexDirection: 'row', borderBottomWidth: 0.5, borderColor: '#eee' },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderColor: '#000' },
  tabText: { fontSize: 13, color: '#aaa' },
  tabTextActive: { color: '#000', fontWeight: '700' },
  trendingSection: { marginTop: 8, marginBottom: 4 },
  sectionTitle: { fontSize: 14, fontWeight: '700', marginHorizontal: 16, marginBottom: 8 },
  hashtagChip: { backgroundColor: '#f0f0f0', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, alignItems: 'center' },
  hashtagText: { fontWeight: '700', fontSize: 13 },
  hashtagCount: { fontSize: 11, color: '#888' },
  suggestSection: { marginTop: 16, marginHorizontal: 16 },
  userRow: { flexDirection: 'row', alignItems: 'center', padding: 10, gap: 12 },
  userAvatar: { width: 40, height: 40, borderRadius: 20 },
  username: { fontWeight: '700', fontSize: 14 },
  displayName: { fontSize: 13, color: '#666' },
  followBtn: { borderWidth: 1, borderColor: '#3897f0', borderRadius: 6, paddingHorizontal: 14, paddingVertical: 5 },
  followBtnText: { color: '#3897f0', fontWeight: '600', fontSize: 13 },
  gridCell: { width: GRID_SIZE, height: GRID_SIZE, margin: 1, position: 'relative' },
  gridImage: { width: '100%', height: '100%' },
  reelBadge: { position: 'absolute', top: 6, right: 6, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 4, padding: 2 },
  captionOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.5)', padding: 4 },
  captionOverlayText: { color: '#fff', fontSize: 10 },
  noResults: { alignItems: 'center', marginTop: 60, gap: 8, padding: 24 },
  noResultsText: { fontSize: 16, fontWeight: '600', color: '#555', textAlign: 'center' },
  noResultsSub: { fontSize: 13, color: '#aaa', textAlign: 'center' },
});

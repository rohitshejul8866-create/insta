import React, { useCallback, useRef, useState, useEffect } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Text,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import ReelPlayer from '../../components/reels/ReelPlayer';
import TeleprompterOverlay from '../../components/reels/TeleprompterOverlay';
import api from '../../services/api';

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');

export default function ReelsScreen() {
  const [reels, setReels] = useState<any[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoScroll, setAutoScroll] = useState(false);
  const [cursor, setCursor] = useState<string | undefined>();
  const [showTeleprompter, setShowTeleprompter] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => { fetchReels(); }, []);

  const fetchReels = async () => {
    try {
      const params = cursor ? `?cursor=${cursor}&limit=10` : '?limit=10';
      const { data } = await api.get(`/reels/feed${params}`);
      setReels((prev) => [...prev, ...data]);
      if (data.length > 0) setCursor(data[data.length - 1].id);
    } catch (e) {
      console.error('Reels fetch error:', e);
    }
  };

  const handleVideoEnd = useCallback(() => {
    if (!autoScroll) return;
    const nextIndex = activeIndex + 1;
    if (nextIndex < reels.length) {
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
      setActiveIndex(nextIndex);
    }
  }, [autoScroll, activeIndex, reels.length]);

  const onViewableItemsChanged = useCallback(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setActiveIndex(viewableItems[0].index ?? 0);
    }
  }, []);

  const viewabilityConfig = { itemVisiblePercentThreshold: 60 };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <FlatList
        ref={flatListRef}
        data={reels}
        keyExtractor={(r) => r.id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={SCREEN_HEIGHT}
        decelerationRate="fast"
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        onEndReached={fetchReels}
        onEndReachedThreshold={0.4}
        renderItem={({ item, index }) => (
          <ReelPlayer
            reel={item}
            isActive={index === activeIndex}
            onVideoEnd={handleVideoEnd}
          />
        )}
        getItemLayout={(_, index) => ({
          length: SCREEN_HEIGHT,
          offset: SCREEN_HEIGHT * index,
          index,
        })}
      />

      {/* Auto-scroll toggle */}
      <TouchableOpacity
        style={[styles.autoScrollBtn, { top: insets.top + 16 }]}
        onPress={() => setAutoScroll((v) => !v)}
      >
        <Ionicons name={autoScroll ? 'infinite' : 'infinite-outline'} size={22} color="#fff" />
        <Text style={styles.autoScrollText}>{autoScroll ? 'Auto' : 'Manual'}</Text>
      </TouchableOpacity>

      {/* Teleprompter toggle (creator tool) */}
      <TouchableOpacity
        style={[styles.teleprompterBtn, { top: insets.top + 56 }]}
        onPress={() => setShowTeleprompter((v) => !v)}
      >
        <Ionicons name="text" size={22} color="#fff" />
      </TouchableOpacity>

      {showTeleprompter && (
        <TeleprompterOverlay onClose={() => setShowTeleprompter(false)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  autoScrollBtn: {
    position: 'absolute', right: 16,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 6,
  },
  autoScrollText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  teleprompterBtn: {
    position: 'absolute', right: 16,
    backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 20,
    padding: 8,
  },
});

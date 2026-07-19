import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Image,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import VideoSlide from './VideoSlide';
import ImageSlide from './ImageSlide';
import CommentSheet from './CommentSheet';
import api from '../../services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SLIDE_WIDTH = SCREEN_WIDTH;

interface Slide {
  id: string;
  position: number;
  mediaType: 'IMAGE' | 'VIDEO';
  mediaUrl: string;
  thumbnailUrl?: string;
  caption?: string;
}

interface Post {
  id: string;
  caption?: string;
  slides: Slide[];
  author: { id: string; username: string; avatarUrl?: string; isVerified: boolean };
  _count: { likes: number; comments: number };
  isLiked: boolean;
  isBookmarked: boolean;
}

export default function PostCard({ post }: { post: Post }) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isLiked, setIsLiked] = useState(post.isLiked);
  const [likeCount, setLikeCount] = useState(post._count.likes);
  const [showComments, setShowComments] = useState(false);
  const heartScale = useSharedValue(1);

  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));

  const handleLike = useCallback(async () => {
    heartScale.value = withSpring(1.4, {}, () => { heartScale.value = withSpring(1); });
    const wasLiked = isLiked;
    setIsLiked(!wasLiked);
    setLikeCount((c) => wasLiked ? c - 1 : c + 1);
    try {
      if (wasLiked) await api.delete(`/posts/${post.id}/like`);
      else await api.post(`/posts/${post.id}/like`);
    } catch {
      // Revert optimistic update
      setIsLiked(wasLiked);
      setLikeCount((c) => wasLiked ? c + 1 : c - 1);
    }
  }, [isLiked, post.id]);

  const activeSlide = post.slides[currentSlide];

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <Image
          source={{ uri: post.author.avatarUrl ?? 'https://via.placeholder.com/40' }}
          style={styles.avatar}
        />
        <View style={styles.headerText}>
          <Text style={styles.username}>
            {post.author.username}
            {post.author.isVerified && ' ✓'}
          </Text>
        </View>
        <TouchableOpacity>
          <Ionicons name="ellipsis-horizontal" size={20} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Carousel (up to 20 slides) */}
      <View style={styles.carousel}>
        <FlashList
          data={post.slides}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          estimatedItemSize={SLIDE_WIDTH}
          onMomentumScrollEnd={(e) => {
            const idx = Math.round(e.nativeEvent.contentOffset.x / SLIDE_WIDTH);
            setCurrentSlide(idx);
          }}
          renderItem={({ item: slide }) =>
            slide.mediaType === 'VIDEO' ? (
              <VideoSlide slide={slide} isActive={slide.position === currentSlide} />
            ) : (
              <ImageSlide slide={slide} />
            )
          }
          keyExtractor={(s) => s.id}
        />

        {/* Slide indicator dots */}
        {post.slides.length > 1 && (
          <View style={styles.dots}>
            {post.slides.map((_, i) => (
              <View
                key={i}
                style={[styles.dot, i === currentSlide && styles.dotActive]}
              />
            ))}
          </View>
        )}
      </View>

      {/* Per-slide caption */}
      {activeSlide?.caption && (
        <View style={styles.slideCaption}>
          <Text style={styles.slideCaptionText}>{activeSlide.caption}</Text>
        </View>
      )}

      {/* Actions */}
      <View style={styles.actions}>
        <View style={styles.leftActions}>
          <TouchableOpacity onPress={handleLike} style={styles.actionBtn}>
            <Animated.View style={heartStyle}>
              <Ionicons
                name={isLiked ? 'heart' : 'heart-outline'}
                size={26}
                color={isLiked ? '#e0245e' : '#000'}
              />
            </Animated.View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={() => setShowComments(true)}>
            <Ionicons name="chatbubble-outline" size={24} color="#000" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn}>
            <Ionicons name="paper-plane-outline" size={24} color="#000" />
          </TouchableOpacity>
        </View>
        <TouchableOpacity>
          <Ionicons name="bookmark-outline" size={24} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Like count */}
      <Text style={styles.likeCount}>{likeCount.toLocaleString()} likes</Text>

      {/* Post caption */}
      {post.caption && (
        <Text style={styles.caption}>
          <Text style={styles.username}>{post.author.username} </Text>
          {post.caption}
        </Text>
      )}

      {/* Slide count badge */}
      {post.slides.length > 1 && (
        <View style={styles.slideBadge}>
          <Text style={styles.slideBadgeText}>
            {currentSlide + 1}/{post.slides.length}
          </Text>
        </View>
      )}

      {/* Comments sheet */}
      <CommentSheet
        postId={post.id}
        commentCount={post._count.comments}
        visible={showComments}
        onClose={() => setShowComments(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 8, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  avatar: { width: 36, height: 36, borderRadius: 18, marginRight: 10 },
  headerText: { flex: 1 },
  username: { fontWeight: '700', fontSize: 13 },
  carousel: { width: SCREEN_WIDTH, height: SCREEN_WIDTH },
  dots: { position: 'absolute', bottom: 8, alignSelf: 'center', flexDirection: 'row', gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.6)' },
  dotActive: { backgroundColor: '#3897f0' },
  slideCaption: { paddingHorizontal: 12, paddingTop: 4 },
  slideCaptionText: { fontSize: 12, color: '#666', fontStyle: 'italic' },
  actions: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 8 },
  leftActions: { flexDirection: 'row', gap: 14 },
  actionBtn: {},
  likeCount: { fontWeight: '700', fontSize: 13, paddingHorizontal: 12, marginBottom: 4 },
  caption: { fontSize: 13, paddingHorizontal: 12, marginBottom: 6 },
  slideBadge: {
    position: 'absolute', top: 52, right: 12,
    backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  slideBadgeText: { color: '#fff', fontSize: 11, fontWeight: '600' },
});

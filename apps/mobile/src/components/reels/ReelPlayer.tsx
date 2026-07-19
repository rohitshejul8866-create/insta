import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Image,
} from 'react-native';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import api from '../../services/api';

const { width: W, height: H } = Dimensions.get('window');

interface ReelPlayerProps {
  reel: any;
  isActive: boolean;
  onVideoEnd: () => void;
}

export default function ReelPlayer({ reel, isActive, onVideoEnd }: ReelPlayerProps) {
  const videoRef = useRef<Video>(null);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(reel._count?.likes ?? 0);
  const [isPlaying, setIsPlaying] = useState(isActive);
  const heartScale = useSharedValue(1);

  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));

  useEffect(() => {
    if (isActive) {
      videoRef.current?.playAsync();
      setIsPlaying(true);
    } else {
      videoRef.current?.pauseAsync();
      setIsPlaying(false);
    }
  }, [isActive]);

  const handlePlaybackStatusUpdate = useCallback((status: AVPlaybackStatus) => {
    if (status.isLoaded && status.didJustFinish) {
      onVideoEnd();
    }
  }, [onVideoEnd]);

  const handleLike = async () => {
    heartScale.value = withSpring(1.4, {}, () => { heartScale.value = withSpring(1); });
    const wasLiked = isLiked;
    setIsLiked(!wasLiked);
    setLikeCount((c) => wasLiked ? c - 1 : c + 1);
    try {
      if (wasLiked) await api.delete(`/reels/${reel.id}/like`);
      else await api.post(`/reels/${reel.id}/like`);
    } catch {
      setIsLiked(wasLiked);
      setLikeCount((c) => wasLiked ? c + 1 : c - 1);
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      videoRef.current?.pauseAsync();
    } else {
      videoRef.current?.playAsync();
    }
    setIsPlaying((v) => !v);
  };

  return (
    <View style={styles.container}>
      <Video
        ref={videoRef}
        source={{ uri: reel.hlsUrl ?? reel.rawVideoUrl }}
        style={StyleSheet.absoluteFill}
        resizeMode={ResizeMode.COVER}
        shouldPlay={isActive}
        isLooping={false}
        isMuted={false}
        onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
      />

      {/* Play/Pause overlay */}
      <TouchableOpacity style={StyleSheet.absoluteFill} onPress={togglePlay} activeOpacity={1}>
        {!isPlaying && (
          <View style={styles.pausedOverlay}>
            <Ionicons name="play" size={64} color="rgba(255,255,255,0.8)" />
          </View>
        )}
      </TouchableOpacity>

      {/* Gradient overlay */}
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.8)']}
        style={styles.gradient}
      />

      {/* Info & Actions */}
      <View style={styles.infoSection}>
        <View style={styles.authorRow}>
          <Image
            source={{ uri: reel.author.avatarUrl ?? 'https://via.placeholder.com/32' }}
            style={styles.authorAvatar}
          />
          <Text style={styles.authorName}>
            {reel.author.username}
            {reel.author.isVerified && ' ✓'}
          </Text>
          <TouchableOpacity style={styles.followBtn}>
            <Text style={styles.followBtnText}>Follow</Text>
          </TouchableOpacity>
        </View>

        {reel.caption && <Text style={styles.caption} numberOfLines={2}>{reel.caption}</Text>}

        {reel.isTrialReel && reel.status === 'TRIAL' && (
          <View style={styles.trialBadge}>
            <Ionicons name="flask" size={12} color="#fff" />
            <Text style={styles.trialText}>Trial Reel • Testing with non-followers</Text>
          </View>
        )}
      </View>

      {/* Right side actions */}
      <View style={styles.rightActions}>
        <TouchableOpacity style={styles.actionBtn} onPress={handleLike}>
          <Animated.View style={heartStyle}>
            <Ionicons name={isLiked ? 'heart' : 'heart-outline'} size={32} color={isLiked ? '#e0245e' : '#fff'} />
          </Animated.View>
          <Text style={styles.actionText}>{likeCount > 0 ? likeCount.toLocaleString() : ''}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn}>
          <Ionicons name="chatbubble-outline" size={28} color="#fff" />
          <Text style={styles.actionText}>{reel._count?.comments ?? ''}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn}>
          <Ionicons name="paper-plane-outline" size={28} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn}>
          <Ionicons name="ellipsis-horizontal" size={28} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: W, height: H, backgroundColor: '#000' },
  gradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: H * 0.4 },
  pausedOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  infoSection: { position: 'absolute', bottom: 100, left: 16, right: 80 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  authorAvatar: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: '#fff' },
  authorName: { flex: 1, color: '#fff', fontSize: 14, fontWeight: '700' },
  followBtn: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 4 },
  followBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  caption: { color: '#fff', fontSize: 14, lineHeight: 20 },
  trialBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 204, 0, 0.9)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  trialText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  rightActions: { position: 'absolute', right: 12, bottom: 120, gap: 20 },
  actionBtn: { alignItems: 'center', gap: 2 },
  actionText: { color: '#fff', fontSize: 11, fontWeight: '600' },
});

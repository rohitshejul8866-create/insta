import React, { useRef, useEffect } from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface VideoSlideProps {
  slide: {
    mediaUrl: string;
    thumbnailUrl?: string;
  };
  isActive: boolean;
}

export default function VideoSlide({ slide, isActive }: VideoSlideProps) {
  const videoRef = useRef<Video>(null);

  useEffect(() => {
    if (isActive) {
      videoRef.current?.playAsync();
    } else {
      videoRef.current?.pauseAsync();
    }
  }, [isActive]);

  return (
    <Video
      ref={videoRef}
      source={{ uri: slide.mediaUrl }}
      style={styles.video}
      resizeMode={ResizeMode.COVER}
      shouldPlay={isActive}
      isLooping
      isMuted={false}
      useNativeControls={false}
    />
  );
}

const styles = StyleSheet.create({
  video: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH,
  },
});

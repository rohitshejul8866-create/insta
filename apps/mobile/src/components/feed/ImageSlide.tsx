import React from 'react';
import { Dimensions } from 'react-native';
import FastImage from 'react-native-fast-image';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ImageSlideProps {
  slide: {
    mediaUrl: string;
    thumbnailUrl?: string;
  };
}

export default function ImageSlide({ slide }: ImageSlideProps) {
  return (
    <FastImage
      source={{ uri: slide.mediaUrl, priority: FastImage.priority.high }}
      style={{ width: SCREEN_WIDTH, height: SCREEN_WIDTH }}
      resizeMode={FastImage.resizeMode.cover}
    />
  );
}

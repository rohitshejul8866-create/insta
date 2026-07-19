import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface FeedHeaderProps {
  onAlgorithmPress: () => void;
}

export default function FeedHeader({ onAlgorithmPress }: FeedHeaderProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.logo}>Insta Clone</Text>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.btn} onPress={onAlgorithmPress}>
          <Ionicons name="options-outline" size={24} color="#000" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.btn}>
          <Ionicons name="heart-outline" size={24} color="#000" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
    backgroundColor: '#fff',
  },
  logo: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  actions: { flexDirection: 'row', gap: 12 },
  btn: { padding: 4 },
});

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  ScrollView,
  Modal,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';

const { width: W, height: H } = Dimensions.get('window');

interface TeleprompterOverlayProps {
  onClose: () => void;
  initialScript?: string;
}

export default function TeleprompterOverlay({ onClose, initialScript = '' }: TeleprompterOverlayProps) {
  const [script, setScript] = useState(initialScript);
  const [isScrolling, setIsScrolling] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(40); // px per second
  const [fontSize, setFontSize] = useState(22);
  const [editMode, setEditMode] = useState(true);
  const scrollY = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef<ScrollView>(null);
  const animRef = useRef<Animated.CompositeAnimation | null>(null);
  const contentHeightRef = useRef(0);

  const startScrolling = () => {
    setIsScrolling(true);
    setEditMode(false);

    // Calculate scroll duration based on content height and speed
    const duration = (contentHeightRef.current / scrollSpeed) * 1000;

    animRef.current = Animated.timing(scrollY, {
      toValue: contentHeightRef.current,
      duration,
      useNativeDriver: true,
    });

    // Use ScrollView scrollTo for native scroll
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    const scrollInterval = setInterval(() => {
      scrollRef.current?.scrollTo({
        y: contentHeightRef.current,
        animated: true,
      });
      clearInterval(scrollInterval);
    }, 100);
  };

  const stopScrolling = () => {
    setIsScrolling(false);
    animRef.current?.stop();
  };

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <View style={styles.container}>
        {/* Controls */}
        <View style={styles.controls}>
          {editMode ? (
            <TextInput
              style={[styles.scriptInput, { fontSize }]}
              value={script}
              onChangeText={setScript}
              multiline
              placeholder="Type your script here..."
              placeholderTextColor="rgba(255,255,255,0.4)"
            />
          ) : (
            <ScrollView
              ref={scrollRef}
              style={styles.scriptScroll}
              scrollEnabled={!isScrolling}
              onContentSizeChange={(_, h) => { contentHeightRef.current = h; }}
              showsVerticalScrollIndicator={false}
            >
              <Text style={[styles.scriptText, { fontSize }]}>{script}</Text>
            </ScrollView>
          )}
        </View>

        {/* Toolbar */}
        <View style={styles.toolbar}>
          <View style={styles.toolRow}>
            <Text style={styles.toolLabel}>Speed</Text>
            <Slider
              style={{ flex: 1 }}
              minimumValue={10}
              maximumValue={100}
              value={scrollSpeed}
              onValueChange={setScrollSpeed}
              minimumTrackTintColor="#fff"
              maximumTrackTintColor="rgba(255,255,255,0.3)"
              thumbTintColor="#fff"
            />
          </View>

          <View style={styles.toolRow}>
            <Text style={styles.toolLabel}>Font</Text>
            <Slider
              style={{ flex: 1 }}
              minimumValue={14}
              maximumValue={36}
              value={fontSize}
              onValueChange={(v) => setFontSize(Math.round(v))}
              minimumTrackTintColor="#fff"
              maximumTrackTintColor="rgba(255,255,255,0.3)"
              thumbTintColor="#fff"
            />
          </View>

          <View style={styles.btnRow}>
            <TouchableOpacity
              style={styles.editToggle}
              onPress={() => { setEditMode((v) => !v); stopScrolling(); }}
            >
              <Ionicons name={editMode ? 'eye' : 'create'} size={18} color="#fff" />
              <Text style={styles.btnText}>{editMode ? 'Preview' : 'Edit'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.playBtn, isScrolling && styles.stopBtn]}
              onPress={isScrolling ? stopScrolling : startScrolling}
            >
              <Ionicons name={isScrolling ? 'pause' : 'play'} size={20} color="#000" />
              <Text style={styles.playBtnText}>{isScrolling ? 'Pause' : 'Start'}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: 'rgba(0,0,0,0.88)',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: H * 0.55,
    padding: 16,
  },
  controls: { maxHeight: H * 0.33 },
  scriptInput: { color: '#fff', lineHeight: 32, minHeight: 100 },
  scriptScroll: { maxHeight: H * 0.33 },
  scriptText: { color: '#fff', lineHeight: 36, textAlign: 'center', paddingHorizontal: 16 },
  toolbar: { marginTop: 12, gap: 8 },
  toolRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  toolLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 12, width: 40 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 8, justifyContent: 'flex-end' },
  editToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  btnText: { color: '#fff', fontSize: 13 },
  playBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  stopBtn: { backgroundColor: '#ffcc00' },
  playBtnText: { color: '#000', fontWeight: '700', fontSize: 13 },
  closeBtn: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 8, padding: 8 },
});

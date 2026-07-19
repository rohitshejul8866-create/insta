import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  TextInput,
  Alert,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { Camera, CameraType, FlashMode } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import api from '../../services/api';

const { width: W, height: H } = Dimensions.get('window');

type StoryMode = 'story' | 'instant';

export default function CameraScreen() {
  const [permission, requestPermission] = Camera.useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>(CameraType.back);
  const [flash, setFlash] = useState<FlashMode>(FlashMode.off);
  const [mode, setMode] = useState<StoryMode>('story');
  const [caption, setCaption] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [showAiInput, setShowAiInput] = useState(false);
  const [allowScreenshot, setAllowScreenshot] = useState(false);
  const [uploading, setUploading] = useState(false);
  const cameraRef = useRef<Camera>(null);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const takePicture = useCallback(async () => {
    if (!cameraRef.current) return;
    const photo = await cameraRef.current.takePictureAsync({ quality: 0.8, skipProcessing: false });
    await uploadStory(photo.uri);
  }, [mode, caption, aiPrompt, allowScreenshot]);

  const pickFromLibrary = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      quality: 0.9,
    });
    if (!result.canceled) {
      await uploadStory(result.assets[0].uri);
    }
  };

  const uploadStory = async (uri: string) => {
    setUploading(true);
    try {
      const formData = new FormData();
      const filename = uri.split('/').pop()!;
      const ext = filename.split('.').pop()!;
      const isVideo = ['mp4', 'mov', 'avi'].includes(ext.toLowerCase());

      formData.append('file', { uri, name: filename, type: isVideo ? `video/${ext}` : `image/${ext}` } as any);
      formData.append('storyType', mode === 'instant' ? 'INSTANT' : 'STANDARD');
      if (caption) formData.append('caption', caption);
      if (aiPrompt) formData.append('aiRestylePrompt', aiPrompt);
      if (mode === 'instant') formData.append('allowScreenshot', String(allowScreenshot));

      await api.post('/stories', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

      Alert.alert(
        'Posted!',
        mode === 'instant' ? 'Instant sent. It disappears after viewing.' : 'Story added!',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.message ?? 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  if (!permission?.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Ionicons name="camera-outline" size={64} color="#ccc" />
        <Text style={styles.permissionText}>Camera access required</Text>
        <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
          <Text style={styles.permissionBtnText}>Grant Access</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Camera
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        type={facing}
        flashMode={flash}
      />

      {/* Top controls */}
      <View style={[styles.topControls, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <Ionicons name="close" size={28} color="#fff" />
        </TouchableOpacity>

        <View style={styles.modeToggle}>
          {(['story', 'instant'] as StoryMode[]).map((m) => (
            <TouchableOpacity
              key={m}
              style={[styles.modeBtn, mode === m && styles.modeBtnActive]}
              onPress={() => setMode(m)}
            >
              <Text style={[styles.modeBtnText, mode === m && styles.modeBtnTextActive]}>
                {m === 'story' ? 'Story' : 'Instant'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.topRight}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => setFlash(f => f === FlashMode.off ? FlashMode.on : FlashMode.off)}
          >
            <Ionicons name={flash === FlashMode.on ? 'flash' : 'flash-off'} size={24} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => setShowAiInput((v) => !v)}>
            <Text style={styles.aiLabel}>✨</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* AI Restyle input */}
      {showAiInput && (
        <View style={styles.aiInput}>
          <TextInput
            style={styles.aiTextInput}
            placeholder="AI Restyle prompt (e.g. neon cyberpunk, watercolor)..."
            placeholderTextColor="rgba(255,255,255,0.5)"
            value={aiPrompt}
            onChangeText={setAiPrompt}
            returnKeyType="done"
          />
        </View>
      )}

      {/* Caption input */}
      <TextInput
        style={styles.captionInput}
        placeholder="Add a caption..."
        placeholderTextColor="rgba(255,255,255,0.7)"
        value={caption}
        onChangeText={setCaption}
        maxLength={300}
      />

      {/* Instant: screenshot option */}
      {mode === 'instant' && (
        <View style={styles.screenshotRow}>
          <Text style={styles.screenshotLabel}>Allow screenshots</Text>
          <Switch value={allowScreenshot} onValueChange={setAllowScreenshot} />
        </View>
      )}

      {/* Bottom controls */}
      <View style={[styles.bottomControls, { paddingBottom: insets.bottom + 16 }]}>
        <TouchableOpacity style={styles.libraryBtn} onPress={pickFromLibrary}>
          <Ionicons name="images-outline" size={28} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.shutterBtn} onPress={takePicture} disabled={uploading}>
          {uploading ? (
            <ActivityIndicator color="#000" size="large" />
          ) : (
            <View style={styles.shutterInner} />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.flipBtn}
          onPress={() => setFacing(f => f === CameraType.back ? CameraType.front : CameraType.back)}
        >
          <Ionicons name="camera-reverse-outline" size={28} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  permissionContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, backgroundColor: '#fff' },
  permissionText: { fontSize: 16, color: '#555' },
  permissionBtn: { backgroundColor: '#000', borderRadius: 10, paddingHorizontal: 24, paddingVertical: 12 },
  permissionBtnText: { color: '#fff', fontWeight: '700' },
  topControls: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16 },
  iconBtn: { padding: 8, backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 20 },
  modeToggle: { flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 20, overflow: 'hidden' },
  modeBtn: { paddingHorizontal: 16, paddingVertical: 8 },
  modeBtnActive: { backgroundColor: '#fff' },
  modeBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  modeBtnTextActive: { color: '#000' },
  topRight: { flexDirection: 'row', gap: 8 },
  aiLabel: { fontSize: 22 },
  aiInput: { position: 'absolute', top: H * 0.12, left: 16, right: 16, backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: 10, padding: 8 },
  aiTextInput: { color: '#fff', fontSize: 14 },
  captionInput: { position: 'absolute', bottom: 140, left: 16, right: 16, color: '#fff', fontSize: 16, fontWeight: '600', textAlign: 'center' },
  screenshotRow: { position: 'absolute', bottom: 180, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 10, padding: 12 },
  screenshotLabel: { color: '#fff', fontSize: 14 },
  bottomControls: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 40 },
  libraryBtn: { padding: 12 },
  shutterBtn: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: 'rgba(255,255,255,0.5)' },
  shutterInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff' },
  flipBtn: { padding: 12 },
});

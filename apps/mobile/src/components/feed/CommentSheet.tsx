import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Modal,
  Image,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';

interface CommentSheetProps {
  postId: string;
  commentCount: number;
  visible: boolean;
  onClose: () => void;
}

export default function CommentSheet({ postId, commentCount, visible, onClose }: CommentSheetProps) {
  const [comments, setComments] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible) fetchComments();
  }, [visible]);

  const fetchComments = async () => {
    try {
      const { data } = await api.get(`/comments?postId=${postId}`);
      setComments(data);
    } catch (e) {
      console.error('Comments fetch error:', e);
    }
  };

  // Photo comment: pick image from camera roll
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri);
    }
  };

  const submitComment = async () => {
    if (!text.trim() && !selectedImage) return;
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('postId', postId);
      if (text.trim()) formData.append('text', text.trim());

      // Photo comment
      if (selectedImage) {
        const filename = selectedImage.split('/').pop()!;
        const ext = filename.split('.').pop()!;
        formData.append('image', {
          uri: selectedImage,
          name: filename,
          type: `image/${ext}`,
        } as any);
      }

      const { data } = await api.post('/comments', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setComments((prev) => [data, ...prev]);
      setText('');
      setSelectedImage(null);
    } catch (e) {
      Alert.alert('Error', 'Could not post comment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.container}>
          {/* Handle bar */}
          <View style={styles.handle} />
          <Text style={styles.title}>Comments</Text>

          <FlatList
            data={comments}
            keyExtractor={(c) => c.id}
            renderItem={({ item }) => (
              <View style={styles.comment}>
                <Image
                  source={{ uri: item.author.avatarUrl ?? 'https://via.placeholder.com/32' }}
                  style={styles.avatar}
                />
                <View style={{ flex: 1 }}>
                  <Text>
                    <Text style={styles.commentAuthor}>{item.author.username} </Text>
                    {item.text && <Text>{item.text}</Text>}
                  </Text>
                  {/* Photo comment rendering */}
                  {item.imageUrl && (
                    <Image source={{ uri: item.imageUrl }} style={styles.photoComment} resizeMode="cover" />
                  )}
                </View>
              </View>
            )}
            showsVerticalScrollIndicator={false}
            style={{ flex: 1 }}
          />

          {/* Selected image preview */}
          {selectedImage && (
            <View style={styles.imagePreview}>
              <Image source={{ uri: selectedImage }} style={styles.previewImg} />
              <TouchableOpacity onPress={() => setSelectedImage(null)} style={styles.removeImg}>
                <Ionicons name="close-circle" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          )}

          {/* Input row */}
          <View style={styles.inputRow}>
            <TouchableOpacity onPress={pickImage} style={styles.cameraBtn}>
              <Ionicons name="image-outline" size={22} color="#666" />
            </TouchableOpacity>
            <TextInput
              style={styles.input}
              placeholder="Add a comment..."
              value={text}
              onChangeText={setText}
              multiline
              maxLength={1000}
            />
            <TouchableOpacity onPress={submitComment} disabled={loading || (!text.trim() && !selectedImage)}>
              <Text style={[styles.post, loading && { opacity: 0.5 }]}>Post</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingTop: 8 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#ddd', alignSelf: 'center', marginBottom: 12 },
  title: { fontSize: 15, fontWeight: '700', textAlign: 'center', marginBottom: 12, borderBottomWidth: 0.5, borderColor: '#eee', paddingBottom: 12 },
  comment: { flexDirection: 'row', padding: 12, gap: 10 },
  avatar: { width: 32, height: 32, borderRadius: 16 },
  commentAuthor: { fontWeight: '700', fontSize: 13 },
  photoComment: { width: 120, height: 120, borderRadius: 8, marginTop: 6 },
  imagePreview: { marginHorizontal: 12, marginBottom: 8, position: 'relative', alignSelf: 'flex-start' },
  previewImg: { width: 60, height: 60, borderRadius: 8 },
  removeImg: { position: 'absolute', top: -6, right: -6 },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    padding: 12, borderTopWidth: 0.5, borderColor: '#eee',
  },
  cameraBtn: { padding: 4 },
  input: { flex: 1, fontSize: 14, maxHeight: 80 },
  post: { color: '#3897f0', fontWeight: '700', fontSize: 14 },
});

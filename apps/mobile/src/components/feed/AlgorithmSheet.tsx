import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Modal, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';

const TOPIC_OPTIONS = [
  'Fashion', 'Travel', 'Food', 'Fitness', 'Technology', 'Art',
  'Music', 'Comedy', 'Sports', 'Gaming', 'Beauty', 'Nature',
  'Business', 'Education', 'Science', 'Pets',
];

interface AlgorithmSheetProps {
  visible: boolean;
  onClose: () => void;
}

export default function AlgorithmSheet({ visible, onClose }: AlgorithmSheetProps) {
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [blockedKeywords, setBlockedKeywords] = useState<string[]>([]);
  const [keywordInput, setKeywordInput] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) loadPreferences();
  }, [visible]);

  const loadPreferences = async () => {
    try {
      const { data } = await api.get('/feed/algorithm');
      setSelectedTopics(data.preferredTopics ?? []);
      setBlockedKeywords(data.blockedKeywords ?? []);
    } catch {}
  };

  const toggleTopic = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic],
    );
  };

  const addBlockedKeyword = () => {
    const kw = keywordInput.trim().toLowerCase();
    if (!kw || blockedKeywords.includes(kw)) return;
    setBlockedKeywords((prev) => [...prev, kw]);
    setKeywordInput('');
  };

  const removeKeyword = (kw: string) => {
    setBlockedKeywords((prev) => prev.filter((k) => k !== kw));
  };

  const save = async () => {
    setSaving(true);
    try {
      await api.patch('/feed/algorithm', {
        preferredTopics: selectedTopics,
        blockedKeywords,
      });
      Alert.alert('Saved', 'Your feed preferences have been updated.');
      onClose();
    } catch {
      Alert.alert('Error', 'Could not save preferences.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Your Algorithm</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color="#000" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
          {/* Preferred Topics */}
          <Text style={styles.sectionTitle}>Preferred Topics</Text>
          <Text style={styles.sectionSub}>Select topics you want to see more of</Text>
          <View style={styles.topicsGrid}>
            {TOPIC_OPTIONS.map((topic) => (
              <TouchableOpacity
                key={topic}
                style={[styles.topicChip, selectedTopics.includes(topic) && styles.topicChipActive]}
                onPress={() => toggleTopic(topic)}
              >
                <Text style={[styles.topicText, selectedTopics.includes(topic) && styles.topicTextActive]}>
                  {topic}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Blocked Keywords */}
          <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Block Keywords</Text>
          <Text style={styles.sectionSub}>Posts containing these words won't appear in your feed</Text>

          <View style={styles.keywordInput}>
            <TextInput
              style={styles.input}
              placeholder="Add keyword (e.g. politics, crypto)"
              value={keywordInput}
              onChangeText={setKeywordInput}
              onSubmitEditing={addBlockedKeyword}
              returnKeyType="done"
            />
            <TouchableOpacity style={styles.addBtn} onPress={addBlockedKeyword}>
              <Ionicons name="add" size={20} color="#fff" />
            </TouchableOpacity>
          </View>

          <View style={styles.keywordList}>
            {blockedKeywords.map((kw) => (
              <View key={kw} style={styles.keyword}>
                <Text style={styles.keywordText}>{kw}</Text>
                <TouchableOpacity onPress={() => removeKeyword(kw)}>
                  <Ionicons name="close" size={14} color="#666" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </ScrollView>

        <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.7 }]} onPress={save} disabled={saving}>
          <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save Preferences'}</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 0.5, borderColor: '#eee' },
  title: { fontSize: 17, fontWeight: '700' },
  body: { flex: 1, padding: 16 },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginBottom: 4 },
  sectionSub: { fontSize: 13, color: '#666', marginBottom: 12 },
  topicsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  topicChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#ddd' },
  topicChipActive: { backgroundColor: '#000', borderColor: '#000' },
  topicText: { fontSize: 13, color: '#333' },
  topicTextActive: { color: '#fff' },
  keywordInput: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  input: { flex: 1, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, fontSize: 14 },
  addBtn: { backgroundColor: '#000', borderRadius: 8, width: 40, justifyContent: 'center', alignItems: 'center' },
  keywordList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  keyword: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#f0f0f0', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  keywordText: { fontSize: 13 },
  saveBtn: { margin: 16, backgroundColor: '#000', borderRadius: 10, padding: 16, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});

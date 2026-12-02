import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
  Modal,
} from 'react-native';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system/legacy';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { colors, spacing, radius } from '../constants/theme';
import { RootStackParamList } from '../App';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Results'>;
  route: RouteProp<RootStackParamList, 'Results'>;
};

const { width } = Dimensions.get('window');
const COMPARE_SIZE = (width - spacing.lg * 2 - spacing.sm) / 2;

export default function ResultsScreen({ navigation, route }: Props) {
  const { imageUri, styleLabel, styleEmoji, output } = route.params;
  const [fullscreen, setFullscreen] = useState(false);
  const [saving, setSaving] = useState(false);

  async function saveImage() {
    setSaving(true);
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Allow photo library access to save images.');
        return;
      }
      const filename = `haircut-ai-${Date.now()}.jpg`;
      const localUri = FileSystem.cacheDirectory + filename;
      await FileSystem.downloadAsync(output, localUri);
      await MediaLibrary.saveToLibraryAsync(localUri);
      Alert.alert('Saved!', 'Image saved to your photo library.');
    } catch {
      Alert.alert('Error', 'Could not save image. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Style badge */}
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{styleEmoji} {styleLabel}</Text>
        </View>

        {/* Before / After comparison */}
        <View style={styles.compareRow}>
          <View style={styles.compareCard}>
            <Image source={{ uri: imageUri }} style={styles.compareImage} resizeMode="cover" />
            <View style={styles.compareLabel}>
              <Text style={styles.compareLabelText}>Before</Text>
            </View>
          </View>

          <View style={styles.compareCard}>
            <TouchableOpacity onPress={() => setFullscreen(true)} activeOpacity={0.9}>
              <Image source={{ uri: output }} style={styles.compareImage} resizeMode="cover" />
              <View style={styles.compareLabel}>
                <Text style={styles.compareLabelText}>After ↗</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Save button */}
        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.saveBtnLoading]}
          onPress={saveImage}
          disabled={saving}
        >
          <LinearGradient
            colors={[colors.accent, '#5B21B6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.saveGradient}
          >
            <Text style={styles.saveText}>{saving ? 'Saving...' : '⬇ Save to Camera Roll'}</Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.tryAgainBtn}
            onPress={() => navigation.navigate('Preview', { imageUri })}
          >
            <Text style={styles.tryAgainText}>🎨 Try Another Style</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.newPhotoBtn}
            onPress={() => navigation.navigate('Upload')}
          >
            <Text style={styles.newPhotoText}>📸 Use a New Photo</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Fullscreen modal */}
      <Modal visible={fullscreen} transparent animationType="fade">
        <View style={styles.modal}>
          <TouchableOpacity style={styles.modalClose} onPress={() => setFullscreen(false)}>
            <Text style={styles.modalCloseText}>✕</Text>
          </TouchableOpacity>
          <Image source={{ uri: output }} style={styles.modalImage} resizeMode="contain" />
          <TouchableOpacity
            style={styles.modalSaveBtn}
            onPress={() => { setFullscreen(false); saveImage(); }}
          >
            <LinearGradient
              colors={[colors.accent, '#5B21B6']}
              style={styles.modalSaveGradient}
            >
              <Text style={styles.modalSaveText}>⬇ Save to Camera Roll</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  badge: {
    alignSelf: 'center',
    backgroundColor: colors.accentGlow,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.accent,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginBottom: spacing.lg,
  },
  badgeText: { color: colors.accentLight, fontSize: 15, fontWeight: '700' },
  compareRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  compareCard: {
    flex: 1,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgCard,
  },
  compareImage: {
    width: COMPARE_SIZE,
    height: COMPARE_SIZE * 1.2,
  },
  compareLabel: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  compareLabelText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  saveBtn: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  saveBtnLoading: { opacity: 0.5 },
  saveGradient: { paddingVertical: spacing.lg, alignItems: 'center' },
  saveText: { color: colors.white, fontSize: 17, fontWeight: '700' },
  actions: { gap: spacing.sm },
  tryAgainBtn: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  tryAgainText: { color: colors.text, fontWeight: '600', fontSize: 16 },
  newPhotoBtn: {
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  newPhotoText: { color: colors.textMuted, fontWeight: '600', fontSize: 15 },
  modal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalClose: {
    position: 'absolute',
    top: 60,
    right: spacing.lg,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bgCard,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  modalCloseText: { color: colors.text, fontSize: 18, fontWeight: '700' },
  modalImage: { width: '100%', height: '75%', borderRadius: radius.lg },
  modalSaveBtn: {
    marginTop: spacing.lg,
    borderRadius: radius.lg,
    overflow: 'hidden',
    width: '100%',
  },
  modalSaveGradient: { paddingVertical: spacing.md, alignItems: 'center' },
  modalSaveText: { color: colors.white, fontWeight: '700', fontSize: 16 },
});

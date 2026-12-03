import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Image, Alert, ScrollView, Dimensions,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, spacing, radius } from '../constants/theme';
import AnimatedBackground from '../components/AnimatedBackground';
import { RootStackParamList } from '../App';
import { playClick } from '../lib/sounds';
import { useBackSound } from '../lib/useBackSound';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Upload'>;
};

const { width } = Dimensions.get('window');
const PREVIEW_SIZE = width * 0.62;

export default function UploadScreen({ navigation }: Props) {
  const [imageUri, setImageUri] = useState<string | null>(null);
  useBackSound(navigation);

  async function requestPermission(type: 'camera' | 'gallery') {
    if (type === 'camera') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      return status === 'granted';
    }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    return status === 'granted';
  }

  async function takeSelfie() {
    playClick();
    if (!await requestPermission('camera')) {
      Alert.alert('Permission needed', 'Camera access is required to take a selfie.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'], allowsEditing: true,
      aspect: [1, 1], quality: 0.9,
      cameraType: ImagePicker.CameraType.front,
    });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  }

  async function pickFromGallery() {
    playClick();
    if (!await requestPermission('gallery')) {
      Alert.alert('Permission needed', 'Gallery access is required to select a photo.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsEditing: true,
      aspect: [1, 1], quality: 0.9,
    });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#06060F', '#0D0620', '#06060F']} style={StyleSheet.absoluteFillObject} />
      <AnimatedBackground />

      <View style={styles.content}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>STEP 1 OF 1</Text>
          </View>
          <Text style={styles.title}>Your Photo</Text>
          <Text style={styles.subtitle}>Use a clear front-facing photo for the best results</Text>
        </View>

        {/* Photo area */}
        {imageUri ? (
          <View style={styles.previewWrap}>
            {/* Glowing ring */}
            <LinearGradient
              colors={['#7C3AED', '#A78BFA', '#4C1D95', '#7C3AED']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={styles.previewRing}
            >
              <Image source={{ uri: imageUri }} style={styles.preview} />
            </LinearGradient>
            <View style={styles.previewMeta}>
              <View style={styles.previewBadge}>
                <Text style={styles.previewBadgeText}>✓  Photo ready</Text>
              </View>
              <TouchableOpacity onPress={() => { playClick(); setImageUri(null); }} style={styles.removeBtn}>
                <Text style={styles.removeText}>✕  Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity onPress={takeSelfie} activeOpacity={0.8}>
            <LinearGradient
              colors={['rgba(124,58,237,0.08)', 'rgba(124,58,237,0.03)']}
              style={styles.placeholder}
            >
              <View style={styles.placeholderInner}>
                <Text style={styles.placeholderIcon}>🤳</Text>
                <Text style={styles.placeholderTitle}>Tap to take a selfie</Text>
                <Text style={styles.placeholderSub}>or choose from gallery below</Text>
              </View>
              {/* Dashed border overlay */}
              <View style={styles.dashedBorder} />
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* Action buttons */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionBtn} onPress={takeSelfie} activeOpacity={0.85}>
            <LinearGradient
              colors={['#1E1030', '#150C28']}
              style={styles.actionGrad}
            >
              <View style={styles.actionIconWrap}>
                <Text style={styles.actionIcon}>📷</Text>
              </View>
              <View style={styles.actionText}>
                <Text style={styles.actionLabel}>Take Selfie</Text>
                <Text style={styles.actionDesc}>Front camera · 1:1 crop</Text>
              </View>
              <Text style={styles.actionChevron}>›</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={pickFromGallery} activeOpacity={0.85}>
            <LinearGradient
              colors={['#1E1030', '#150C28']}
              style={styles.actionGrad}
            >
              <View style={styles.actionIconWrap}>
                <Text style={styles.actionIcon}>🖼️</Text>
              </View>
              <View style={styles.actionText}>
                <Text style={styles.actionLabel}>Choose Photo</Text>
                <Text style={styles.actionDesc}>From your gallery</Text>
              </View>
              <Text style={styles.actionChevron}>›</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Tips */}
        <View style={styles.tipsCard}>
          <LinearGradient colors={['rgba(124,58,237,0.1)', 'rgba(124,58,237,0.03)']} style={styles.tipsGrad}>
            <Text style={styles.tipsTitle}>Tips for best results</Text>
            {[
              ['✓', 'Face clearly visible and centered'],
              ['✓', 'Good lighting, no harsh shadows'],
              ['✓', 'No accessories covering hair or face'],
              ['✓', 'Neutral background works best'],
            ].map(([icon, tip]) => (
              <View key={tip} style={styles.tipRow}>
                <Text style={styles.tipIcon}>{icon}</Text>
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </LinearGradient>
        </View>

        {/* CTA */}
        <TouchableOpacity
          style={[styles.cta, !imageUri && styles.ctaDisabled]}
          onPress={() => { if (imageUri) { playClick(); navigation.navigate('Gallery', { imageUri }); } }}
          disabled={!imageUri}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={imageUri ? ['#7C3AED', '#5B21B6'] : ['#1A1A2E', '#1A1A2E']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={styles.ctaGrad}
          >
            <Text style={[styles.ctaText, !imageUri && styles.ctaTextOff]}>
              Browse All Hairstyles  →
            </Text>
          </LinearGradient>
        </TouchableOpacity>

      </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content:   { flex: 1, zIndex: 2 },
  scroll: { padding: spacing.lg, paddingBottom: 60 },

  header: { paddingTop: 16, marginBottom: spacing.xl },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(124,58,237,0.15)',
    borderWidth: 1, borderColor: 'rgba(124,58,237,0.3)',
    borderRadius: radius.full,
    paddingHorizontal: 10, paddingVertical: 3,
    marginBottom: spacing.sm,
  },
  badgeText: { color: '#A78BFA', fontSize: 10, fontWeight: '700', letterSpacing: 1.2 },
  title: { fontSize: 32, fontWeight: '800', color: colors.text, letterSpacing: -0.5, marginBottom: 6 },
  subtitle: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },

  previewWrap: { alignItems: 'center', marginBottom: spacing.xl },
  previewRing: {
    width: PREVIEW_SIZE + 6,
    height: PREVIEW_SIZE + 6,
    borderRadius: (PREVIEW_SIZE + 6) / 2,
    padding: 3,
    marginBottom: spacing.md,
  },
  preview: {
    width: PREVIEW_SIZE,
    height: PREVIEW_SIZE,
    borderRadius: PREVIEW_SIZE / 2,
  },
  previewMeta: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  previewBadge: {
    backgroundColor: 'rgba(16,185,129,0.15)',
    borderWidth: 1, borderColor: 'rgba(16,185,129,0.3)',
    borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 4,
  },
  previewBadgeText: { color: '#10B981', fontSize: 12, fontWeight: '600' },
  removeBtn: {
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderWidth: 1, borderColor: 'rgba(239,68,68,0.25)',
    borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 4,
  },
  removeText: { color: '#EF4444', fontSize: 12, fontWeight: '600' },

  placeholder: {
    height: PREVIEW_SIZE,
    borderRadius: radius.xl,
    marginBottom: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  placeholderInner: { alignItems: 'center', gap: 8 },
  placeholderIcon: { fontSize: 52 },
  placeholderTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  placeholderSub: { color: colors.textMuted, fontSize: 13 },
  dashedBorder: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: radius.xl,
    borderWidth: 1.5, borderColor: 'rgba(124,58,237,0.4)',
    borderStyle: 'dashed',
  },

  actions: { gap: spacing.sm, marginBottom: spacing.xl },
  actionBtn: {
    borderRadius: radius.lg, overflow: 'hidden',
    borderWidth: 1, borderColor: 'rgba(124,58,237,0.2)',
  },
  actionGrad: {
    flexDirection: 'row', alignItems: 'center',
    padding: spacing.md, gap: spacing.md,
  },
  actionIconWrap: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: 'rgba(124,58,237,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  actionIcon: { fontSize: 22 },
  actionText: { flex: 1 },
  actionLabel: { color: colors.text, fontSize: 15, fontWeight: '700' },
  actionDesc: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  actionChevron: { color: colors.textMuted, fontSize: 22, fontWeight: '300' },

  tipsCard: { borderRadius: radius.lg, overflow: 'hidden', marginBottom: spacing.xl },
  tipsGrad: { padding: spacing.md, gap: 8, borderWidth: 1, borderColor: 'rgba(124,58,237,0.15)', borderRadius: radius.lg },
  tipsTitle: {
    color: '#A78BFA', fontSize: 11, fontWeight: '700',
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4,
  },
  tipRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  tipIcon: { color: '#10B981', fontSize: 13, fontWeight: '700', marginTop: 1 },
  tipText: { color: colors.textMuted, fontSize: 13, lineHeight: 20, flex: 1 },

  cta: { borderRadius: radius.lg, overflow: 'hidden' },
  ctaDisabled: { opacity: 0.4 },
  ctaGrad: { paddingVertical: 18, alignItems: 'center' },
  ctaText: { color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: 0.3 },
  ctaTextOff: { color: colors.textMuted },
});

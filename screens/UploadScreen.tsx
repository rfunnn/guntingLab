import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  Platform,
  ScrollView,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, spacing, radius } from '../constants/theme';
import { RootStackParamList } from '../App';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Upload'>;
};

export default function UploadScreen({ navigation }: Props) {
  const [imageUri, setImageUri] = useState<string | null>(null);

  async function requestPermission(type: 'camera' | 'gallery') {
    if (type === 'camera') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      return status === 'granted';
    }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    return status === 'granted';
  }

  async function takeSelfie() {
    const granted = await requestPermission('camera');
    if (!granted) {
      Alert.alert('Permission needed', 'Camera access is required to take a selfie.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
      cameraType: ImagePicker.CameraType.front,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  }

  async function pickFromGallery() {
    const granted = await requestPermission('gallery');
    if (!granted) {
      Alert.alert('Permission needed', 'Gallery access is required to select a photo.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  }

  function handleNext() {
    if (!imageUri) return;
    navigation.navigate('Gallery', { imageUri });
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Your Photo</Text>
        <Text style={styles.subtitle}>
          Use a clear, front-facing photo for the best results
        </Text>

        {imageUri ? (
          <View style={styles.previewContainer}>
            <Image source={{ uri: imageUri }} style={styles.preview} />
            <TouchableOpacity style={styles.retakeButton} onPress={() => setImageUri(null)}>
              <Text style={styles.retakeText}>✕ Remove</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderIcon}>🤳</Text>
            <Text style={styles.placeholderText}>No photo selected</Text>
          </View>
        )}

        <View style={styles.buttonGroup}>
          <TouchableOpacity style={styles.optionButton} onPress={takeSelfie}>
            <LinearGradient
              colors={[colors.bgCardAlt, colors.bgCard]}
              style={styles.optionGradient}
            >
              <Text style={styles.optionIcon}>📷</Text>
              <View>
                <Text style={styles.optionLabel}>Take Selfie</Text>
                <Text style={styles.optionDesc}>Use your front camera</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.optionButton} onPress={pickFromGallery}>
            <LinearGradient
              colors={[colors.bgCardAlt, colors.bgCard]}
              style={styles.optionGradient}
            >
              <Text style={styles.optionIcon}>🖼️</Text>
              <View>
                <Text style={styles.optionLabel}>Choose Photo</Text>
                <Text style={styles.optionDesc}>From your gallery</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <View style={styles.tips}>
          <Text style={styles.tipsTitle}>Tips for best results</Text>
          {[
            '✓  Face clearly visible, centered',
            '✓  Good lighting, no harsh shadows',
            '✓  No accessories covering hair/face',
            '✓  Neutral background works best',
          ].map((tip) => (
            <Text key={tip} style={styles.tipText}>{tip}</Text>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.nextButton, !imageUri && styles.nextButtonDisabled]}
          onPress={handleNext}
          disabled={!imageUri}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={imageUri ? [colors.accent, '#5B21B6'] : [colors.bgCard, colors.bgCard]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.nextGradient}
          >
            <Text style={[styles.nextText, !imageUri && styles.nextTextDisabled]}>
              Generate All Hairstyles →
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textMuted,
    marginBottom: spacing.xl,
  },
  previewContainer: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  preview: {
    width: 220,
    height: 220,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  retakeButton: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.bgCardAlt,
    borderRadius: radius.full,
  },
  retakeText: { color: colors.error, fontSize: 13, fontWeight: '600' },
  placeholder: {
    height: 220,
    backgroundColor: colors.bgCard,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  placeholderIcon: { fontSize: 48, marginBottom: spacing.sm },
  placeholderText: { color: colors.textMuted, fontSize: 15 },
  buttonGroup: { gap: spacing.sm, marginBottom: spacing.xl },
  optionButton: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  optionIcon: { fontSize: 28 },
  optionLabel: { color: colors.text, fontSize: 16, fontWeight: '600' },
  optionDesc: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  tips: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.xl,
    gap: spacing.xs,
  },
  tipsTitle: {
    color: colors.textSubtle,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  tipText: { color: colors.textMuted, fontSize: 13, lineHeight: 20 },
  nextButton: { borderRadius: radius.lg, overflow: 'hidden' },
  nextButtonDisabled: { opacity: 0.4 },
  nextGradient: { paddingVertical: spacing.lg, alignItems: 'center' },
  nextText: { color: colors.white, fontSize: 17, fontWeight: '700' },
  nextTextDisabled: { color: colors.textMuted },
});

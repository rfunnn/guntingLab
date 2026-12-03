import React, { ElementRef, useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Image, TouchableOpacity,
  ScrollView, Dimensions, ActivityIndicator, Alert, Platform,
} from 'react-native';
import * as MediaLibrary from 'expo-media-library';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { colors, spacing, radius } from '../constants/theme';
import { swap360Angle } from '../lib/faceSwapClient';
import AnimatedBackground from '../components/AnimatedBackground';
import { RootStackParamList } from '../App';
import { playClick } from '../lib/sounds';
import { useBackSound } from '../lib/useBackSound';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'View360'>;
  route: RouteProp<RootStackParamList, 'View360'>;
};

const { width, height } = Dimensions.get('window');
const PHOTO_H = height * 0.62;

const ANGLES = [
  { key: 'front', label: 'Front',  icon: '⬆' },
  { key: 'right', label: 'Right',  icon: '➡' },
  { key: 'back',  label: 'Back',   icon: '⬇' },
  { key: 'left',  label: 'Left',   icon: '⬅' },
] as const;

type AngleKey = typeof ANGLES[number]['key'];

export default function View360Screen({ navigation, route }: Props) {
  const { imageUri, styleId, styleLabel, styleEmoji, frontImageUri } = route.params;
  useBackSound(navigation);
  const scrollRef = useRef<ElementRef<typeof ScrollView>>(null);
  const cancelled = useRef(false);

  const [images, setImages] = useState<Record<AngleKey, string | null>>({
    front: frontImageUri,
    right: null,
    back:  null,
    left:  null,
  });
  const [loading, setLoading] = useState<Record<AngleKey, boolean>>({
    front: false, right: true, back: true, left: true,
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    generateAngles();
    return () => { cancelled.current = true; };
  }, []);

  async function generateAngles() {
    await Promise.all(
      (['right', 'back', 'left'] as const).map(async (angle) => {
        try {
          const uri = await swap360Angle(imageUri, styleId, angle);
          if (!cancelled.current) {
            setImages((prev) => ({ ...prev, [angle]: uri }));
          }
        } catch {
          // silently fail per angle — user still sees front view
        } finally {
          if (!cancelled.current) {
            setLoading((prev) => ({ ...prev, [angle]: false }));
          }
        }
      }),
    );
  }

  async function handleSave() {
    const currentAngle = ANGLES[currentIndex].key;
    const uri = images[currentAngle];
    if (!uri) return;

    playClick();

    // Web has no media library — trigger a browser download instead.
    if (Platform.OS === 'web') {
      try {
        const a = document.createElement('a');
        a.href = uri;
        a.download = `${styleLabel.replace(/\s+/g, '_')}_${ANGLES[currentIndex].label}.jpg`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch {
        Alert.alert('Error', 'Could not download image.');
      }
      return;
    }

    setSaving(true);
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Allow photo library access to save.');
        return;
      }
      await MediaLibrary.saveToLibraryAsync(uri);
      Alert.alert('Saved!', `${styleLabel} (${ANGLES[currentIndex].label} view) saved to your camera roll.`);
    } catch {
      Alert.alert('Error', 'Could not save image.');
    } finally {
      setSaving(false);
    }
  }

  function goToAngle(index: number) {
    playClick();
    scrollRef.current?.scrollTo({ x: index * width, animated: true });
    setCurrentIndex(index);
  }

  const currentAngle = ANGLES[currentIndex];
  const currentImageReady = !!images[currentAngle.key];

  return (
    <View style={styles.container}>
      <AnimatedBackground />
      <View style={styles.content}>
      {/* Carousel */}
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onMomentumScrollEnd={(e) => {
          const index = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentIndex(index);
        }}
      >
        {ANGLES.map(({ key, label }) => {
          const uri = images[key];
          const isLoading = loading[key];
          return (
            <View key={key} style={styles.slide}>
              {uri ? (
                <Image source={{ uri }} style={styles.photo} resizeMode="cover" />
              ) : (
                <View style={styles.loadingSlide}>
                  {isLoading ? (
                    <>
                      <ActivityIndicator color={colors.accent} size="large" />
                      <Text style={styles.loadingText}>Swapping {label} view…</Text>
                    </>
                  ) : (
                    <Text style={styles.failText}>Could not generate {label} view</Text>
                  )}
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>

      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>
        <View style={styles.titleWrap}>
          <Text style={styles.styleEmoji}>{styleEmoji}</Text>
          <Text style={styles.styleTitle}>{styleLabel}</Text>
        </View>
        <View style={styles.backBtn} />
      </View>

      {/* Angle indicator label */}
      <View style={styles.angleLabel}>
        <Text style={styles.angleLabelText}>
          {currentAngle.icon}  {currentAngle.label} View
        </Text>
      </View>

      {/* Dot indicators */}
      <View style={styles.dots}>
        {ANGLES.map((a, i) => (
          <TouchableOpacity key={a.key} onPress={() => goToAngle(i)}>
            <View style={[styles.dot, i === currentIndex && styles.dotActive]} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Swipe hint */}
      <Text style={styles.swipeHint}>Swipe to rotate 360°</Text>

      {/* Save button */}
      <TouchableOpacity
        style={[styles.saveBtn, (!currentImageReady || saving) && styles.saveBtnDisabled]}
        onPress={handleSave}
        disabled={!currentImageReady || saving}
        activeOpacity={0.85}
      >
        <LinearGradient
          colors={[colors.accent, '#5B21B6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.saveGradient}
        >
          <Text style={styles.saveText}>
            {saving ? 'Saving…' : '⬇  Save This View'}
          </Text>
        </LinearGradient>
      </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#06060F' },
  content:   { flex: 1, zIndex: 2 },

  slide: { width, height: PHOTO_H },
  photo: { width, height: PHOTO_H },
  loadingSlide: {
    width, height: PHOTO_H,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(14,8,32,0.6)', gap: spacing.sm,
  },
  loadingText: { color: colors.textSubtle, fontSize: 14 },
  failText: { color: colors.error, fontSize: 14 },

  topBar: {
    position: 'absolute', top: 52, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  backBtn: {
    width: 72, height: 36,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: radius.full, borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  backText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  titleWrap: {
    flex: 1, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  styleEmoji: { fontSize: 20 },
  styleTitle: { color: '#fff', fontSize: 16, fontWeight: '800' },

  angleLabel: {
    position: 'absolute', top: PHOTO_H - 52, alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderWidth: 1, borderColor: 'rgba(124,58,237,0.3)',
    paddingHorizontal: 16, paddingVertical: 6,
    borderRadius: radius.full,
  },
  angleLabelText: { color: '#fff', fontWeight: '700', fontSize: 13, letterSpacing: 0.5 },

  dots: {
    flexDirection: 'row', justifyContent: 'center',
    gap: 8, marginTop: spacing.md,
  },
  dot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  dotActive: {
    backgroundColor: colors.accent, width: 24, borderRadius: 4,
  },

  swipeHint: {
    color: colors.textMuted, fontSize: 12,
    textAlign: 'center', marginTop: spacing.xs,
    letterSpacing: 0.3,
  },

  saveBtn: {
    marginHorizontal: spacing.lg, marginTop: spacing.sm,
    borderRadius: radius.lg, overflow: 'hidden',
    borderWidth: 1, borderColor: 'rgba(124,58,237,0.3)',
  },
  saveBtnDisabled: { opacity: 0.35 },
  saveGradient: { paddingVertical: 16, alignItems: 'center' },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 0.3 },
});

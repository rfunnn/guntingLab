import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Image, TouchableOpacity,
  ScrollView, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { colors, spacing, radius } from '../constants/theme';
import { HAIRSTYLES, HAIR_COLORS } from '../constants/hairstyles';
import { RootStackParamList } from '../App';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Preview'>;
  route: RouteProp<RootStackParamList, 'Preview'>;
};

const SCREEN_W = Dimensions.get('window').width;
const PHOTO_SIZE = SCREEN_W * 0.55;
const CARD_W = (SCREEN_W - spacing.lg * 2 - spacing.sm * 3) / 4;

export default function PreviewScreen({ navigation, route }: Props) {
  const { imageUri } = route.params;
  const [selectedStyle, setSelectedStyle] = useState(HAIRSTYLES[0]);
  const [selectedColor, setSelectedColor] = useState(HAIR_COLORS[0]);

  function handleGenerate() {
    navigation.navigate('Generating', {
      imageUri,
      styleId: selectedStyle.id,
      styleLabel: selectedStyle.label,
      styleEmoji: selectedStyle.emoji,
      colorLabel: selectedColor.label,
    });
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
    >
      {/* Photo */}
      <View style={styles.photoWrap}>
        <Image source={{ uri: imageUri }} style={styles.photo} resizeMode="cover" />
      </View>

      {/* Selected style summary */}
      <View style={styles.selectionBadge}>
        <Text style={styles.selectionText}>
          {selectedStyle.emoji} {selectedStyle.label} · {selectedColor.label} hair
        </Text>
      </View>

      {/* Hair colour */}
      <Text style={styles.sectionLabel}>Hair Colour</Text>
      <View style={styles.colorRow}>
        {HAIR_COLORS.map((c) => (
          <TouchableOpacity
            key={c.id}
            style={[
              styles.colorDot,
              { backgroundColor: c.hex },
              selectedColor.id === c.id && styles.colorDotSelected,
            ]}
            onPress={() => setSelectedColor(c)}
          >
            {selectedColor.id === c.id && <View style={styles.colorDotCheck} />}
          </TouchableOpacity>
        ))}
      </View>

      {/* Hairstyle grid */}
      <Text style={styles.sectionLabel}>Hairstyle</Text>
      <View style={styles.styleGrid}>
        {HAIRSTYLES.map((s) => (
          <TouchableOpacity
            key={s.id}
            style={[styles.styleCard, selectedStyle.id === s.id && styles.styleCardSelected]}
            onPress={() => setSelectedStyle(s)}
            activeOpacity={0.8}
          >
            <Text style={styles.styleEmoji}>{s.emoji}</Text>
            <Text style={styles.styleLabel} numberOfLines={1}>{s.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.descText}>{selectedStyle.description}</Text>

      {/* Generate button */}
      <TouchableOpacity style={styles.generateBtn} onPress={handleGenerate} activeOpacity={0.85}>
        <LinearGradient
          colors={[colors.accent, '#5B21B6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.generateGradient}
        >
          <Text style={styles.generateText}>✨  Generate My Look</Text>
        </LinearGradient>
      </TouchableOpacity>

      <TouchableOpacity style={styles.retakeBtn} onPress={() => navigation.goBack()}>
        <Text style={styles.retakeText}>📷  Retake Photo</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl, alignItems: 'center', gap: spacing.md },

  photoWrap: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.accent,
  },
  photo: { width: PHOTO_SIZE, height: PHOTO_SIZE },

  selectionBadge: {
    backgroundColor: colors.accentGlow,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.accent,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  selectionText: { color: colors.accentLight, fontWeight: '700', fontSize: 14 },

  sectionLabel: {
    alignSelf: 'flex-start',
    color: colors.textSubtle,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },

  colorRow: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'flex-start' },
  colorDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDotSelected: { borderColor: colors.accent },
  colorDotCheck: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },

  styleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    alignSelf: 'stretch',
  },
  styleCard: {
    width: CARD_W,
    aspectRatio: 1,
    backgroundColor: colors.bgCard,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  styleCardSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentGlow,
  },
  styleEmoji: { fontSize: 24 },
  styleLabel: { color: colors.text, fontSize: 10, fontWeight: '600', textAlign: 'center' },

  descText: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    fontStyle: 'italic',
  },

  generateBtn: { alignSelf: 'stretch', borderRadius: radius.lg, overflow: 'hidden' },
  generateGradient: { paddingVertical: spacing.md + 2, alignItems: 'center' },
  generateText: { color: colors.white, fontSize: 17, fontWeight: '800', letterSpacing: 0.3 },

  retakeBtn: { paddingVertical: spacing.sm },
  retakeText: { color: colors.textMuted, fontSize: 15 },
});

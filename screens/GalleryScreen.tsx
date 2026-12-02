import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Image, TouchableOpacity,
  FlatList, Dimensions, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { colors, spacing, radius } from '../constants/theme';
import { HAIRSTYLES } from '../constants/hairstyles';
import { generateSingleStyle } from '../lib/gemini';
import { RootStackParamList } from '../App';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Gallery'>;
  route: RouteProp<RootStackParamList, 'Gallery'>;
};

interface StyleResult {
  styleId: string;
  styleLabel: string;
  styleEmoji: string;
  imageUri: string | null;
  error: string | null;
  loading: boolean;
}

const { width } = Dimensions.get('window');
const CARD_SIZE = (width - spacing.lg * 2 - spacing.sm) / 2;

export default function GalleryScreen({ navigation, route }: Props) {
  const { imageUri } = route.params;
  const cancelled = useRef(false);

  const [results, setResults] = useState<StyleResult[]>(
    HAIRSTYLES.map((s) => ({
      styleId: s.id,
      styleLabel: s.label,
      styleEmoji: s.emoji,
      imageUri: null,
      error: null,
      loading: false,
    })),
  );
  const [doneCount, setDoneCount] = useState(0);

  useEffect(() => {
    generateAll();
    return () => { cancelled.current = true; };
  }, []);

  async function generateAll() {
    for (let i = 0; i < HAIRSTYLES.length; i++) {
      if (cancelled.current) break;
      const style = HAIRSTYLES[i];

      setResults((prev) =>
        prev.map((r) => (r.styleId === style.id ? { ...r, loading: true } : r)),
      );

      try {
        const uri = await generateSingleStyle(imageUri, style.id);
        if (cancelled.current) break;
        setResults((prev) =>
          prev.map((r) =>
            r.styleId === style.id ? { ...r, imageUri: uri, loading: false } : r,
          ),
        );
      } catch (err: any) {
        if (cancelled.current) break;
        setResults((prev) =>
          prev.map((r) =>
            r.styleId === style.id
              ? { ...r, error: err.message ?? 'Failed', loading: false }
              : r,
          ),
        );
      }

      setDoneCount(i + 1);
    }
  }

  function handleTap(item: StyleResult) {
    if (!item.imageUri) return;
    navigation.navigate('View360', {
      imageUri,
      styleId: item.styleId,
      styleLabel: item.styleLabel,
      styleEmoji: item.styleEmoji,
      frontImageUri: item.imageUri,
    });
  }

  const allDone = doneCount === HAIRSTYLES.length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Hairstyles</Text>
        <Text style={styles.subtitle}>
          {allDone ? 'Tap a style to view 360°' : `Generating ${doneCount} / ${HAIRSTYLES.length}…`}
        </Text>
        {!allDone && (
          <View style={styles.progressTrack}>
            <View style={[styles.progressBar, { width: `${(doneCount / HAIRSTYLES.length) * 100}%` }]} />
          </View>
        )}
      </View>

      <FlatList
        data={results}
        numColumns={2}
        keyExtractor={(item) => item.styleId}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.row}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => handleTap(item)}
            activeOpacity={item.imageUri ? 0.85 : 1}
            disabled={!item.imageUri}
          >
            {item.imageUri ? (
              <>
                <Image source={{ uri: item.imageUri }} style={styles.cardImage} resizeMode="cover" />
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.78)']}
                  style={styles.cardOverlay}
                >
                  <Text style={styles.cardEmoji}>{item.styleEmoji}</Text>
                  <Text style={styles.cardLabel}>{item.styleLabel}</Text>
                  <Text style={styles.cardHint}>Tap for 360°</Text>
                </LinearGradient>
              </>
            ) : (
              <View style={styles.cardPlaceholder}>
                <Text style={styles.placeholderEmoji}>{item.styleEmoji}</Text>
                <Text style={styles.placeholderLabel}>{item.styleLabel}</Text>
                {item.loading ? (
                  <ActivityIndicator color={colors.accent} style={styles.spinner} />
                ) : item.error ? (
                  <Text style={styles.errorText} numberOfLines={2}>Failed</Text>
                ) : (
                  <Text style={styles.queueText}>Queued</Text>
                )}
              </View>
            )}
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },

  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    gap: spacing.xs,
  },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 14, color: colors.textMuted },
  progressTrack: {
    height: 4,
    backgroundColor: colors.bgCard,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: spacing.xs,
  },
  progressBar: { height: '100%', backgroundColor: colors.accent, borderRadius: 2 },

  grid: { padding: spacing.lg, paddingBottom: spacing.xxl },
  row: { gap: spacing.sm, marginBottom: spacing.sm },

  card: {
    width: CARD_SIZE,
    height: CARD_SIZE * 1.3,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardImage: { ...StyleSheet.absoluteFillObject },
  cardOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.sm,
    gap: 1,
  },
  cardEmoji: { fontSize: 18 },
  cardLabel: { color: '#fff', fontWeight: '700', fontSize: 13 },
  cardHint: { color: 'rgba(255,255,255,0.65)', fontSize: 10 },

  cardPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
    gap: 4,
  },
  placeholderEmoji: { fontSize: 28 },
  placeholderLabel: { color: colors.textSubtle, fontSize: 12, textAlign: 'center' },
  spinner: { marginTop: 4 },
  errorText: { color: colors.error, fontSize: 11, textAlign: 'center' },
  queueText: { color: colors.textMuted, fontSize: 11 },
});

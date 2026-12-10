import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Image, TouchableOpacity,
  ScrollView, Dimensions, ActivityIndicator, Alert, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { colors, spacing, radius } from '../constants/theme';
import { HAIRSTYLES, HAIRSTYLE_CATEGORIES } from '../constants/hairstyles';
import { swapFace } from '../lib/faceSwapClient';
import { isLicenseError } from '../lib/license';
import AnimatedBackground from '../components/AnimatedBackground';
import { playClick } from '../lib/sounds';
import { useBackSound } from '../lib/useBackSound';
import {
  deriveSelfieKey,
  loadAllCached,
  getCached,
  saveToCache,
} from '../lib/hairstyleCache';
import { RootStackParamList } from '../App';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Gallery'>;
  route: RouteProp<RootStackParamList, 'Gallery'>;
};

type CardState = 'idle' | 'loading' | 'done' | 'error';

interface StyleResult {
  styleId: string;
  styleLabel: string;
  styleEmoji: string;
  styleCategory: string;
  imageUri: string | null;
  error: string | null;
  state: CardState;
}

const { width } = Dimensions.get('window');
const CARD_SIZE = (width - spacing.lg * 2 - spacing.sm) / 2;
const ALL_IDS = HAIRSTYLES.map((h) => h.id);

export default function GalleryScreen({ navigation, route }: Props) {
  const { imageUri } = route.params;
  useBackSound(navigation);

  const cancelled      = useRef(false);
  const selfieKey      = useRef<string | null>(null);
  const generatingIds  = useRef<Set<string>>(new Set());
  const doneIds        = useRef<Set<string>>(new Set());
  const firstError     = useRef(false);

  const [results, setResults] = useState<StyleResult[]>(
    HAIRSTYLES.map((s) => ({
      styleId: s.id,
      styleLabel: s.label,
      styleEmoji: s.emoji,
      styleCategory: s.category,
      imageUri: null,
      error: null,
      state: 'idle',
    })),
  );
  const [cacheReady, setCacheReady] = useState(false);

  useEffect(() => {
    initCache().catch(() => {}).then(() => {
      if (cancelled.current) return;
      setCacheReady(true);
      generateAll();
    });
    return () => { cancelled.current = true; };
  }, []);

  // ── Cache init ──────────────────────────────────────────────────────────────

  async function initCache() {
    const key = await deriveSelfieKey(imageUri);
    selfieKey.current = key;

    const hits = await loadAllCached(key, ALL_IDS);
    if (Object.keys(hits).length === 0) return;

    Object.keys(hits).forEach((id) => doneIds.current.add(id));

    setResults((prev) =>
      prev.map((r) =>
        hits[r.styleId]
          ? { ...r, imageUri: hits[r.styleId], state: 'done' }
          : r,
      ),
    );
  }

  // ── Sequential auto-generation ──────────────────────────────────────────────

  async function generateAll() {
    const queue = HAIRSTYLES.filter((s) => !doneIds.current.has(s.id)).map((s) => s.id);
    const CONCURRENCY = 6;

    const worker = async () => {
      while (true) {
        if (cancelled.current) break;
        const styleId = queue.shift();
        if (!styleId) break;
        if (doneIds.current.has(styleId)) continue;
        if (generatingIds.current.has(styleId)) {
          await waitForCard(styleId);
          continue;
        }
        await generateCard(styleId);
      }
    };

    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  }

  function waitForCard(styleId: string): Promise<void> {
    return new Promise((resolve) => {
      const iv = setInterval(() => {
        if (!generatingIds.current.has(styleId)) {
          clearInterval(iv);
          resolve();
        }
      }, 300);
    });
  }

  // ── Core generation (used by both auto-queue and manual tap) ────────────────

  async function generateCard(styleId: string) {
    if (cancelled.current) return;
    if (doneIds.current.has(styleId)) return;
    if (generatingIds.current.has(styleId)) return;

    // Double-check cache (the user may have this from a previous session)
    if (selfieKey.current) {
      const cached = await getCached(selfieKey.current, styleId);
      if (cached) {
        doneIds.current.add(styleId);
        setResults((prev) =>
          prev.map((r) =>
            r.styleId === styleId ? { ...r, imageUri: cached, state: 'done' } : r,
          ),
        );
        return;
      }
    }

    generatingIds.current.add(styleId);
    setResults((prev) =>
      prev.map((r) =>
        r.styleId === styleId ? { ...r, state: 'loading', error: null } : r,
      ),
    );

    try {
      const uri = await swapFace(imageUri, styleId);
      if (cancelled.current) return;

      // Persist to cache so we never regenerate this for the same selfie
      let finalUri = uri;
      if (selfieKey.current) {
        try {
          finalUri = await saveToCache(selfieKey.current, styleId, uri);
        } catch {
          // Cache write failed — still show the result this session
        }
      }

      doneIds.current.add(styleId);
      setResults((prev) =>
        prev.map((r) =>
          r.styleId === styleId ? { ...r, imageUri: finalUri, state: 'done' } : r,
        ),
      );
    } catch (err: any) {
      if (isLicenseError(err)) {
        // App.tsx already sent the user to the activation screen.
        cancelled.current = true;
        return;
      }
      if (!cancelled.current) {
        const msg: string = err.message ?? 'Failed';
        // Show first error as Alert so full Gemini error text is visible
        if (!firstError.current) {
          firstError.current = true;
          Alert.alert('Generation error', msg);
        }
        setResults((prev) =>
          prev.map((r) =>
            r.styleId === styleId
              ? { ...r, error: msg, state: 'error' }
              : r,
          ),
        );
      }
    } finally {
      generatingIds.current.delete(styleId);
    }
  }

  // ── Card tap ────────────────────────────────────────────────────────────────

  async function handleCardPress(item: StyleResult) {
    playClick();
    if (item.state === 'done' && item.imageUri) {
      navigation.navigate('View360', {
        imageUri,
        styleId: item.styleId,
        styleLabel: item.styleLabel,
        styleEmoji: item.styleEmoji,
        frontImageUri: item.imageUri,
      });
      return;
    }
    if (item.state === 'loading') return;
    // Tap on idle/error — jump-generate immediately (parallel to the queue)
    generateCard(item.styleId);
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  const sections = useMemo(() =>
    HAIRSTYLE_CATEGORIES.map((cat) => ({
      category: cat,
      items: results.filter((r) => r.styleCategory === cat),
    })).filter((s) => s.items.length > 0),
  [results]);

  function renderCard(item: StyleResult) {
    return (
      <TouchableOpacity
        key={item.styleId}
        style={styles.card}
        onPress={() => handleCardPress(item)}
        activeOpacity={item.state === 'loading' ? 1 : 0.85}
      >
        {item.state === 'done' && item.imageUri ? (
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
            {item.state === 'loading' ? (
              <ActivityIndicator color={colors.accent} style={styles.spinner} />
            ) : item.state === 'error' ? (
              <Text style={styles.errorText} numberOfLines={3}>
                {item.error ?? 'Failed'}{'\n'}tap to retry
              </Text>
            ) : (
              <Text style={styles.queueText}>Queued</Text>
            )}
          </View>
        )}
      </TouchableOpacity>
    );
  }

  const doneCount = results.filter((r) => r.state === 'done').length;
  const allDone   = doneCount === HAIRSTYLES.length;

  if (!cacheReady) {
    return (
      <View style={styles.loadingScreen}>
        <LinearGradient colors={['#06060F', '#0D0620', '#06060F']} style={StyleSheet.absoluteFillObject} />
        <AnimatedBackground />
        <View style={styles.content}>
          <ActivityIndicator color={colors.accent} size="large" />
          <Text style={styles.loadingText}>Loading your saved styles…</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#06060F', '#0D0620', '#06060F']} style={StyleSheet.absoluteFillObject} />
      <AnimatedBackground />

      <View style={styles.content}>
      <View style={styles.header}>
        <LinearGradient
          colors={['rgba(6,6,15,0.98)', 'rgba(13,6,32,0.95)', 'transparent']}
          style={styles.headerGrad}
        >
          <View style={styles.headerTop}>
            <Text style={styles.title}>Your Hairstyles</Text>
            <View style={styles.counterPill}>
              <Text style={styles.counterText}>{doneCount}/{HAIRSTYLES.length}</Text>
            </View>
          </View>
          <Text style={styles.subtitle}>
            {allDone
              ? '✓  All done — tap any style to view 360°'
              : `Generating…  tap any card to jump ahead`}
          </Text>
          {!allDone && (
            <View style={styles.progressTrack}>
              <LinearGradient
                colors={['#7C3AED', '#A78BFA']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={[styles.progressBar, { width: `${(doneCount / HAIRSTYLES.length) * 100}%` }]}
              />
            </View>
          )}
        </LinearGradient>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {sections.map((section) => {
          const rows: StyleResult[][] = [];
          for (let i = 0; i < section.items.length; i += 2) {
            rows.push(section.items.slice(i, i + 2));
          }
          return (
            <View key={section.category}>
              <Text style={styles.sectionHeader}>{section.category}</Text>
              {rows.map((row, idx) => (
                <View key={idx} style={styles.row}>
                  {row.map((item) => renderCard(item))}
                  {row.length === 1 && <View style={styles.cardEmpty} />}
                </View>
              ))}
            </View>
          );
        })}
        <View style={styles.bottomPad} />
      </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content:   { flex: 1, zIndex: 2 },

  loadingScreen: {
    flex: 1,
    alignItems: 'center', justifyContent: 'center',
  },
  loadingText: { color: colors.textMuted, fontSize: 14 },

  header: { zIndex: 10 },
  headerGrad: {
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingBottom: spacing.lg,
    gap: spacing.xs,
  },
  headerTop: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 4,
  },
  title: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  counterPill: {
    backgroundColor: 'rgba(124,58,237,0.2)',
    borderWidth: 1, borderColor: 'rgba(124,58,237,0.4)',
    borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 3,
  },
  counterText: { color: colors.accentLight, fontSize: 12, fontWeight: '700' },
  subtitle: { fontSize: 13, color: colors.textMuted },
  progressTrack: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: spacing.xs,
  },
  progressBar: { height: '100%', borderRadius: 2 },

  scroll: { paddingHorizontal: spacing.lg },

  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.accentLight,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    opacity: 0.8,
  },

  row: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },

  card: {
    width: CARD_SIZE,
    height: CARD_SIZE * 1.3,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: 'rgba(20,14,40,0.7)',
    borderWidth: 1,
    borderColor: 'rgba(124,58,237,0.2)',
  },
  cardEmpty: { width: CARD_SIZE },

  cardImage: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  cardOverlay: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    padding: spacing.sm, gap: 1,
  },
  cardEmoji: { fontSize: 18 },
  cardLabel: { color: '#fff', fontWeight: '700', fontSize: 13 },
  cardHint:  { color: 'rgba(255,255,255,0.6)', fontSize: 10 },

  cardPlaceholder: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    padding: spacing.sm, gap: 4,
  },
  placeholderEmoji: { fontSize: 26 },
  placeholderLabel: { color: colors.textSubtle, fontSize: 12, textAlign: 'center' },
  spinner:   { marginTop: 4 },
  errorText: { color: colors.error, fontSize: 10, textAlign: 'center' },
  queueText: { color: colors.textMuted, fontSize: 10 },

  bottomPad: { height: spacing.xxl },
});

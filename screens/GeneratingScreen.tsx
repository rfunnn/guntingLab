import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Animated, TouchableOpacity, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { colors, spacing, radius } from '../constants/theme';
import { RootStackParamList } from '../App';
import { generateHairstyle } from '../lib/gemini';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Generating'>;
  route: RouteProp<RootStackParamList, 'Generating'>;
};

export default function GeneratingScreen({ navigation, route }: Props) {
  const { imageUri, styleId, styleLabel, styleEmoji, colorLabel } = route.params;
  const [status, setStatus] = useState('Starting up...');
  const [elapsed, setElapsed] = useState(0);
  const pulseAnim = useRef(new Animated.Value(0.6)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const startTime = useRef(Date.now());
  const cancelled = useRef(false);

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.6, duration: 1000, useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime.current) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    runGeneration();
    return () => { cancelled.current = true; };
  }, []);

  async function runGeneration() {
    Animated.timing(progressAnim, { toValue: 0.05, duration: 300, useNativeDriver: false }).start();

    try {
      const output = await generateHairstyle(imageUri, styleId, colorLabel, (msg) => {
        if (!cancelled.current) {
          setStatus(msg);
          // Approximate progress from status messages
          if (msg.includes('Reading')) animateProgress(0.1);
          else if (msg.includes('Sending')) animateProgress(0.25);
          else if (msg.includes('Generating')) {
            const match = msg.match(/(\d+)s/);
            const secs = match ? parseInt(match[1]) : 0;
            animateProgress(0.3 + Math.min(secs / 60, 0.5));
          }
          else if (msg.includes('Finishing')) animateProgress(0.95);
        }
      });

      if (cancelled.current) return;

      animateProgress(1);
      setTimeout(() => {
        if (!cancelled.current) {
          navigation.replace('Results', {
            imageUri,
            styleLabel,
            styleEmoji,
            output,
          });
        }
      }, 500);
    } catch (err: any) {
      if (cancelled.current) return;
      Alert.alert(
        'Generation Failed',
        err.message ?? 'Something went wrong.',
        [{ text: 'Go Back', onPress: () => navigation.goBack() }],
      );
    }
  }

  function animateProgress(to: number) {
    Animated.timing(progressAnim, {
      toValue: to,
      duration: 400,
      useNativeDriver: false,
    }).start();
  }

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <LinearGradient colors={[colors.bg, '#0D0620', colors.bg]} style={styles.container}>
      <View style={styles.content}>
        <Animated.View style={[styles.orb, { opacity: pulseAnim, transform: [{ scale: pulseAnim }] }]}>
          <LinearGradient
            colors={[colors.accent, '#5B21B6', '#1D1040']}
            style={styles.orbInner}
          />
        </Animated.View>

        <Text style={styles.styleLabel}>{styleEmoji} {styleLabel} · {colorLabel}</Text>
        <Text style={styles.heading}>Generating your look</Text>
        <Text style={styles.step}>{status}</Text>

        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressBar, { width: progressWidth }]} />
        </View>

        <Text style={styles.timer}>{elapsed}s elapsed</Text>

        <Text style={styles.hint}>
          Powered by Google Gemini — edits only the hair, keeps your face intact.
        </Text>

        <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  orb: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
    marginBottom: spacing.md,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 30,
    elevation: 20,
  },
  orbInner: { flex: 1 },
  styleLabel: { color: colors.accentLight, fontSize: 15, fontWeight: '600' },
  heading: { fontSize: 26, fontWeight: '800', color: colors.text, textAlign: 'center' },
  step: { fontSize: 15, color: colors.textSubtle, textAlign: 'center' },
  progressTrack: {
    width: '100%',
    height: 6,
    backgroundColor: colors.bgCard,
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: spacing.sm,
  },
  progressBar: { height: '100%', backgroundColor: colors.accent, borderRadius: 3 },
  timer: { color: colors.textMuted, fontSize: 13 },
  hint: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: spacing.sm,
  },
  cancelBtn: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  cancelText: { color: colors.textMuted, fontSize: 15 },
});

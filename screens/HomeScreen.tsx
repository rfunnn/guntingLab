import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, spacing, radius } from '../constants/theme';
import { RootStackParamList } from '../App';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Home'>;
};

const { width, height } = Dimensions.get('window');

export default function HomeScreen({ navigation }: Props) {
  return (
    <LinearGradient
      colors={[colors.bg, '#0D0620', colors.bg]}
      style={styles.container}
    >
      {/* Background glow */}
      <View style={styles.glowCircle} />

      <View style={styles.content}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>✨ AI-Powered</Text>
        </View>

        <Text style={styles.title}>Try Any{'\n'}Hairstyle{'\n'}Instantly</Text>

        <Text style={styles.subtitle}>
          Take a selfie and see yourself with 12+ different haircuts — powered by AI
        </Text>

        <View style={styles.features}>
          {[
            { icon: '📸', text: 'Take a selfie or upload a photo' },
            { icon: '🎨', text: 'Choose from 12+ hairstyle options' },
            { icon: '⚡', text: 'AI generates your new look in seconds' },
          ].map((f) => (
            <View key={f.text} style={styles.featureRow}>
              <Text style={styles.featureIcon}>{f.icon}</Text>
              <Text style={styles.featureText}>{f.text}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={styles.ctaButton}
          onPress={() => navigation.navigate('Upload')}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={[colors.accent, '#5B21B6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.ctaGradient}
          >
            <Text style={styles.ctaText}>Get Started →</Text>
          </LinearGradient>
        </TouchableOpacity>

        <Text style={styles.disclaimer}>
          Requires a Replicate API key. Images are not stored.
        </Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  glowCircle: {
    position: 'absolute',
    width: width * 0.8,
    height: width * 0.8,
    borderRadius: width * 0.4,
    backgroundColor: colors.accentGlow,
    top: height * 0.1,
    alignSelf: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? 80 : 60,
    paddingBottom: spacing.xl,
    justifyContent: 'center',
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accentGlow,
    borderColor: colors.accent,
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginBottom: spacing.lg,
  },
  badgeText: {
    color: colors.accentLight,
    fontSize: 13,
    fontWeight: '600',
  },
  title: {
    fontSize: 52,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 58,
    marginBottom: spacing.lg,
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSubtle,
    lineHeight: 24,
    marginBottom: spacing.xl,
  },
  features: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  featureIcon: {
    fontSize: 18,
    width: 28,
  },
  featureText: {
    color: colors.textSubtle,
    fontSize: 15,
  },
  ctaButton: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: spacing.md,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  ctaGradient: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  ctaText: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  disclaimer: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
});

import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, View } from 'react-native';

const { width, height } = Dimensions.get('window');

interface Blob {
  size: number;
  color: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  duration: number;
}

const BLOBS: Blob[] = [
  { size: 380, color: 'rgba(124,58,237,0.18)', startX: -80,  startY: -60,  endX: 60,   endY: 100,  duration: 9000 },
  { size: 300, color: 'rgba(167,139,250,0.13)', startX: width - 200, startY: -40, endX: width - 320, endY: 160, duration: 11000 },
  { size: 340, color: 'rgba(79,70,229,0.15)',   startX: -40,  startY: height - 280, endX: 120, endY: height - 180, duration: 13000 },
  { size: 260, color: 'rgba(196,181,253,0.10)', startX: width - 160, startY: height - 220, endX: width - 60, endY: height - 360, duration: 10000 },
];

function FloatingBlob({ blob }: { blob: Blob }) {
  const x = useRef(new Animated.Value(blob.startX)).current;
  const y = useRef(new Animated.Value(blob.startY)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(x, { toValue: blob.endX,   duration: blob.duration, useNativeDriver: true }),
          Animated.timing(y, { toValue: blob.endY,   duration: blob.duration, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(x, { toValue: blob.startX, duration: blob.duration, useNativeDriver: true }),
          Animated.timing(y, { toValue: blob.startY, duration: blob.duration, useNativeDriver: true }),
        ]),
      ]),
    ).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.blob,
        {
          width: blob.size,
          height: blob.size,
          borderRadius: blob.size / 2,
          backgroundColor: blob.color,
          transform: [{ translateX: x }, { translateY: y }],
        },
      ]}
    />
  );
}

export default function AnimatedBackground() {
  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      {BLOBS.map((blob, i) => <FloatingBlob key={i} blob={blob} />)}
      {/* Subtle grid */}
      {Array.from({ length: 9 }).map((_, i) => (
        <View key={`h${i}`} style={[styles.gridH, { top: (height / 9) * i }]} />
      ))}
      {Array.from({ length: 6 }).map((_, i) => (
        <View key={`v${i}`} style={[styles.gridV, { left: (width / 6) * i }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  blob: { position: 'absolute' },
  gridH: {
    position: 'absolute', left: 0, right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(124,58,237,0.07)',
  },
  gridV: {
    position: 'absolute', top: 0, bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(124,58,237,0.07)',
  },
});

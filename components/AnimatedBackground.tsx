import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, View } from 'react-native';

const { width, height } = Dimensions.get('window');
const COUNT = 38;

interface Particle {
  x: number;
  y: number;
  r: number;
  purple: boolean;
  base: number;
  driftX: Animated.Value;
  driftY: Animated.Value;
  op: Animated.Value;
}

function mkParticles(): Particle[] {
  return Array.from({ length: COUNT }, () => {
    const base = 0.15 + Math.random() * 0.45;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 2.2,
      purple: Math.random() > 0.35,
      base,
      driftX: new Animated.Value(0),
      driftY: new Animated.Value(0),
      op: new Animated.Value(base),
    };
  });
}

export default function AnimatedBackground() {
  const pts = useRef<Particle[]>(mkParticles());

  useEffect(() => {
    const all: Animated.CompositeAnimation[] = [];

    pts.current.forEach(p => {
      const dur = () => 3500 + Math.random() * 5000;
      const dx = (Math.random() - 0.5) * 72;
      const dy = (Math.random() - 0.5) * 72;

      const mx = Animated.loop(Animated.sequence([
        Animated.timing(p.driftX, { toValue: dx, duration: dur(), useNativeDriver: true }),
        Animated.timing(p.driftX, { toValue: 0,  duration: dur(), useNativeDriver: true }),
      ]));
      const my = Animated.loop(Animated.sequence([
        Animated.timing(p.driftY, { toValue: dy, duration: dur(), useNativeDriver: true }),
        Animated.timing(p.driftY, { toValue: 0,  duration: dur(), useNativeDriver: true }),
      ]));
      const mo = Animated.loop(Animated.sequence([
        Animated.timing(p.op, { toValue: Math.min(0.85, p.base + 0.4), duration: dur(), useNativeDriver: true }),
        Animated.timing(p.op, { toValue: Math.max(0.04, p.base - 0.1), duration: dur(), useNativeDriver: true }),
      ]));

      mx.start(); my.start(); mo.start();
      all.push(mx, my, mo);
    });

    return () => all.forEach(a => a.stop());
  }, []);

  return (
    <View style={styles.root} pointerEvents="none">
      {pts.current.map((p, i) => (
        <Animated.View
          key={i}
          style={[
            styles.dot,
            {
              left: p.x,
              top: p.y,
              width: p.r * 2,
              height: p.r * 2,
              borderRadius: p.r,
              backgroundColor: p.purple ? '#A78BFA' : '#CBD5E1',
              opacity: p.op,
              transform: [
                { translateX: p.driftX },
                { translateY: p.driftY },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFillObject },
  dot: { position: 'absolute' },
});

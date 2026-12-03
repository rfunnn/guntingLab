import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

// ── Two ambient blobs (colour depth) ──────────────────────────────────────────
const BLOBS = [
  { size: 400, color: 'rgba(124,58,237,0.14)', sx: -80, sy: -60,  ex: 70,  ey: 120, dur: 9000 },
  { size: 320, color: 'rgba(79,70,229,0.11)',  sx: width - 160, sy: height - 220, ex: width - 50, ey: height - 360, dur: 12000 },
];

function FloatBlob({ sx, sy, ex, ey, size, color, dur }:
  { sx: number; sy: number; ex: number; ey: number; size: number; color: string; dur: number }) {
  const x = useRef(new Animated.Value(sx)).current;
  const y = useRef(new Animated.Value(sy)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(x, { toValue: ex, duration: dur, useNativeDriver: true }),
          Animated.timing(y, { toValue: ey, duration: dur, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(x, { toValue: sx, duration: dur, useNativeDriver: true }),
          Animated.timing(y, { toValue: sy, duration: dur, useNativeDriver: true }),
        ]),
      ]),
    ).start();
  }, []);
  return (
    <Animated.View style={[
      styles.blob,
      { width: size, height: size, borderRadius: size / 2, backgroundColor: color },
      { transform: [{ translateX: x }, { translateY: y }] },
    ]} />
  );
}

// ── Particle system (matches portfolio Particles.tsx) ──────────────────────────
const COUNT = 42;
const CONN  = 90; // px — max distance for a connection line

interface Dot {
  x: number; y: number;
  vx: number; vy: number;
  r: number;
  base: number;   // base opacity
  po: number;     // pulse offset
  ps: number;     // pulse speed
  purple: boolean;
}
interface DS { x: number; y: number; r: number; op: number; purple: boolean }
interface LS { x1: number; y1: number; x2: number; y2: number; a: number }

function seedDots(): Dot[] {
  return Array.from({ length: COUNT }, (_, i) => ({
    x:  Math.random() * width,
    y:  Math.random() * height,
    vx: (Math.random() - 0.5) * 0.55,
    vy: (Math.random() - 0.5) * 0.55,
    r:  Math.random() * 1.4 + 0.7,
    base: Math.random() * 0.28 + 0.06,
    po: Math.random() * Math.PI * 2,
    ps: 0.001 + Math.random() * 0.003,
    purple: i % 5 === 0,
  }));
}

export default function AnimatedBackground() {
  const dotsRef = useRef<Dot[]>(seedDots());
  const [view, setView] = useState<{ ds: DS[]; ls: LS[] }>({ ds: [], ls: [] });
  const rafRef  = useRef<ReturnType<typeof requestAnimationFrame>>();
  const lastRef = useRef(0);

  useEffect(() => {
    const STEP = 40; // ~25 fps

    const tick = (now: number) => {
      if (now - lastRef.current >= STEP) {
        lastRef.current = now;
        const arr = dotsRef.current;

        // Move dots, wrap edges
        for (const d of arr) {
          d.x += d.vx;
          d.y += d.vy;
          if (d.x < 0) d.x = width;
          if (d.x > width)  d.x = 0;
          if (d.y < 0) d.y = height;
          if (d.y > height) d.y = 0;
        }

        // Snapshot for render
        const ds: DS[] = arr.map(d => ({
          x: d.x, y: d.y, r: d.r,
          op: Math.max(0.04, d.base + Math.sin(now * d.ps + d.po) * 0.1),
          purple: d.purple,
        }));

        // Connection lines (capped at 55 to keep renders light)
        const ls: LS[] = [];
        for (let i = 0; i < arr.length; i++) {
          if (ls.length >= 55) break;
          for (let j = i + 1; j < arr.length; j++) {
            const dx = arr[i].x - arr[j].x;
            const dy = arr[i].y - arr[j].y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < CONN) {
              ls.push({
                x1: arr[i].x, y1: arr[i].y,
                x2: arr[j].x, y2: arr[j].y,
                a: (1 - dist / CONN) * 0.15,
              });
              if (ls.length >= 55) break;
            }
          }
        }

        setView({ ds, ls });
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, []);

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      {BLOBS.map((b, i) => <FloatBlob key={i} {...b} />)}

      <Svg width={width} height={height} style={StyleSheet.absoluteFillObject}>
        {view.ls.map((l, i) => (
          <Line
            key={`l${i}`}
            x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2}
            stroke={`rgba(124,58,237,${l.a})`}
            strokeWidth={0.6}
          />
        ))}
        {view.ds.map((d, i) => (
          <Circle
            key={`c${i}`}
            cx={d.x} cy={d.y} r={d.r}
            fill={d.purple
              ? `rgba(167,139,250,${d.op})`
              : `rgba(255,255,255,${d.op})`}
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  blob: { position: 'absolute' },
});

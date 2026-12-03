import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

// ─── Web: synthesize click/swoosh with the Web Audio API ──────────────────
// No asset loading needed and it works in every browser on a user gesture.
let _ctx: any = null;
function webCtx(): any {
  if (typeof window === 'undefined') return null;
  if (!_ctx) {
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (AC) _ctx = new AC();
  }
  if (_ctx && _ctx.state === 'suspended') _ctx.resume();
  return _ctx;
}

// Crisp digital "select" blip: two stacked tones stepping up in pitch + a short
// noise transient for the mechanical attack — a war-game UI confirm.
function webClick() {
  const c = webCtx(); if (!c) return;
  const t = c.currentTime;

  const tone = (freq: number, start: number, dur: number, type: string, peak: number) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t + start);
    g.gain.setValueAtTime(0.0001, t + start);
    g.gain.exponentialRampToValueAtTime(peak, t + start + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t + start); o.stop(t + start + dur + 0.02);
  };
  tone(1150, 0,     0.05, 'square',   0.12); // low tap
  tone(1720, 0.018, 0.07, 'triangle', 0.18); // high confirm

  // attack transient (very short noise burst)
  const nb = c.createBuffer(1, Math.floor(c.sampleRate * 0.004), c.sampleRate);
  const d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource(); src.buffer = nb;
  const ng = c.createGain();
  ng.gain.setValueAtTime(0.22, t);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
  src.connect(ng); ng.connect(c.destination);
  src.start(t); src.stop(t + 0.03);
}

// Deep low-tone whoosh for the Home → Upload transition.
function webSwoosh() {
  const c = webCtx(); if (!c) return;
  const t = c.currentTime;
  const dur = 0.5;
  const o = c.createOscillator();
  const bp = c.createBiquadFilter();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(420, t);
  o.frequency.exponentialRampToValueAtTime(80, t + dur);  // downward = low tone
  bp.type = 'lowpass';
  bp.frequency.setValueAtTime(1200, t);
  bp.frequency.exponentialRampToValueAtTime(220, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.3, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(bp); bp.connect(g); g.connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

// ─── Native: expo-audio players (works in Expo Go + dev builds) ────────────
// Falls back to haptics if the audio module can't initialize.
let _click: any = null;
let _swoosh: any = null;
let _engine: 'audio' | 'haptics' = 'haptics';

export async function loadSounds(): Promise<void> {
  if (Platform.OS === 'web') { webCtx(); return; }
  try {
    const Audio = require('expo-audio');
    if (Audio?.setAudioModeAsync) {
      try { await Audio.setAudioModeAsync({ playsInSilentMode: true }); } catch {}
    }
    if (Audio?.createAudioPlayer) {
      _click  = Audio.createAudioPlayer(require('../assets/sounds/click.wav'));
      _swoosh = Audio.createAudioPlayer(require('../assets/sounds/swoosh.wav'));
      _engine = 'audio';
    }
  } catch {
    _engine = 'haptics';
  }
}

function nativePlay(player: any, heavy: boolean) {
  if (_engine === 'audio' && player) {
    try {
      player.seekTo(0);
      player.play();
      return;
    } catch {}
  }
  Haptics.impactAsync(
    heavy ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light,
  ).catch(() => {});
}

export function playClick(): void {
  if (Platform.OS === 'web') { webClick(); return; }
  nativePlay(_click, false);
}

export function playSwoosh(): void {
  if (Platform.OS === 'web') { webSwoosh(); return; }
  nativePlay(_swoosh, true);
}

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

function webClick() {
  const c = webCtx(); if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(900, t);
  o.frequency.exponentialRampToValueAtTime(320, t + 0.07);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.22, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
  o.connect(g); g.connect(c.destination);
  o.start(t); o.stop(t + 0.14);
}

function webSwoosh() {
  const c = webCtx(); if (!c) return;
  const t = c.currentTime;
  const dur = 0.33;
  const buffer = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  }
  const src = c.createBufferSource(); src.buffer = buffer;
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8;
  bp.frequency.setValueAtTime(350, t);
  bp.frequency.exponentialRampToValueAtTime(2200, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.28, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp); bp.connect(g); g.connect(c.destination);
  src.start(t); src.stop(t + dur);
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

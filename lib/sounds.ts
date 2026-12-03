import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Asset } from 'expo-asset';

const CLICK_SRC  = require('../assets/sounds/click.wav');
const SWOOSH_SRC = require('../assets/sounds/swoosh.wav');

// ─── Web: play the real WAV assets so they sound identical to native ──────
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

let _clickBuf: any = null;
let _swooshBuf: any = null;

async function decodeAsset(mod: any): Promise<any> {
  const c = webCtx();
  if (!c) return null;
  const asset = Asset.fromModule(mod);
  await asset.downloadAsync();
  const uri = asset.localUri || asset.uri;
  if (!uri) return null;
  const resp = await fetch(uri);
  const arr = await resp.arrayBuffer();
  return await c.decodeAudioData(arr);
}

function playBuf(buf: any): boolean {
  const c = webCtx();
  if (c && buf) {
    try {
      const src = c.createBufferSource();
      src.buffer = buf;
      src.connect(c.destination);
      src.start();
      return true;
    } catch {}
  }
  return false;
}

// Synth fallbacks — only used if the WAV couldn't be decoded in this browser.
function webClickSynth() {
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
  tone(1150, 0,     0.05, 'square',   0.12);
  tone(1720, 0.018, 0.07, 'triangle', 0.18);
}

function webSwooshSynth() {
  const c = webCtx(); if (!c) return;
  const t = c.currentTime;
  const dur = 0.5;
  const o = c.createOscillator();
  const bp = c.createBiquadFilter();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(420, t);
  o.frequency.exponentialRampToValueAtTime(80, t + dur);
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
let _click: any = null;
let _swoosh: any = null;
let _engine: 'audio' | 'haptics' = 'haptics';

export async function loadSounds(): Promise<void> {
  if (Platform.OS === 'web') {
    webCtx();
    try {
      const [cb, sb] = await Promise.all([decodeAsset(CLICK_SRC), decodeAsset(SWOOSH_SRC)]);
      _clickBuf = cb; _swooshBuf = sb;
    } catch {}
    return;
  }
  try {
    const Audio = require('expo-audio');
    if (Audio?.setAudioModeAsync) {
      try { await Audio.setAudioModeAsync({ playsInSilentMode: true }); } catch {}
    }
    if (Audio?.createAudioPlayer) {
      _click  = Audio.createAudioPlayer(CLICK_SRC);
      _swoosh = Audio.createAudioPlayer(SWOOSH_SRC);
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
  if (Platform.OS === 'web') { if (!playBuf(_clickBuf)) webClickSynth(); return; }
  nativePlay(_click, false);
}

export function playSwoosh(): void {
  if (Platform.OS === 'web') { if (!playBuf(_swooshBuf)) webSwooshSynth(); return; }
  nativePlay(_swoosh, true);
}

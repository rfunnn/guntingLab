import * as Speech from 'expo-speech';
import * as FileSystem from 'expo-file-system/legacy';

export type VoiceGender = 'man' | 'woman';

const PREF_FILE = `${FileSystem.documentDirectory}voice_pref.json`;

// Prefer a real gendered device voice (natural sounding). When the device only
// ships a single voice we fall back to pitch-shifting so the two options still
// sound distinct — but with gentler offsets than before so neither sounds like
// a chipmunk or a broken robot.
export const VOICE_PRESETS: Record<VoiceGender, { pitch: number; rate: number }> = {
  man:   { pitch: 0.82, rate: 0.98 },
  woman: { pitch: 1.35, rate: 1.0 },
};

// Hints used to score the available device voices per gender. Covers the common
// bundled voice names across iOS (en-US/en-GB) and Android (Google TTS).
const VOICE_HINTS: Record<VoiceGender, string[]> = {
  man: [
    'male', 'daniel', 'aaron', 'fred', 'alex', 'rishi', 'oliver',
    'arthur', 'gordon', 'tom', 'james', '#male', 'en-us-x-iom', 'en-us-x-tpd',
  ],
  woman: [
    'female', 'samantha', 'karen', 'moira', 'tessa', 'serena', 'fiona',
    'victoria', 'allison', 'ava', 'susan', '#female', 'en-us-x-sfg', 'en-us-x-tpf',
  ],
};

let _gender: VoiceGender = 'man';
let _voiceIds: Partial<Record<VoiceGender, string>> = {};
let _voicesLoaded = false;
const listeners = new Set<(g: VoiceGender) => void>();

/** Pick the best-matching English voice identifier for each gender, once. */
async function ensureVoices(): Promise<void> {
  if (_voicesLoaded) return;
  _voicesLoaded = true;
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const en = voices.filter(v => /en[-_]/i.test(v.language));
    const pool = en.length ? en : voices;
    (['man', 'woman'] as VoiceGender[]).forEach(g => {
      const hints = VOICE_HINTS[g];
      const match = pool.find(v => {
        const id = `${v.identifier} ${v.name}`.toLowerCase();
        return hints.some(h => id.includes(h));
      });
      if (match) _voiceIds[g] = match.identifier;
    });
  } catch {}
}

export function getVoiceGender(): VoiceGender {
  return _gender;
}

export async function loadVoiceGender(): Promise<VoiceGender> {
  await ensureVoices();
  try {
    const info = await FileSystem.getInfoAsync(PREF_FILE);
    if (info.exists) {
      const raw = await FileSystem.readAsStringAsync(PREF_FILE);
      const v = JSON.parse(raw)?.gender;
      if (v === 'man' || v === 'woman') _gender = v;
    }
  } catch {}
  return _gender;
}

export async function setVoiceGender(g: VoiceGender): Promise<void> {
  _gender = g;
  listeners.forEach(fn => fn(g));
  try {
    await FileSystem.writeAsStringAsync(PREF_FILE, JSON.stringify({ gender: g }));
  } catch {}
}

export function subscribeVoice(fn: (g: VoiceGender) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** Speak a line in the robot voice using the current gender preset. */
export function speakRobot(text: string): void {
  const p = VOICE_PRESETS[_gender];
  const voiceId = _voiceIds[_gender];
  if (voiceId) {
    // A real gendered voice was found — speak it near-naturally with only a
    // light pitch nudge so the character comes through without distortion.
    const pitch = _gender === 'man' ? 0.92 : 1.12;
    Speech.speak(text, { voice: voiceId, pitch, rate: p.rate, language: 'en-US' });
  } else {
    // Single-voice device: lean on the pitch preset to tell them apart.
    Speech.speak(text, { pitch: p.pitch, rate: p.rate, language: 'en-US' });
  }
}

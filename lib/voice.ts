import * as Speech from 'expo-speech';
import * as FileSystem from 'expo-file-system/legacy';

export type VoiceGender = 'man' | 'woman';

const PREF_FILE = `${FileSystem.documentDirectory}voice_pref.json`;

// expo-speech exposes no gender field and most devices ship a single TTS
// voice, so we differentiate the robot by pitch — reliable on every device.
export const VOICE_PRESETS: Record<VoiceGender, { pitch: number; rate: number }> = {
  man:   { pitch: 0.5,  rate: 0.95 },
  woman: { pitch: 1.95, rate: 0.95 },
};

let _gender: VoiceGender = 'man';
const listeners = new Set<(g: VoiceGender) => void>();

export function getVoiceGender(): VoiceGender {
  return _gender;
}

export async function loadVoiceGender(): Promise<VoiceGender> {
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
  Speech.speak(text, { pitch: p.pitch, rate: p.rate, language: 'en-US' });
}

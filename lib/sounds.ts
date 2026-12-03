import { NativeModules } from 'react-native';
import * as Haptics from 'expo-haptics';

// expo-av is NOT bundled in Expo Go — check before touching it
const AV_AVAILABLE = !!NativeModules.ExponentAV;

let _click:  any = null;
let _swoosh: any = null;

export async function loadSounds() {
  if (!AV_AVAILABLE) return; // Expo Go — skip, use haptics fallback
  try {
    const { Audio } = require('expo-av');
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
    const [c, s] = await Promise.all([
      Audio.Sound.createAsync(require('../assets/sounds/click.wav')),
      Audio.Sound.createAsync(require('../assets/sounds/swoosh.wav')),
    ]);
    _click  = c.sound;
    _swoosh = s.sound;
  } catch {}
}

async function playAv(sound: any) {
  if (sound) {
    try {
      await sound.setPositionAsync(0);
      await sound.playAsync();
      return;
    } catch {}
  }
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
}

export const playClick  = () => playAv(_click);
export const playSwoosh = () => playAv(_swoosh);

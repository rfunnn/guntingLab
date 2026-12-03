import * as Haptics from 'expo-haptics';

let _click:  any = null;
let _swoosh: any = null;

export async function loadSounds() {
  try {
    // Dynamic import — won't crash if expo-av native module is missing (Expo Go)
    const { Audio } = await import('expo-av');
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
    const [c, s] = await Promise.all([
      Audio.Sound.createAsync(require('../assets/sounds/click.wav')),
      Audio.Sound.createAsync(require('../assets/sounds/swoosh.wav')),
    ]);
    _click  = c.sound;
    _swoosh = s.sound;
  } catch {
    // expo-av unavailable (Expo Go) — haptics used as fallback
  }
}

async function playAv(sound: any, style: Haptics.ImpactFeedbackStyle) {
  if (sound) {
    try {
      await sound.setPositionAsync(0);
      await sound.playAsync();
      return;
    } catch {}
  }
  // Fallback: strong haptic tap so it's clearly felt
  Haptics.impactAsync(style).catch(() => {});
}

export const playClick  = () => playAv(_click,  Haptics.ImpactFeedbackStyle.Heavy);
export const playSwoosh = () => playAv(_swoosh, Haptics.ImpactFeedbackStyle.Heavy);

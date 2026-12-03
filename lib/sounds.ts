import { Audio } from 'expo-av';

let clickSound: Audio.Sound | null = null;
let swooshSound: Audio.Sound | null = null;

export async function loadSounds() {
  try {
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
    const [c, s] = await Promise.all([
      Audio.Sound.createAsync(require('../assets/sounds/click.wav')),
      Audio.Sound.createAsync(require('../assets/sounds/swoosh.wav')),
    ]);
    clickSound  = c.sound;
    swooshSound = s.sound;
  } catch {
    // Sounds are non-critical — fail silently
  }
}

async function play(sound: Audio.Sound | null) {
  if (!sound) return;
  try {
    await sound.setPositionAsync(0);
    await sound.playAsync();
  } catch {}
}

export const playClick  = () => play(clickSound);
export const playSwoosh = () => play(swooshSound);

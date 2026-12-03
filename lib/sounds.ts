let clickSound: any = null;
let swooshSound: any = null;

export async function loadSounds() {
  try {
    // Dynamic import so a missing native module never crashes the app
    const { Audio } = await import('expo-av');
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
    const [c, s] = await Promise.all([
      Audio.Sound.createAsync(require('../assets/sounds/click.wav')),
      Audio.Sound.createAsync(require('../assets/sounds/swoosh.wav')),
    ]);
    clickSound  = c.sound;
    swooshSound = s.sound;
  } catch {
    // Sounds are non-critical — fail silently on Expo Go or missing native module
  }
}

async function play(sound: any) {
  if (!sound) return;
  try {
    await sound.setPositionAsync(0);
    await sound.playAsync();
  } catch {}
}

export const playClick  = () => play(clickSound);
export const playSwoosh = () => play(swooshSound);

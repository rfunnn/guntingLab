import { useEffect } from 'react';
import { playClick } from './sounds';

/**
 * Plays the UI click whenever this screen is popped — covers the header back
 * arrow, the Android hardware back button, and the iOS swipe-back gesture.
 * `beforeRemove` fires only on removal (back), not when pushing a child screen.
 */
export function useBackSound(navigation: { addListener: (e: string, cb: () => void) => () => void }) {
  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', () => { playClick(); });
    return unsub;
  }, [navigation]);
}

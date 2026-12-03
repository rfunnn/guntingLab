import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

// expo-file-system has no persistent backing on web (documentDirectory is null
// and reads on blob URLs hang), so the on-disk cache is disabled there.
const IS_WEB = Platform.OS === 'web';

const CACHE_DIR = `${FileSystem.documentDirectory}haircuts/`;

// djb2 hash — fast, good enough for a cache key
function djb2(str: string): string {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i);
    hash = hash & hash; // keep 32-bit
  }
  return Math.abs(hash).toString(36);
}

/**
 * Derive a stable cache key from the selfie's image content.
 * Reads the first 3 KB of base64 — fast but unique enough per photo.
 */
export async function deriveSelfieKey(selfieUri: string): Promise<string> {
  if (IS_WEB) return djb2(selfieUri.slice(0, 3072)); // hash the URL; no FS read
  const b64 = await FileSystem.readAsStringAsync(selfieUri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return djb2(b64.slice(0, 3072));
}

function cachePath(selfieKey: string, styleId: string): string {
  return `${CACHE_DIR}${selfieKey}/${styleId}.jpg`;
}

/**
 * Returns cached file URI for a single style, or null if not cached.
 */
export async function getCached(
  selfieKey: string,
  styleId: string,
): Promise<string | null> {
  if (IS_WEB) return null;
  const path = cachePath(selfieKey, styleId);
  const info = await FileSystem.getInfoAsync(path);
  return info.exists ? path : null;
}

/**
 * Bulk-checks all styleIds at once. Returns a map of styleId → cached URI
 * for every style that already has a cached result.
 */
export async function loadAllCached(
  selfieKey: string,
  styleIds: string[],
): Promise<Record<string, string>> {
  if (IS_WEB) return {};
  const hits: Record<string, string> = {};
  await Promise.all(
    styleIds.map(async (id) => {
      const path = cachePath(selfieKey, id);
      const info = await FileSystem.getInfoAsync(path);
      if (info.exists) hits[id] = path;
    }),
  );
  return hits;
}

/**
 * Copies a generated image into the persistent cache.
 * Returns the stable cached URI.
 */
export async function saveToCache(
  selfieKey: string,
  styleId: string,
  imageUri: string,
): Promise<string> {
  if (IS_WEB) return imageUri; // nothing to persist on web — keep the session URI
  const dir = `${CACHE_DIR}${selfieKey}/`;
  const dirInfo = await FileSystem.getInfoAsync(dir);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
  const dest = cachePath(selfieKey, styleId);
  await FileSystem.copyAsync({ from: imageUri, to: dest });
  return dest;
}

/**
 * Wipe the entire haircut cache (all selfies, all styles).
 * Useful for a "clear cache" option in settings.
 */
export async function clearAllCached(): Promise<void> {
  if (IS_WEB) return;
  const info = await FileSystem.getInfoAsync(CACHE_DIR);
  if (info.exists) {
    await FileSystem.deleteAsync(CACHE_DIR, { idempotent: true });
  }
}

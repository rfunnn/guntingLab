import * as FileSystem from 'expo-file-system/legacy';

const BACKEND_URL = (process.env.EXPO_PUBLIC_BACKEND_URL ?? '').replace(/\/$/, '');

async function callSwap(
  selfieUri: string,
  styleId: string,
  angle: string,
): Promise<string> {
  if (!BACKEND_URL) {
    throw new Error(
      'Backend URL not configured.\n' +
      'Add EXPO_PUBLIC_BACKEND_URL=http://<your-server>:8000 to .env and restart Expo.',
    );
  }

  const base64 = await FileSystem.readAsStringAsync(selfieUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const response = await fetch(`${BACKEND_URL}/swap/${styleId}?angle=${angle}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: base64, mime_type: 'image/jpeg' }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Face swap failed (${response.status}): ${err.slice(0, 400)}`);
  }

  const result = await response.json();
  if (!result.image) {
    throw new Error('Backend returned no image.');
  }

  const fileUri =
    `${FileSystem.cacheDirectory}swap_${styleId}_${angle}_${Date.now()}.jpg`;
  await FileSystem.writeAsStringAsync(fileUri, result.image, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return fileUri;
}

/** Front-view face swap — used by GalleryScreen for each card. */
export function swapFace(selfieUri: string, styleId: string): Promise<string> {
  return callSwap(selfieUri, styleId, 'front');
}

/** Angle face swap — used by View360Screen for right/back/left views. */
export function swap360Angle(
  selfieUri: string,
  styleId: string,
  angle: 'right' | 'back' | 'left',
): Promise<string> {
  return callSwap(selfieUri, styleId, angle);
}

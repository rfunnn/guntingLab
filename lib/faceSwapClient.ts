import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { getToken, handleLicenseFailure, LicenseError } from './license';

const BACKEND_URL = (process.env.EXPO_PUBLIC_BACKEND_URL ?? '').replace(/\/$/, '');
const IS_WEB = Platform.OS === 'web';

/** Read an image URI as base64 (no data: prefix) — web-safe. */
async function readBase64(uri: string): Promise<string> {
  if (IS_WEB) {
    const blob = await (await fetch(uri)).blob();
    return await new Promise<string>((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => {
        const s = String(fr.result);
        const comma = s.indexOf(',');
        resolve(comma >= 0 ? s.slice(comma + 1) : s);
      };
      fr.onerror = reject;
      fr.readAsDataURL(blob);
    });
  }
  return FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
}

/** Persist a base64 result and return a displayable URI — web-safe. */
async function persistResult(styleId: string, angle: string, base64: string): Promise<string> {
  if (IS_WEB) return `data:image/jpeg;base64,${base64}`;
  const fileUri = `${FileSystem.cacheDirectory}swap_${styleId}_${angle}_${Date.now()}.jpg`;
  await FileSystem.writeAsStringAsync(fileUri, base64, { encoding: FileSystem.EncodingType.Base64 });
  return fileUri;
}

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

  const token = getToken();
  if (!token) {
    throw new LicenseError('invalid_token', 'Sila aktifkan aplikasi dengan kod lesen.');
  }

  const base64 = await readBase64(selfieUri);

  const response = await fetch(`${BACKEND_URL}/swap/${styleId}?angle=${angle}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ image: base64, mime_type: 'image/jpeg' }),
  });

  if (!response.ok) {
    // 401/403: licence invalid, expired or suspended. The app navigates to the
    // activation screen; callers should not show their own error for this.
    const licenseErr = await handleLicenseFailure(response);
    if (licenseErr) throw licenseErr;

    const err = await response.text();
    throw new Error(`Face swap failed (${response.status}): ${err.slice(0, 400)}`);
  }

  const result = await response.json();
  if (!result.image) {
    throw new Error('Backend returned no image.');
  }

  return persistResult(styleId, angle, result.image);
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

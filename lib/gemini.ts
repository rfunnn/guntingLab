// TODO 1: Subscribe to AI Studio to unlock gemini-nano-banana-2.1
//   → Visit https://aistudio.google.com/billing and upgrade your plan.
//   The free tier does not include this model; a paid subscription is required
//   before the generateHairstyle() call below will succeed.

// TODO 2: Optional configurations are applied below per the official docs.
//   Full reference: https://aistudio.google.com/docs/image-generation#optional-configurations
//   Tweak ASPECT_RATIO, IMAGE_SIZE, and THINKING_LEVEL to suit your needs:
//
//   aspect_ratio  → "1:1" | "16:9" | "9:16" | "5:4" | "4:5" | "1:4" | "4:1" | "1:8" | "8:1"
//                   (nano-banana-2.1 supports all extended ratios)
//   image_size    → "512px" | "1K" | "2K" | "4K"  — MUST be uppercase K
//   thinking_level→ "minimal" | "medium" | "high"
//                   (nano-banana-2.1 default: "medium")

import * as FileSystem from 'expo-file-system/legacy';

const GEMINI_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';
const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';

// ── Optional config knobs (see TODO 2 above) ──────────────────────────────────
const ASPECT_RATIO = '1:1';      // square — matches the selfie crop
const IMAGE_SIZE   = '2K';       // 2K output for sharp results; drop to "1K" if slow
const THINKING_LEVEL = 'high';   // "high" gives best hair accuracy on nano-banana-2.1
// ─────────────────────────────────────────────────────────────────────────────

const STYLE_PROMPTS: Record<string, string> = {
  buzz_cut:    'a buzz cut — very short, evenly clipped hair all over the head',
  crew_cut:    'a crew cut — short neat sides and slightly longer hair on top',
  short_taper: 'a short taper fade — clean tapered sides fading to skin',
  pompadour:   'a pompadour — tall swept-back voluminous hair on top',
  undercut:    'an undercut — shaved sides with longer hair on top',
  slick_back:  'a slick back — smooth combed-back hair',
  wavy_medium: 'medium length wavy hair — natural flowing waves',
  curly:       'natural curly hair — full bouncy curls',
};

export async function generateHairstyle(
  imageUri: string,
  styleId: string,
  colorLabel: string,
  onProgress?: (msg: string) => void,
): Promise<string> {
  if (!GEMINI_KEY || GEMINI_KEY === 'your_gemini_key_here') {
    throw new Error(
      'Gemini API key not set.\nOpen .env and set EXPO_PUBLIC_GEMINI_API_KEY.\nGet a free key at aistudio.google.com/apikey',
    );
  }

  onProgress?.('Reading photo...');
  const base64 = await FileSystem.readAsStringAsync(imageUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const styleDesc = STYLE_PROMPTS[styleId] ?? 'a neat hairstyle';
  const prompt =
    `Edit this portrait photo: change only the person's hairstyle to ${styleDesc}, ` +
    `with ${colorLabel.toLowerCase()} colored hair. ` +
    `Keep the face, skin tone, facial features, background, and clothing exactly the same. ` +
    `Photorealistic result.`;

  onProgress?.('Generating with Gemini...');

  const response = await fetch(BASE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': GEMINI_KEY,
    },
    body: JSON.stringify({
      model: 'gemini-nano-banana-2.1',
      input: [
        { type: 'text', text: prompt },
        { type: 'image', data: base64, mime_type: 'image/jpeg' },
      ],
      // ── Optional configurations (TODO 2) ───────────────────────────────────
      response_format: {
        type: 'image',
        mime_type: 'image/jpeg',
        aspect_ratio: ASPECT_RATIO,
        image_size: IMAGE_SIZE,
      },
      generation_config: {
        thinking_level: THINKING_LEVEL,
      },
      // ───────────────────────────────────────────────────────────────────────
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    // A 403 / 429 here usually means the plan doesn't include nano-banana-2.1.
    // Complete TODO 1 (subscribe at aistudio.google.com/billing) to fix it.
    throw new Error(`Gemini error (${response.status}): ${err.slice(0, 400)}`);
  }

  onProgress?.('Processing result...');
  const result = await response.json();

  const imageData: string | undefined =
    result?.interaction?.output_image?.data ??
    result?.output_image?.data;

  if (!imageData) {
    const preview = JSON.stringify(result).slice(0, 300);
    throw new Error(`Gemini returned no image.\nResponse: ${preview}`);
  }

  // Response is plain base64 — write directly, no FileReader/EventEmitter needed
  const fileUri = `${FileSystem.cacheDirectory}haircut_${Date.now()}.jpg`;
  await FileSystem.writeAsStringAsync(fileUri, imageData, {
    encoding: FileSystem.EncodingType.Base64,
  });

  return fileUri;
}

// TODO 1: Subscribe to AI Studio to unlock gemini-nano-banana-2.1
//   → Visit https://aistudio.google.com/billing and upgrade your plan.
//   The free tier does not include this model; a paid subscription is required.

// TODO 2: Optional configurations — tweak the three constants below.
//   Full reference: https://aistudio.google.com/docs/image-generation#optional-configurations
//
//   ASPECT_RATIO  → "1:1" | "16:9" | "9:16" | "5:4" | "4:5" | "1:4" | "4:1" | "1:8" | "8:1"
//   IMAGE_SIZE    → "512px" | "1K" | "2K" | "4K"  — MUST be uppercase K
//   THINKING_LEVEL→ "minimal" | "medium" | "high"  (nano-banana-2.1 default: "medium")

import * as FileSystem from 'expo-file-system/legacy';

const GEMINI_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';
const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';

// ── Optional config knobs (TODO 2) ────────────────────────────────────────────
const ASPECT_RATIO   = '1:1';    // square — matches the selfie crop
const IMAGE_SIZE     = '1K';     // 1K keeps cost ~$0.034/image; bump to "2K" for sharper output
const THINKING_LEVEL = 'medium'; // "high" gives best accuracy, costs slightly more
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

const ANGLE_PROMPTS: Record<string, string> = {
  right: 'right-side profile — head turned 90° to show the right side of the hairstyle',
  back:  'back view — person facing away from camera showing the crown and back of the hairstyle',
  left:  'left-side profile — head turned 90° to show the left side of the hairstyle',
};

// ── Public API ─────────────────────────────────────────────────────────────────

/** Generates a front-view hairstyle edit. Used by GalleryScreen for each style. */
export async function generateSingleStyle(
  imageUri: string,
  styleId: string,
): Promise<string> {
  const styleDesc = STYLE_PROMPTS[styleId] ?? 'a neat hairstyle';
  const prompt =
    `Edit this portrait photo: change only the person's hairstyle to ${styleDesc}. ` +
    `Keep the natural hair color. Keep the face, skin tone, facial features, ` +
    `background and clothing exactly the same. Photorealistic result.`;
  return callGemini(imageUri, prompt);
}

/** Generates a side or back angle. Used by View360Screen. */
export async function generate360Angle(
  imageUri: string,
  styleId: string,
  angle: 'right' | 'back' | 'left',
): Promise<string> {
  const styleDesc = STYLE_PROMPTS[styleId] ?? 'a neat hairstyle';
  const angleDesc = ANGLE_PROMPTS[angle];
  const prompt =
    `Edit this portrait photo: change the hairstyle to ${styleDesc} and show the ` +
    `${angleDesc}. Keep the natural hair color and the same person's features. ` +
    `Photorealistic result.`;
  return callGemini(imageUri, prompt);
}

/** Legacy single-call entry point (kept for GeneratingScreen compatibility). */
export async function generateHairstyle(
  imageUri: string,
  styleId: string,
  colorLabel: string,
  onProgress?: (msg: string) => void,
): Promise<string> {
  const styleDesc = STYLE_PROMPTS[styleId] ?? 'a neat hairstyle';
  const prompt =
    `Edit this portrait photo: change only the person's hairstyle to ${styleDesc}, ` +
    `with ${colorLabel.toLowerCase()} colored hair. ` +
    `Keep the face, skin tone, facial features, background, and clothing exactly the same. ` +
    `Photorealistic result.`;
  onProgress?.('Generating with Gemini...');
  const uri = await callGemini(imageUri, prompt);
  onProgress?.('Done.');
  return uri;
}

// ── Shared fetch helper ────────────────────────────────────────────────────────

async function callGemini(imageUri: string, prompt: string): Promise<string> {
  if (!GEMINI_KEY || GEMINI_KEY === 'your_gemini_key_here') {
    throw new Error(
      'Gemini API key not set.\nOpen .env and set EXPO_PUBLIC_GEMINI_API_KEY.\nGet a free key at aistudio.google.com/apikey',
    );
  }

  const base64 = await FileSystem.readAsStringAsync(imageUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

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
      response_format: {
        type: 'image',
        mime_type: 'image/jpeg',
        aspect_ratio: ASPECT_RATIO,
        image_size: IMAGE_SIZE,
      },
      generation_config: {
        thinking_level: THINKING_LEVEL,
      },
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    // 403/429 usually means the plan doesn't include nano-banana-2.1 — see TODO 1.
    throw new Error(`Gemini error (${response.status}): ${err.slice(0, 400)}`);
  }

  const result = await response.json();
  const imageData: string | undefined =
    result?.interaction?.output_image?.data ??
    result?.output_image?.data;

  if (!imageData) {
    throw new Error(`Gemini returned no image.\n${JSON.stringify(result).slice(0, 300)}`);
  }

  const fileUri = `${FileSystem.cacheDirectory}haircut_${Date.now()}_${Math.random().toString(36).slice(2)}.jpg`;
  await FileSystem.writeAsStringAsync(fileUri, imageData, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return fileUri;
}

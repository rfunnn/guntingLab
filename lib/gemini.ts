import * as FileSystem from 'expo-file-system/legacy';

const GEMINI_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';
const MODEL      = 'gemini-nano-banana-2.1';
const BASE_URL   = 'https://generativelanguage.googleapis.com/v1beta/interactions';

const STYLE_PROMPTS: Record<string, string> = {
  // Ultra Short
  buzz_cut:               'a buzz cut — very short, evenly clipped hair all over the head, guard 1–3 length',
  induction_cut:          'an induction cut — the shortest possible buzz, nearly shaved, completely uniform all over',
  high_and_tight:         'a high and tight — shaved sides and back up to the crown, short flat top on top',
  butch_cut:              'a butch cut — slightly longer than a buzz, uniform short length all over with a natural finish',
  // Short Classic
  crew_cut:               'a crew cut — short neat sides and slightly longer hair on top, tapered at the sides',
  ivy_league:             'an ivy league cut — a longer crew cut with enough length on top to part to one side',
  caesar_cut:             'a caesar cut — short hair with a horizontally cut fringe across the forehead',
  regulation_cut:         'a regulation cut — military-style with tapered sides and a short neat top',
  french_crop:            'a french crop — short textured top with a blunt fringe, tight sides and back',
  classic_taper:          'a classic taper cut — hair gradually tapers shorter toward the neck and ears, medium length on top',
  // Fades
  short_taper:            'a short taper fade — clean tapered sides fading to skin at the bottom',
  high_skin_fade:         'a high skin fade — skin-close shave starting high up near the temples, full length on top',
  mid_fade:               'a mid fade — fade starting at the midpoint of the head between the temples and ears',
  low_fade:               'a low fade — subtle fade starting just above the ears and neckline',
  burst_fade:             'a burst fade — curved fade that radiates around the ear like a sunburst pattern',
  temple_fade:            'a temple fade — fade focusing specifically on the temples and around the hairline',
  drop_fade:              'a drop fade — fade that curves downward and drops behind the ear following the natural hairline',
  shadow_fade:            'a shadow fade — blended fade that creates a subtle gradient shadow effect on the sides',
  bald_fade:              'a bald fade — skin fade that blends down to completely bare skin at the sides and back',
  // Classic Styled
  side_part:              'a side part — hair neatly parted to one side and combed flat, clean and polished',
  comb_over:              'a comb over — hair grown on top and combed over neatly to one side, professional look',
  slick_back:             'a slick back — smooth combed-back hair with a wet polished look',
  pompadour:              'a pompadour — tall swept-back voluminous hair on top with shaved or short sides',
  quiff:                  'a quiff — voluminous hair swept upward and back at the front, modern styled look',
  rockabilly:             "a rockabilly style — classic 1950s pompadour with heavy grease, ducktail at the back",
  line_up:                'a line up — sharp geometric hairline carved with crisp straight lines at the forehead and temples',
  // Medium Length
  textured_crop:          'a textured crop — short on sides with textured choppy layers on top and a slight fringe',
  edgar_cut:              'an edgar cut — blunt horizontal fringe with high fade sides, sharp structured flat top',
  mushroom_cut:           'a mushroom cut — hair falls evenly around the head like a mushroom cap',
  curtains:               'curtains — center-parted medium length hair that falls on either side of the face like curtains',
  middle_part:            'a middle part — hair parted exactly in the center and falling naturally on both sides',
  shag_cut:               'a shag cut — layered textured medium-length hair with curtain bangs and choppy layers throughout',
  wolf_cut:               'a wolf cut — 70s-inspired layered cut combining a mullet and shag, voluminous crown tapering to wispy ends',
  bro_flow:               'bro flow — natural medium-length hair that flows back from the face, slightly past the ears',
  surfer_hair:            'surfer hair — sun-kissed naturally tousled medium length wavy hair, effortlessly disheveled',
  wavy_medium:            'medium length wavy hair — natural flowing waves at medium length',
  messy_medium:           'messy medium length hair — deliberately undone textured style with natural movement',
  // Undercut
  undercut:               'an undercut — shaved or very short sides with distinctly longer hair on top, hard disconnection',
  disconnected_undercut:  'a disconnected undercut — dramatic contrast between very long top hair and completely shaved sides with no blending',
  textured_undercut:      'a textured undercut — undercut with heavily textured choppy layers on top',
  faded_undercut:         'a faded undercut — undercut where the sides blend into a fade rather than hard disconnect',
  // Long Hair
  flow:                   'flow — longer hair that flows past the ears and curls outward at the ends, hockey hair style',
  long_layers:            'long layered hair — shoulder length or longer with layered cuts for movement and volume',
  man_bun:                'a man bun — long hair pulled back and tied into a bun at the back or top of the head',
  topknot:                'a top knot — hair gathered and tied in a small bun at the very top of the head',
  half_up_bun:            'a half up bun — upper half of hair pulled into a bun while lower half falls loose',
  feathered:              "feathered hair — 70s style layered hair swept back with feathered wings on the sides",
  // Curly & Textured
  curly:                  'natural curly hair — full bouncy defined curls',
  afro:                   'an afro — naturally large rounded cloud of tightly coiled hair standing out from the head',
  defined_curls:          'defined curls — well-moisturised and styled curls with clear curl pattern and no frizz',
  wash_go:                'a wash and go — naturally dried curls in their most natural state with volume',
  coil_out:               'a coil out — tightly defined small coils set with styling product',
  twist_out:              'a twist out — defined wavy pattern created from unraveled two-strand twists',
  hi_top_fade:            'a hi-top fade — shaved sides with a tall flat-top afro that stands straight up',
  flat_top:               'a flat top — high and wide afro cropped to a geometrically flat horizontal surface on top',
  jheri_curl:             "a jheri curl — 1980s style loose glossy wet-looking spiral curls all over",
  perm:                   'a perm — chemically waved hair giving loose to medium waves throughout',
  // Braids & Locs
  cornrows:               'cornrows — tightly braided rows of hair braided flat against the scalp going straight back',
  box_braids:             'box braids — large individual braids sectioned in square partings hanging down',
  viking_braids:          'viking braids — two thick braids swept back from the temples, Norse warrior style',
  senegalese_twists:      'senegalese twists — long rope-like twists made with two strands twisted tightly around each other',
  kinky_twist:            'kinky twists — chunky two-strand twists made with natural coily hair texture',
  dreadlocks:             'dreadlocks — well-established mature matted rope-like loc strands',
  locs:                   'starter locs — early stage dreadlocks, shorter tightly coiled locs at the beginning stage',
  two_strand_twist:       'two-strand twists — hair divided into sections and twisted in a two-strand rope pattern',
  // Mohawk & Punk
  mohawk:                 'a mohawk — completely shaved sides with a tall strip of hair standing upright down the center of the head',
  faux_hawk:              'a faux hawk — mohawk-inspired style where sides are faded down but not shaved, center styled up',
  faded_mohawk:           'a faded mohawk — mohawk strip with high skin fade sides blending to skin',
  liberty_spikes:         'liberty spikes — hair spiked into several tall sharp points across the head, punk style',
  // Spiky
  spiky:                  'spiky hair — hair gelled into multiple sharp spikes sticking upward',
  textured_spiky:         'textured spiky hair — casual soft spikes with natural texture, not gelled hard',
  // Cultural & Specialty
  two_block:              'a two-block cut — Korean K-pop style with long textured top and very short shaved underneath sides',
  bowl_cut:               'a bowl cut — hair cut in a consistent length around the head resembling an inverted bowl shape',
  mullet:                 'a mullet — short on the top and sides, dramatically longer in the back',
  rattail:                'a rattail — short all over except a single thin long strand left at the nape of the neck',
  chelsea:                'a chelsea cut — shaved top and sides with a fringe left at the front, punk style',
  blunt_cut:              'a blunt cut — hair cut to one uniform length all the way around with no layers',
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
      model: MODEL,
      input: [
        { type: 'text', text: prompt },
        { type: 'image', mime_type: 'image/jpeg', data: base64 },
      ],
      response_format: {
        type: 'image',
        mime_type: 'image/jpeg',
        aspect_ratio: '1:1',
        image_size: '1K',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    const msg = `Gemini ${response.status}: ${errText.slice(0, 400)}`;
    console.error('[Gemini]', msg);
    throw new Error(msg);
  }

  const result = await response.json();
  console.log('[Gemini] response keys:', Object.keys(result));

  // Log steps structure (replace any base64 data with <data> so it's readable)
  if (result?.steps) {
    const stripped = JSON.stringify(result.steps, (k, v) =>
      (k === 'data' && typeof v === 'string' && v.length > 50) ? `<base64 ${v.length}chars>` : v,
    );
    console.log('[Gemini] steps structure:', stripped.slice(0, 1000));
  }

  // Response is flat (no interaction wrapper). Image lives somewhere in steps.
  let imageData: string | undefined = result?.output_image?.data;

  if (!imageData && Array.isArray(result?.steps)) {
    for (const step of result.steps) {
      // Try step.output_image.data
      if (step?.output_image?.data) { imageData = step.output_image.data; break; }
      // Try step.content[N].data where type === 'image'
      const content: any[] = step?.content ?? step?.parts ?? step?.outputs ?? [];
      const imgItem = content.find((c: any) => c?.type === 'image' && c?.data);
      if (imgItem) { imageData = imgItem.data; break; }
      // Try step.content[N].image.data
      const imgItem2 = content.find((c: any) => c?.image?.data);
      if (imgItem2) { imageData = imgItem2.image.data; break; }
    }
  }

  if (!imageData) {
    const msg = `No image in response: ${JSON.stringify(result).slice(0, 400)}`;
    console.error('[Gemini]', msg);
    throw new Error(msg);
  }

  const fileUri = `${FileSystem.cacheDirectory}haircut_${Date.now()}_${Math.random().toString(36).slice(2)}.jpg`;
  await FileSystem.writeAsStringAsync(fileUri, imageData, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return fileUri;
}

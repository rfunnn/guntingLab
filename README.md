# HaircutAI

A React Native (Expo) app that lets users preview men's hairstyles on their own face using Google Gemini AI image generation. Take a selfie, and the app automatically generates all available hairstyles on your face — no style selection needed. Tap any result to view it from 4 angles (front, right, back, left).

---

## Table of Contents

- [Features](#features)
- [App Flow](#app-flow)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [AI Model Configuration](#ai-model-configuration)
- [Cost Estimation](#cost-estimation)
- [Roadmap](#roadmap)
- [Known Limitations](#known-limitations)

---

## Features

- **Auto-generate all hairstyles** — upload one selfie, app generates every style automatically
- **360° view** — tap any style to see it from front, right, back, and left angles
- **Progressive loading** — styles appear in the gallery as each finishes generating
- **Save to camera roll** — save any angle to your photo library
- **8 styles included** — Buzz Cut, Crew Cut, Short Taper, Pompadour, Undercut, Slick Back, Wavy Medium, Curly Natural

---

## App Flow

```
HomeScreen
    │
    │  Tap "Get Started"
    ▼
UploadScreen
    │  Take selfie (front camera, 1:1 crop)
    │  or pick from gallery (1:1 crop enforced)
    │
    │  Tap "Generate All Hairstyles"
    ▼
GalleryScreen
    │  Automatically generates all 8 hairstyles sequentially
    │  Each card shows a spinner → reveals result as it completes
    │  Progress bar: "3 / 8 generated…"
    │
    │  Tap any completed style card
    ▼
View360Screen
    │  Front view shown immediately (already generated)
    │  Right / Back / Left angles generate in parallel
    │  Swipe carousel to rotate through all 4 angles
    │  Tap "Save This View" to save current angle to camera roll
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React Native + Expo SDK 58 |
| Language | TypeScript |
| Navigation | React Navigation v7 (Native Stack) |
| AI Model | Google Gemini `gemini-nano-banana-2.1` |
| AI API | Google AI Studio (`/v1beta/interactions`) |
| Image Picker | `expo-image-picker` |
| File System | `expo-file-system` |
| Media Save | `expo-media-library` |
| Gradients | `expo-linear-gradient` |

---

## Project Structure

```
haircut-ai/
├── App.tsx                     # Root navigator, RootStackParamList type
├── .env                        # API keys (git-ignored)
├── .env.example                # Template for required env vars
│
├── constants/
│   ├── hairstyles.ts           # HAIRSTYLES array, HAIR_COLORS array
│   └── theme.ts                # Design tokens (colors, spacing, radius)
│
├── lib/
│   ├── gemini.ts               # All Gemini API calls
│   │                           #   generateSingleStyle()  — gallery front view
│   │                           #   generate360Angle()     — right/back/left views
│   │                           #   generateHairstyle()    — legacy with color param
│   └── imageUtils.ts           # Image utility helpers
│
├── screens/
│   ├── HomeScreen.tsx          # Landing page
│   ├── UploadScreen.tsx        # Selfie / gallery picker
│   ├── GalleryScreen.tsx       # Auto-generates all styles, 2-column grid
│   └── View360Screen.tsx       # 4-angle swipe carousel + save
│
└── components/
    └── HairOverlay.tsx         # SVG overlay component (unused in main flow, kept for reference)
```

---

## Prerequisites

- [Node.js](https://nodejs.org) 18+
- [Expo CLI](https://docs.expo.dev/get-started/installation/) — `npm install -g expo-cli`
- [Expo Go](https://expo.dev/go) app on your phone (iOS or Android)
- A Google AI Studio account with a paid plan (see [AI Model Configuration](#ai-model-configuration))

---

## Getting Started

```bash
# 1. Clone the repo
git clone https://github.com/rfunnn/haircutAI.git
cd haircutAI

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env and add your Gemini API key (see below)

# 4. Start the dev server
npx expo start

# 5. Scan the QR code with Expo Go on your phone
```

---

## Environment Variables

Copy `.env.example` to `.env` and fill in your key:

```env
EXPO_PUBLIC_GEMINI_API_KEY=your_gemini_key_here
```

**Get your Gemini API key:**
1. Go to [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
2. Sign in with your Google account
3. Click **Create API key**
4. Copy the key into your `.env` file

> **Security:** `.env` is git-ignored. Never commit your real API key. The `.env.example` file contains only placeholder values and is safe to commit.

After editing `.env`, stop and restart Expo — environment variables are only loaded at startup:
```bash
# Ctrl+C to stop, then:
npx expo start
```

---

## AI Model Configuration

The app uses **`gemini-nano-banana-2.1`** which requires a **paid AI Studio subscription**.

**Subscribe:** [aistudio.google.com/billing](https://aistudio.google.com/billing)

### Tuning image generation quality

Open `lib/gemini.ts` and adjust the three constants at the top:

```typescript
const ASPECT_RATIO   = '1:1';    // Output image shape
const IMAGE_SIZE     = '1K';     // Output resolution
const THINKING_LEVEL = 'medium'; // AI reasoning depth
```

**`ASPECT_RATIO`** options:
`"1:1"` `"16:9"` `"9:16"` `"5:4"` `"4:5"` `"1:4"` `"4:1"` `"1:8"` `"8:1"`

**`IMAGE_SIZE`** options:

| Value | Resolution | Cost/image |
|---|---|---|
| `"512px"` | 512 × 512 | ~$0.017 |
| `"1K"` | 1024 × 1024 | ~$0.034 |
| `"2K"` | 2048 × 2048 | ~$0.050 |
| `"4K"` | 4096 × 4096 | ~$0.113 |

> Must use uppercase `K` — lowercase is rejected by the API.

**`THINKING_LEVEL`** options (nano-banana-2.1):

| Value | Quality | Speed |
|---|---|---|
| `"minimal"` | Fast, lower accuracy | Fastest |
| `"medium"` | Balanced *(default)* | Moderate |
| `"high"` | Best hair accuracy | Slowest |

Full reference: [aistudio.google.com/docs/image-generation#optional-configurations](https://aistudio.google.com/docs/image-generation#optional-configurations)

---

## Cost Estimation

Pricing based on `gemini-nano-banana-2.1` at `1K` resolution (~$0.034/image).

| Action | API calls | Estimated cost |
|---|---|---|
| Generate all 8 styles (gallery) | 8 sequential | ~$0.27 |
| View one style in 360° (3 angles) | 3 parallel | ~$0.10 |
| **Typical session** (gallery + 2 styles in 360°) | **14 calls** | **~$0.47** |

### Reducing cost

| Strategy | Savings |
|---|---|
| Use `IMAGE_SIZE = "512px"` | 50% cheaper |
| Use `gemini-3.1-flash-lite-image` model | ~3× cheaper |
| Generate on-demand (user taps) instead of auto | 60–80% fewer calls |
| Pre-generate templates + face swap per user | ~90% cheaper at scale |

See [Roadmap](#roadmap) for the planned template + face swap architecture.

---

## Roadmap

### Phase 1 — Expand hairstyle library
- [ ] Add all 71 documented men's hairstyles to `constants/hairstyles.ts`
- [ ] Add corresponding prompts in `lib/gemini.ts`
- [ ] Switch from auto-generate-all to on-demand (tap to generate)

### Phase 2 — Template + face swap architecture
- [ ] One-time script: generate all hairstyle templates using a model/dummy face
- [ ] Upload templates to Supabase Storage
- [ ] Per user: face swap (user selfie onto template) instead of full generation
- [ ] Target cost: ~$0.05/user instead of ~$0.47/user

### Phase 3 — Face shape intelligence
- [ ] Integrate Google ML Kit for on-device face shape detection
- [ ] Map face shapes (oval, round, square, heart, oblong, diamond) to recommended styles
- [ ] Show best-fit styles first in the gallery

### Phase 4 — Barbershop SaaS
- [ ] Admin dashboard for barbershop owners
- [ ] Monthly subscription model (~$79–$99/month per shop)
- [ ] Client session history
- [ ] Barber notes / booking link after style selection

---

## Known Limitations

- **Requires paid AI Studio plan** — `gemini-nano-banana-2.1` is not on the free tier
- **360° angles are AI-estimated** — the app only has a front-facing selfie; side/back views are AI-generated approximations, not real photos from those angles
- **Sequential generation** — all 8 styles generate one at a time (~5–15s each); full gallery takes 1–2 minutes
- **No local caching** — closing and reopening the app requires regenerating all styles
- **HomeScreen copy is outdated** — still references "12+ haircuts" and "Replicate API key"; will be updated
- **iOS simulator** — camera not available; use a physical device or pick from gallery

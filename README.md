# GuntingLab

A React Native (Expo) app that previews 77 men's hairstyles on your face using AI. Take a selfie — the app face-swaps your face onto pre-generated hairstyle templates instantly. Tap any result to view it from 4 angles (front, right, back, left).

---

## Table of Contents

- [How It Works](#how-it-works)
- [App Flow](#app-flow)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Setup Guide](#setup-guide)
  - [1. Install app dependencies](#1-install-app-dependencies)
  - [2. Generate hairstyle templates (one-time)](#2-generate-hairstyle-templates-one-time)
  - [3. Install and start the backend](#3-install-and-start-the-backend)
  - [4. Configure environment variables](#4-configure-environment-variables)
  - [5. Start the Expo app](#5-start-the-expo-app)
- [Running the App (Daily)](#running-the-app-daily)
- [Environment Variables](#environment-variables)
- [Hairstyle Library](#hairstyle-library)
- [Cost Estimation](#cost-estimation)
- [Roadmap](#roadmap)

---

## How It Works

```
ONE-TIME SETUP (you, the developer)
  Gemini nano-banana generates 77 × 4 = 308 template images
  (generic model face with each hairstyle, all 4 angles)
  → saved to backend/templates/

PER CLIENT (each user)
  User takes selfie
  → InsightFace swaps their face onto each template (~1–3s each)
  → 77 results appear in gallery in ~1 minute
  → Tap any card → 360° view using the other angle templates
```

This architecture means Gemini is called only once total (template generation), not once per user. Each new client costs only local CPU time.

---

## App Flow

```
HomeScreen
    │  Tap "Get Started"
    ▼
UploadScreen
    │  Take selfie or pick from gallery
    │  Tap "Browse All Hairstyles"
    ▼
GalleryScreen
    │  6 face swaps run in parallel
    │  Cards reveal as each finishes (~1–3s each)
    │  Progress: "Generating X / 77"
    │  Tap any card to jump-generate immediately
    │  Results cached on-device (instant on return visit)
    │
    │  Tap any completed style card
    ▼
View360Screen
    │  Front view shown immediately
    │  Right / Back / Left swapped in parallel
    │  Swipe carousel to rotate through all 4 angles
    │  Tap "Save This View" → saves to camera roll
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React Native + Expo SDK 58 |
| Language | TypeScript |
| Navigation | React Navigation v7 (Native Stack) |
| Template AI | Google Gemini `gemini-nano-banana-2.1` |
| Face Swap | InsightFace + `inswapper_128.onnx` |
| Backend | FastAPI + Uvicorn (Python) |
| Image Picker | `expo-image-picker` |
| File System | `expo-file-system` |
| Media Save | `expo-media-library` |
| Gradients | `expo-linear-gradient` |

---

## Project Structure

```
guntinglab/
├── App.tsx
├── .env                          # API keys + backend URL (git-ignored)
├── .env.example
│
├── constants/
│   ├── hairstyles.ts             # 77 HAIRSTYLES, HAIRSTYLE_CATEGORIES
│   └── theme.ts
│
├── lib/
│   ├── gemini.ts                 # Gemini API — template generation only
│   ├── faceSwapClient.ts         # HTTP client for the Python backend
│   └── hairstyleCache.ts         # Persistent on-device cache (djb2 hash key)
│
├── screens/
│   ├── HomeScreen.tsx
│   ├── UploadScreen.tsx
│   ├── GalleryScreen.tsx         # 6-parallel face swap queue
│   └── View360Screen.tsx         # 4-angle carousel
│
├── backend/                      # Python FastAPI backend
│   ├── main.py                   # /swap/{style_id}, /swap-batch, /health
│   ├── face_swap.py              # InsightFace wrapper (lazy-loads models)
│   └── requirements.txt
│
└── scripts/
    └── generate_templates.py     # One-time Gemini template generation
```

---

## Prerequisites

- [Node.js](https://nodejs.org) 18+
- [Expo Go](https://expo.dev/go) app on your phone (iOS or Android)
- Python 3.10+
- A Google AI Studio paid account — `gemini-nano-banana-2.1` is not on the free tier
  - Upgrade at [ai.dev/rate-limit](https://ai.dev/rate-limit)
- Your PC and phone on the **same WiFi network**

---

## Setup Guide

### 1. Install app dependencies

```bash
git clone https://github.com/rfunnn/guntinglab.git guntinglab
cd guntinglab
npm install
```

### 2. Generate hairstyle templates (one-time)

This calls Gemini to create 308 template images (77 styles × 4 angles).  
Already-saved files are skipped, so re-running is safe.

```bash
cd scripts

# Create Python virtualenv
python -m venv venv
source venv/Scripts/activate        # Windows Git Bash
# or: source venv/bin/activate      # macOS / Linux

pip install requests

# Generate front-view only (enough to get gallery working, ~77 Gemini calls)
python generate_templates.py --key YOUR_GEMINI_KEY --angles front

# Generate all 4 angles for full 360° support (~308 Gemini calls)
python generate_templates.py --key YOUR_GEMINI_KEY --angles front,right,back,left

# Generate only specific styles (useful when tokens are limited)
python generate_templates.py --key YOUR_GEMINI_KEY --angles front \
  --styles buzz_cut,crew_cut,pompadour,high_skin_fade,undercut,quiff
```

Templates are saved to `backend/templates/{angle}/{style_id}.jpg`.

> **Cost:** ~RM54 one-time for all 308 images. Front-only (77 images) costs ~RM13.
> After this, each new client costs RM0 — only local CPU is used.

### 3. Install and start the backend

```bash
cd backend

# Create Python virtualenv
python -m venv venv
source venv/Scripts/activate        # Windows Git Bash
# or: source venv/bin/activate      # macOS / Linux

pip install fastapi "uvicorn[standard]" insightface onnxruntime opencv-python-headless numpy

# Start the backend (keep this terminal open)
uvicorn main:app --host 0.0.0.0 --port 8000
```

Verify it's running — open in browser: `http://localhost:8000/health`  
Should return: `{"status":"ok"}`

InsightFace models (~500 MB) download automatically on first face swap request.

### 4. Configure environment variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Edit `.env`:

```env
EXPO_PUBLIC_GEMINI_API_KEY=your_gemini_key_here
EXPO_PUBLIC_BACKEND_URL=http://YOUR_PC_IP:8000
```

**Finding your PC's IP address:**

```bash
ipconfig        # Windows — look for IPv4 Address under your WiFi adapter
# e.g. 192.168.1.105  →  EXPO_PUBLIC_BACKEND_URL=http://192.168.1.105:8000
```

> Do not use `localhost` — the phone can't reach your PC's localhost. Use the actual IP.

### 5. Start the Expo app

```bash
cd guntinglab
npx expo start
```

Scan the QR code with Expo Go on your phone.

---

## Running the App (Daily)

You need **two terminals** running every time you use the app:

**Terminal 1 — Backend (keep running):**
```bash
cd guntinglab/backend
source venv/Scripts/activate
uvicorn main:app --host 0.0.0.0 --port 8000
```

**Terminal 2 — Expo (keep running):**
```bash
cd guntinglab
npx expo start
```

If your PC's IP changes (e.g. after reconnecting WiFi), update `EXPO_PUBLIC_BACKEND_URL` in `.env` and restart Expo with `npx expo start --clear`.

---

## Environment Variables

| Variable | Description |
|---|---|
| `EXPO_PUBLIC_GEMINI_API_KEY` | Google AI Studio API key — only needed for template generation |
| `EXPO_PUBLIC_BACKEND_URL` | URL of the Python backend, e.g. `http://192.168.1.105:8000` |

---

## Hairstyle Library

77 styles across 12 categories:

| Category | Styles |
|---|---|
| Ultra Short | Buzz Cut, Induction Cut, High & Tight, Butch Cut |
| Short Classic | Crew Cut, Ivy League, Caesar Cut, Regulation, French Crop, Classic Taper |
| Fades | Short Taper, High Skin Fade, Mid Fade, Low Fade, Burst Fade, Temple Fade, Drop Fade, Shadow Fade, Bald Fade |
| Classic Styled | Side Part, Comb Over, Slick Back, Pompadour, Quiff, Rockabilly, Line Up |
| Medium Length | Textured Crop, Edgar Cut, Mushroom Cut, Curtains, Middle Part, Shag, Wolf Cut, Bro Flow, Surfer Hair, Wavy, Messy |
| Undercut | Undercut, Disconnected, Textured, Faded Undercut |
| Long Hair | Flow, Long Layers, Man Bun, Top Knot, Half-Up Bun, Feathered |
| Curly & Textured | Curly, Afro, Defined Curls, Wash & Go, Coil Out, Twist Out, Hi-Top Fade, Flat Top, Jheri Curl, Perm |
| Braids & Locs | Cornrows, Box Braids, Viking Braids, Senegalese Twists, Kinky Twists, Dreadlocks, Locs, Two-Strand Twist |
| Mohawk & Punk | Mohawk, Faux Hawk, Faded Mohawk, Liberty Spikes |
| Spiky | Spiky, Textured Spiky |
| Cultural & Specialty | Two-Block, Bowl Cut, Mullet, Rattail, Chelsea, Blunt Cut |

---

## Cost Estimation

| Item | Cost |
|---|---|
| Template generation (77 front views, one-time) | ~RM13 |
| Template generation (308 images all angles, one-time) | ~RM54 |
| **Per client after templates exist** | **RM0** (local CPU only) |

Compare to Path A (Gemini per user): ~RM2/session × every client.

---

## Roadmap

- [ ] Face shape detection → recommend best styles per face shape
- [ ] Barbershop SaaS dashboard (admin panel, session history, booking link)
- [ ] Monthly subscription model (~RM300–400/month per barbershop)
- [ ] Cloud backend deployment (remove need to run local Python server)
- [ ] Style search and filtering

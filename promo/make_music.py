#!/usr/bin/env python3
"""
Generate an original, royalty-free upbeat track for the GuntingLab promo.

150 BPM (one beat = 0.4 s) so the scene cuts at 3.2 s, 5.6 s and 27.2 s land
on the beat. C major, I-V-vi-IV, bouncy pop: kick on 1 & 3, claps on 2 & 4,
offbeat chord stabs with sidechain pump, octave bass, and a pluck hook.

Sections (seconds):
  0.0 - 3.2   hook      kick, hats, stabs, bass
  3.2 - 5.6   build     drums drop out, riser + snare roll
  5.6 - 27.2  main      full groove + pluck hook
  27.2 - 30   outro     full groove, final chord rings out

Usage:  python promo/make_music.py [out.wav] [crashes] [duration] [build start,end] [final hit]
  e.g.  python promo/make_music.py out.wav 0,5.6,23.4,27.2 30 3.2,5.6 29.2
"""
import sys
import wave
from pathlib import Path

import numpy as np

SR = 44100
DUR = float(sys.argv[3]) if len(sys.argv) > 3 else 30.0
BUILD_S, BUILD_E = (float(x) for x in sys.argv[4].split(',')) if len(sys.argv) > 4 else (3.2, 5.6)
END = float(sys.argv[5]) if len(sys.argv) > 5 else 29.2
BEAT = 0.4
BAR = BEAT * 4
N = int(SR * DUR)
rng = np.random.default_rng(7)  # fixed seed: same track every run

def midi(n):  # midi note -> Hz
    return 440.0 * 2 ** ((n - 69) / 12)

# C - G - Am - F
CHORDS = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]
ROOTS = [36, 31, 33, 29]

def env(n, a=0.002, d=0.2, curve=1.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / a) * np.exp(-t / d * curve)
    return e

def add(buf, sig, t0):
    i = int(t0 * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i]

def saw(f, n, detune=(0.0,)):
    t = np.arange(n) / SR
    out = np.zeros(n)
    for d in detune:
        ph = (t * f * (1 + d)) % 1.0
        out += 2 * ph - 1
    return out / len(detune)

def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y

def highpass(x, cutoff):
    return x - lowpass(x, cutoff)

# ---- one-shot sounds -------------------------------------------------------
def kick():
    n = int(0.32 * SR); t = np.arange(n) / SR
    f = 50 + 110 * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env(n, 0.001, 0.12) * 1.0

def clap():
    n = int(0.22 * SR)
    noise = highpass(rng.standard_normal(n), 900)
    e = np.zeros(n)
    for k, off in enumerate((0.0, 0.011, 0.022)):
        i = int(off * SR)
        e[i:] += env(n - i, 0.0005, 0.012 if k < 2 else 0.07)
    return noise * e * 0.45

def hat(open_=False):
    n = int((0.16 if open_ else 0.04) * SR)
    noise = highpass(rng.standard_normal(n), 7000)
    return noise * env(n, 0.0005, 0.05 if open_ else 0.012) * (0.16 if open_ else 0.11)

def snare():
    n = int(0.12 * SR)
    noise = highpass(rng.standard_normal(n), 1500)
    return noise * env(n, 0.0005, 0.04) * 0.35

def crash():
    n = int(1.6 * SR)
    noise = highpass(rng.standard_normal(n), 4500)
    return noise * env(n, 0.001, 0.5) * 0.22

def stab(notes, length=0.16):
    n = int(length * SR)
    s = sum(saw(midi(m), n, (-0.006, 0.0, 0.007)) for m in notes) / len(notes)
    s = lowpass(s, 3200)
    return s * env(n, 0.003, 0.09) * 0.33

def bass(note, length):
    n = int(length * SR)
    s = saw(midi(note), n) * 0.6 + np.sin(2 * np.pi * midi(note) * np.arange(n) / SR) * 0.6
    s = lowpass(s, 600)
    return s * env(n, 0.004, length * 0.7) * 0.42

def pluck(note, length=0.22):
    n = int(length * SR); t = np.arange(n) / SR
    f = midi(note)
    s = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t))
    return s * env(n, 0.002, 0.09) * 0.26

def pad(notes, length):
    n = int(length * SR); t = np.arange(n) / SR
    s = sum(saw(midi(m), n, (-0.004, 0.005)) for m in notes) / len(notes)
    s = lowpass(s, 1800)
    e = np.minimum(1, t / 0.02) * np.exp(-t / 1.4)
    return s * e * 0.32

# ---- arrangement -----------------------------------------------------------
drums = np.zeros(N); music = np.zeros(N); fx = np.zeros(N)

def in_build(t):
    return BUILD_S <= t < BUILD_E

beats = int(DUR / BEAT)
for b in range(beats):
    t = b * BEAT
    if t >= END:
        break
    if not in_build(t):
        if b % 2 == 0:
            add(drums, kick(), t)
        else:
            add(drums, clap(), t)
        add(drums, hat(), t)
        add(drums, hat(open_=True), t + BEAT / 2)

# build: snare roll that speeds up + noise riser
t = BUILD_S
step = 0.2
while t < BUILD_E - 1e-6:
    add(drums, snare() * (0.4 + 0.6 * (t - BUILD_S) / (BUILD_E - BUILD_S)), t)
    if t >= round(BUILD_E - 0.8, 6):
        step = 0.1
    t += step
rn = int(round((BUILD_E - BUILD_S) * SR))
riser = highpass(rng.standard_normal(rn), 2500) * np.linspace(0, 1, rn) ** 2 * 0.2
add(fx, riser, BUILD_S)

CRASHES = [float(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else [0.0, 5.6, 23.4, 27.2]
for t0 in CRASHES:
    add(fx, crash(), t0)

# chords, bass, hook — bar by bar
HOOK = [0, None, 1, 2, None, 1, 2, 1]  # index into chord tones (+12), per 8th
bars = int(np.ceil(DUR / BAR))
for k in range(bars):
    t0 = k * BAR
    ci = k % 4
    chord, root = CHORDS[ci], ROOTS[ci]
    for e8 in range(8):
        t = t0 + e8 * BEAT / 2
        if t >= END:
            break
        build = in_build(t)
        # offbeat stabs
        if e8 % 2 == 1 and not build:
            add(music, stab(chord), t)
        # octave-bouncing bass on 8ths
        if not build:
            add(music, bass(root + (12 if e8 % 2 else 0), BEAT / 2 * 0.9), t)
        # pluck hook in the main section
        if BUILD_E <= t < END and HOOK[e8] is not None:
            add(music, pluck(chord[HOOK[e8]] + 12), t)
    if BUILD_S <= t0 < BUILD_E:
        add(music, pad(chord, BAR), t0)

# final chord ringing out on the logo
add(music, pad([60, 64, 67, 72], 2.0) * 1.3, END)
add(music, bass(36, 0.8), END)
add(drums, kick(), END)
add(fx, crash() * 0.8, END)

# sidechain pump on the music bus from the kicks
t = np.arange(N) / SR
phase = (t % (BEAT * 2)) / (BEAT * 2)
pump = 1 - 0.45 * np.exp(-((t % (BEAT * 2))) / 0.09)
pump[(t >= BUILD_S) & (t < BUILD_E)] = 1.0
music *= pump

mix = drums * 0.9 + music + fx
# fade the very end, then normalise to -1 dBFS peak
fade = int(0.35 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)
mix = np.tanh(mix * 1.2)
mix *= (10 ** (-1 / 20)) / np.max(np.abs(mix))

out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent / "video" / "assets" / "music.wav"
stereo = np.stack([mix, mix], axis=1)
with wave.open(str(out), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((stereo * 32767).astype("<i2").tobytes())
print(f"wrote {out} ({DUR:.0f}s, {SR} Hz)")

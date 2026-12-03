#!/usr/bin/env node
/**
 * Generates WAV sound files for the app UI.
 * Run once: node scripts/generate_sounds.js
 * Output:   assets/sounds/click.wav
 *           assets/sounds/swoosh.wav
 */
const fs   = require('fs');
const path = require('path');

const SAMPLE_RATE = 44100;
const OUT_DIR     = path.join(__dirname, '..', 'assets', 'sounds');

fs.mkdirSync(OUT_DIR, { recursive: true });

function buildWav(samples) {
  const dataBytes = samples.length * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  // RIFF header
  buf.write('RIFF',  0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE',  8);
  // fmt chunk
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16,          16);
  buf.writeUInt16LE(1,           20); // PCM
  buf.writeUInt16LE(1,           22); // mono
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 2, 28); // byte rate
  buf.writeUInt16LE(2,           32); // block align
  buf.writeUInt16LE(16,          34); // bits per sample
  // data chunk
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes,   40);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  return buf;
}

// ── Click: crisp digital "select" blip (war-game UI confirm) ──────────────────
// Two stacked tones with a quick pitch step up + a short noise transient for the
// mechanical "tick" attack. Blends sine with a touch of square for a digital edge.
function makeClick() {
  const dur = 0.08; // 80ms
  const n   = Math.floor(SAMPLE_RATE * dur);
  const samples = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t    = i / SAMPLE_RATE;
    const f    = t < 0.02 ? 1150 : 1720;          // low→high step = "select" feel
    const sine = Math.sin(2 * Math.PI * f * t);
    let  wave  = sine * 0.7 + Math.sign(sine) * 0.3; // digital timbre
    if (t < 0.0025) wave += (Math.random() * 2 - 1) * 0.5; // attack transient
    const env  = Math.exp(-t * 45);               // fast decay
    samples[i] = wave * env * 0.5;
  }
  return samples;
}

// ── Swoosh: rising sci-fi "confirm/engage" sweep (used on Start) ───────────────
// Exponential pitch rise 380→1600Hz with a bright saw-ish body and bell envelope.
function makeSwoosh() {
  const dur = 0.26; // 260ms
  const n   = Math.floor(SAMPLE_RATE * dur);
  const samples = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t   = i / SAMPLE_RATE;
    const pct = t / dur;
    const f   = 380 * Math.pow(1600 / 380, pct);  // exponential rise
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const sine = Math.sin(phase);
    const wave = sine * 0.8 + Math.sign(sine) * 0.2; // slight digital grit
    const env  = Math.sin(Math.PI * pct) * 0.5;      // smooth bell
    samples[i] = wave * env;
  }
  return samples;
}

fs.writeFileSync(path.join(OUT_DIR, 'click.wav'),  buildWav(makeClick()));
fs.writeFileSync(path.join(OUT_DIR, 'swoosh.wav'), buildWav(makeSwoosh()));

console.log('✓ assets/sounds/click.wav');
console.log('✓ assets/sounds/swoosh.wav');

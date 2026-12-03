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

// ── Click: short 900Hz sine burst with fast attack/decay envelope ─────────────
function makeClick() {
  const dur = 0.055; // 55ms
  const n   = Math.floor(SAMPLE_RATE * dur);
  const freq = 900;
  const samples = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t    = i / SAMPLE_RATE;
    const env  = Math.exp(-t * 55);              // fast exponential decay
    const wave = Math.sin(2 * Math.PI * freq * t);
    samples[i] = wave * env * 0.6;
  }
  return samples;
}

// ── Swoosh: frequency sweep 900→150Hz with gentle attack & tail ───────────────
function makeSwoosh() {
  const dur = 0.22; // 220ms
  const n   = Math.floor(SAMPLE_RATE * dur);
  const samples = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t    = i / SAMPLE_RATE;
    const pct  = t / dur;
    const freq = 900 * Math.pow(150 / 900, pct); // exponential sweep down
    const env  = Math.sin(Math.PI * pct) * 0.5;  // smooth bell envelope
    // integrate phase properly for clean frequency sweep
    samples[i] = Math.sin(
      2 * Math.PI * (900 * dur / Math.log(150 / 900)) *
      (Math.pow(150 / 900, pct) - 1)
    ) * env;
  }
  return samples;
}

fs.writeFileSync(path.join(OUT_DIR, 'click.wav'),  buildWav(makeClick()));
fs.writeFileSync(path.join(OUT_DIR, 'swoosh.wav'), buildWav(makeSwoosh()));

console.log('✓ assets/sounds/click.wav');
console.log('✓ assets/sounds/swoosh.wav');

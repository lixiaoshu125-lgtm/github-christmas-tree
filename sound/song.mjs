// ---------------------------------------------------------------------------
// sound/song.mjs
// One song of 38 s: the chorus of Jingle Bells, made by code.
// Plain node, no packages, no recordings, fixed seed. Never plays anything.
//   node sound/song.mjs [outdir]
// Writes song38.wav (the whole song), song15.wav (the first 15 s, the old
// fade to silence) and song_sleigh.wav (only the sleigh bells, dry and hall).
//   node sound/song.mjs [outdir] long
// Writes only song67.wav: the same first 15 s, then the verse and the full
// chorus of Jingle Bells in the part B sound - 67.0 s, peak -3 dB.
// 38.0 s, or 67.0 s in long mode: stereo, 48 kHz, 16 bit. C major, 160 bpm,
// a quarter = 0.375 s, a bar = 1.5 s. The tune is from 1857 and free; only
// the melody is used.
// ---------------------------------------------------------------------------

import fs from 'node:fs';
import path from 'node:path';

const OUTDIR = process.argv[2] || '.';
const LONG = process.argv[3] === 'long';
const OUT38 = path.join(OUTDIR, 'song38.wav');
const OUT15 = path.join(OUTDIR, 'song15.wav');
const OUTSL = path.join(OUTDIR, 'song_sleigh.wav');
const OUT67 = path.join(OUTDIR, 'song67.wav');

const SR = 48000;
const DUR = LONG ? 67.0 : 38.0;     // the whole song knows its own length
const N = Math.round(SR * DUR);
const Q = 0.375;          // one quarter, 160 beats a minute
const BAR = 4 * Q;        // one bar, 1.5 s
const barOf = (t) => Math.min(25, Math.floor(t / BAR) + 1);

// fixed seed: the same file every time. 1857 - the year of the tune.
function mulberry32(a) {
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 0x6d2b79f5);
    t = (t + Math.imul(t ^ (t >>> 7), 0x6d2b79f5)) | 0;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(1857);
const rr = (lo, hi) => lo + (hi - lo) * rnd();

const db = (x) => 10 ** (x / 20);
const midi = (m) => 440 * 2 ** ((m - 69) / 12);
const smooth = (x) => x * x * (3 - 2 * x);   // 0..1 with no click
const panGains = (p) => {                     // equal power pan, -1 left .. 1 right
  const th = (p + 1) * Math.PI / 4;
  return [Math.cos(th), Math.sin(th)];
};

const DBG = !!process.env.JDBG;
const stat = (a, b, ch = L) => {               // debug only: peak and RMS of one channel
  let s = 0, c = 0, pk = 0;
  for (let i = Math.round(a * SR); i < Math.round(b * SR) && i < N; i++) { const v = ch[i]; s += v * v; c++; if (Math.abs(v) > pk) pk = v; }
  return `peak ${(20 * Math.log10(Math.max(1e-12, pk))).toFixed(1)} rms ${(10 * Math.log10(Math.max(1e-12, s / Math.max(1, c)))).toFixed(1)}`;
};

// ---------------------------------------------------------------------------
// bell / glockenspiel / music box: inharmonic partials 1, 2.76, 5.4, 8.9
// fast 2 ms start, the high ones die faster, strength of each varies a bit.
// exact = true: no random shift in time and no random detune, the note sits
// exactly on its written pitch and its written start - the melody needs that.
// ---------------------------------------------------------------------------
const RATIO = [1, 2.76, 5.4, 8.9];

function addBell(L, R, t0, freq, dur, amp, pan, taus, base, exact = false, relSec = 0.045, attack = 0.002) {
  const off = Math.max(0, Math.round(t0 * SR)) + (exact ? 0 : Math.round(rr(-0.8, 0.8)));
  const maxTau = Math.max(...taus);
  const iEnd = Math.min(N, Math.round((t0 + dur + maxTau * 6) * SR));
  const [gL, gR] = panGains(pan);
  const detune = exact ? 1 : 1 + rr(-0.0013, 0.0013);
  const at = SR * attack;                     // the start, never a click
  const rel = SR * relSec;                    // tiny release, never a click
  const endT = SR * dur;
  const nP = base.length;                       // as many partials as given, no undefined

  const parts = [];
  for (let k = 0; k < nP; k++) {
    parts.push({
      w: 2 * Math.PI * freq * detune * RATIO[k] * (exact ? 1 : 1 + rr(-0.0009, 0.0009)),
      am: base[k] * (exact ? 1 : rr(0.86, 1.15)),
      dec: Math.exp(-1 / (taus[k] * (exact ? 1 : rr(0.92, 1.09)) * SR)),
    });
  }

  for (let i = off; i < iEnd; i++) {
    const t = i - off;
    let env = t < at ? smooth(t / at) : 1;
    if (t > endT) {
      const f = 1 - (t - endT) / rel;
      if (f <= 0) break;
      env *= f;
    }
    let s = 0;
    for (let k = 0; k < nP; k++) {
      const p = parts[k];
      s += p.am * Math.sin(p.w * t / SR);
      p.am *= p.dec;
    }
    if (s === 0) continue;
    L[i] += s * amp * env * gL;
    R[i] += s * amp * env * gR;
  }
}

// glockenspiel: bright, clean, medium decay
// a little rounder than before: 4 ms start, the two high partials at half.
const glock = (L, R, t, m, dur, a, p = 0, exact = false, relSec = 0.045) =>
  addBell(L, R, t, midi(m), dur, a, p, [1.35, 0.52, 0.26, 0.11], [1, 0.46, 0.145, 0.065], exact, relSec, 0.004);

// music box: softer, pluckier, second voice
// exact = true: dead on the written time and pitch, for the tune of part B.
const BOX_TAU = [0.85, 0.36, 0.17, 0.07];
// part B: the whole notes of the box ring a little longer, 1.5 s instead of 0.85
const BOX_TAU_B = [1.5, 0.63, 0.30, 0.12];
const box = (L, R, t, m, dur, a, p = 0, exact = false, relSec = 0.045, taus = BOX_TAU) =>
  addBell(L, R, t, midi(m), dur, a, p, taus, [1, 0.56, 0.27, 0.09], exact, relSec);

// tiny sparkle / twinkle: very short, high, gentle on the top partials
// The twinkle now carries nothing above 4 kHz: every partial over that is
// dropped, so the sparkle is soft and round, never a hard chh.
const TWINKLE_MAX = 4000;
const twinkle = (L, R, t, m, a, p) => {
  const f = midi(m);
  const taus = [], base = [];
  for (let k = 0; k < 4; k++) {
    if (f * RATIO[k] > TWINKLE_MAX) continue;
    taus.push([0.75, 0.30, 0.15, 0.06][k]);
    base.push([1, 0.30, 0.10, 0.03][k]);
  }
  if (!taus.length) return;
  addBell(L, R, t, f, 0.35, a, p, taus, base);
};

// soft deep bell
const deepBell = (L, R, t, m, dur, a) =>
  addBell(L, R, t, midi(m), dur, a, 0, [5.2, 2.0, 0.8, 0.28], [1, 0.40, 0.20, 0.08]);

// ---------------------------------------------------------------------------
// warm pad, a few detuned sines, slow start (from make.mjs)
// ---------------------------------------------------------------------------
function addPad(L, R, t0, freq, dur, amp, pan, attack = 0.45, release = 0.4) {
  const i0 = Math.max(0, Math.round(t0 * SR));
  const iEnd = Math.min(N, Math.round((t0 + dur + release) * SR));
  const [gL, gR] = panGains(pan);
  const v = [
    { r: 1, g: 0.50 },
    { r: 1.00045, g: 0.26 },
    { r: 0.99952, g: 0.24 },
    { r: 2.0, g: 0.07 },                      // whisper of an octave, for warmth
  ];
  const w = v.map((x) => 2 * Math.PI * freq * x.r);
  const at = SR * attack, rel = SR * release, endT = SR * dur;
  const am = v.map((x) => x.g * amp);
  for (let i = i0; i < iEnd; i++) {
    const t = i - i0;
    let env = t < at ? smooth(t / at) : 1;
    if (t > endT) {
      const f = 1 - (t - endT) / rel;
      if (f <= 0) break;
      env *= f;
    }
    let s = 0;
    for (let k = 0; k < 4; k++) s += am[k] * Math.sin(w[k] * t / SR);
    L[i] += s * env * gL;
    R[i] += s * env * gR;
  }
}

// ---------------------------------------------------------------------------
// bass: round and soft, a fundamental with a little warm body. Every partial
// really decays: the level falls to about a third in 0.8 s, not in one sample.
// ---------------------------------------------------------------------------
function addBass(L, R, t0, freq, dur, amp, attack = 0.018, release = 0.09) {
  const i0 = Math.max(0, Math.round(t0 * SR));
  const iEnd = Math.min(N, Math.round((t0 + dur + release) * SR));
  const v = [{ r: 1, g: 1.00 }, { r: 2, g: 0.30 }, { r: 3, g: 0.11 }, { r: 4, g: 0.04 }];
  // seconds to fall to 1/e: about 0.8 s for the fundamental, faster above
  const tau = [0.80, 0.60, 0.45, 0.30];
  const dec = tau.map((x) => Math.exp(-1 / (x * SR)));   // per sample, so it is a real decay
  const w = v.map((x) => 2 * Math.PI * freq * x.r);
  const am = v.map((x) => x.g * amp);
  const at = SR * attack, rel = SR * release, endT = SR * dur;
  for (let i = i0; i < iEnd; i++) {
    const t = i - i0;
    let env = t < at ? smooth(t / at) : 1;
    if (t > endT) {
      const f = 1 - (t - endT) / rel;
      if (f <= 0) break;
      env *= f;
    }
    let s = 0;
    for (let k = 0; k < 4; k++) {
      s += am[k] * Math.sin(w[k] * t / SR);
      am[k] *= dec[k];
    }
    L[i] += s * env;
    R[i] += s * env;
  }
}

// ---------------------------------------------------------------------------
// choir: "aah". Detuned voices, every voice carries harmonics shaped by two
// formants near 700 and 1100 Hz, a slow attack, a light tremolo.
// ---------------------------------------------------------------------------
function addChoir(L, R, t0, freq, dur, amp, pan, attack = 0.45, release = 0.7) {
  const i0 = Math.max(0, Math.round(t0 * SR));
  const iEnd = Math.min(N, Math.round((t0 + dur + release) * SR));
  const [gL, gR] = panGains(pan);
  const voices = [
    { r: 1.0000, g: 0.30, tr: 4.1, ph: 0.0 },
    { r: 1.0008, g: 0.24, tr: 4.7, ph: 1.7 },
    { r: 0.9992, g: 0.24, tr: 3.7, ph: 3.2 },
    { r: 2.0000, g: 0.06, tr: 5.2, ph: 4.6 },   // a whisper of the octave
  ];
  // two formants for the "aah", rolled off high so the pad stays warm
  const formant = (f) => {
    const a = Math.exp(-(((f - 700) / 260) ** 2));
    const b = 0.62 * Math.exp(-(((f - 1100) / 300) ** 2));
    return (0.42 + a + b) * Math.exp(-((f / 1700) ** 2));
  };
  const at = SR * attack, rel = SR * release, endT = SR * dur;
  const vs = voices.map((v) => ({
    h: (() => {
      const out = [];
      let sum = 0;
      for (let k = 1; k * freq < 3000 && k <= 8; k++) {
        const a = formant(k * freq) / k;        // natural harmonic roll-off
        out.push({ w: 2 * Math.PI * freq * v.r * k, a: a * v.g * amp });
        sum += a;
      }
      out.forEach((x) => (x.a /= sum));
      return out;
    })(),
    tr: 2 * Math.PI * v.tr, ph: v.ph,
  }));
  for (let i = i0; i < iEnd; i++) {
    const t = i - i0;
    let env = t < at ? smooth(t / at) : 1;
    if (t > endT) {
      const f = 1 - (t - endT) / rel;
      if (f <= 0) break;
      env *= f;
    }
    let s = 0;
    for (const v of vs) {
      const trm = 1 + 0.06 * Math.sin(v.tr * t / SR + v.ph);   // light tremolo
      for (const h of v.h) s += h.a * Math.sin(h.w * t / SR);
      s *= trm;
    }
    L[i] += s * env * gL;
    R[i] += s * env * gR;
  }
}

// ---------------------------------------------------------------------------
// sleigh bells: now only one soft touch on the first beat of a bar. The
// hard "chh" is gone: partials and noise live between 1.5 and 3 kHz, and the
// whole track is rolled off steeply above 3 kHz (24 dB per octave and more).
// ---------------------------------------------------------------------------
const lpCoef = (hz) => 1 - Math.exp(-2 * Math.PI * hz / SR);

// biquad, direct form 2, and a 4th order band through it
function biquad(x, out, type, hz, q = 0.7071) {
    const w = 2 * Math.PI * hz / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q);
    let b0, b1, b2;
    if (type === 'lp') { b0 = b2 = (1 - c) / 2; b1 = 1 - c; }
    else { b0 = b2 = (1 + c) / 2; b1 = -(1 + c); }
    const a0 = 1 + al, a1 = -2 * c / a0, a2 = (1 - al) / a0;
    b0 /= a0; b1 /= a0; b2 /= a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const v = x[i];
      const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = v; y2 = y1; y1 = y;
      out[i] = y;
    }
}
function bandPass(src, lo, hi) {
    let a = new Float32Array(src.length), b = new Float32Array(src.length);
    biquad(src, a, 'hp', lo); biquad(a, b, 'hp', lo);
    biquad(b, a, 'lp', hi); biquad(a, b, 'lp', hi);
    return b;
}
// a chain of lowpasses: each stage is 12 dB per octave, so 3 stages are
// 36 dB per octave - everything above 3 kHz falls away very steeply.
function lowPassChain(src, hz, stages = 3) {
  let a = src, b = new Float32Array(N);
  for (let k = 0; k < stages; k++) {
    biquad(a, b, 'lp', hz);
    const c = new Float32Array(N); c.set(b); a = c;
  }
  return a;
}

// the soft bed of the sleigh bells: one band of noise, 1.5 to 2.9 kHz, two
// decorrelated ears, gated by every touch
// the noise lives only under the touches, well before 15 s, so it is made
// over a fixed length: the random stream of the rest of the song must not
// move when the song gets longer.
const SLN = Math.min(N, Math.round(38.0 * SR));
const sleighN = (() => {
  const out = [];
  for (let side = 0; side < 2; side++) {
    const n = new Float32Array(SLN);
    for (let i = 0; i < SLN; i++) n[i] = rnd() - 0.5;
    const b = bandPass(n, 1500, 2900);
    let s = 0;
    for (let i = 0; i < SLN; i++) s += b[i] * b[i];
    const g = 0.34 / Math.max(1e-9, Math.sqrt(s / SLN));   // fixed, so the mix is stable
    const full = new Float32Array(N);
    for (let i = 0; i < SLN; i++) full[i] = b[i] * g;
    out.push(full);
  }
  return out;
})();

// one soft touch: slow 17 ms start, partials only between 1.5 and 2.9 kHz,
// a light shake, nothing that hurts the ear.
function addSleigh(L, R, t0, amp, dur, pan, tau = 0.075, tail = 0.30, shakeHz = 6.2, ring = [0.022, 0.060]) {
  const off = Math.max(0, Math.round(t0 * SR));
  const iEnd = Math.min(N, Math.round((t0 + dur + tail) * SR));
  const [gL, gR] = panGains(pan);
  const at = 0.017;                             // 17 ms attack, in seconds
  const ph1 = rr(0, 2 * Math.PI), ph2 = rr(0, 2 * Math.PI);
  const parts = [];
  for (let k = 0; k < 12; k++) {                // a few small, soft jingles
    parts.push({
      w: 2 * Math.PI * rr(1500, 2900),
      a: rr(0.20, 1.0),
      d: Math.exp(-1 / (rr(ring[0], ring[1]) * SR)),
      ph: rr(0, 2 * Math.PI),
      fr: rr(9, 26), fp: rr(0, 2 * Math.PI), fa: rr(0.06, 0.22),  // gentle flutter
    });
  }
  for (let i = off; i < iEnd; i++) {
    const t = (i - off) / SR;                   // seconds: dur, tail, tau, shakeHz are too
    if (t > dur + tail) break;
    let env = t < at ? smooth(t / at) : Math.exp(-(t - at) / tau);
    env *= 1 + 0.18 * Math.sin(2 * Math.PI * shakeHz * t + ph1)
             + 0.07 * Math.sin(2 * Math.PI * 11.3 * t + ph2);   // the shake itself
    if (env < 1e-4) continue;
    let s = 0;
    for (let k = 0; k < 12; k++) {
      const p = parts[k];
      s += p.a * Math.sin(p.w * t + p.ph + p.fa * Math.sin(2 * Math.PI * p.fr * t + p.fp));
      p.a *= p.d;
    }
    const v = (0.55 * s + 1.15 * sleighN[0][i]) * env * amp;
    const v2 = (0.55 * s + 1.15 * sleighN[1][i]) * env * amp;
    L[i] += v * gL;
    R[i] += v2 * gR;
  }
}

// the sleigh bells live on their own track, so they can be measured apart
const SL = new Float32Array(N), SR_ = new Float32Array(N);

// one number for the whole level of part B, so it all moves together
const PB = 0.72;

// ---------------------------------------------------------------------------
// a warm small hall: several delay lines, each damped in its feedback loop
// ---------------------------------------------------------------------------
function hall(L, R, send) {
  const lines = [
    { d: 137, fb: 0.70, damp: 0.42, pan: -0.65 },
    { d: 181, fb: 0.68, damp: 0.40, pan: -0.35 },
    { d: 227, fb: 0.66, damp: 0.38, pan: 0.10 },
    { d: 271, fb: 0.63, damp: 0.36, pan: 0.45 },
    { d: 331, fb: 0.60, damp: 0.32, pan: -0.20 },
    { d: 389, fb: 0.57, damp: 0.30, pan: 0.65 },
    { d: 449, fb: 0.54, damp: 0.27, pan: -0.50 },
    { d: 521, fb: 0.50, damp: 0.25, pan: 0.30 },
  ];
  const outL = new Float32Array(N), outR = new Float32Array(N);
  for (const ln of lines) {
    const len = Math.round(ln.d / 1000 * SR);
    const buf = new Float32Array(len);
    let y = 0;                                    // the damped tail
    const [gL, gR] = panGains(ln.pan);
    for (let i = 0; i < N; i++) {
      const inL = L[i] + 0.35 * R[i], inR = R[i] + 0.35 * L[i];
      const x = (inL + inR) * 0.5 * send;
      const idx = i % len;
      y += ln.damp * (buf[idx] * ln.fb - y);      // damping: highs fall away
      buf[idx] = y + x;
      outL[i] += buf[idx] * gL;
      outR[i] += buf[idx] * gR;
    }
  }
  return { L: outL, R: outR };
}

// ---------------------------------------------------------------------------
// the composition: dry events, then the hall, then the mix and the level
// ---------------------------------------------------------------------------
const L = new Float32Array(N), R = new Float32Array(N);

// the opening, 0 .. 1.5 s: two soft low bells and a light, slow chord C E G
// under them. Calm and warm, no sleigh bells at all here.
{
  deepBell(L, R, 0.0, 48, 3.2, 0.050);            // C3, soft and low
  deepBell(L, R, 0.75, 43, 3.0, 0.040);           // G2, answering it
  for (let i = 0; i < 3; i++) {                   // the light chord under it
    const [m, a, p] = [[60, 0.016, -0.3], [64, 0.014, 0.0], [67, 0.012, 0.3]][i];
    addPad(L, R, 0.15, midi(m), 1.7, a, p, 0.5, 0.5);
  }
}

// the melody, as written. t, midi, length in quarters. C5 = 72.
const MELODY = [
  // bar 1
  [1.5000, 76, 1], [1.8750, 76, 1], [2.2500, 76, 2],
  // bar 2
  [3.0000, 76, 1], [3.3750, 76, 1], [3.7500, 76, 2],
  // bar 3
  [4.5000, 76, 1], [4.8750, 79, 1], [5.2500, 72, 1.5], [5.8125, 74, 0.5],
  // bar 4
  [6.0000, 76, 4],
  // bar 5
  [7.5000, 77, 1], [7.8750, 77, 1], [8.2500, 77, 1.5], [8.8125, 77, 0.5],
  // bar 6
  [9.0000, 77, 1], [9.3750, 76, 1], [9.7500, 76, 1], [10.1250, 76, 0.5], [10.3125, 76, 0.5],
  // bar 7
  [10.5000, 79, 1], [10.8750, 79, 1], [11.2500, 77, 1], [11.6250, 74, 1],
  // bar 8
  [12.0000, 72, 4],
];

// the glockenspiel: clear and in front, dead on the written time, and damped
// by the next note, so repeated notes are heard one by one
const melAmp = [0.128, 0.142, 0.155, 0.165, 0.176, 0.184, 0.192, 0.200];
for (let k = 0; k < MELODY.length; k++) {
  const [t, m, q] = MELODY[k];
  const next = k + 1 < MELODY.length ? MELODY[k + 1][0] : DUR;
  const gate = Math.max(0.03, Math.min(q * Q, next - t - 0.008));  // damped as the next begins
  const a = melAmp[Math.min(melAmp.length - 1, barOf(t) - 1)];
  const p = barOf(t) % 2 ? -0.05 : 0.05;          // barely off centre, still front
  glock(L, R, t, m, gate, a, p, true, 0.012);
  // from bar 5 on, softly one octave higher
  if (t >= 4.5 + BAR) glock(L, R, t, m + 12, gate, a * 0.33, -p, true, 0.012);
}

// sleigh bells: the hard "chh" is gone. Nothing at all from 0 to 1.5 s, then
// one soft touch on the first beat of every bar, only up to 12.0 s - no
// touches on the other beats or the eighths, and no long shake at 12 s.
// About 14 dB weaker than the old ones; they live on their own track.
{
  const perBar = [0.030, 0.031, 0.033, 0.034, 0.035, 0.036, 0.037];   // bars 2..8
  for (let b = 1; b <= 7; b++) {                   // the first beat of bars 2..8
    const t = b * BAR;
    addSleigh(SL, SR_, t, perBar[b - 1], rr(0.10, 0.14), b % 2 ? -0.22 : 0.22);
  }
}
// and everything above 3 kHz falls away steeply: 3 stages = 36 dB per octave
{
  const cl = lowPassChain(SL, 3000, 3), cr = lowPassChain(SR_, 3000, 3);
  SL.set(cl); SR_.set(cr);
}
if (DBG) console.log('after sleigh   ', '0-1.5', stat(0, 1.5), '| 3-12', stat(3, 12), '| 12-12.3', stat(12, 12.3));

// the harmony of every bar: bass root, bass fifth, music box chord, choir
const PROG = [
  { bass: 36, fifth: 43, box: [60, 64, 67], choir: null },            // bar 1  C
  { bass: 36, fifth: 43, box: [60, 64, 67], choir: null },            // bar 2  C
  { bass: 36, fifth: 43, box: [60, 64, 67], choir: null },            // bar 3  C
  { bass: 36, fifth: 43, box: [60, 64, 67], choir: null },            // bar 4  C
  { bass: 41, fifth: 48, box: [57, 60, 65], choir: [53, 57, 60] },   // bar 5  F
  { bass: 36, fifth: 43, box: [60, 64, 67], choir: [48, 52, 55] },   // bar 6  C
  { bass: 43, fifth: 50, box: [55, 59, 62, 65], choir: [55, 59, 62, 65] }, // bar 7 G7
  { bass: 36, fifth: 43, box: [60, 64, 67], choir: [48, 52, 55, 60] },     // bar 8 C
];

// bars 3 and 4: soft music box chords on beats 1 and 3
for (let b = 2; b < 4; b++) {
  const bar = b * BAR;
  const amp = 0.042 + 0.004 * b;
  for (let s = 0; s < 2; s++) {
    PROG[b].box.forEach((m, i) =>
      box(L, R, bar + s * 2 * Q, m, 1.0, amp * (1 - 0.10 * i), -0.45 + 0.45 * i));
  }
}

// from bar 5: bass on beats 1 and 3, the chords, and the warm choir pad
for (let b = 4; b < 8; b++) {
  const bar = b * BAR;
  const full = 1 + 0.10 * (b - 4);               // fuller, bar by bar
  const last = b === 7;
  addBass(L, R, bar, midi(PROG[b].bass), last ? 1.6 : 0.75, 0.052 * full);
  addBass(L, R, bar + 2 * Q, midi(PROG[b].fifth), last ? 2.2 : 0.75, 0.036 * full);
  for (let s = 0; s < 2; s++) {
    PROG[b].box.forEach((m, i) =>
      box(L, R, bar + s * 2 * Q, m, 0.9, 0.052 * full * (1 - 0.10 * i), -0.45 + 0.45 * i));
  }
  const chAmp = (b === 6 ? 0.036 : 0.028) * full;   // fuller in bar 7
  const chDur = last ? 2.7 : 1.6;
  PROG[b].choir.forEach((m, i) =>
    addChoir(L, R, bar, midi(m), chDur, chAmp * (1 - 0.08 * i), -0.35 + 0.35 * i, 0.42, last ? 1.2 : 0.6));
}

// a few soft twinkles as the tree grows, from the middle of the piece on
for (let k = 0; k < 14; k++) {
  const t = 7.8 + rr(0, 3.6);
  twinkle(L, R, t, rr(89, 97), rr(0.003, 0.0065), rr(-0.8, 0.8));
}

// 12.0 s: the last C with the full chord C E G C, one deep soft bell under it
// and a rising shimmer of tiny bells for one second - the star lights up.
// Half as loud as before, and the C keeps ringing into the first bar of part B.
{
  const t0 = 12.0;
  glock(L, R, t0, 72, 4.0, 0.200, 0.0, true, 0.012);   // rings out into 16.0 s
  for (const [m, a, p] of [[60, 0.098, -0.35], [64, 0.094, -0.10], [67, 0.090, 0.10], [72, 0.072, 0.35]])
    glock(L, R, t0, m, 3.6, a, p, false, 0.012);
  deepBell(L, R, t0, 36, 4.6, 0.080);            // C2, soft and deep
  addPad(L, R, t0, midi(36), 2.8, 0.028, 0.0, 0.5, 0.9);   // warm body under it
  for (let k = 0; k < 14; k++) {                 // a few soft sparkles, rising for 0.5 s
    const t = t0 + 0.02 + k * rr(0.038, 0.062);
    const up = k / 14;
    twinkle(L, R, t, 90 + up * 16 + rr(-1, 1), 0.013 * (1 - 0.7 * up), rr(-0.9, 0.9) * (0.3 + 0.7 * up));
  }
}

// ---------------------------------------------------------------------------
// part B. Only three layers: the same tune on the music box, one long quiet
// chord per bar, one bass note at the start of the bar. No bells, no sleigh,
// no sparkle. A few dB quieter than the loud part A. The short song: 15 .. 38.
// The long song: verse, chorus, verse, chorus, chorus, 16.0 .. 76.0.
// ---------------------------------------------------------------------------
// one quiet chord per bar, soft crossfades, C3 .. C4
const CH_B = { C: [60, 64, 67], F: [57, 60, 65], G: [55, 59, 62], G7: [55, 59, 62, 65] };
const ROOT_B = { C: 36, F: 41, G: 43, G7: 43 };   // the G7 bass stays G, as repaired

if (!LONG) {
  // the tune, as written: t, midi, length in quarters. One octave up from
  // the singing version, soft and clear on the box.
  const NOTES_B = [
    // bar 1, 16.0
    [16.0000, 67, 1], [16.3750, 76, 1], [16.7500, 74, 1], [17.1250, 72, 1],
    // bar 2, 17.5
    [17.5000, 67, 4],
    // bar 3, 19.0
    [19.0000, 67, 1], [19.3750, 76, 1], [19.7500, 74, 1], [20.1250, 72, 1],
    // bar 4, 20.5
    [20.5000, 69, 4],
    // bar 5, 22.0
    [22.0000, 69, 1], [22.3750, 77, 1], [22.7500, 76, 1], [23.1250, 74, 1],
    // bar 6, 23.5
    [23.5000, 71, 4],
    // bar 7, 25.0
    [25.0000, 79, 1], [25.3750, 79, 1], [25.7500, 77, 1], [26.1250, 74, 1],
    // bar 8, 26.5
    [26.5000, 76, 4],
    // bar 9, 28.0 - the second line begins, nothing jumps here
    [28.0000, 76, 1], [28.3750, 79, 1], [28.7500, 72, 1.5], [29.3125, 74, 0.5],
    // bar 10, 29.5
    [29.5000, 76, 4],
    // bar 11, 31.0
    [31.0000, 77, 1], [31.3750, 77, 1], [31.7500, 77, 1.5], [32.3125, 77, 0.5],
    // bar 12, 32.5 - jingle bells, jingle bells, the quick one
    [32.5000, 77, 1], [32.8750, 76, 1], [33.2500, 76, 1], [33.6250, 76, 0.5], [33.8125, 76, 0.5],
    // bar 13, 34.0
    [34.0000, 79, 1], [34.3750, 79, 1], [34.7500, 77, 1], [35.1250, 74, 1],
    // bar 14, 35.5 - the last C, ringing out to the end
    [35.5000, 72, 4],
  ];
  const CHORDS_B = ['C', 'C', 'C', 'F', 'F', 'G', 'G7', 'C', 'C', 'C', 'F', 'C', 'G7', 'C'];

  // 15 .. 16 s: the last C of part A still rings; a very light C chord under it,
  // so the two parts join without a gap or a jump
  {
    [60, 64, 67].forEach((m, i) =>
      addPad(L, R, 15.0, midi(m), 1.0, 0.008 * (1 - 0.1 * i), -0.2 + 0.2 * i, 0.5, 0.4));
  }

  // the long quiet chord and the bass, one of each per bar
  for (let k = 0; k < 14; k++) {
    const t = 16.0 + k * BAR;
    const last = k === 13;
    addBass(L, R, t, midi(ROOT_B[CHORDS_B[k]]), last ? 2.5 : 1.35, 0.044 * PB);
    // the chord under the tune: 5 dB stronger than before, and even over the
    // whole bar - a short start, full all the way through, the next one already
    // in when it goes, so nothing falls away between the long notes
    CH_B[CHORDS_B[k]].forEach((m, i) =>
      addPad(L, R, t, midi(m), last ? 2.5 : 1.5, 0.0232 * PB * (1 - 0.08 * i), -0.3 + 0.3 * i, 0.10, 0.30));
  }

  // the tune on the music box, dead on the written times and pitches, damped
  // by the next note like a real box
  for (let k = 0; k < NOTES_B.length; k++) {
    const [t, m, q] = NOTES_B[k];
    const next = k + 1 < NOTES_B.length ? NOTES_B[k + 1][0] : DUR;
    const gate = Math.max(0.03, Math.min(q * Q, next - t - 0.012));
    const p = k % 2 ? -0.12 : 0.12;                 // barely off centre
    box(L, R, t, m, gate, 0.135 * PB, p, true, 0.03, BOX_TAU_B);
  }
  if (DBG) console.log('after part B   ', '3-12', stat(3, 12), '| 16-35', stat(16, 35));
} else {
  // 15 .. 16 s: the same bridge as in the short song - the last C of part A
  // still rings; a very light C chord under it joins the two parts
  {
    [60, 64, 67].forEach((m, i) =>
      addPad(L, R, 15.0, midi(m), 1.0, 0.008 * (1 - 0.1 * i), -0.2 + 0.2 * i, 0.5, 0.4));
  }

  // the verse: exactly the first 8 bars of NOTES_B, as offsets inside a section
  const V = [
    [0.0000, 67, 1], [0.3750, 76, 1], [0.7500, 74, 1], [1.1250, 72, 1],
    [1.5000, 67, 4],
    [3.0000, 67, 1], [3.3750, 76, 1], [3.7500, 74, 1], [4.1250, 72, 1],
    [4.5000, 69, 4],
    [6.0000, 69, 1], [6.3750, 77, 1], [6.7500, 76, 1], [7.1250, 74, 1],
    [7.5000, 71, 4],
    [9.0000, 79, 1], [9.3750, 79, 1], [9.7500, 77, 1], [10.1250, 74, 1],
    [10.5000, 76, 4],
  ];
  const CH_V = ['C', 'C', 'C', 'F', 'F', 'G', 'G7', 'C'];
  // the full chorus: 16 bars, the two quick jingle bars twice, then the lines
  const C16 = [
    // 1  28.0
    [0.0000, 76, 1], [0.3750, 76, 1], [0.7500, 76, 2],
    // 2  29.5
    [1.5000, 76, 1], [1.8750, 76, 1], [2.2500, 76, 2],
    // 3  31.0
    [3.0000, 76, 1], [3.3750, 79, 1], [3.7500, 72, 1.5], [4.3125, 74, 0.5],
    // 4  32.5
    [4.5000, 76, 4],
    // 5  34.0
    [6.0000, 77, 1], [6.3750, 77, 1], [6.7500, 77, 1.5], [7.3125, 77, 0.5],
    // 6  35.5
    [7.5000, 77, 1], [7.8750, 76, 1], [8.2500, 76, 1], [8.6250, 76, 0.5], [8.8125, 76, 0.5],
    // 7  37.0
    [9.0000, 76, 1], [9.3750, 74, 1], [9.7500, 74, 1], [10.1250, 76, 1],
    // 8  38.5
    [10.5000, 74, 2], [11.2500, 79, 2],
    // 9  40.0
    [12.0000, 76, 1], [12.3750, 76, 1], [12.7500, 76, 2],
    // 10 41.5
    [13.5000, 76, 1], [13.8750, 76, 1], [14.2500, 76, 2],
    // 11 43.0
    [15.0000, 76, 1], [15.3750, 79, 1], [15.7500, 72, 1.5], [16.3125, 74, 0.5],
    // 12 44.5
    [16.5000, 76, 4],
    // 13 46.0
    [18.0000, 77, 1], [18.3750, 77, 1], [18.7500, 77, 1.5], [19.3125, 77, 0.5],
    // 14 47.5
    [19.5000, 77, 1], [19.8750, 76, 1], [20.2500, 76, 1], [20.6250, 76, 0.5], [20.8125, 76, 0.5],
    // 15 49.0
    [21.0000, 79, 1], [21.3750, 79, 1], [21.7500, 77, 1], [22.1250, 74, 1],
    // 16 50.5
    [22.5000, 72, 4],
  ];
  const CH_C16 = ['C', 'C', 'C', 'C', 'F', 'C', 'G', 'G7',
                  'C', 'C', 'C', 'C', 'F', 'C', 'G7', 'C'];
  // the ending: bars 9 .. 16 of the chorus once more, as offsets of its own
  const END = [
    [0.0000, 76, 1], [0.3750, 76, 1], [0.7500, 76, 2],
    [1.5000, 76, 1], [1.8750, 76, 1], [2.2500, 76, 2],
    [3.0000, 76, 1], [3.3750, 79, 1], [3.7500, 72, 1.5], [4.3125, 74, 0.5],
    [4.5000, 76, 4],
    [6.0000, 77, 1], [6.3750, 77, 1], [6.7500, 77, 1.5], [7.3125, 77, 0.5],
    [7.5000, 77, 1], [7.8750, 76, 1], [8.2500, 76, 1], [8.6250, 76, 0.5], [8.8125, 76, 0.5],
    [9.0000, 79, 1], [9.3750, 79, 1], [9.7500, 77, 1], [10.1250, 74, 1],
    [10.5000, 72, 4],
  ];
  const CH_END = ['C', 'C', 'C', 'C', 'F', 'C', 'G7', 'C'];
  // verse at 16.0, the full chorus at 28.0, the last eight bars at 52.0 with
  // the very soft second voice one octave higher; no jump at 28.0 or 52.0.
  // every section knows where the next one begins, so a long note is damped
  // by that note, exactly as in the short song - the verse ends on 28.0
  const SECTIONS = [
    [16.0, V, CH_V, false, 28.0],
    [28.0, C16, CH_C16, false, 52.0],
    [52.0, END, CH_END, true, DUR],
  ];
  SECTIONS.forEach(([t0, notes, chords, twin, end], si) => {
    // one bass note and one soft chord at the start of every bar
    for (let b = 0; b < chords.length; b++) {
      const t = t0 + b * BAR;
      const last = si === SECTIONS.length - 1 && b === chords.length - 1;  // rings to 67.0
      addBass(L, R, t, midi(ROOT_B[chords[b]]), last ? 4.5 : 1.35, 0.044 * PB);
      CH_B[chords[b]].forEach((m, i) =>
        addPad(L, R, t, midi(m), last ? 4.0 : 1.5,
               0.0232 * PB * (1 - 0.08 * i), -0.3 + 0.3 * i, 0.10, last ? 1.0 : 0.30));
    }
    // the tune on the box, dead on the written times and pitches, damped by
    // the next note; the last C rings out and the fade ends it at 67.0
    for (let k = 0; k < notes.length; k++) {
      const [ot, m, q] = notes[k];
      const t = t0 + ot;
      const next = k + 1 < notes.length ? t0 + notes[k + 1][0] : end;
      const endC = si === SECTIONS.length - 1 && k === notes.length - 1;   // the last C, 62.5
      const gate = endC ? DUR - t - 0.05
                        : Math.max(0.03, Math.min(q * Q, next - t - 0.012));
      const p = k % 2 ? -0.12 : 0.12;                // barely off centre
      box(L, R, t, m, gate, 0.135 * PB, p, true, 0.03, BOX_TAU_B);
      if (twin)                                      // a quarter as strong, one octave up
        box(L, R, t, m + 12, gate, 0.135 * PB * 0.25, p, true, 0.03, BOX_TAU_B);
    }
  });
  if (DBG) console.log('after long part B', '3-12', stat(3, 12), '| 16-62', stat(16, 62));
}

// ---------------------------------------------------------------------------
// a gentle air around the dry signal, then the hall - the whole song, and
// the sleigh on its own, so it can be written apart at the same level
// ---------------------------------------------------------------------------
const mixL = new Float32Array(N), mixR = new Float32Array(N);
const slL = new Float32Array(N), slR = new Float32Array(N);
for (let i = 0; i < N; i++) {
  mixL[i] = L[i] + SL[i]; mixR[i] = R[i] + SR_[i];
  slL[i] = SL[i]; slR[i] = SR_[i];
}
const airL = new Float32Array(N), airR = new Float32Array(N);
{
  const lp = lpCoef(5200);
  let a1 = 0, a2 = 0;
  for (let i = 0; i < N; i++) {
    a1 += lp * (mixL[i] - a1); a2 += lp * (mixR[i] - a2);
    airL[i] = a1; airR[i] = a2;
  }
}
const wet = hall(airL, airR, 1);
for (let i = 0; i < N; i++) {
  mixL[i] = 0.965 * mixL[i] + 0.34 * wet.L[i];
  mixR[i] = 0.965 * mixR[i] + 0.34 * wet.R[i];
}
const sleighWet = hall(slL, slR, 1);
for (let i = 0; i < N; i++) {
  slL[i] = 0.965 * slL[i] + 0.34 * sleighWet.L[i];
  slR[i] = 0.965 * slR[i] + 0.34 * sleighWet.R[i];
}
if (DBG) console.log('after hall     ', '0-1.5', stat(0, 1.5, mixL), '| 3-12', stat(3, 12, mixL), '| 16-35', stat(16, 35, mixL));

// ---------------------------------------------------------------------------
// mix: a small stereo widening, gentle bus compression on the whole song
// ---------------------------------------------------------------------------
for (let i = 0; i < N; i++) {
  const m = 0.5 * (mixL[i] + mixR[i]), s = 0.5 * (mixL[i] - mixR[i]);
  mixL[i] = m + 1.06 * s; mixR[i] = m - 1.06 * s;
}
{
  const knee = db(-12), ceil = db(-2.5);
  let g = 1, gv = 1;
  for (let i = 0; i < N; i++) {
    const peak = Math.max(Math.abs(mixL[i]), Math.abs(mixR[i]));
    const want = peak <= knee ? 1 : knee / (knee + (ceil - knee) * ((peak - knee) / (ceil - knee) * 1.6));
    g += 0.0025 * (want - g);                    // slow, musical attack/release
    gv += 0.0006 * (g - gv);                     // and an even slower make-up
    const m = Math.min(1.05, Math.max(0.7, gv));
    mixL[i] *= m; mixR[i] *= m;
  }
}

// ---------------------------------------------------------------------------
// one gain for all the files: peak at -3 dB over the whole song, 38 s short,
// 67 s long. song15 and song_sleigh keep that gain, so they sit at the level.
// ---------------------------------------------------------------------------
let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(mixL[i]), Math.abs(mixR[i]));
const scale = db(-3) / Math.max(peak, 1e-9);
for (let i = 0; i < N; i++) {
  mixL[i] *= scale; mixR[i] *= scale;
  slL[i] *= scale; slR[i] *= scale;
}

// the end of the song: everything rings out and fades to exactly zero at 38.0,
// or at 67.0 in long mode - the last C keeps ringing, never cut off
{
  const fade = 1.5;
  for (let i = N - Math.round(fade * SR); i < N; i++) {
    const f = smooth((N - i) / fade / SR);
    mixL[i] *= f; mixR[i] *= f; slL[i] *= f; slR[i] *= f;
  }
}

// song15: the first 15 s, the same sound and level, the old fade over the
// last 1.3 s to exactly silent at 15.0 s
let f15L, f15R, N15;
if (!LONG) {
  N15 = Math.round(15.0 * SR);
  f15L = new Float32Array(N15); f15R = new Float32Array(N15);
  for (let i = 0; i < N15; i++) {
    const f = smooth(Math.min(1, (N15 - i) / 1.3 / SR));   // x never above 1
    f15L[i] = mixL[i] * f; f15R[i] = mixR[i] * f;
  }
  f15L[N15 - 1] = 0; f15R[N15 - 1] = 0;
}

let rms = 0, cnt = 0;
for (let i = Math.round(3 * SR); i < Math.round(12 * SR); i++) {
  rms += mixL[i] * mixL[i] + mixR[i] * mixR[i]; cnt++;
}
console.log('peak dBFS', (20 * Math.log10(peak * scale)).toFixed(2));
console.log('part A RMS dBFS (3-12s)', (10 * Math.log10(Math.max(1e-12, rms / cnt))).toFixed(2));
let rmsA6 = 0, cntA6 = 0;
for (let i = Math.round(6 * SR); i < Math.round(12 * SR); i++) {
  rmsA6 += mixL[i] * mixL[i] + mixR[i] * mixR[i]; cntA6++;
}
console.log('part A RMS dBFS (6-12s)', (10 * Math.log10(Math.max(1e-12, rmsA6 / cntA6))).toFixed(2));
let rmsB = 0, cntB = 0;
for (let i = Math.round(16 * SR); i < Math.round(35 * SR); i++) {
  rmsB += mixL[i] * mixL[i] + mixR[i] * mixR[i]; cntB++;
}
console.log('part B RMS dBFS (16-35s)', (10 * Math.log10(Math.max(1e-12, rmsB / cntB))).toFixed(2));

// ---------------------------------------------------------------------------
// write the three files: 48 kHz, stereo, 16 bit
// ---------------------------------------------------------------------------
function writeWav(p, lf, rf, frames) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const buf = Buffer.alloc(44 + frames * 4);
  const w = (o, s) => buf.write(s, o, 'ascii');
  const u32 = (o, v) => buf.writeUInt32LE(v, o);
  const u16 = (o, v) => buf.writeUInt16LE(v, o);
  w(0, 'RIFF'); u32(4, 36 + frames * 4); w(8, 'WAVE');
  w(12, 'fmt '); u32(16, 16); u16(20, 1); u16(22, 2);
  u32(24, SR); u32(28, SR * 4); u16(32, 4); u16(34, 16);
  w(36, 'data'); u32(40, frames * 4);
  let o = 44;
  for (let i = 0; i < frames; i++) {
    const v = Math.max(-32768, Math.min(32767, Math.round(lf[i] * 32767)));
    buf.writeInt16LE(v, o); o += 2;
    const v2 = Math.max(-32768, Math.min(32767, Math.round(rf[i] * 32767)));
    buf.writeInt16LE(v2, o); o += 2;
  }
  fs.writeFileSync(p, buf);
  console.log('wrote', p, (buf.length / 1024 / 1024).toFixed(2), 'MB');
}
if (LONG) {
  writeWav(OUT67, mixL, mixR, N);
} else {
  writeWav(OUT38, mixL, mixR, N);
  writeWav(OUT15, f15L, f15R, N15);
  writeWav(OUTSL, slL, slR, N);
}

/**
 * Kaldi-style log mel filterbank features (80 bins, 25 ms frames every 10 ms,
 * 16 kHz), the input the WeSpeaker voice model was trained on. Matches
 * kaldi-native-fbank with dither 0 and snip_edges, then subtracts the mean
 * of each bin (CMN) as WeSpeaker does.
 */

const RATE = 16000;
const FRAME = 400; // 25 ms
const SHIFT = 160; // 10 ms
const NFFT = 512;
const BINS = 80;
const LOW = 20;
const HIGH = RATE / 2;
const PREEMPH = 0.97;
const EPS = 1.1920928955078125e-7; // float epsilon, Kaldi's log floor

const mel = (f: number) => 1127 * Math.log(1 + f / 700);

let window: Float64Array | null = null;
let filters: { start: number; weights: Float64Array }[] | null = null;

function setup() {
  if (window && filters) return { window, filters };
  window = new Float64Array(FRAME);
  for (let i = 0; i < FRAME; i++) window[i] = Math.pow(0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FRAME - 1)), 0.85); // povey
  const fftBins = NFFT / 2;
  const binHz = RATE / NFFT;
  const lo = mel(LOW);
  const hi = mel(HIGH);
  const delta = (hi - lo) / (BINS + 1);
  filters = [];
  for (let b = 0; b < BINS; b++) {
    const left = lo + b * delta;
    const center = left + delta;
    const right = center + delta;
    const weights: number[] = [];
    let start = -1;
    for (let i = 0; i < fftBins; i++) {
      const m = mel(binHz * i);
      if (m > left && m < right) {
        const w = m <= center ? (m - left) / (center - left) : (right - m) / (right - center);
        if (start === -1) start = i;
        weights[i - start] = w;
      } else if (start !== -1) break;
    }
    filters.push({ start: Math.max(start, 0), weights: Float64Array.from(weights, (w) => w ?? 0) });
  }
  return { window, filters };
}

/** In-place radix-2 FFT. */
function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k;
        const b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci;
        const ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
}

/** Samples in [-1, 1] at 16 kHz → { data: frames × 80, frames }. */
export function fbank(samples: Float32Array): { data: Float32Array; frames: number } {
  const { window, filters } = setup();
  const frames = samples.length < FRAME ? 0 : 1 + Math.floor((samples.length - FRAME) / SHIFT);
  const data = new Float32Array(frames * BINS);
  const re = new Float64Array(NFFT);
  const im = new Float64Array(NFFT);
  const frame = new Float64Array(FRAME);
  for (let f = 0; f < frames; f++) {
    const off = f * SHIFT;
    let mean = 0;
    for (let i = 0; i < FRAME; i++) {
      frame[i] = samples[off + i] * 32768;
      mean += frame[i];
    }
    mean /= FRAME;
    for (let i = 0; i < FRAME; i++) frame[i] -= mean;
    for (let i = FRAME - 1; i > 0; i--) frame[i] -= PREEMPH * frame[i - 1];
    frame[0] -= PREEMPH * frame[0];
    re.fill(0);
    im.fill(0);
    for (let i = 0; i < FRAME; i++) re[i] = frame[i] * window[i];
    fft(re, im);
    for (let b = 0; b < BINS; b++) {
      const { start, weights } = filters[b];
      let e = 0;
      for (let k = 0; k < weights.length; k++) {
        const i = start + k;
        e += weights[k] * (re[i] * re[i] + im[i] * im[i]);
      }
      data[f * BINS + b] = Math.log(Math.max(e, EPS));
    }
  }
  // Subtract each bin's mean over time.
  if (frames) {
    for (let b = 0; b < BINS; b++) {
      let m = 0;
      for (let f = 0; f < frames; f++) m += data[f * BINS + b];
      m /= frames;
      for (let f = 0; f < frames; f++) data[f * BINS + b] -= m;
    }
  }
  return { data, frames };
}

export function cosine(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na * nb) || 1);
}

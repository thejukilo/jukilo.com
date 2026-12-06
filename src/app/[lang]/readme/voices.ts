/**
 * Tells voices apart on the phone itself, for free: the microphone audio is
 * kept for the last 30 seconds, and after each sentence a small voice model
 * (WeSpeaker ResNet34, 8-bit, ~7 MB) turns that stretch of audio into a voice
 * fingerprint, which is compared with the fingerprint of each person taken
 * when they said their first sentence. Nothing leaves the phone.
 */
import { cosine, fbank } from "@/lib/fbank";

type Ort = typeof import("onnxruntime-web");
type Session = import("onnxruntime-web").InferenceSession;

const RATE = 16000;
const KEEP_SECONDS = 30;
const MIN_VOICED = 0.8; // seconds of speech needed to judge a voice
const MAX_SECONDS = 8; // judge on at most the last 8 seconds of a sentence

const WORKLET = `
class Tap extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor("tap", Tap);
`;

let ortPromise: Promise<Ort> | null = null;
let sessionPromise: Promise<Session> | null = null;

function loadOrt(): Promise<Ort> {
  ortPromise ??= (import(/* webpackIgnore: true */ /* turbopackIgnore: true */ "/ort/ort.wasm.min.mjs" as string) as Promise<Ort>).then(
    (ort) => {
      ort.env.wasm.wasmPaths = "/ort/";
      ort.env.wasm.numThreads = 1;
      return ort;
    },
  );
  return ortPromise;
}

/** Starts downloading the voice model; safe to call more than once. */
export function loadVoiceModel(): Promise<Session> {
  sessionPromise ??= loadOrt().then((ort) => ort.InferenceSession.create("/models/voice.onnx"));
  sessionPromise.catch(() => {
    sessionPromise = null;
  });
  return sessionPromise;
}

export type Profile = { id: number; embedding: Float32Array; count: number };

export class VoiceTap {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private ring = new Float32Array(RATE * KEEP_SECONDS);
  private written = 0; // total 16 kHz samples ever written
  private lastAt = 0; // performance.now() when the newest sample arrived
  private carry = 0; // resampling phase
  private prev = 0;

  get track(): MediaStreamTrack | null {
    return this.stream?.getAudioTracks()[0] ?? null;
  }

  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    });
    const ctx = new AudioContext();
    this.ctx = ctx;
    const url = URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" }));
    await ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    const source = ctx.createMediaStreamSource(this.stream);
    const node = new AudioWorkletNode(ctx, "tap");
    const mute = ctx.createGain();
    mute.gain.value = 0;
    source.connect(node).connect(mute).connect(ctx.destination);
    const step = ctx.sampleRate / RATE;
    node.port.onmessage = (e: MessageEvent<Float32Array>) => this.push(e.data, step);
    await ctx.resume().catch(() => {});
  }

  /** Linear resampling to 16 kHz into the ring buffer. */
  private push(chunk: Float32Array, step: number) {
    let pos = this.carry;
    while (pos < chunk.length) {
      const i = Math.floor(pos);
      const frac = pos - i;
      const a = i === 0 ? this.prev : chunk[i - 1];
      const b = chunk[i];
      // pos indexes "chunk[i - 1] .. chunk[i]" so the first sample can blend with the previous chunk.
      this.ring[this.written % this.ring.length] = a + (b - a) * frac;
      this.written++;
      pos += step;
    }
    this.carry = pos - chunk.length;
    this.prev = chunk[chunk.length - 1];
    this.lastAt = performance.now();
  }

  /** Audio between two performance.now() times, 16 kHz. */
  slice(fromMs: number, toMs: number): Float32Array {
    const end = this.written - Math.max(0, Math.round(((this.lastAt - toMs) / 1000) * RATE));
    let start = this.written - Math.round(((this.lastAt - fromMs) / 1000) * RATE);
    start = Math.max(start, end - MAX_SECONDS * RATE, this.written - this.ring.length + 1, 0);
    if (end <= start) return new Float32Array(0);
    const out = new Float32Array(end - start);
    for (let i = 0; i < out.length; i++) out[i] = this.ring[(start + i) % this.ring.length];
    return out;
  }

  stop() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.ctx?.close().catch(() => {});
    this.ctx = null;
  }
}

/** Keeps only the 25 ms pieces that hold speech, so silence doesn't blur the fingerprint. */
function voicedOnly(samples: Float32Array): Float32Array {
  const piece = 400;
  const n = Math.floor(samples.length / piece);
  if (!n) return new Float32Array(0);
  const rms = new Float32Array(n);
  let peak = 0;
  for (let p = 0; p < n; p++) {
    let s = 0;
    for (let i = p * piece; i < (p + 1) * piece; i++) s += samples[i] * samples[i];
    rms[p] = Math.sqrt(s / piece);
    peak = Math.max(peak, rms[p]);
  }
  const floor = Math.max(0.004, peak * 0.12);
  const out = new Float32Array(n * piece);
  let len = 0;
  for (let p = 0; p < n; p++) {
    if (rms[p] < floor) continue;
    out.set(samples.subarray(p * piece, (p + 1) * piece), len);
    len += piece;
  }
  return out.slice(0, len);
}

/** A voice fingerprint for a stretch of audio, or null when there's too little speech. */
export async function fingerprint(samples: Float32Array): Promise<Float32Array | null> {
  const voiced = voicedOnly(samples);
  if (voiced.length < MIN_VOICED * RATE) return null;
  const [ort, session] = await Promise.all([loadOrt(), loadVoiceModel()]);
  const { data, frames } = fbank(voiced);
  const out = await session.run({ feats: new ort.Tensor("float32", data, [1, frames, 80]) });
  return new Float32Array(out.embs.data as Float32Array);
}

/** The best matching person, and how sure we are (cosine similarity, -1..1). */
export function bestMatch(profiles: Profile[], embedding: Float32Array): { id: number; score: number } | null {
  let best: { id: number; score: number } | null = null;
  for (const p of profiles) {
    const score = cosine(p.embedding, embedding);
    if (!best || score > best.score) best = { id: p.id, score };
  }
  return best;
}

/** Blends a new sentence into a person's fingerprint, so it gets better as they talk. */
export function learn(profile: Profile, embedding: Float32Array): Profile {
  const n = Math.min(profile.count, 9);
  const mixed = new Float32Array(embedding.length);
  for (let i = 0; i < mixed.length; i++) mixed[i] = (profile.embedding[i] * n + embedding[i]) / (n + 1);
  return { ...profile, embedding: mixed, count: profile.count + 1 };
}

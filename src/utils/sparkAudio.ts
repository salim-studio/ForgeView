import { SparkSfxAsset, SparkSfxBinding } from '../types/spark';

export const SPARK_SFX_STORAGE_KEY = 'forgeview-spark-sfx-v1';

export const DEFAULT_SPARK_SFX: SparkSfxAsset[] = [
  {
    id: 'sfx-pickup',
    name: 'Coin Spark Chime',
    category: 'pickup',
    prompt: 'Bright arcade coin chime with harmonic rise',
    waveform: 'triangle',
    freqStart: 660,
    freqEnd: 1320,
    durationSec: 0.28,
    attackSec: 0.01,
    decaySec: 0.26,
    noiseMix: 0.05,
    filterType: 'bandpass',
    filterFreq: 2400,
    delayMix: 0.28,
    gain: 0.45,
    binding: 'on_collect',
  },
  {
    id: 'sfx-laser',
    name: 'Plasma Blaster',
    category: 'weapon',
    prompt: 'Sci-fi laser blaster downward frequency sweep',
    waveform: 'sawtooth',
    freqStart: 1180,
    freqEnd: 140,
    durationSec: 0.24,
    attackSec: 0.006,
    decaySec: 0.22,
    noiseMix: 0.22,
    filterType: 'lowpass',
    filterFreq: 3200,
    delayMix: 0.16,
    gain: 0.42,
    binding: 'on_key_press',
  },
  {
    id: 'sfx-jump',
    name: 'Thruster Jump',
    category: 'jump',
    prompt: 'Punchy upward thruster jump whoosh',
    waveform: 'sine',
    freqStart: 220,
    freqEnd: 580,
    durationSec: 0.22,
    attackSec: 0.012,
    decaySec: 0.2,
    noiseMix: 0.18,
    filterType: 'lowpass',
    filterFreq: 1800,
    delayMix: 0.08,
    gain: 0.45,
    binding: 'none',
  },
  {
    id: 'sfx-impact',
    name: 'Heavy Hull Impact',
    category: 'impact',
    prompt: 'Deep low-end metallic explosion impact',
    waveform: 'square',
    freqStart: 160,
    freqEnd: 38,
    durationSec: 0.55,
    attackSec: 0.005,
    decaySec: 0.52,
    noiseMix: 0.72,
    filterType: 'lowpass',
    filterFreq: 680,
    delayMix: 0.22,
    gain: 0.55,
    binding: 'on_entity_click',
  },
  {
    id: 'sfx-ambient',
    name: 'Hangar Energy Hum',
    category: 'ambient',
    prompt: 'Warm atmospheric sci-fi hangar drone',
    waveform: 'sine',
    freqStart: 96,
    freqEnd: 108,
    durationSec: 1.4,
    attackSec: 0.25,
    decaySec: 1.1,
    noiseMix: 0.12,
    filterType: 'lowpass',
    filterFreq: 420,
    delayMix: 0.35,
    gain: 0.32,
    binding: 'on_play_start',
  },
];

export function loadStoredSparkSfx(): SparkSfxAsset[] {
  if (typeof window === 'undefined') return DEFAULT_SPARK_SFX;
  try {
    const raw = window.localStorage.getItem(SPARK_SFX_STORAGE_KEY);
    if (!raw) return DEFAULT_SPARK_SFX;
    const parsed = JSON.parse(raw) as SparkSfxAsset[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_SPARK_SFX;
  } catch {
    return DEFAULT_SPARK_SFX;
  }
}

export function saveStoredSparkSfx(list: SparkSfxAsset[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SPARK_SFX_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore quota errors.
  }
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

function renderSynthGraph(ctx: BaseAudioContext, sfx: SparkSfxAsset, destination: AudioNode): void {
  const now = ctx.currentTime;
  const dur = Math.max(0.06, Math.min(3.5, sfx.durationSec));
  const atk = Math.max(0.004, Math.min(dur * 0.6, sfx.attackSec));
  const dec = Math.max(0.02, Math.min(dur, sfx.decaySec));
  const peakGain = Math.max(0.05, Math.min(0.95, sfx.gain));

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(peakGain, now + atk);
  master.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(atk + 0.02, dec));

  const filter = ctx.createBiquadFilter();
  filter.type = sfx.filterType;
  filter.frequency.setValueAtTime(Math.max(80, Math.min(12000, sfx.filterFreq)), now);
  filter.Q.setValueAtTime(sfx.filterType === 'bandpass' ? 2.4 : 0.9, now);

  const osc = ctx.createOscillator();
  osc.type = sfx.waveform;
  osc.frequency.setValueAtTime(Math.max(24, sfx.freqStart), now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(24, sfx.freqEnd), now + dur);

  const oscGain = ctx.createGain();
  oscGain.gain.value = 1 - Math.min(0.85, Math.max(0, sfx.noiseMix)) * 0.65;
  osc.connect(oscGain);
  oscGain.connect(filter);

  let noiseSrc: AudioBufferSourceNode | null = null;
  if (sfx.noiseMix > 0.01) {
    const sampleCount = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      channel[i] = Math.random() * 2 - 1;
    }
    noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = Math.min(1, Math.max(0, sfx.noiseMix)) * 0.85;
    noiseSrc.connect(noiseGain);
    noiseGain.connect(filter);
  }

  filter.connect(master);
  master.connect(destination);

  if (sfx.delayMix > 0.02) {
    const delay = ctx.createDelay(0.6);
    delay.delayTime.value = 0.09;
    const feedback = ctx.createGain();
    feedback.gain.value = Math.min(0.55, sfx.delayMix);
    master.connect(delay);
    delay.connect(feedback);
    feedback.connect(destination);
  }

  osc.start(now);
  osc.stop(now + dur + 0.03);
  if (noiseSrc) {
    noiseSrc.start(now);
    noiseSrc.stop(now + dur + 0.03);
  }
}

export function playSparkSfx(sfx: SparkSfxAsset): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  renderSynthGraph(ctx, sfx, ctx.destination);
}

export function playBoundSparkSfx(binding: SparkSfxBinding): void {
  if (binding === 'none') return;
  const list = loadStoredSparkSfx();
  const match = list.find((item) => item.binding === binding);
  if (match) playSparkSfx(match);
}

export async function exportSparkSfxWav(sfx: SparkSfxAsset): Promise<void> {
  const sampleRate = 44100;
  const totalSec = Math.max(0.15, Math.min(4.0, sfx.durationSec + (sfx.delayMix > 0.02 ? 0.25 : 0.05)));
  const offline = new OfflineAudioContext(1, Math.floor(sampleRate * totalSec), sampleRate);
  renderSynthGraph(offline, sfx, offline.destination);
  const rendered = await offline.startRendering();
  const samples = rendered.getChannelData(0);

  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sfx.name.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'spark_sfx'}.wav`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

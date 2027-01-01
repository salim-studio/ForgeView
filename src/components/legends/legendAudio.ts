let sharedCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    if (!sharedCtx || sharedCtx.state === 'closed') {
      sharedCtx = new AudioCtor();
      noiseBuffer = null;
    }
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => undefined);
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const len = Math.floor(ctx.sampleRate * 0.6);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

export function playTone(
  enabled: boolean,
  startHz: number,
  endHz: number,
  duration = 0.1,
  type: OscillatorType = 'triangle',
  volume = 0.08
): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, startHz), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // ignore Web Audio restrictions
  }
}

export function playFilteredNoise(
  enabled: boolean,
  filterType: BiquadFilterType,
  startFreq: number,
  endFreq: number,
  duration = 0.25,
  volume = 0.1
): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(60, startFreq), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), now + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.03);
  } catch {
    // ignore Web Audio restrictions
  }
}

export const sfx = {
  jump: (on: boolean) => {
    playTone(on, 240, 560, 0.14, 'square', 0.05);
    playFilteredNoise(on, 'bandpass', 700, 1400, 0.09, 0.03);
  },
  coin: (on: boolean) => {
    playTone(on, 987, 987, 0.06, 'square', 0.05);
    window.setTimeout(() => playTone(on, 1318, 1318, 0.16, 'triangle', 0.065), 60);
  },
  stomp: (on: boolean) => {
    playTone(on, 320, 95, 0.11, 'triangle', 0.11);
    playFilteredNoise(on, 'lowpass', 600, 180, 0.1, 0.06);
  },
  fireball: (on: boolean) => {
    playTone(on, 680, 180, 0.14, 'sawtooth', 0.055);
    playFilteredNoise(on, 'bandpass', 1100, 320, 0.18, 0.07);
  },
  powerup: (on: boolean) => {
    [523, 659, 784, 1046].forEach((hz, i) =>
      window.setTimeout(() => playTone(on, hz, hz * 1.05, 0.12, 'triangle', 0.07), i * 60)
    );
  },
  punch: (on: boolean) => {
    playTone(on, 200, 62, 0.09, 'sawtooth', 0.1);
    playFilteredNoise(on, 'lowpass', 950, 240, 0.08, 0.065);
  },
  heavyHit: (on: boolean) => {
    playTone(on, 155, 38, 0.18, 'square', 0.11);
    playFilteredNoise(on, 'lowpass', 720, 120, 0.2, 0.09);
  },
  spear: (on: boolean) => {
    playTone(on, 900, 260, 0.18, 'sawtooth', 0.065);
    playFilteredNoise(on, 'highpass', 1800, 800, 0.08, 0.04);
  },
  bowShoot: (on: boolean) => {
    playTone(on, 480, 190, 0.11, 'triangle', 0.07);
    playFilteredNoise(on, 'highpass', 2200, 1100, 0.07, 0.05);
  },
  freeze: (on: boolean) => {
    playTone(on, 1400, 620, 0.22, 'sine', 0.08);
    playFilteredNoise(on, 'highpass', 3200, 1500, 0.16, 0.045);
  },
  sword: (on: boolean) => {
    playTone(on, 560, 190, 0.09, 'sawtooth', 0.055);
    playFilteredNoise(on, 'bandpass', 2200, 750, 0.1, 0.055);
  },
  shieldClang: (on: boolean) => {
    playTone(on, 920, 440, 0.18, 'triangle', 0.09);
    playTone(on, 1380, 860, 0.14, 'sine', 0.06);
  },
  dash: (on: boolean) => {
    playTone(on, 380, 140, 0.09, 'triangle', 0.045);
    playFilteredNoise(on, 'bandpass', 1400, 500, 0.12, 0.05);
  },
  bombExplode: (on: boolean) => {
    playTone(on, 115, 32, 0.42, 'sawtooth', 0.13);
    playFilteredNoise(on, 'lowpass', 920, 110, 0.45, 0.16);
  },
  potBreak: (on: boolean) => {
    playTone(on, 740, 320, 0.08, 'triangle', 0.06);
    playFilteredNoise(on, 'highpass', 2400, 1100, 0.11, 0.075);
  },
  waterSplash: (on: boolean) => {
    playFilteredNoise(on, 'bandpass', 950, 380, 0.18, 0.065);
  },
  step: (on: boolean) => {
    playFilteredNoise(on, 'lowpass', 360, 140, 0.04, 0.025);
  },
  flameWhoosh: (on: boolean) => {
    playFilteredNoise(on, 'bandpass', 620, 260, 0.22, 0.06);
  },
  iceBurst: (on: boolean) => {
    playTone(on, 1680, 920, 0.18, 'sine', 0.065);
    playFilteredNoise(on, 'highpass', 3000, 1600, 0.14, 0.05);
  },
  hurt: (on: boolean) => {
    playTone(on, 220, 80, 0.18, 'sawtooth', 0.1);
    playFilteredNoise(on, 'lowpass', 650, 160, 0.12, 0.07);
  },
  fanfare: (on: boolean) => {
    [392, 523, 659, 784, 1046].forEach((hz, i) =>
      window.setTimeout(() => playTone(on, hz, hz, 0.2, 'triangle', 0.085), i * 95)
    );
  },
  prisonerFree: (on: boolean) => {
    playFilteredNoise(on, 'highpass', 2200, 900, 0.12, 0.07);
    [523, 659, 784, 1046, 1318].forEach((hz, i) =>
      window.setTimeout(() => playTone(on, hz, hz * 1.03, 0.18, 'sine', 0.08), i * 75)
    );
  },
  thunder: (on: boolean) => {
    playTone(on, 110, 38, 0.45, 'sawtooth', 0.11);
    playFilteredNoise(on, 'lowpass', 480, 90, 0.55, 0.13);
  },
  trapHit: (on: boolean) => {
    playTone(on, 460, 90, 0.18, 'sawtooth', 0.11);
    window.setTimeout(() => playTone(on, 160, 52, 0.16, 'square', 0.08), 55);
  },
  puzzleUnlock: (on: boolean) => {
    [523, 659, 784, 987, 1318].forEach((hz, i) =>
      window.setTimeout(() => playTone(on, hz, hz * 1.08, 0.14, 'sine', 0.075), i * 70)
    );
  },
  checkpoint: (on: boolean) => {
    [440, 554, 659, 880].forEach((hz, i) =>
      window.setTimeout(() => playTone(on, hz, hz, 0.16, 'triangle', 0.07), i * 80)
    );
  },
  chestOpen: (on: boolean) => {
    [587, 740, 880, 1175].forEach((hz, i) =>
      window.setTimeout(() => playTone(on, hz, hz * 1.02, 0.13, 'triangle', 0.075), i * 65)
    );
  },
  bossRoar: (on: boolean) => {
    playTone(on, 145, 58, 0.42, 'sawtooth', 0.12);
    playFilteredNoise(on, 'lowpass', 540, 110, 0.45, 0.11);
    window.setTimeout(() => playTone(on, 195, 72, 0.36, 'square', 0.08), 110);
  },
  portalOpen: (on: boolean) => {
    [330, 440, 554, 659, 880, 1108].forEach((hz, i) =>
      window.setTimeout(() => playTone(on, hz, hz * 1.12, 0.18, 'sine', 0.075), i * 65)
    );
  },
  tick: (on: boolean) => playTone(on, 880, 620, 0.05, 'square', 0.045),
  windGust: (on: boolean) => {
    playFilteredNoise(on, 'bandpass', 320, 560, 1.15, 0.018);
  },
  birdChirp: (on: boolean) => {
    const base = 1850 + Math.random() * 650;
    playTone(on, base, base * 1.28, 0.09, 'sine', 0.022);
    window.setTimeout(() => playTone(on, base * 1.15, base * 0.88, 0.11, 'sine', 0.018), 95);
  },
  fireCrackle: (on: boolean) => {
    playFilteredNoise(on, 'highpass', 2400, 1100, 0.06, 0.022);
  },
};

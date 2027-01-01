import { CupheadBossMood, CupheadEventSoundTheme } from '../types/cuphead';
import { LevelMusicSpec } from '../types/forge';
import { ArmyMonster, ArmyWeapon } from '../types/strategy';

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let bgmTimer: number | null = null;
let bgmStep = 0;

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new Ctor();
    noiseBuffer = null;
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer;
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * 1.4;
  const buf = ctx.createBuffer(1, length, sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

let masterNode: GainNode | null = null;
let engineOscA: OscillatorNode | null = null;
let engineOscB: OscillatorNode | null = null;
let engineGain: GainNode | null = null;
let engineFilter: BiquadFilterNode | null = null;

function getMasterBus(ctx: AudioContext): AudioNode {
  if (masterNode && masterNode.context === ctx) return masterNode;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.setValueAtTime(-14, ctx.currentTime);
  comp.knee.setValueAtTime(16, ctx.currentTime);
  comp.ratio.setValueAtTime(4, ctx.currentTime);
  comp.attack.setValueAtTime(0.004, ctx.currentTime);
  comp.release.setValueAtTime(0.18, ctx.currentTime);
  const outGain = ctx.createGain();
  outGain.gain.setValueAtTime(0.92, ctx.currentTime);
  comp.connect(outGain);
  outGain.connect(ctx.destination);
  masterNode = outGain;
  return comp;
}

const SCALE_INTERVALS: Record<LevelMusicSpec['scale'], number[]> = {
  heroic: [0, 3, 7, 10, 12, 7, 5, 3, 0, 3, 7, 12, 14, 12, 10, 7],
  cyber: [0, 3, 7, 10, 12, 10, 7, 3, 0, 5, 7, 10, 12, 15, 12, 7],
  space: [0, 7, 12, 14, 19, 14, 12, 7, 0, 5, 12, 14, 17, 14, 12, 7],
  dungeon: [0, 1, 5, 7, 8, 7, 5, 1, 0, 3, 5, 7, 10, 8, 7, 5],
  boss: [0, 1, 6, 7, 12, 7, 6, 3, 0, 1, 7, 8, 12, 13, 12, 7],
};

export function startLevelMusic(music: LevelMusicSpec | undefined, enabled: boolean): void {
  stopLevelMusic();
  if (!enabled || !music) return;
  const ctx = ensureCtx();
  if (!ctx) return;

  const intervals = SCALE_INTERVALS[music.scale] ?? SCALE_INTERVALS.heroic;
  const stepMs = Math.max(105, Math.round((60000 / Math.max(70, music.bpm)) / 2));
  bgmStep = 0;

  const tickNote = () => {
    const c = ensureCtx();
    if (!c) return;
    try {
      const now = c.currentTime;
      const bus = getMasterBus(c);
      const stepIdx = bgmStep % intervals.length;
      const semitone = intervals[stepIdx];
      const freq = music.baseHz * Math.pow(2, semitone / 12);

      // 1. Filtered Lead / String Tactical Motif
      const osc = c.createOscillator();
      const leadLp = c.createBiquadFilter();
      const gain = c.createGain();
      osc.type = music.wave === 'square' ? 'triangle' : music.wave;
      osc.frequency.setValueAtTime(freq, now);
      leadLp.type = 'lowpass';
      leadLp.frequency.setValueAtTime(1950, now);
      leadLp.frequency.exponentialRampToValueAtTime(620, now + (stepMs / 1000) * 0.85);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.022, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (stepMs / 1000) * 0.9);
      osc.connect(leadLp);
      leadLp.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + stepMs / 1000 + 0.02);

      // 2. Driving Armored Bassline Ostinato (16th pulse on low octave)
      const bassStep = bgmStep % 8;
      const bassSemi = bassStep >= 6 ? 5 : bassStep >= 4 ? 3 : 0;
      const bassHz = music.baseHz * 0.5 * Math.pow(2, bassSemi / 12);
      const subOsc = c.createOscillator();
      const subLp = c.createBiquadFilter();
      const subG = c.createGain();
      subOsc.type = 'sawtooth';
      subOsc.frequency.setValueAtTime(bassHz, now);
      subLp.type = 'lowpass';
      subLp.frequency.setValueAtTime(340, now);
      subG.gain.setValueAtTime(0.001, now);
      subG.gain.linearRampToValueAtTime(0.036, now + 0.012);
      subG.gain.exponentialRampToValueAtTime(0.001, now + (stepMs / 1000) * 0.82);
      subOsc.connect(subLp);
      subLp.connect(subG);
      subG.connect(bus);
      subOsc.start(now);
      subOsc.stop(now + stepMs / 1000 + 0.02);

      // 3. Cinematic Brass Power-Chord Stabs on Bar Downbeats (every 8 steps)
      if (stepIdx % 8 === 0) {
        [1, 1.5].forEach((ratio) => {
          const bOsc = c.createOscillator();
          const bLp = c.createBiquadFilter();
          const bG = c.createGain();
          bOsc.type = 'sawtooth';
          bOsc.frequency.setValueAtTime(bassHz * 2 * ratio, now);
          bLp.type = 'lowpass';
          bLp.frequency.setValueAtTime(320, now);
          bLp.frequency.exponentialRampToValueAtTime(1180, now + 0.14);
          bLp.frequency.exponentialRampToValueAtTime(420, now + 0.65);
          bG.gain.setValueAtTime(0.001, now);
          bG.gain.linearRampToValueAtTime(0.022, now + 0.05);
          bG.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
          bOsc.connect(bLp);
          bLp.connect(bG);
          bG.connect(bus);
          bOsc.start(now);
          bOsc.stop(now + 0.72);
        });
      }

      // 4. Heavy War Kick on beats 0 and 4
      if (bgmStep % 4 === 0) {
        const kick = c.createOscillator();
        const kGain = c.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(112, now);
        kick.frequency.exponentialRampToValueAtTime(36, now + 0.17);
        kGain.gain.setValueAtTime(0.085, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
        kick.connect(kGain);
        kGain.connect(bus);
        kick.start(now);
        kick.stop(now + 0.23);
      }

      // 5. Crisp Snare & Military Hi-Hat Percussion
      if (bgmStep % 4 === 2) {
        const src = c.createBufferSource();
        src.buffer = getNoiseBuffer(c);
        const filt = c.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(1750, now);
        filt.Q.setValueAtTime(1.2, now);
        const nGain = c.createGain();
        nGain.gain.setValueAtTime(0.028, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
        src.connect(filt);
        filt.connect(nGain);
        nGain.connect(bus);
        src.start(now);
        src.stop(now + 0.1);
      } else {
        const hat = c.createBufferSource();
        hat.buffer = getNoiseBuffer(c);
        const hp = c.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(6500, now);
        const hG = c.createGain();
        hG.gain.setValueAtTime(0.009, now);
        hG.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
        hat.connect(hp);
        hp.connect(hG);
        hG.connect(bus);
        hat.start(now);
        hat.stop(now + 0.04);
      }

      bgmStep += 1;
    } catch {
      // Ignore browser autoplay / audio context restrictions
    }
  };

  tickNote();
  bgmTimer = window.setInterval(tickNote, stepMs);
}

export function stopLevelMusic(): void {
  if (bgmTimer !== null) {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

/** Heavy layered explosion SFX (sub boom + roaring filtered noise + crackle echo) */
export function playExplosionSfx(enabled: boolean, power: 'small' | 'big' | 'mega' = 'big'): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);
    const dur = power === 'mega' ? 1.05 : power === 'big' ? 0.68 : 0.34;
    const vol = power === 'mega' ? 0.34 : power === 'big' ? 0.24 : 0.14;

    // 1. Sub-bass shockwave thump
    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(power === 'mega' ? 132 : 112, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + dur * 0.85);
    sGain.gain.setValueAtTime(vol, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    sub.connect(sGain);
    sGain.connect(bus);
    sub.start(now);
    sub.stop(now + dur + 0.03);

    // 2. Filtered roar / debris noise burst
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(power === 'mega' ? 2800 : 1850, now);
    lp.frequency.exponentialRampToValueAtTime(125, now + dur);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(vol * 0.85, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(lp);
    lp.connect(nGain);
    nGain.connect(bus);
    src.start(now);
    src.stop(now + dur + 0.03);
  } catch {
    // ignore
  }
}

/** Continuous Real-Time Tank Diesel Engine Loop (Smooth RPM & Boost Modulation) */
export function startTankEngineAudio(enabled: boolean): void {
  stopTankEngineAudio();
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(135, now);
    filter.Q.setValueAtTime(2.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.025, now);

    const oscA = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.setValueAtTime(42, now);

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(84, now);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    oscA.start(now);
    oscB.start(now);

    engineOscA = oscA;
    engineOscB = oscB;
    engineFilter = filter;
    engineGain = gain;
  } catch {
    // ignore
  }
}

export function updateTankEngineAudio(speedRatio: number, boosting: boolean, enabled: boolean): void {
  if (!enabled) {
    if (engineGain && audioCtx) {
      engineGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.06);
    }
    return;
  }
  if (!engineOscA || !engineOscB || !engineFilter || !engineGain || !audioCtx) return;
  try {
    const now = audioCtx.currentTime;
    const clamped = Math.min(1.5, Math.max(0, speedRatio));
    const baseHz = 40 + clamped * 32 + (boosting ? 14 : 0);
    engineOscA.frequency.setTargetAtTime(baseHz, now, 0.08);
    engineOscB.frequency.setTargetAtTime(baseHz * 2.01, now, 0.08);
    engineFilter.frequency.setTargetAtTime(125 + clamped * 165 + (boosting ? 95 : 0), now, 0.08);
    engineGain.gain.setTargetAtTime(0.024 + clamped * 0.028 + (boosting ? 0.015 : 0), now, 0.08);
  } catch {
    // ignore
  }
}

export function stopTankEngineAudio(): void {
  try {
    if (engineOscA) {
      engineOscA.stop();
      engineOscA.disconnect();
    }
    if (engineOscB) {
      engineOscB.stop();
      engineOscB.disconnect();
    }
    if (engineFilter) engineFilter.disconnect();
    if (engineGain) engineGain.disconnect();
  } catch {
    // ignore
  }
  engineOscA = null;
  engineOscB = null;
  engineFilter = null;
  engineGain = null;
}

/** Authentic 120mm Tank Cannon Fire + Supersonic Muzzle Crack + Breech Shell Clank */
export function playTankCannonSfx(enabled: boolean, heavy = false): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);
    const dur = heavy ? 0.58 : 0.42;

    // 1. Sharp Muzzle Blast Noise Transient
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = getNoiseBuffer(ctx);
    const nLp = ctx.createBiquadFilter();
    nLp.type = 'lowpass';
    nLp.frequency.setValueAtTime(heavy ? 3600 : 2900, now);
    nLp.frequency.exponentialRampToValueAtTime(180, now + dur);
    const nG = ctx.createGain();
    nG.gain.setValueAtTime(heavy ? 0.28 : 0.2, now);
    nG.gain.exponentialRampToValueAtTime(0.001, now + dur);
    nSrc.connect(nLp);
    nLp.connect(nG);
    nG.connect(bus);
    nSrc.start(now);
    nSrc.stop(now + dur + 0.02);

    // 2. Heavy Bore Sub Punch
    const punch = ctx.createOscillator();
    const pG = ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(heavy ? 155 : 185, now);
    punch.frequency.exponentialRampToValueAtTime(28, now + 0.24);
    pG.gain.setValueAtTime(heavy ? 0.3 : 0.22, now);
    pG.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    punch.connect(pG);
    pG.connect(bus);
    punch.start(now);
    punch.stop(now + 0.28);

    // 3. Autoloader Metallic Breech & Shell Casing Clank (+0.26s)
    const clankT = now + 0.26;
    const clank = ctx.createOscillator();
    const cG = ctx.createGain();
    clank.type = 'triangle';
    clank.frequency.setValueAtTime(1180, clankT);
    clank.frequency.exponentialRampToValueAtTime(540, clankT + 0.09);
    cG.gain.setValueAtTime(0.055, clankT);
    cG.gain.exponentialRampToValueAtTime(0.001, clankT + 0.11);
    clank.connect(cG);
    cG.connect(bus);
    clank.start(clankT);
    clank.stop(clankT + 0.12);
  } catch {
    // ignore
  }
}

/** Snappy 7.62mm Coaxial Machine Gun Shot */
export function playCoaxialMgSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2100 + Math.random() * 450, now);
    bp.Q.setValueAtTime(1.4, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    src.connect(bp);
    bp.connect(g);
    g.connect(bus);
    src.start(now);
    src.stop(now + 0.085);
  } catch {
    // ignore
  }
}

/** Realistic Metallic Armor Feedback: Ricochet Zing, Penetration Crunch, or Incoming Hull Hit */
export function playArmorHitSfx(
  kind: 'penetration' | 'ricochet' | 'incoming',
  enabled: boolean
): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);
    if (kind === 'ricochet') {
      const zing = ctx.createOscillator();
      const g = ctx.createGain();
      zing.type = 'sine';
      zing.frequency.setValueAtTime(2450, now);
      zing.frequency.exponentialRampToValueAtTime(790, now + 0.28);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      zing.connect(g);
      g.connect(bus);
      zing.start(now);
      zing.stop(now + 0.32);
    } else if (kind === 'penetration') {
      const punch = ctx.createOscillator();
      const g = ctx.createGain();
      punch.type = 'triangle';
      punch.frequency.setValueAtTime(320, now);
      punch.frequency.exponentialRampToValueAtTime(65, now + 0.16);
      g.gain.setValueAtTime(0.17, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      punch.connect(g);
      g.connect(bus);
      punch.start(now);
      punch.stop(now + 0.19);
    } else {
      // Heavy jarring steel hull clank when player takes hit
      const clunk = ctx.createOscillator();
      const g = ctx.createGain();
      clunk.type = 'sawtooth';
      clunk.frequency.setValueAtTime(210, now);
      clunk.frequency.exponentialRampToValueAtTime(48, now + 0.22);
      g.gain.setValueAtTime(0.19, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      clunk.connect(g);
      g.connect(bus);
      clunk.start(now);
      clunk.stop(now + 0.25);
    }
  } catch {
    // ignore
  }
}

/** Supersonic Jet Doppler Flyover Sweep for [B] CAS Strike */
export function playCasJetFlyoverSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(380, now);
    bp.frequency.exponentialRampToValueAtTime(1650, now + 0.65);
    bp.frequency.exponentialRampToValueAtTime(260, now + 1.35);
    bp.Q.setValueAtTime(2.4, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.65);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.38);
    src.connect(bp);
    bp.connect(g);
    g.connect(bus);
    src.start(now);
    src.stop(now + 1.4);
  } catch {
    // ignore
  }
}

/** Pneumatic 81mm Smoke Discharger Burst */
export function playSmokePopSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);
    const pop = ctx.createOscillator();
    const pG = ctx.createGain();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(195, now);
    pop.frequency.exponentialRampToValueAtTime(55, now + 0.12);
    pG.gain.setValueAtTime(0.14, now);
    pG.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    pop.connect(pG);
    pG.connect(bus);
    pop.start(now);
    pop.stop(now + 0.15);

    const hiss = ctx.createBufferSource();
    hiss.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1800, now);
    const hG = ctx.createGain();
    hG.gain.setValueAtTime(0.085, now);
    hG.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    hiss.connect(hp);
    hp.connect(hG);
    hG.connect(bus);
    hiss.start(now);
    hiss.stop(now + 0.44);
  } catch {
    // ignore
  }
}

/** Field Repair Wrench Ratchet + Chime */
export function playRepairToolSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);
    [0, 0.08, 0.16, 0.25].forEach((offset, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = idx === 3 ? 'triangle' : 'square';
      o.frequency.setValueAtTime(idx === 3 ? 880 : 420 + idx * 90, now + offset);
      o.frequency.exponentialRampToValueAtTime(idx === 3 ? 1320 : 280, now + offset + 0.07);
      g.gain.setValueAtTime(0.065, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
      o.connect(g);
      g.connect(bus);
      o.start(now + offset);
      o.stop(now + offset + 0.12);
    });
  } catch {
    // ignore
  }
}

/** Distinct SFX for each weapon family: beam/laser, blade/sword, arrow/bow, mortar/cannon */
export function playWeaponSfx(
  kind: ArmyWeapon['kind'] | 'trap',
  enabled: boolean
): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    if (kind === 'beam') {
      // Sci-fi blaster / energy sweep
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(980, now);
      o.frequency.exponentialRampToValueAtTime(150, now + 0.16);
      g.gain.setValueAtTime(0.095, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.18);
    } else if (kind === 'blade') {
      // Metallic sword slash + ring
      const src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(2800, now);
      hp.frequency.exponentialRampToValueAtTime(900, now + 0.12);
      hp.Q.setValueAtTime(3.2, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      src.connect(hp);
      hp.connect(g);
      g.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.15);

      const ring = ctx.createOscillator();
      const rg = ctx.createGain();
      ring.type = 'triangle';
      ring.frequency.setValueAtTime(1850, now);
      ring.frequency.exponentialRampToValueAtTime(1120, now + 0.16);
      rg.gain.setValueAtTime(0.04, now);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      ring.connect(rg);
      rg.connect(ctx.destination);
      ring.start(now);
      ring.stop(now + 0.19);
    } else if (kind === 'arrow') {
      // Bowstring twang + arrow whoosh
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(420, now);
      o.frequency.exponentialRampToValueAtTime(140, now + 0.09);
      g.gain.setValueAtTime(0.085, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.12);
    } else if (kind === 'mortar') {
      // Heavy cannon thump + whistle
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(175, now);
      o.frequency.exponentialRampToValueAtTime(42, now + 0.24);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.27);
    } else {
      // Trap metallic snap!
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(640, now);
      o.frequency.exponentialRampToValueAtTime(110, now + 0.09);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.11);
    }
  } catch {
    // ignore
  }
}

/** Deep cinematic monster roar / dragon fire / walker stomp */
export function playMonsterRoarSfx(
  archetype: ArmyMonster['archetype'],
  enabled: boolean
): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const isDragon = archetype === 'dragon';
    const isWalker = archetype === 'walker' || archetype === 'golem';
    const dur = isDragon ? 0.65 : isWalker ? 0.52 : 0.58;

    // Growling low sawtooth with pitch drop
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    const startHz = isDragon ? 190 : isWalker ? 92 : 145;
    const endHz = isDragon ? 58 : isWalker ? 32 : 48;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + dur);
    osc2.frequency.setValueAtTime(startHz * 1.48, now);
    osc2.frequency.exponentialRampToValueAtTime(endHz * 1.25, now + dur);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isDragon ? 1150 : 620, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + dur);
    filter.Q.setValueAtTime(4.5, now);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);

    // Fire breath / growl air noise layer
    if (isDragon || archetype === 'behemoth' || archetype === 'titan') {
      const src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isDragon ? 900 : 480, now);
      bp.Q.setValueAtTime(1.2, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.12, now + 0.08);
      ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.02);
    }
  } catch {
    // ignore
  }
}

/** Sinister cartoon villain maniacal laugh: "HA! HA! HA! HAA!" */
export function playEvilBossLaughSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bursts = [
      { t: 0.0, f0: 360, f1: 210, dur: 0.13, gain: 0.13 },
      { t: 0.16, f0: 330, f1: 185, dur: 0.13, gain: 0.13 },
      { t: 0.32, f0: 295, f1: 160, dur: 0.14, gain: 0.14 },
      { t: 0.49, f0: 265, f1: 138, dur: 0.16, gain: 0.14 },
      { t: 0.69, f0: 240, f1: 92, dur: 0.38, gain: 0.16 },
    ];
    bursts.forEach((b) => {
      const start = now + b.t;
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const bp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      sub.type = 'square';
      osc.frequency.setValueAtTime(b.f0, start);
      osc.frequency.exponentialRampToValueAtTime(b.f1, start + b.dur);
      sub.frequency.setValueAtTime(b.f0 * 0.5, start);
      sub.frequency.exponentialRampToValueAtTime(b.f1 * 0.48, start + b.dur);

      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(820, start);
      bp.frequency.exponentialRampToValueAtTime(420, start + b.dur);
      bp.Q.setValueAtTime(2.6, start);

      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(b.gain, start + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, start + b.dur);

      osc.connect(bp);
      sub.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      sub.start(start);
      osc.stop(start + b.dur + 0.03);
      sub.stop(start + b.dur + 0.03);
    });
  } catch {
    // ignore
  }
}

/** Piercing cartoon monster scream: "AAARGH!!" with frantic vibrato & pitch drop */
export function playBossScreamSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const dur = 0.72;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const bp = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'square';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(240, now + dur);

    osc2.frequency.setValueAtTime(780, now);
    osc2.frequency.exponentialRampToValueAtTime(1120, now + 0.11);
    osc2.frequency.exponentialRampToValueAtTime(195, now + dur);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(26, now);
    lfoGain.gain.setValueAtTime(34, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1250, now);
    bp.frequency.exponentialRampToValueAtTime(520, now + dur);
    bp.Q.setValueAtTime(2.2, now);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.15, now + 0.04);
    g.gain.setValueAtTime(0.13, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(bp);
    osc2.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    lfo.start(now);
    osc.start(now);
    osc2.start(now);
    lfo.stop(now + dur + 0.03);
    osc.stop(now + dur + 0.03);
    osc2.stop(now + dur + 0.03);
  } catch {
    // ignore
  }
}

/** Deep volcanic furious boss roar / rage growl: "GRRRRR!!" */
export function playBossRageRoarSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const dur = 0.85;
    const sub = ctx.createOscillator();
    const growl = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();

    sub.type = 'sawtooth';
    growl.type = 'square';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.linearRampToValueAtTime(126, now + 0.2);
    sub.frequency.exponentialRampToValueAtTime(62, now + dur);

    growl.frequency.setValueAtTime(138, now);
    growl.frequency.linearRampToValueAtTime(192, now + 0.18);
    growl.frequency.exponentialRampToValueAtTime(84, now + dur);

    lfo.type = 'sawtooth';
    lfo.frequency.setValueAtTime(18, now);
    lfoG.gain.setValueAtTime(22, now);
    lfo.connect(lfoG);
    lfoG.connect(growl.frequency);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    lp.frequency.linearRampToValueAtTime(1180, now + 0.18);
    lp.frequency.exponentialRampToValueAtTime(240, now + dur);
    lp.Q.setValueAtTime(3.4, now);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.06);
    g.gain.setValueAtTime(0.15, now + 0.4);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    sub.connect(lp);
    growl.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    lfo.start(now);
    sub.start(now);
    growl.start(now);
    lfo.stop(now + dur + 0.03);
    sub.stop(now + dur + 0.03);
    growl.stop(now + dur + 0.03);

    // Hot fury steam hiss overlay
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 0.45);
    const buf = ctx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1600, now);
    hp.frequency.exponentialRampToValueAtTime(750, now + 0.45);
    hp.Q.setValueAtTime(1.5, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.08, now + 0.06);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.48);
  } catch {
    // ignore
  }
}

/** Epic brass War Horn blast for battle start, monster surge, or player Battle Cry */
export function playWarHornSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const notes = [110, 164.81, 220]; // A2 power fifth chord (epic war horn)
    notes.forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(hz * 0.96, now);
      osc.frequency.linearRampToValueAtTime(hz, now + 0.14);
      osc.frequency.setValueAtTime(hz, now + 0.85);
      osc.frequency.exponentialRampToValueAtTime(hz * 0.94, now + 1.25);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(280, now);
      lp.frequency.exponentialRampToValueAtTime(980, now + 0.25);
      lp.frequency.exponentialRampToValueAtTime(340, now + 1.25);

      const peak = i === 0 ? 0.11 : 0.065;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.14);
      g.gain.setValueAtTime(peak * 0.85, now + 0.8);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.3);

      osc.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.35);
    });
  } catch {
    // ignore
  }
}

/** Triumphant battle hype crowd cheer + brass fanfare */
export function playBattleCheerSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    // Fanfare arpeggio
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, now + idx * 0.07);
      g.gain.setValueAtTime(0.09, now + idx * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.4);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now + idx * 0.07);
      o.stop(now + idx * 0.07 + 0.42);
    });
    // Crowd roar wash
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(780, now);
    bp.Q.setValueAtTime(0.8, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.09, now + 0.16);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now);
    src.stop(now + 1.0);
  } catch {
    // ignore
  }
}

export function playLevelSfx(
  kind: 'shoot' | 'boom' | 'collect' | 'jump' | 'hurt' | 'levelup',
  enabled: boolean,
  weaponToneHz = 620
): void {
  if (!enabled) return;
  if (kind === 'boom') {
    playExplosionSfx(enabled, 'big');
    return;
  }
  if (kind === 'levelup') {
    playBattleCheerSfx(enabled);
    return;
  }
  const ctx = ensureCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'shoot') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(weaponToneHz, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(85, weaponToneHz * 0.25), now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (kind === 'collect') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.16);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.19);
    } else if (kind === 'hurt') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(185, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.11);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.13);
    }
  } catch {
    // Ignore restricted audio state
  }
}

/** Crisp metallic Nail slash swipe for Hollow Knight combat */
export function playHollowSlashSfx(enabled: boolean, hitEnemy = false): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(hitEnemy ? 2400 : 1800, now);
    hp.frequency.exponentialRampToValueAtTime(620, now + 0.09);
    hp.Q.setValueAtTime(1.6, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(hitEnemy ? 0.14 : 0.09, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.11);

    if (hitEnemy) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(340, now);
      o.frequency.exponentialRampToValueAtTime(125, now + 0.09);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.11);
    }
  } catch {
    // ignore
  }
}

/** Pale Soul spell surge (Vengeful Spirit / Dive / Wraiths) */
export function playHollowSpellSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    [220, 330, 520].forEach((hz, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = i === 0 ? 'sawtooth' : 'sine';
      o.frequency.setValueAtTime(hz, now);
      o.frequency.exponentialRampToValueAtTime(hz * 0.45, now + 0.28);
      g.gain.setValueAtTime(i === 0 ? 0.08 : 0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.32);
    });
  } catch {
    // ignore
  }
}

/** Ethereal shimmering chime when completing Focus Soul heal */
export function playHollowFocusSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((hz, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(hz, now + idx * 0.04);
      g.gain.setValueAtTime(0.075, now + idx * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.45);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now + idx * 0.04);
      o.stop(now + idx * 0.04 + 0.48);
    });
  } catch {
    // ignore
  }
}

/** Warm wrought-iron Bench checkpoint chime */
export function playHollowBenchSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    [293.66, 440, 587.33].forEach((hz, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(hz, now + i * 0.07);
      g.gain.setValueAtTime(0.08, now + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.65);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now + i * 0.07);
      o.stop(now + i * 0.07 + 0.68);
    });
  } catch {
    // ignore
  }
}

export function getEventMusicSpec(theme?: CupheadEventSoundTheme): LevelMusicSpec {
  switch (theme) {
    case 'tech_chip':
      return { bpm: 146, baseHz: 220, scale: 'cyber', wave: 'square', title: 'Silicon Showdown' };
    case 'law_gavel':
      return { bpm: 122, baseHz: 146.8, scale: 'boss', wave: 'sawtooth', title: 'Capitol Decree' };
    case 'stadium_crowd':
      return { bpm: 138, baseHz: 261.6, scale: 'heroic', wave: 'sawtooth', title: 'Championship Pulse' };
    case 'music_concert':
      return { bpm: 130, baseHz: 246.9, scale: 'heroic', wave: 'triangle', title: 'World Tour Encore' };
    case 'comedy_slapstick':
      return { bpm: 152, baseHz: 293.7, scale: 'heroic', wave: 'square', title: 'Cartoon Chaos' };
    case 'space_epic':
      return { bpm: 128, baseHz: 196.0, scale: 'space', wave: 'sawtooth', title: 'Orbital Strike' };
    case 'science_lab':
      return { bpm: 134, baseHz: 233.1, scale: 'cyber', wave: 'triangle', title: 'Tesla Coil Groove' };
    case 'action_radar':
      return { bpm: 150, baseHz: 164.8, scale: 'boss', wave: 'sawtooth', title: 'Coastal Radar Alert' };
    default:
      return { bpm: 132, baseHz: 220, scale: 'heroic', wave: 'triangle', title: 'Event Spotlight' };
  }
}

export function playEventShootSfx(
  theme: CupheadEventSoundTheme | undefined,
  enabled: boolean
): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();

    if (theme === 'tech_chip') {
      o.type = 'square';
      o.frequency.setValueAtTime(1180, now);
      o.frequency.exponentialRampToValueAtTime(340, now + 0.085);
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    } else if (theme === 'law_gavel') {
      o.type = 'triangle';
      o.frequency.setValueAtTime(240, now);
      o.frequency.exponentialRampToValueAtTime(75, now + 0.11);
      g.gain.setValueAtTime(0.095, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    } else if (theme === 'stadium_crowd') {
      o.type = 'sine';
      o.frequency.setValueAtTime(190, now);
      o.frequency.exponentialRampToValueAtTime(58, now + 0.09);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    } else if (theme === 'music_concert') {
      const notes = [523.25, 659.25, 783.99, 880];
      const f = notes[Math.floor(Math.random() * notes.length)];
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, now);
      o.frequency.exponentialRampToValueAtTime(f * 1.15, now + 0.08);
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    } else if (theme === 'comedy_slapstick') {
      o.type = 'sine';
      o.frequency.setValueAtTime(360, now);
      o.frequency.exponentialRampToValueAtTime(840, now + 0.05);
      o.frequency.exponentialRampToValueAtTime(280, now + 0.11);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    } else if (theme === 'space_epic') {
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(980, now);
      o.frequency.exponentialRampToValueAtTime(160, now + 0.11);
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    } else if (theme === 'science_lab') {
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(720 + Math.random() * 240, now);
      o.frequency.exponentialRampToValueAtTime(220, now + 0.08);
      g.gain.setValueAtTime(0.045, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    } else if (theme === 'action_radar') {
      o.type = 'sine';
      o.frequency.setValueAtTime(1480, now);
      o.frequency.exponentialRampToValueAtTime(520, now + 0.11);
      g.gain.setValueAtTime(0.07, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    } else {
      playLevelSfx('shoot', enabled);
      return;
    }

    o.connect(g);
    g.connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.13);
  } catch {
    // ignore
  }
}

export function playEventBossSfx(
  theme: CupheadEventSoundTheme | undefined,
  mood: CupheadBossMood,
  enabled: boolean
): void {
  if (!enabled) return;
  if (theme === 'tech_chip' || theme === 'science_lab') {
    const ctx = ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const freqs = mood === 'laugh' ? [440, 330, 490, 290] : mood === 'scream' ? [920, 620, 410] : [180, 120, 95];
      freqs.forEach((hz, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'square';
        o.frequency.setValueAtTime(hz, now + i * 0.09);
        o.frequency.exponentialRampToValueAtTime(hz * 0.65, now + i * 0.09 + 0.085);
        g.gain.setValueAtTime(0.06, now + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.11);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + i * 0.09);
        o.stop(now + i * 0.09 + 0.12);
      });
    } catch {
      // ignore
    }
    return;
  }
  if (theme === 'stadium_crowd') {
    // Referee whistle / roar combo
    const ctx = ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(mood === 'laugh' ? 1950 : 2350, now);
      o.frequency.setValueAtTime(mood === 'laugh' ? 2250 : 1850, now + 0.12);
      g.gain.setValueAtTime(0.065, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.32);
    } catch {
      // ignore
    }
    return;
  }
  if (theme === 'action_radar') {
    // Vintage harbor klaxon / sonar alert sweep
    const ctx = ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(mood === 'scream' ? 620 : 340, now);
      o.frequency.exponentialRampToValueAtTime(mood === 'rage' ? 140 : 540, now + 0.18);
      o.frequency.exponentialRampToValueAtTime(mood === 'laugh' ? 280 : 180, now + 0.36);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.4);
    } catch {
      // ignore
    }
    return;
  }
  if (mood === 'laugh') playEvilBossLaughSfx(enabled);
  else if (mood === 'scream') playBossScreamSfx(enabled);
  else playBossRageRoarSfx(enabled);
}

/** High-powered bolt-action sniper rifle shot + canyon echo + mechanical bolt cycle */
export function playSniperRifleSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);

    // 1. Supersonic rifle muzzle crack
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3400, now);
    bp.frequency.exponentialRampToValueAtTime(320, now + 0.48);
    bp.Q.setValueAtTime(0.9, now);
    const nG = ctx.createGain();
    nG.gain.setValueAtTime(0.32, now);
    nG.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    nSrc.connect(bp);
    bp.connect(nG);
    nG.connect(bus);
    nSrc.start(now);
    nSrc.stop(now + 0.55);

    // 2. Chest-punch breech impulse
    const sub = ctx.createOscillator();
    const sG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(220, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.19);
    sG.gain.setValueAtTime(0.28, now);
    sG.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    sub.connect(sG);
    sG.connect(bus);
    sub.start(now);
    sub.stop(now + 0.23);

    // 3. Bolt-action chamber open/close metallic click (+0.38s & +0.52s)
    [0.38, 0.52].forEach((offset, idx) => {
      const click = ctx.createOscillator();
      const cG = ctx.createGain();
      click.type = 'triangle';
      click.frequency.setValueAtTime(idx === 0 ? 1420 : 1120, now + offset);
      click.frequency.exponentialRampToValueAtTime(idx === 0 ? 780 : 1580, now + offset + 0.06);
      cG.gain.setValueAtTime(0.055, now + offset);
      cG.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.075);
      click.connect(cG);
      cG.connect(bus);
      click.start(now + offset);
      click.stop(now + offset + 0.085);
    });
  } catch {
    // ignore
  }
}

/** Rapid WWII SMG burst shot (PPSh-41 / MP40) */
export function playSmgShotSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200 + Math.random() * 550, now);
    bp.Q.setValueAtTime(1.2, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    src.connect(bp);
    bp.connect(g);
    g.connect(bus);
    src.start(now);
    src.stop(now + 0.095);

    const punch = ctx.createOscillator();
    const pG = ctx.createGain();
    punch.type = 'triangle';
    punch.frequency.setValueAtTime(290, now);
    punch.frequency.exponentialRampToValueAtTime(70, now + 0.055);
    pG.gain.setValueAtTime(0.11, now);
    pG.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    punch.connect(pG);
    pG.connect(bus);
    punch.start(now);
    punch.stop(now + 0.075);
  } catch {
    // ignore
  }
}

/** Stealth suppressed pistol / close-quarters knife strike */
export function playSuppressedPistolSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400, now);
    lp.frequency.exponentialRampToValueAtTime(280, now + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(lp);
    lp.connect(g);
    g.connect(bus);
    src.start(now);
    src.stop(now + 0.1);
  } catch {
    // ignore
  }
}

/** Visceral headshot / lethal confirm acoustic snap */
export function playHeadshotConfirmSfx(enabled: boolean, headshot: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = headshot ? 'sine' : 'triangle';
    o.frequency.setValueAtTime(headshot ? 1680 : 520, now);
    o.frequency.exponentialRampToValueAtTime(headshot ? 2350 : 280, now + 0.09);
    g.gain.setValueAtTime(headshot ? 0.13 : 0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    o.connect(g);
    g.connect(bus);
    o.start(now);
    o.stop(now + 0.14);
  } catch {
    // ignore
  }
}

/** Thunderous Barrett M82 .50 BMG anti-materiel sniper blast */
export function playBarrett50Sfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);

    const sub = ctx.createOscillator();
    const sG = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(165, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.34);
    sG.gain.setValueAtTime(0.32, now);
    sG.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    sub.connect(sG);
    sG.connect(bus);
    sub.start(now);
    sub.stop(now + 0.4);

    const crack = ctx.createBufferSource();
    crack.buffer = getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(4200, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.65);
    const nG = ctx.createGain();
    nG.gain.setValueAtTime(0.34, now);
    nG.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    crack.connect(lp);
    lp.connect(nG);
    nG.connect(bus);
    crack.start(now);
    crack.stop(now + 0.76);
  } catch {
    // ignore
  }
}

/** Futuristic FLIR Thermal optic toggle chirp */
export function playThermalToggleSfx(enabled: boolean, on: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(on ? 680 : 1240, now);
    o.frequency.exponentialRampToValueAtTime(on ? 1560 : 540, now + 0.12);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    o.connect(g);
    g.connect(bus);
    o.start(now);
    o.stop(now + 0.16);
  } catch {
    // ignore
  }
}

/** Tactical Drone Recon radar ping sweep */
export function playReconPingSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);
    [1180, 1760].forEach((hz, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(hz, now + idx * 0.14);
      o.frequency.exponentialRampToValueAtTime(hz * 0.85, now + idx * 0.14 + 0.25);
      g.gain.setValueAtTime(0.09, now + idx * 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.34);
      o.connect(g);
      g.connect(bus);
      o.start(now + idx * 0.14);
      o.stop(now + idx * 0.14 + 0.36);
    });
  } catch {
    // ignore
  }
}

/** Medkit adrenaline stim hiss & relief tone */
export function playMedkitStimSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2400, now);
    const nG = ctx.createGain();
    nG.gain.setValueAtTime(0.08, now);
    nG.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(hp);
    hp.connect(nG);
    nG.connect(bus);
    src.start(now);
    src.stop(now + 0.26);

    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(523.25, now + 0.06);
    o.frequency.exponentialRampToValueAtTime(783.99, now + 0.28);
    g.gain.setValueAtTime(0.08, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    o.connect(g);
    g.connect(bus);
    o.start(now + 0.06);
    o.stop(now + 0.36);
  } catch {
    // ignore
  }
}

/** Incoming precision mortar shell whistle */
export function playMortarWhistleSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bus = getMasterBus(ctx);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(1480, now);
    o.frequency.exponentialRampToValueAtTime(290, now + 0.65);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    o.connect(g);
    g.connect(bus);
    o.start(now);
    o.stop(now + 0.72);
  } catch {
    // ignore
  }
}

export type SfDifficultyId = 'easy' | 'normal' | 'hard' | 'extreme';

export interface SfSpeedOption {
  value: number;
  label: string;
  labelAr: string;
}

export interface SfDifficultySpec {
  id: SfDifficultyId;
  label: string;
  labelAr: string;
  cpuHpMult: number;
  cpuDmgMult: number;
  thinkMin: number;
  thinkMax: number;
  blockChance: number;
  attackChance: number;
  specialChance: number;
  chargeChance: number;
  teleportChance: number;
  accent: string;
}

export const SF_SPEED_OPTIONS: SfSpeedOption[] = [
  { value: 0.5, label: '0.5x', labelAr: '0.5× بطيء جداً' },
  { value: 0.75, label: '0.75x', labelAr: '0.75× بطيء' },
  { value: 1, label: '1x', labelAr: '1× عادي' },
  { value: 1.25, label: '1.25x', labelAr: '1.25× سريع' },
  { value: 1.5, label: '1.5x', labelAr: '1.5× توربو' },
];

export const SF_DIFFICULTY_OPTIONS: SfDifficultySpec[] = [
  {
    id: 'easy',
    label: 'Easy',
    labelAr: 'سهل',
    cpuHpMult: 0.82,
    cpuDmgMult: 0.7,
    thinkMin: 0.58,
    thinkMax: 0.9,
    blockChance: 0.14,
    attackChance: 0.36,
    specialChance: 0.12,
    chargeChance: 0.06,
    teleportChance: 0.05,
    accent: '#22c55e',
  },
  {
    id: 'normal',
    label: 'Normal',
    labelAr: 'عادي',
    cpuHpMult: 1,
    cpuDmgMult: 1,
    thinkMin: 0.34,
    thinkMax: 0.56,
    blockChance: 0.28,
    attackChance: 0.54,
    specialChance: 0.24,
    chargeChance: 0.14,
    teleportChance: 0.12,
    accent: '#38bdf8',
  },
  {
    id: 'hard',
    label: 'Hard',
    labelAr: 'صعب',
    cpuHpMult: 1.2,
    cpuDmgMult: 1.22,
    thinkMin: 0.18,
    thinkMax: 0.34,
    blockChance: 0.44,
    attackChance: 0.72,
    specialChance: 0.38,
    chargeChance: 0.22,
    teleportChance: 0.22,
    accent: '#f59e0b',
  },
  {
    id: 'extreme',
    label: 'Extreme',
    labelAr: 'أسطوري',
    cpuHpMult: 1.4,
    cpuDmgMult: 1.42,
    thinkMin: 0.09,
    thinkMax: 0.19,
    blockChance: 0.58,
    attackChance: 0.88,
    specialChance: 0.54,
    chargeChance: 0.3,
    teleportChance: 0.34,
    accent: '#ef4444',
  },
];

const SPEED_KEY = 'sf-mk-game-speed-v1';
const DIFFICULTY_KEY = 'sf-mk-difficulty-v1';

export function getDifficultySpec(id: SfDifficultyId): SfDifficultySpec {
  return (
    SF_DIFFICULTY_OPTIONS.find((item) => item.id === id) ||
    SF_DIFFICULTY_OPTIONS[1]
  );
}

export function loadSfGameSpeed(): number {
  try {
    const raw = localStorage.getItem(SPEED_KEY);
    if (!raw) return 1;
    const num = Number(raw);
    if (SF_SPEED_OPTIONS.some((opt) => opt.value === num)) {
      return num;
    }
  } catch {
    // ignore storage errors
  }
  return 1;
}

export function saveSfGameSpeed(speed: number): void {
  try {
    localStorage.setItem(SPEED_KEY, String(speed));
  } catch {
    // ignore storage errors
  }
}

export function loadSfDifficulty(): SfDifficultyId {
  try {
    const raw = localStorage.getItem(DIFFICULTY_KEY) as SfDifficultyId | null;
    if (raw && SF_DIFFICULTY_OPTIONS.some((opt) => opt.id === raw)) {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'normal';
}

export function saveSfDifficulty(diff: SfDifficultyId): void {
  try {
    localStorage.setItem(DIFFICULTY_KEY, diff);
  } catch {
    // ignore storage errors
  }
}

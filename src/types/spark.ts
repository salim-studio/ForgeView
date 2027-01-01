import { LogicRule, MaterialAsset, PropKind, Vec3 } from './forge';

export type SparkSubTab =
  | 'studio'
  | 'audio'
  | 'webgpu'
  | 'assets'
  | 'collab'
  | 'publish';

export type SparkWaveform = 'sine' | 'square' | 'sawtooth' | 'triangle';
export type SparkFilterType = 'lowpass' | 'highpass' | 'bandpass';
export type SparkSfxCategory = 'weapon' | 'pickup' | 'impact' | 'jump' | 'ui' | 'ambient';
export type SparkSfxBinding = 'none' | 'on_play_start' | 'on_collect' | 'on_key_press' | 'on_entity_click';

export interface SparkSfxAsset {
  id: string;
  name: string;
  category: SparkSfxCategory;
  prompt: string;
  waveform: SparkWaveform;
  freqStart: number;
  freqEnd: number;
  durationSec: number;
  attackSec: number;
  decaySec: number;
  noiseMix: number;
  filterType: SparkFilterType;
  filterFreq: number;
  delayMix: number;
  gain: number;
  binding: SparkSfxBinding;
}

export type SparkWgslPresetId = 'hologram' | 'toon' | 'plasma' | 'cyber_grid' | 'fresnel';

export interface SparkWgslConfig {
  preset: SparkWgslPresetId;
  primaryColor: string;
  accentColor: string;
  pulseSpeed: number;
  fresnelPower: number;
  scanDensity: number;
  opacity: number;
}

export interface SparkStorePack {
  id: string;
  title: string;
  creator: string;
  license: string;
  category: 'Sci-Fi' | 'Fantasy' | 'Starter' | 'Environment' | 'FX';
  description: string;
  propKind: PropKind;
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  metalness: number;
  roughness: number;
  collectible?: boolean;
  scoreValue?: number;
}

export interface SparkAssetCredit {
  id: string;
  assetTitle: string;
  creator: string;
  source: 'Unity Asset Store' | 'Synty Studios' | 'Unity Spark AI' | 'Community Pack';
  license: string;
  addedAt: string;
}

export interface SparkCollabPin {
  id: string;
  author: string;
  targetEntityId: string | null;
  targetLabel: string;
  note: string;
  resolved: boolean;
  timestamp: string;
}

export interface SparkPromptIteration {
  id: string;
  prompt: string;
  targetEntityLabel: string | null;
  summary: string;
  timestamp: string;
  addedEntities: number;
  addedMaterials: number;
  addedRules: number;
}

export interface SparkGeneratedGamePatch {
  title: string;
  summary: string;
  skyColor?: string;
  groundColor?: string;
  fogDensity?: number;
  ambientIntensity?: number;
  wgslPreset?: SparkWgslPresetId;
  materialsToAdd?: Array<Partial<MaterialAsset> & { name: string }>;
  entitiesToAdd?: Array<{
    kind: 'character' | 'prop' | 'light' | 'camera';
    name: string;
    archetype?: 'explorer' | 'knight' | 'robot';
    role?: 'player' | 'npc' | 'enemy';
    propKind?: PropKind;
    lightKind?: 'directional' | 'point' | 'spot';
    cameraMode?: 'perspective' | 'follow' | 'overview';
    color?: string;
    intensity?: number;
    fov?: number;
    collectible?: boolean;
    scoreValue?: number;
    patrol?: boolean;
    position?: Vec3;
    scale?: Vec3;
  }>;
  entitiesToModify?: Array<{
    targetId: string;
    name?: string;
    position?: Vec3;
    scale?: Vec3;
    color?: string;
    patrol?: boolean;
    moveSpeed?: number;
    collectible?: boolean;
    scoreValue?: number;
    intensity?: number;
  }>;
  logicRulesToAdd?: Array<Partial<LogicRule> & { name: string }>;
  suggestedSfx?: Array<{
    name: string;
    category: SparkSfxCategory;
    prompt: string;
    binding: SparkSfxBinding;
  }>;
}

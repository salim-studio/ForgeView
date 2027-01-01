export type Language = 'en' | 'ar';

export type GameEngine = 'rust' | 'unity' | 'unreal';

export type WorkspaceTab =
  | 'editor'
  | 'legends'
  | 'studio'
  | 'studio2d'
  | 'studio25d'
  | 'workflows'
  | 'spark'
  | 'factory'
  | 'arena'
  | 'platformer2d'
  | 'strategy'
  | 'cuphead'
  | 'hollow'
  | 'streetfighter'
  | 'dragonball25d'
  | 'relicshift'
  | 'tankwar3d'
  | 'sniper3d'
  | 'battleroyale'
  | 'warfront3d'
  | 'simulator'
  | 'materials'
  | 'logic'
  | 'robotics'
  | 'lifecycle'
  | 'ua'
  | 'ai'
  | 'rust'
  | 'help';

export type GizmoMode = 'translate' | 'rotate' | 'scale';

export type Vec3 = [number, number, number];

export type EntityKind = 'character' | 'prop' | 'light' | 'camera';

export type CharacterArchetype = 'explorer' | 'knight' | 'robot';
export type CharacterRole = 'player' | 'npc' | 'enemy';

export type PropKind =
  | 'crate'
  | 'platform'
  | 'wall'
  | 'pillar'
  | 'tree'
  | 'rock'
  | 'arch'
  | 'coin'
  | 'pavilion'
  | 'vehicle';

export type LightKind = 'directional' | 'point' | 'spot';

export type CameraMode = 'perspective' | 'follow' | 'overview';

export type UnityShaderType = 'Standard' | 'StandardSpecular' | 'Unlit';
export type UnityRenderingMode = 'Opaque' | 'Cutout' | 'Fade' | 'Transparent';
export type UnityTexturePreset =
  | 'none'
  | 'checker'
  | 'brick'
  | 'concrete'
  | 'timber'
  | 'grid'
  | 'carbon'
  | 'marble'
  | 'cutout_grille';
export type UnityNormalPreset = 'none' | 'brick' | 'panel' | 'grain' | 'waves';

export interface MaterialAsset {
  id: string;
  name: string;
  baseColor: string;
  emissive: string;
  emissiveIntensity: number;
  roughness: number;
  metalness: number;
  clearcoat: number;
  opacity: number;
  wireframe: boolean;
  shader?: UnityShaderType;
  renderingMode?: UnityRenderingMode;
  alphaCutoff?: number;
  specularColor?: string;
  albedoMap?: UnityTexturePreset;
  normalMap?: UnityNormalPreset;
  normalScale?: number;
  heightScale?: number;
  occlusionStrength?: number;
  tiling?: [number, number];
  offset?: [number, number];
  emissionGI?: 'Realtime' | 'Baked' | 'None';
  specularHighlights?: boolean;
  glossyReflections?: boolean;
  gpuInstancing?: boolean;
  doubleSidedGI?: boolean;
  renderQueue?: number;
}

export interface TransformData {
  position: Vec3;
  rotation: Vec3; // degrees [rx, ry, rz]
  scale: Vec3;
}

export interface BaseEntity {
  id: string;
  name: string;
  kind: EntityKind;
  visible: boolean;
  transform: TransformData;
}

import { MecanimConfig } from './mecanim';

export interface CharacterEntity extends BaseEntity {
  kind: 'character';
  role: CharacterRole;
  archetype: CharacterArchetype;
  materialId: string;
  accentColor: string;
  moveSpeed: number;
  jumpForce: number;
  patrol: boolean;
  patrolRadius: number;
  mecanim?: MecanimConfig;
}

export interface PropEntity extends BaseEntity {
  kind: 'prop';
  propKind: PropKind;
  materialId: string;
  collectible: boolean;
  scoreValue: number;
}

export interface LightEntity extends BaseEntity {
  kind: 'light';
  lightKind: LightKind;
  color: string;
  intensity: number;
  distance: number;
  castShadow: boolean;
  enabled: boolean;
}

export interface CameraEntity extends BaseEntity {
  kind: 'camera';
  cameraMode: CameraMode;
  fov: number;
  target: Vec3;
}

export type SceneEntity = CharacterEntity | PropEntity | LightEntity | CameraEntity;

export type LogicTrigger =
  | 'on_play_start'
  | 'on_key_press'
  | 'on_entity_click'
  | 'on_collect';

export type LogicAction =
  | 'toggle_light'
  | 'set_material'
  | 'switch_camera'
  | 'destroy_entity'
  | 'toggle_visibility'
  | 'move_entity_up'
  | 'add_score'
  | 'show_message';

export interface LogicRule {
  id: string;
  name: string;
  enabled: boolean;
  trigger: LogicTrigger;
  triggerParam: string; // key name (Space/KeyE/KeyF/KeyL) or entity id
  action: LogicAction;
  targetEntityId: string;
  actionValue: string; // materialId, score int, message text, or toggle
}

export interface PhysicsConfig {
  gravity: number;
  jumpMultiplier: number;
  playerSpeedMultiplier: number;
  bounciness: number;
  colliderFriction: number;
  enableRigidBodyDrag: boolean;
}

export interface LevelWeaponSpec {
  name: string;
  nameAr: string;
  color: string;
  damage: number;
  projectileCount: 1 | 2 | 3;
  fireRateMs: number;
  speed: number;
  toneHz: number;
}

export interface HeroEvolutionSpec {
  rank: string;
  rankAr: string;
  scale: number;
  maxHealth: number;
  speedBonus: number;
  jumpBonus: number;
  auraColor: string;
}

export interface LevelVfxSpec {
  style: 'sparks' | 'neon' | 'frost' | 'embers' | 'void' | 'solar';
  color: string;
  intensity: number;
}

export interface LevelMusicSpec {
  title: string;
  bpm: number;
  scale: 'heroic' | 'cyber' | 'space' | 'dungeon' | 'boss';
  wave: 'sine' | 'triangle' | 'sawtooth' | 'square';
  baseHz: number;
}

export interface GameLevelMeta {
  stageNumber: number;
  difficultyLabel: string;
  difficultyLabelAr: string;
  difficultyMult: number;
  decorLabel: string;
  decorLabelAr: string;
  enemySummary: string;
  enemySummaryAr: string;
  hasBoss: boolean;
  weapon: LevelWeaponSpec;
  heroEvolution: HeroEvolutionSpec;
  vfx: LevelVfxSpec;
  music: LevelMusicSpec;
}

export interface GameLevel {
  id: string;
  name: string;
  theme: string;
  skyColor: string;
  groundColor: string;
  fogDensity: number;
  ambientIntensity: number;
  activeCameraId: string;
  entities: SceneEntity[];
  logicRules: LogicRule[];
  physics?: PhysicsConfig;
  levelMeta?: GameLevelMeta;
}

export interface ForgeProject {
  id: string;
  name: string;
  crateName: string;
  description: string;
  skyColor: string;
  groundColor: string;
  fogDensity: number;
  ambientIntensity: number;
  activeCameraId: string;
  materials: MaterialAsset[];
  entities: SceneEntity[];
  logicRules: LogicRule[];
  physics?: PhysicsConfig;
  levels?: GameLevel[];
  activeLevelId?: string;
  activeLevelMeta?: GameLevelMeta;
  updatedAt: string;
}

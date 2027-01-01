export type Node2DKind =
  | 'group'
  | 'hero'
  | 'part'
  | 'enemy'
  | 'platform'
  | 'ufo_platform'
  | 'bridge'
  | 'tower'
  | 'cloud'
  | 'collectible'
  | 'portal'
  | 'spikes'
  | 'saw'
  | 'crate'
  | 'camera'
  | 'light'
  | 'audio'
  | 'ui';

export type Joint2DType = 'none' | 'hinge' | 'spring' | 'distance';

export interface PhysicsMaterial2DDef {
  id: string;
  name: string;
  friction: number;
  bounciness: number;
}

export interface SpriteSliceRect {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pivotX: number;
  pivotY: number;
  border: { l: number; t: number; r: number; b: number };
}

export interface Scene2DNode {
  id: string;
  name: string;
  parentId: string | null;
  kind: Node2DKind;
  visible: boolean;
  isStatic?: boolean;
  tag?: string;
  layer?: string;
  color?: string;
  spriteName?: string;
  materialName?: string;
  sortingLayer?: string;
  orderInLayer?: number;
  polygonCollider?: boolean;
  polygonIsTrigger?: boolean;
  colliderVertices?: { x: number; y: number }[];
  physicsMaterial?: string;
  hasRigidbody2D?: boolean;
  hasBoxCollider2D?: boolean;
  hasCircleCollider2D?: boolean;
  hasEdgeCollider2D?: boolean;
  joint2DType?: Joint2DType;
  hasAudioSource?: boolean;
  flipX?: boolean;
  flipY?: boolean;
  pixelsPerUnit?: number;
  spriteMode?: 'Single' | 'Multiple';
  filterMode?: 'Bilinear' | 'Point' | 'Trilinear';
  spritePivot?: { x: number; y: number };
  attachedScripts?: string[];
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
  partType?:
    | 'body'
    | 'hat'
    | 'leftEye'
    | 'rightEye'
    | 'tache'
    | 'leftHand'
    | 'rightHand'
    | 'leftFoot'
    | 'rightFoot'
    | 'bazooka'
    | 'gun'
    | 'groundCheck';
}

export interface AnimKeyframe {
  time: number; // 0 .. 0.4s
  value: number;
  spriteLabel?: string;
}

export interface AnimTrack {
  id: string;
  targetNodeId: string;
  targetName: string;
  property: 'Rotation' | 'Position' | 'Scale';
  axis?: 'x' | 'y' | 'z';
  color: string;
  visible: boolean;
  keyframes: AnimKeyframe[];
}

export type ClipName = 'Run' | 'Idle' | 'Jump' | 'Shoot';

export interface HeroInspector2D {
  moveForce: number;
  maxSpeed: number;
  jumpForce: number;
  tauntProbability: number;
  tauntDelay: number;
  mass: number;
  linearDrag: number;
  angularDrag: number;
  gravityScale: number;
  fixedAngle: boolean;
  isKinematic: boolean;
  interpolate: string;
  sleepingMode: string;
  collisionDetection: string;
  boxEnabled: boolean;
  boxIsTrigger: boolean;
  boxSizeX: number;
  boxSizeY: number;
  boxCenterX: number;
  boxCenterY: number;
  circleEnabled: boolean;
  circleIsTrigger: boolean;
  circleRadius: number;
  circleCenterX: number;
  circleCenterY: number;
  animatorController: string;
  applyRootMotion: boolean;
  animatePhysics: boolean;
  cullingMode: string;
  health: number;
  repeatDamagePeriod: number;
  hurtForce: number;
  damageAmount: number;
  layBombsEnabled: boolean;
  audioEnabled: boolean;
}

export type BackdropTheme2D = 'london_day' | 'neon_night' | 'sunset_rooftop' | 'sky_fortress';
export type WorldStyle2D =
  | 'london_city'
  | 'cyber_metropolis'
  | 'space_nebula'
  | 'ancient_dungeon'
  | 'sky_citadel'
  | 'ocean_abyss'
  | 'desert_pyramid'
  | 'volcano_mech';
export type HeroStyle2D =
  | 'bean_man'
  | 'cup_red'
  | 'mug_blue'
  | 'chalice_gold'
  | 'cyber_runner'
  | 'space_ship'
  | 'knight_hero'
  | 'sub_diver'
  | 'ninja_shadow'
  | 'mech_walker';
export type EnemyStyle2D =
  | 'alien_pod'
  | 'cyber_drone'
  | 'meteor_turret'
  | 'gargoyle_bat'
  | 'abyss_jelly'
  | 'sand_scarab'
  | 'sentry_mech'
  | 'obsidian_knight'
  | 'inferno_wyrm'
  | 'void_titan';
export type Difficulty2D = 'easy' | 'normal' | 'hard' | 'nightmare';
export type Tool2D =
  | 'bazooka'
  | 'rapid_blaster'
  | 'triple_spread'
  | 'plasma_hammer'
  | 'shield_dome'
  | 'jetpack_boots';
export type GameMode2D =
  | 'platformer'
  | 'shooter'
  | 'space_shooter'
  | 'dungeon_crawler'
  | 'parkour_climb'
  | 'boss_rush'
  | 'underwater_swim';

import type { GameLevelMeta } from './forge';

export interface GameLevel2D {
  id: string;
  name: string;
  nameAr: string;
  worldStyle: WorldStyle2D;
  backdropTheme: BackdropTheme2D;
  heroStyle: HeroStyle2D;
  enemyStyle: EnemyStyle2D;
  gameMode: GameMode2D;
  enemyCount: number;
  collectibleCount: number;
  platformCount: number;
  maxSpeed: number;
  jumpForce: number;
  gravityScale: number;
  bouncy: boolean;
  includeBoss: boolean;
  meta: GameLevelMeta;
}

export interface Platformer2DState {
  nodes: Scene2DNode[];
  hero: HeroInspector2D;
  clips: Record<ClipName, AnimTrack[]>;
  samples: number;
  sceneTitle?: string;
  backdropTheme?: BackdropTheme2D;
  worldStyle?: WorldStyle2D;
  heroStyle?: HeroStyle2D;
  enemyStyle?: EnemyStyle2D;
  difficulty?: Difficulty2D;
  activeTool?: Tool2D;
  gameMode?: GameMode2D;
  cameraFollowSpeed?: number;
  levels?: GameLevel2D[];
  activeLevelId?: string;
  activeLevelMeta?: GameLevelMeta;
  cupheadSourceLevel?: number;
  landmark?: string;
}

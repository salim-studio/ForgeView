import {
  CameraMode,
  CharacterArchetype,
  LightKind,
  PropKind,
  TransformData,
} from './forge';

export type ArenaItemKind =
  | 'colosseum'
  | 'gate'
  | 'statue'
  | 'car'
  | 'rival_car'
  | 'drone'
  | 'floodlight'
  | 'banners'
  | 'hex_shield'
  | 'crowd'
  | 'prop'
  | 'character'
  | 'light'
  | 'camera';

export type SkyPreset = 'daylight' | 'crimson' | 'dystopian' | 'night';
export type CrowdMood = 'idle' | 'cheering' | 'hyped' | 'booing';

export interface ArenaItem {
  id: string;
  name: string;
  kind: ArenaItemKind;
  visible: boolean;
  transform: TransformData;
  /** Optional material ID referencing project.materials */
  materialId?: string;
  /** Accent color fallback when no material is assigned */
  accentColor?: string;
  /** Sub-type fields */
  propKind?: PropKind;
  archetype?: CharacterArchetype;
  /** Car options */
  hasTurret?: boolean;
  isPlayer?: boolean;
  aiActive?: boolean;
  /** Gate options */
  gateOpen?: boolean;
  /** Crowd options */
  crowdMood?: CrowdMood;
  /** Shield options */
  shieldOpacity?: number;
  /** Light options */
  lightKind?: LightKind;
  lightColor?: string;
  lightIntensity?: number;
  lightDistance?: number;
  lightEnabled?: boolean;
  castShadow?: boolean;
  /** Camera options */
  cameraMode?: CameraMode;
  fov?: number;
}

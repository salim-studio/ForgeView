import {
  CameraMode,
  CharacterArchetype,
  LightKind,
  PropKind,
  TransformData,
} from './forge';

export type OverlayObjectKind = 'prop' | 'character' | 'light' | 'camera';

export interface OverlayObject {
  id: string;
  name: string;
  kind: OverlayObjectKind;
  visible: boolean;
  transform: TransformData;
  materialId?: string;
  accentColor?: string;
  propKind?: PropKind;
  archetype?: CharacterArchetype;
  lightKind?: LightKind;
  lightColor?: string;
  lightIntensity?: number;
  lightDistance?: number;
  lightEnabled?: boolean;
  castShadow?: boolean;
  cameraMode?: CameraMode;
  fov?: number;
}

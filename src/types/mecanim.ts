export type RigAnimationType = 'None' | 'Legacy' | 'Generic' | 'Humanoid';
export type AvatarDefinitionMode = 'CreateFromModel' | 'CopyFromOther';
export type BlendTreeType =
  | '1D'
  | '2DSimpleDirectional'
  | '2DFreeformDirectional'
  | '2DFreeformCartesian';
export type LayerBlendMode = 'Override' | 'Additive';
export type MecanimParamKind = 'float' | 'int' | 'bool' | 'trigger';
export type TransitionCondOp = 'Greater' | 'Less' | 'Equals' | 'NotEqual' | 'If' | 'IfNot';

export interface MecanimParamDef {
  name: string;
  kind: MecanimParamKind;
  floatVal?: number;
  intVal?: number;
  boolVal?: boolean;
}

export interface AvatarMaskParts {
  root: boolean;
  body: boolean;
  head: boolean;
  leftArm: boolean;
  rightArm: boolean;
  leftLeg: boolean;
  rightLeg: boolean;
  leftHandIK: boolean;
  rightHandIK: boolean;
  leftFootIK: boolean;
  rightFootIK: boolean;
}

export interface MecanimTransitionCond {
  param: string;
  op: TransitionCondOp;
  threshold?: number;
}

export type InterruptionSource =
  | 'None'
  | 'CurrentState'
  | 'NextState'
  | 'CurrentStateThenNextState'
  | 'NextStateThenCurrentState';

export interface StateMachineBehaviourDef {
  id: string;
  scriptName: string;
  enabled: boolean;
  onEnterAction: string;
  onExitAction: string;
}

export interface MecanimStateNode {
  id: string;
  label: string;
  x: number;
  y: number;
  kind: 'any' | 'entry' | 'exit' | 'state' | 'blendtree' | 'substatemachine';
  isDefault?: boolean;
  clipName?: string;
  speed: number;
  speedParameter?: string;
  cycleOffset?: number;
  writeDefaults?: boolean;
  mirror?: boolean;
  ikOnFeet?: boolean;
  tag?: string;
  behaviours?: StateMachineBehaviourDef[];
  subNodes?: MecanimStateNode[];
  subTransitions?: MecanimTransitionDef[];
}

export interface MecanimTransitionDef {
  id: string;
  from: string;
  to: string;
  solo?: boolean;
  mute?: boolean;
  hasExitTime: boolean;
  exitTime: number;
  fixedDuration?: boolean;
  duration: number;
  offset: number;
  interruptionSource?: InterruptionSource;
  orderedInterruption?: boolean;
  conditions: MecanimTransitionCond[];
}

export interface MecanimLayerDef {
  id: string;
  name: string;
  weight: number;
  blendingMode: LayerBlendMode;
  ikPass: boolean;
  useMask: boolean;
  mask: AvatarMaskParts;
  nodes: MecanimStateNode[];
  transitions: MecanimTransitionDef[];
}

export interface BlendTreeMotion {
  id: string;
  clipName: string;
  threshold: number;
  posX: number; // Direction (-1..1)
  posY: number; // Speed (0..1.5)
  timeScale: number;
  mirror: boolean;
}

export interface BlendTreeDef {
  name: string;
  blendType: BlendTreeType;
  paramX: string;
  paramY: string;
  motions: BlendTreeMotion[];
}

export interface CurveKeyframe {
  t: number; // 0..1 normalized clip time
  v: number; // value
}

export interface AnimEventDef {
  id: string;
  time: number; // 0..1
  fnName: string;
  param: string;
}

export interface MecanimClipDef {
  id: string;
  name: string;
  lengthSec: number;
  loopTime: boolean;
  loopPose: boolean;
  bakeRootRotation: boolean;
  bakeRootY: boolean;
  bakeRootXZ: boolean;
  basedUponRot: 'Original' | 'BodyOrientation';
  basedUponY: 'Original' | 'Feet' | 'CenterOfMass';
  curveName: string;
  curveKeys: CurveKeyframe[];
  events: AnimEventDef[];
}

export interface AvatarBoneEntry {
  slot: string;
  mappedBone: string;
  required: boolean;
  valid: boolean;
}

export interface MusclePreviewValues {
  spineFrontBack: number; // -1..1
  headNod: number; // -1..1
  leftArmRaise: number; // -1..1
  rightArmRaise: number; // -1..1
  legSpread: number; // -1..1
  fistCurl: number; // 0..1
}

export interface IKSettings {
  enabled: boolean;
  lookAtWeight: number;
  lookAtBodyWeight: number;
  lookAtHeadWeight: number;
  lookAtTarget: [number, number, number];
  rightHandWeight: number;
  rightHandRotWeight: number;
  rightHandTarget: [number, number, number];
  leftHandWeight: number;
  footIK: boolean;
}

export interface MecanimConfig {
  enabled: boolean;
  previewActive: boolean;
  controllerName: string;
  avatarName: string;
  rigType: RigAnimationType;
  avatarDefinition: AvatarDefinitionMode;
  copyFromAvatar: string;
  retargetTarget: 'Robot' | 'Teddy' | 'Knight' | 'Explorer';
  applyRootMotion: boolean;
  animatePhysics: boolean;
  cullingMode: 'AlwaysAnimate' | 'BasedOnRenderers';
  activeLayerId: string;
  activeClipId: string;
  params: MecanimParamDef[];
  layers: MecanimLayerDef[];
  blendTree: BlendTreeDef;
  clips: MecanimClipDef[];
  bones: AvatarBoneEntry[];
  muscles: MusclePreviewValues;
  ik: IKSettings;
}

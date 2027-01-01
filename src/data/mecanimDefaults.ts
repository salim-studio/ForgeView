import { BlendTreeMotion, CurveKeyframe, MecanimConfig } from '../types/mecanim';

export const DEFAULT_MECANIM_CONFIG: MecanimConfig = {
  enabled: true,
  previewActive: true,
  controllerName: 'BotControlScript.controller',
  avatarName: 'RobotAvatar',
  rigType: 'Humanoid',
  avatarDefinition: 'CreateFromModel',
  copyFromAvatar: 'RobotAvatar',
  retargetTarget: 'Robot',
  applyRootMotion: true,
  animatePhysics: false,
  cullingMode: 'AlwaysAnimate',
  activeLayerId: 'layer-base',
  activeClipId: 'clip-jump',
  params: [
    { name: 'Speed', kind: 'float', floatVal: 0.6 },
    { name: 'Direction', kind: 'float', floatVal: 0.0 },
    { name: 'Jump', kind: 'bool', boolVal: false },
    { name: 'JumpDown', kind: 'bool', boolVal: false },
    { name: 'Roll', kind: 'bool', boolVal: false },
    { name: 'ColliderHeight', kind: 'float', floatVal: 1.8 },
    { name: 'GravityWeight', kind: 'float', floatVal: 1.0 },
    { name: 'Wave', kind: 'bool', boolVal: false },
  ],
  layers: [
    {
      id: 'layer-base',
      name: 'Base Layer',
      weight: 1,
      blendingMode: 'Override',
      ikPass: true,
      useMask: false,
      mask: {
        root: true,
        body: true,
        head: true,
        leftArm: true,
        rightArm: true,
        leftLeg: true,
        rightLeg: true,
        leftHandIK: true,
        rightHandIK: true,
        leftFootIK: true,
        rightFootIK: true,
      },
      nodes: [
        { id: 'Entry', label: 'Entry', x: 105, y: 112, kind: 'entry', speed: 1 },
        { id: 'Any State', label: 'Any State', x: 105, y: 46, kind: 'any', speed: 1 },
        { id: 'Exit', label: 'Exit', x: 545, y: 282, kind: 'exit', speed: 1 },
        {
          id: 'Idle',
          label: 'Idle',
          x: 300,
          y: 78,
          kind: 'state',
          isDefault: true,
          clipName: 'Idle_Neutral',
          speed: 1,
          cycleOffset: 0,
          writeDefaults: true,
          ikOnFeet: true,
          behaviours: [
            {
              id: 'smb-idle',
              scriptName: 'IdleBoredTimerSMB',
              enabled: true,
              onEnterAction: 'animator.SetBool("Jump", false)',
              onExitAction: 'StopBoredTimer()',
            },
          ],
        },
        {
          id: 'Locomotion',
          label: 'Locomotion',
          x: 300,
          y: 175,
          kind: 'blendtree',
          clipName: 'Locomotion Blend Tree',
          speed: 1,
          writeDefaults: true,
          ikOnFeet: true,
          behaviours: [
            {
              id: 'smb-loco',
              scriptName: 'FootstepAudioSMB',
              enabled: true,
              onEnterAction: 'EnableFootstepAudio(true)',
              onExitAction: 'EnableFootstepAudio(false)',
            },
          ],
        },
        { id: 'Jump', label: 'Jump', x: 515, y: 120, kind: 'state', clipName: 'Jump', speed: 1, writeDefaults: true },
        { id: 'JumpDown', label: 'JumpDown', x: 515, y: 205, kind: 'state', clipName: 'JumpDown', speed: 1, writeDefaults: true },
        {
          id: 'CombatActions',
          label: 'CombatActions',
          x: 225,
          y: 282,
          kind: 'substatemachine',
          speed: 1,
          subNodes: [
            { id: 'Entry', label: 'Entry', x: 100, y: 140, kind: 'entry', speed: 1 },
            { id: 'Roll', label: 'Roll', x: 280, y: 95, kind: 'state', isDefault: true, clipName: 'Roll', speed: 1.15, writeDefaults: true },
            { id: 'AttackCombo', label: 'AttackCombo', x: 280, y: 205, kind: 'state', clipName: 'Wave', speed: 1.1, writeDefaults: true },
            { id: 'Exit', label: 'Exit', x: 490, y: 140, kind: 'exit', speed: 1 },
          ],
          subTransitions: [
            {
              id: 'sub-tr-entry',
              from: 'Entry',
              to: 'Roll',
              hasExitTime: false,
              exitTime: 0,
              duration: 0.05,
              offset: 0,
              conditions: [],
            },
            {
              id: 'sub-tr-roll-atk',
              from: 'Roll',
              to: 'AttackCombo',
              hasExitTime: false,
              exitTime: 0.8,
              duration: 0.12,
              offset: 0,
              conditions: [{ param: 'Wave', op: 'If' }],
            },
            {
              id: 'sub-tr-roll-exit',
              from: 'Roll',
              to: 'Exit',
              hasExitTime: true,
              exitTime: 0.92,
              duration: 0.15,
              offset: 0,
              conditions: [],
            },
            {
              id: 'sub-tr-atk-exit',
              from: 'AttackCombo',
              to: 'Exit',
              hasExitTime: true,
              exitTime: 0.9,
              duration: 0.15,
              offset: 0,
              conditions: [],
            },
          ],
        },
      ],
      transitions: [
        {
          id: 'tr-entry-idle',
          from: 'Entry',
          to: 'Idle',
          hasExitTime: false,
          exitTime: 0,
          fixedDuration: true,
          duration: 0.05,
          offset: 0,
          interruptionSource: 'None',
          orderedInterruption: true,
          conditions: [],
        },
        {
          id: 'tr-idle-loco',
          from: 'Idle',
          to: 'Locomotion',
          hasExitTime: false,
          exitTime: 0.9,
          fixedDuration: true,
          duration: 0.12,
          offset: 0,
          interruptionSource: 'CurrentState',
          orderedInterruption: true,
          conditions: [{ param: 'Speed', op: 'Greater', threshold: 0.1 }],
        },
        {
          id: 'tr-loco-idle',
          from: 'Locomotion',
          to: 'Idle',
          hasExitTime: false,
          exitTime: 0.9,
          fixedDuration: true,
          duration: 0.15,
          offset: 0,
          interruptionSource: 'CurrentState',
          orderedInterruption: true,
          conditions: [{ param: 'Speed', op: 'Less', threshold: 0.1 }],
        },
        {
          id: 'tr-loco-jump',
          from: 'Locomotion',
          to: 'Jump',
          hasExitTime: false,
          exitTime: 0.85,
          fixedDuration: true,
          duration: 0.08,
          offset: 0,
          interruptionSource: 'None',
          orderedInterruption: true,
          conditions: [{ param: 'Jump', op: 'If' }],
        },
        {
          id: 'tr-jump-loco',
          from: 'Jump',
          to: 'Locomotion',
          hasExitTime: true,
          exitTime: 0.88,
          fixedDuration: true,
          duration: 0.15,
          offset: 0,
          interruptionSource: 'NextState',
          orderedInterruption: true,
          conditions: [{ param: 'Jump', op: 'IfNot' }],
        },
        {
          id: 'tr-loco-jumpdown',
          from: 'Locomotion',
          to: 'JumpDown',
          hasExitTime: false,
          exitTime: 0.8,
          fixedDuration: true,
          duration: 0.1,
          offset: 0,
          interruptionSource: 'None',
          orderedInterruption: true,
          conditions: [{ param: 'JumpDown', op: 'If' }],
        },
        {
          id: 'tr-jumpdown-loco',
          from: 'JumpDown',
          to: 'Locomotion',
          hasExitTime: true,
          exitTime: 0.9,
          fixedDuration: true,
          duration: 0.18,
          offset: 0,
          interruptionSource: 'None',
          orderedInterruption: true,
          conditions: [],
        },
        {
          id: 'tr-loco-sub',
          from: 'Locomotion',
          to: 'CombatActions',
          hasExitTime: false,
          exitTime: 0.85,
          fixedDuration: true,
          duration: 0.1,
          offset: 0,
          interruptionSource: 'None',
          orderedInterruption: true,
          conditions: [{ param: 'Roll', op: 'If' }],
        },
        {
          id: 'tr-sub-loco',
          from: 'CombatActions',
          to: 'Locomotion',
          hasExitTime: true,
          exitTime: 0.92,
          fixedDuration: true,
          duration: 0.15,
          offset: 0,
          interruptionSource: 'None',
          orderedInterruption: true,
          conditions: [],
        },
      ],
    },
    {
      id: 'layer-wave',
      name: 'Layer2 (Wave)',
      weight: 1,
      blendingMode: 'Override',
      ikPass: false,
      useMask: true,
      mask: {
        root: false,
        body: false,
        head: true,
        leftArm: false,
        rightArm: true,
        leftLeg: false,
        rightLeg: false,
        leftHandIK: false,
        rightHandIK: true,
        leftFootIK: false,
        rightFootIK: false,
      },
      nodes: [
        { id: 'Any State', label: 'Any State', x: 110, y: 55, kind: 'any', speed: 1 },
        { id: 'Null', label: 'Null', x: 310, y: 110, kind: 'state', isDefault: true, clipName: 'None', speed: 1 },
        { id: 'Wave', label: 'Wave', x: 310, y: 235, kind: 'state', clipName: 'Wave', speed: 1 },
      ],
      transitions: [
        {
          id: 'tr-null-wave',
          from: 'Null',
          to: 'Wave',
          hasExitTime: false,
          exitTime: 0.9,
          duration: 0.18,
          offset: 0,
          conditions: [{ param: 'Wave', op: 'If' }],
        },
        {
          id: 'tr-wave-null',
          from: 'Wave',
          to: 'Null',
          hasExitTime: true,
          exitTime: 0.92,
          duration: 0.2,
          offset: 0,
          conditions: [{ param: 'Wave', op: 'IfNot' }],
        },
      ],
    },
  ],
  blendTree: {
    name: 'Locomotion',
    blendType: '2DFreeformDirectional',
    paramX: 'Direction',
    paramY: 'Speed',
    motions: [
      { id: 'm-walk-b', clipName: 'WalkBackwards', threshold: -0.2, posX: 0, posY: -0.2, timeScale: 1, mirror: false },
      { id: 'm-idle', clipName: 'Idle', threshold: 0, posX: 0, posY: 0, timeScale: 1, mirror: false },
      { id: 'm-walk-f', clipName: 'WalkForward', threshold: 0.5, posX: 0, posY: 0.5, timeScale: 1, mirror: false },
      { id: 'm-walk-l', clipName: 'WalkLeft', threshold: 0.5, posX: -0.75, posY: 0.5, timeScale: 1, mirror: false },
      { id: 'm-walk-r', clipName: 'WalkRight', threshold: 0.5, posX: 0.75, posY: 0.5, timeScale: 1, mirror: false },
      { id: 'm-run-f', clipName: 'RunForward', threshold: 1.0, posX: 0, posY: 1.0, timeScale: 1, mirror: false },
      { id: 'm-run-l', clipName: 'RunLeft', threshold: 1.0, posX: -1.0, posY: 1.0, timeScale: 1, mirror: false },
      { id: 'm-run-r', clipName: 'RunRight', threshold: 1.0, posX: 1.0, posY: 1.0, timeScale: 1, mirror: false },
    ],
  },
  clips: [
    {
      id: 'clip-idle',
      name: 'Idle_Neutral',
      lengthSec: 2.4,
      loopTime: true,
      loopPose: true,
      bakeRootRotation: true,
      bakeRootY: true,
      bakeRootXZ: true,
      basedUponRot: 'Original',
      basedUponY: 'Feet',
      curveName: 'BreathingWeight',
      curveKeys: [
        { t: 0, v: 0.2 },
        { t: 0.5, v: 0.85 },
        { t: 1, v: 0.2 },
      ],
      events: [],
    },
    {
      id: 'clip-walk',
      name: 'WalkForward',
      lengthSec: 1.05,
      loopTime: true,
      loopPose: true,
      bakeRootRotation: false,
      bakeRootY: true,
      bakeRootXZ: false,
      basedUponRot: 'BodyOrientation',
      basedUponY: 'Feet',
      curveName: 'FootstepWeight',
      curveKeys: [
        { t: 0, v: 1 },
        { t: 0.25, v: 0.15 },
        { t: 0.5, v: 1 },
        { t: 0.75, v: 0.15 },
        { t: 1, v: 1 },
      ],
      events: [
        { id: 'ev-1', time: 0.25, fnName: 'OnFootstep', param: 'Left' },
        { id: 'ev-2', time: 0.75, fnName: 'OnFootstep', param: 'Right' },
      ],
    },
    {
      id: 'clip-run',
      name: 'RunForward',
      lengthSec: 0.72,
      loopTime: true,
      loopPose: true,
      bakeRootRotation: false,
      bakeRootY: true,
      bakeRootXZ: false,
      basedUponRot: 'BodyOrientation',
      basedUponY: 'Feet',
      curveName: 'StrideImpulse',
      curveKeys: [
        { t: 0, v: 0.3 },
        { t: 0.25, v: 1.0 },
        { t: 0.5, v: 0.3 },
        { t: 0.75, v: 1.0 },
        { t: 1, v: 0.3 },
      ],
      events: [{ id: 'ev-3', time: 0.5, fnName: 'OnSprintDust', param: 'Burst' }],
    },
    {
      id: 'clip-jump',
      name: 'Jump',
      lengthSec: 0.95,
      loopTime: false,
      loopPose: false,
      bakeRootRotation: true,
      bakeRootY: false,
      bakeRootXZ: false,
      basedUponRot: 'Original',
      basedUponY: 'Original',
      curveName: 'ColliderHeight',
      curveKeys: [
        { t: 0, v: 1.8 },
        { t: 0.25, v: 1.15 },
        { t: 0.55, v: 0.95 },
        { t: 0.8, v: 1.35 },
        { t: 1, v: 1.8 },
      ],
      events: [{ id: 'ev-4', time: 0.12, fnName: 'OnJumpTakeoff', param: 'Up' }],
    },
    {
      id: 'clip-wave',
      name: 'Wave',
      lengthSec: 1.4,
      loopTime: true,
      loopPose: false,
      bakeRootRotation: true,
      bakeRootY: true,
      bakeRootXZ: true,
      basedUponRot: 'Original',
      basedUponY: 'Original',
      curveName: 'WaveWeight',
      curveKeys: [
        { t: 0, v: 0.0 },
        { t: 0.2, v: 1.0 },
        { t: 0.8, v: 1.0 },
        { t: 1, v: 0.0 },
      ],
      events: [{ id: 'ev-5', time: 0.5, fnName: 'OnWaveApex', param: 'RightHand' }],
    },
  ],
  bones: [
    { slot: 'Hips', mappedBone: 'mixamorig:Hips', required: true, valid: true },
    { slot: 'Spine', mappedBone: 'mixamorig:Spine', required: true, valid: true },
    { slot: 'Chest', mappedBone: 'mixamorig:Spine2', required: false, valid: true },
    { slot: 'Neck', mappedBone: 'mixamorig:Neck', required: false, valid: true },
    { slot: 'Head', mappedBone: 'mixamorig:Head', required: true, valid: true },
    { slot: 'LeftUpperArm', mappedBone: 'mixamorig:LeftArm', required: true, valid: true },
    { slot: 'LeftLowerArm', mappedBone: 'mixamorig:LeftForeArm', required: true, valid: true },
    { slot: 'LeftHand', mappedBone: 'mixamorig:LeftHand', required: true, valid: true },
    { slot: 'RightUpperArm', mappedBone: 'mixamorig:RightArm', required: true, valid: true },
    { slot: 'RightLowerArm', mappedBone: 'mixamorig:RightForeArm', required: true, valid: true },
    { slot: 'RightHand', mappedBone: 'mixamorig:RightHand', required: true, valid: true },
    { slot: 'LeftUpperLeg', mappedBone: 'mixamorig:LeftUpLeg', required: true, valid: true },
    { slot: 'LeftLowerLeg', mappedBone: 'mixamorig:LeftLeg', required: true, valid: true },
    { slot: 'LeftFoot', mappedBone: 'mixamorig:LeftFoot', required: true, valid: true },
    { slot: 'RightUpperLeg', mappedBone: 'mixamorig:RightUpLeg', required: true, valid: true },
    { slot: 'RightLowerLeg', mappedBone: 'mixamorig:RightLeg', required: true, valid: true },
    { slot: 'RightFoot', mappedBone: 'mixamorig:RightFoot', required: true, valid: true },
  ],
  muscles: {
    spineFrontBack: 0,
    headNod: 0,
    leftArmRaise: 0,
    rightArmRaise: 0,
    legSpread: 0,
    fistCurl: 0.25,
  },
  ik: {
    enabled: false,
    lookAtWeight: 0.85,
    lookAtBodyWeight: 0.25,
    lookAtHeadWeight: 0.9,
    lookAtTarget: [1.5, 1.8, 2.2],
    rightHandWeight: 0.0,
    rightHandRotWeight: 0.5,
    rightHandTarget: [0.85, 1.55, 0.95],
    leftHandWeight: 0.0,
    footIK: true,
  },
};

export function cloneMecanimConfig(cfg: MecanimConfig): MecanimConfig {
  return JSON.parse(JSON.stringify(cfg)) as MecanimConfig;
}

export function computeBlendWeights(
  motions: BlendTreeMotion[],
  dirX: number,
  speedY: number,
  blendType: MecanimConfig['blendTree']['blendType']
): { id: string; clipName: string; weight: number }[] {
  if (motions.length === 0) return [];
  const raw = motions.map((m) => {
    const dist =
      blendType === '1D'
        ? Math.abs(speedY - m.threshold)
        : Math.hypot(dirX - m.posX, speedY - m.posY);
    const w = 1 / Math.pow(Math.max(0.05, dist), 2);
    return { id: m.id, clipName: m.clipName, w };
  });
  const sum = raw.reduce((acc, r) => acc + r.w, 0) || 1;
  return raw.map((r) => ({
    id: r.id,
    clipName: r.clipName,
    weight: r.w / sum,
  }));
}

export function sampleCurve(keys: CurveKeyframe[], tNorm: number): number {
  if (keys.length === 0) return 1;
  const sorted = [...keys].sort((a, b) => a.t - b.t);
  if (tNorm <= sorted[0].t) return sorted[0].v;
  if (tNorm >= sorted[sorted.length - 1].t) return sorted[sorted.length - 1].v;
  for (let i = 0; i < sorted.length - 1; i += 1) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (tNorm >= a.t && tNorm <= b.t) {
      const span = Math.max(0.0001, b.t - a.t);
      const u = (tNorm - a.t) / span;
      // Smooth hermite interpolation
      const s = u * u * (3 - 2 * u);
      return a.v + (b.v - a.v) * s;
    }
  }
  return sorted[0].v;
}

export function generateBotControlScript(cfg: MecanimConfig): string {
  return `using UnityEngine;
using System.Collections;

[RequireComponent(typeof(Animator))]
[RequireComponent(typeof(CapsuleCollider))]
[RequireComponent(typeof(Rigidbody))]
public class BotControlScript : MonoBehaviour
{
    public float animSpeed = 1.5f;
    public bool useCurves = true;

    private Animator anim;
    private AnimatorStateInfo currentBaseState;
    private AnimatorStateInfo layer2CurrentState;
    private CapsuleCollider col;

    static int idleState = Animator.StringToHash("Base Layer.Idle");
    static int locoState = Animator.StringToHash("Base Layer.Locomotion");
    static int jumpState = Animator.StringToHash("Base Layer.Jump");
    static int jumpDownState = Animator.StringToHash("Base Layer.JumpDown");
    static int rollState = Animator.StringToHash("Base Layer.Roll");
    static int waveState = Animator.StringToHash("${cfg.layers[1]?.name ?? 'Layer2'}.Wave");

    void Start()
    {
        anim = GetComponent<Animator>();
        col = GetComponent<CapsuleCollider>();
        anim.applyRootMotion = ${cfg.applyRootMotion ? 'true' : 'false'};
        if (anim.layerCount == 2)
            anim.SetLayerWeight(1, ${(cfg.layers[1]?.weight ?? 1).toFixed(2)}f);
    }

    void FixedUpdate()
    {
        float h = Input.GetAxis("Horizontal");
        float v = Input.GetAxis("Vertical");
        anim.SetFloat("Speed", v);
        anim.SetFloat("Direction", h);
        anim.speed = animSpeed;

        currentBaseState = anim.GetCurrentAnimatorStateInfo(0);
        if (anim.layerCount == 2)
            layer2CurrentState = anim.GetCurrentAnimatorStateInfo(1);

        if (currentBaseState.nameHash == locoState)
        {
            if (Input.GetButtonDown("Jump"))
                anim.SetBool("Jump", true);
        }
        else if (currentBaseState.nameHash == jumpState)
        {
            if (!anim.IsInTransition(0))
            {
                if (useCurves)
                    col.height = anim.GetFloat("ColliderHeight");
                anim.SetBool("Jump", false);
            }
        }
        else if (currentBaseState.nameHash == idleState)
        {
            if (Input.GetButtonUp("Jump"))
                anim.SetBool("Wave", true);
        }
        if (layer2CurrentState.nameHash == waveState && !anim.IsInTransition(1))
            anim.SetBool("Wave", false);
    }

    void OnAnimatorIK(int layerIndex)
    {
        ${cfg.ik.enabled ? `anim.SetLookAtWeight(${cfg.ik.lookAtWeight.toFixed(2)}f, ${cfg.ik.lookAtBodyWeight.toFixed(2)}f, ${cfg.ik.lookAtHeadWeight.toFixed(2)}f);
        anim.SetLookAtPosition(new Vector3(${cfg.ik.lookAtTarget.join('f, ')}f));
        anim.SetIKPositionWeight(AvatarIKGoal.RightHand, ${cfg.ik.rightHandWeight.toFixed(2)}f);
        anim.SetIKPosition(AvatarIKGoal.RightHand, new Vector3(${cfg.ik.rightHandTarget.join('f, ')}f));` : '// Enable IK Pass in Mecanim IK tab to drive LookAt & AvatarIKGoal targets'}
    }
}`;
}

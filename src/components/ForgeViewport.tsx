import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CameraEntity,
  CharacterEntity,
  ForgeProject,
  GizmoMode,
  LightEntity,
  PropEntity,
  SceneEntity,
  TransformData,
} from '../types/forge';
import {
  applyEntityTransform,
  buildEntityHandle,
  createThreeMaterial,
  EntityHandle,
  syncThreeMaterialFromAsset,
} from '../three/entityFactory';
import {
  createArchitecturalGridTexture,
  createContactShadowTexture,
} from '../three/proceduralTextures';
import { playLevelSfx, startLevelMusic, stopLevelMusic } from '../utils/gameAudioEngine';

interface ForgeViewportProps {
  project: ForgeProject;
  selectedId: string | null;
  gizmoMode: GizmoMode;
  isPlaying: boolean;
  focusNonce: number;
  previewCameraNonce: number;
  onSelect: (id: string | null) => void;
  onTransformCommit: (id: string, transform: TransformData) => void;
  onPlayKeyEvent: (code: string) => void;
  onPlayCollectEvent: (prop: PropEntity) => void;
  onPlayEntityClick: (id: string) => void;
  playMessage: string | null;
  playScore: number;
  gizmoSpace?: 'world' | 'local';
  snapEnabled?: boolean;
  showGrid?: boolean;
  wireframe?: boolean;
  showStats?: boolean;
  hiddenCategories?: string[];
  isPaused?: boolean;
  showGizmo?: boolean;
  gizmoEnabled?: boolean;
  stepNonce?: number;
  resetCameraNonce?: number;
  mecanimOpen?: boolean;
  onWeaponHitEnemy?: (enemyName: string, pts: number) => void;
  onNextLevel?: () => void;
}

const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return true;
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export function ForgeViewport({
  project,
  selectedId,
  gizmoMode,
  isPlaying,
  focusNonce,
  previewCameraNonce,
  onSelect,
  onTransformCommit,
  onPlayKeyEvent,
  onPlayCollectEvent,
  onPlayEntityClick,
  playMessage,
  playScore,
  gizmoSpace = 'world',
  snapEnabled = false,
  showGrid = true,
  wireframe = false,
  showStats = false,
  hiddenCategories = [],
  isPaused = false,
  showGizmo = true,
  gizmoEnabled = true,
  stepNonce = 0,
  resetCameraNonce = 0,
  mecanimOpen = false,
  onWeaponHitEnemy,
  onNextLevel,
}: ForgeViewportProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);
  const [stats, setStats] = useState({ fps: 60, calls: 0, tris: 0 });
  const fpsRef = useRef({ frames: 0, since: performance.now() });

  // Refs for latest React props inside stable WebGL loop
  const projectRef = useRef(project);
  projectRef.current = project;
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const showStatsRef = useRef(showStats);
  showStatsRef.current = showStats;
  const mecanimOpenRef = useRef(mecanimOpen);
  mecanimOpenRef.current = mecanimOpen;
  const stepOneFrameRef = useRef(false);

  const callbacksRef = useRef({
    onSelect,
    onTransformCommit,
    onPlayKeyEvent,
    onPlayCollectEvent,
    onPlayEntityClick,
  });
  callbacksRef.current = {
    onSelect,
    onTransformCommit,
    onPlayKeyEvent,
    onPlayCollectEvent,
    onPlayEntityClick,
  };

  const weaponHitRef = useRef(onWeaponHitEnemy);
  weaponHitRef.current = onWeaponHitEnemy;
  const fireWeapon3DRef = useRef<() => void>(() => {});

  // Runtime state for Play Mode physics, weapons, VFX & animation
  const playRuntimeRef = useRef<{
    keys: Record<string, boolean>;
    playerVelY: number;
    playerGrounded: boolean;
    collectedIds: Set<string>;
    patrolAnchors: Map<string, THREE.Vector3>;
    projectiles: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number; damage: number; color: string }[];
    sparks: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number; maxLife: number }[];
    ambientTimer: number;
    lastFireAt: number;
    hitCooldowns: Map<string, number>;
    elapsed: number;
  }>({
    keys: {},
    playerVelY: 0,
    playerGrounded: true,
    collectedIds: new Set(),
    patrolAnchors: new Map(),
    projectiles: [],
    sparks: [],
    ambientTimer: 0,
    lastFireAt: 0,
    hitCooldowns: new Map(),
    elapsed: 0,
  });

  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    orbit: OrbitControls;
    gizmo: TransformControls;
    hemi: THREE.HemisphereLight;
    groundMat: THREE.MeshStandardMaterial;
    gridHelper: THREE.GridHelper;
    materialsMap: Map<string, THREE.MeshPhysicalMaterial>;
    handles: Map<string, EntityHandle>;
    handleSignatures: Map<string, string>;
    isSoftwareGl: boolean;
    requestRender: () => void;
    gizmoDragging: boolean;
    savedEditCamPos: THREE.Vector3 | null;
    savedEditTarget: THREE.Vector3 | null;
  } | null>(null);

  // Mount Three.js editor viewport ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const rect = container.getBoundingClientRect();
    const initW = Math.max(300, rect.width);
    const initH = Math.max(300, rect.height);
    renderer.setSize(initW, initH);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(projectRef.current.skyColor);
    scene.fog = new THREE.FogExp2(projectRef.current.skyColor, projectRef.current.fogDensity);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(45, initW / initH, 0.15, 160);
    camera.position.set(10.5, 6.8, 11.8);

    const orbit = new OrbitControls(camera, renderer.domElement);
    orbit.enableDamping = !isSoftwareGl;
    orbit.dampingFactor = 0.07;
    orbit.maxPolarAngle = Math.PI / 2 - 0.02;
    orbit.minDistance = 1.8;
    orbit.maxDistance = 55;
    orbit.target.set(0, 1.2, 0);
    orbit.update();

    const gizmo = new TransformControls(camera, renderer.domElement);
    gizmo.setSize(0.85);
    const gizmoHelper = gizmo.getHelper();
    scene.add(gizmoHelper);

    const hemi = new THREE.HemisphereLight(0xf3f7ff, 0x5c6473, projectRef.current.ambientIntensity);
    scene.add(hemi);

    // Astra 6.3 Cool-tinted architectural rim fill light (shadow-free for 0 extra shadow cost)
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.58);
    rimLight.position.set(-11, 8.5, -12);
    scene.add(rimLight);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const gridTex = createArchitecturalGridTexture(maxAnisotropy, false);
    const groundMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(projectRef.current.groundColor),
      map: gridTex,
      roughness: 0.84,
      metalness: 0.04,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const gridHelper = new THREE.GridHelper(40, 40, 0x9aa4b2, 0xcbd2db);
    gridHelper.position.y = 0.004;
    scene.add(gridHelper);

    const shadowTex = createContactShadowTexture();
    const centerShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.25,
      })
    );
    centerShadow.rotation.x = -Math.PI / 2;
    centerShadow.position.y = 0.002;
    scene.add(centerShadow);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!sync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const stepPlayMode = (dt: number) => {
      const ctx = engineRef.current;
      if (!ctx) return;
      const proj = projectRef.current;
      const runtime = playRuntimeRef.current;
      runtime.elapsed += dt;

      // Spin coin pickups cleanly
      for (const entity of proj.entities) {
        if (entity.kind === 'prop' && entity.propKind === 'coin') {
          const h = ctx.handles.get(entity.id);
          if (h && !runtime.collectedIds.has(entity.id)) {
            h.root.rotation.y += dt * 2.4;
          }
        }
      }

      // Find controllable player character
      const playerEnt = proj.entities.find(
        (e): e is CharacterEntity => e.kind === 'character' && e.role === 'player' && e.visible
      );
      const playerHandle = playerEnt ? ctx.handles.get(playerEnt.id) : null;

      if (playerEnt && playerHandle) {
        // Compute camera-relative horizontal movement
        camera.getWorldDirection(_forward);
        _forward.y = 0;
        if (_forward.lengthSq() > 0.0001) _forward.normalize();
        _right.crossVectors(_forward, _up).normalize();

        _move.set(0, 0, 0);
        if (runtime.keys['KeyW'] || runtime.keys['ArrowUp']) _move.add(_forward);
        if (runtime.keys['KeyS'] || runtime.keys['ArrowDown']) _move.sub(_forward);
        if (runtime.keys['KeyD'] || runtime.keys['ArrowRight']) _move.add(_right);
        if (runtime.keys['KeyA'] || runtime.keys['ArrowLeft']) _move.sub(_right);

        const sprinting = runtime.keys['ShiftLeft'] || runtime.keys['ShiftRight'];
        const speedMult = proj.physics?.playerSpeedMultiplier ?? 1;
        const speed = playerEnt.moveSpeed * speedMult * (sprinting ? 1.55 : 1.0);
        const moving = _move.lengthSq() > 0.001;

        if (moving) {
          _move.normalize();
          playerHandle.root.position.x = THREE.MathUtils.clamp(
            playerHandle.root.position.x + _move.x * speed * dt,
            -26,
            26
          );
          playerHandle.root.position.z = THREE.MathUtils.clamp(
            playerHandle.root.position.z + _move.z * speed * dt,
            -26,
            26
          );
          const targetYaw = Math.atan2(_move.x, _move.z);
          const diff = Math.atan2(
            Math.sin(targetYaw - playerHandle.root.rotation.y),
            Math.cos(targetYaw - playerHandle.root.rotation.y)
          );
          playerHandle.root.rotation.y += diff * Math.min(1, dt * 12);
        }

        // Jump + gravity (respecting active level physics tuning)
        const jumpMult = proj.physics?.jumpMultiplier ?? 1;
        const gravityAccel = Math.max(1.5, Math.abs(proj.physics?.gravity ?? -9.81) * 2);
        const bounciness = proj.physics?.bounciness ?? 0;

        if (runtime.keys['Space'] && runtime.playerGrounded) {
          runtime.playerVelY = playerEnt.jumpForce * jumpMult;
          runtime.playerGrounded = false;
          playLevelSfx('jump', true);
        }
        runtime.playerVelY -= gravityAccel * dt;
        playerHandle.root.position.y += runtime.playerVelY * dt;

        // Ground & platform top landing check
        let floorY = 0;
        for (const e of proj.entities) {
          if (e.kind === 'prop' && e.propKind === 'platform' && e.visible) {
            const ph = ctx.handles.get(e.id);
            if (!ph) continue;
            const halfX = 1.7 * e.transform.scale[0];
            const halfZ = 1.7 * e.transform.scale[2];
            if (
              Math.abs(playerHandle.root.position.x - ph.root.position.x) < halfX &&
              Math.abs(playerHandle.root.position.z - ph.root.position.z) < halfZ &&
              playerHandle.root.position.y >= ph.root.position.y - 0.35
            ) {
              floorY = Math.max(floorY, ph.root.position.y);
            }
          }
        }
        if (playerHandle.root.position.y <= floorY) {
          playerHandle.root.position.y = floorY;
          if (bounciness > 0.08 && runtime.playerVelY < -3.2) {
            runtime.playerVelY = -runtime.playerVelY * Math.min(0.85, bounciness);
            runtime.playerGrounded = false;
          } else {
            runtime.playerVelY = 0;
            runtime.playerGrounded = true;
          }
        }

        // Mecanim & procedural limb animation
        if (playerHandle.rig) {
          const mec = playerEnt.mecanim;
          const waveLayer = mec?.layers?.[1];
          const waveOn = Boolean(mec?.params.find((p) => p.name === 'Wave')?.boolVal);
          const speedAbs = moving ? (sprinting ? 1.0 : 0.6) : 0;
          const freq = sprinting ? 14 : 9.5;
          const swing = moving ? Math.sin(runtime.elapsed * freq) * (0.45 + speedAbs * 0.25) : 0;
          const airborne = !runtime.playerGrounded;

          playerHandle.rig.leftLeg.rotation.x = airborne ? -0.55 : swing;
          playerHandle.rig.rightLeg.rotation.x = airborne ? 0.35 : -swing;
          playerHandle.rig.leftArm.rotation.x = airborne ? -0.8 : -swing * 0.75;
          playerHandle.rig.rightArm.rotation.x = airborne ? -0.8 : swing * 0.75;
          playerHandle.rig.rightArm.rotation.z = 0;

          // Layer 2 (Wave) with Avatar Mask override
          if (waveOn && waveLayer && waveLayer.weight > 0.05) {
            const w = waveLayer.weight;
            const waveAngle = -2.25 + Math.sin(runtime.elapsed * 8) * 0.38;
            if (!waveLayer.useMask || waveLayer.mask.rightArm) {
              playerHandle.rig.rightArm.rotation.z = -waveAngle * w;
              playerHandle.rig.rightArm.rotation.x = -0.35 * w;
            }
            if (!waveLayer.useMask || waveLayer.mask.leftArm) {
              playerHandle.rig.leftArm.rotation.z = waveAngle * w;
            }
          }

          // ColliderHeight curve shrink while jumping
          const colH = airborne ? 1.12 : 1.8;
          playerHandle.rig.colliderWireframe.visible = Boolean(mec?.enabled && showGizmo);
          playerHandle.rig.colliderWireframe.scale.y = (colH / 1.8) * 2.2;
          playerHandle.rig.colliderWireframe.position.y = (colH / 1.8) * 1.1;

          // IK LookAt head turn
          if (mec?.ik.enabled) {
            const dx = mec.ik.lookAtTarget[0] - playerHandle.root.position.x;
            const dz = mec.ik.lookAtTarget[2] - playerHandle.root.position.z;
            const targetYaw = Math.atan2(dx, dz) - playerHandle.root.rotation.y;
            playerHandle.rig.head.rotation.y = THREE.MathUtils.clamp(targetYaw, -0.9, 0.9) * mec.ik.lookAtHeadWeight;
          } else {
            playerHandle.rig.head.rotation.y = 0;
          }

          playerHandle.rig.torso.position.y =
            0.88 + (moving ? Math.abs(Math.sin(runtime.elapsed * freq)) * 0.06 : Math.sin(runtime.elapsed * 2.5) * 0.015);
        }

        // Check collectible pickup overlaps
        for (const e of proj.entities) {
          if (e.kind === 'prop' && e.collectible && !runtime.collectedIds.has(e.id) && e.visible) {
            const ch = ctx.handles.get(e.id);
            if (!ch) continue;
            const dx = playerHandle.root.position.x - ch.root.position.x;
            const dz = playerHandle.root.position.z - ch.root.position.z;
            if (Math.hypot(dx, dz) < 1.25) {
              runtime.collectedIds.add(e.id);
              ch.root.visible = false;
              playLevelSfx('collect', true);
              for (let i = 0; i < 6; i++) {
                const sm = new THREE.Mesh(
                  new THREE.SphereGeometry(0.11, 6, 6),
                  new THREE.MeshBasicMaterial({ color: '#FACC15' })
                );
                sm.position.copy(ch.root.position).setY(ch.root.position.y + 0.6);
                ctx.scene.add(sm);
                const ang = (i / 6) * Math.PI * 2;
                runtime.sparks.push({
                  mesh: sm,
                  vel: new THREE.Vector3(Math.cos(ang) * 3.2, 2.5 + Math.random() * 2, Math.sin(ang) * 3.2),
                  life: 0.45,
                  maxLife: 0.45,
                });
              }
              callbacksRef.current.onPlayCollectEvent(e);
            }
          }
        }

        // Ambient Level VFX Particles around player
        const vfxSpec = proj.activeLevelMeta?.vfx;
        runtime.ambientTimer += dt;
        if (vfxSpec && runtime.ambientTimer >= 0.22 && runtime.sparks.length < 36) {
          runtime.ambientTimer = 0;
          const sm = new THREE.Mesh(
            new THREE.SphereGeometry(0.08, 6, 6),
            new THREE.MeshBasicMaterial({ color: vfxSpec.color })
          );
          sm.position.set(
            playerHandle.root.position.x + (Math.random() - 0.5) * 14,
            0.3 + Math.random() * 3.2,
            playerHandle.root.position.z + (Math.random() - 0.5) * 14
          );
          ctx.scene.add(sm);
          runtime.sparks.push({
            mesh: sm,
            vel: new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.9 + Math.random() * 1.1, (Math.random() - 0.5) * 0.8),
            life: 0.9,
            maxLife: 0.9,
          });
        }

        // Active Chase Camera follow
        const activeCam = proj.entities.find(
          (e): e is CameraEntity => e.kind === 'camera' && e.id === proj.activeCameraId
        );
        if (activeCam && activeCam.cameraMode === 'follow') {
          _camGoal.set(
            playerHandle.root.position.x,
            playerHandle.root.position.y + 4.4,
            playerHandle.root.position.z + 7.2
          );
          _lookGoal.set(
            playerHandle.root.position.x,
            playerHandle.root.position.y + 1.2,
            playerHandle.root.position.z
          );
          camera.position.lerp(_camGoal, Math.min(1, dt * 6));
          orbit.target.lerp(_lookGoal, Math.min(1, dt * 8));
        }
      }

      // Patrol NPC / Enemy characters
      for (const e of proj.entities) {
        if (e.kind === 'character' && e.role !== 'player' && e.patrol && e.visible) {
          const ch = ctx.handles.get(e.id);
          if (!ch) continue;
          let anchor = runtime.patrolAnchors.get(e.id);
          if (!anchor) {
            anchor = ch.root.position.clone();
            runtime.patrolAnchors.set(e.id, anchor);
          }
          const t = runtime.elapsed * (e.moveSpeed * 0.42);
          const nextX = anchor.x + Math.cos(t) * e.patrolRadius;
          const nextZ = anchor.z + Math.sin(t) * e.patrolRadius * 0.6;
          ch.root.rotation.y = Math.atan2(nextX - ch.root.position.x, nextZ - ch.root.position.z);
          ch.root.position.x = nextX;
          ch.root.position.z = nextZ;
          if (ch.rig) {
            const swing = Math.sin(runtime.elapsed * 8) * 0.55;
            ch.rig.leftLeg.rotation.x = swing;
            ch.rig.rightLeg.rotation.x = -swing;
            ch.rig.leftArm.rotation.x = -swing * 0.7;
            ch.rig.rightArm.rotation.x = swing * 0.7;
          }
        }
      }

      // Update Weapon Projectiles & Check Enemy Hits
      for (let i = runtime.projectiles.length - 1; i >= 0; i--) {
        const p = runtime.projectiles[i];
        p.mesh.position.addScaledVector(p.vel, dt);
        p.life -= dt;
        let hit = false;
        for (const e of proj.entities) {
          if (e.kind === 'character' && e.role !== 'player' && e.visible) {
            const eh = ctx.handles.get(e.id);
            if (!eh) continue;
            const dist = Math.hypot(p.mesh.position.x - eh.root.position.x, p.mesh.position.z - eh.root.position.z);
            if (dist < 1.25) {
              hit = true;
              const nowMs = performance.now();
              const prevHit = runtime.hitCooldowns.get(e.id) ?? 0;
              if (nowMs - prevHit > 240) {
                runtime.hitCooldowns.set(e.id, nowMs);
                playLevelSfx('boom', true);
                weaponHitRef.current?.(e.name, Math.round(p.damage * 4));
                eh.root.position.x += Math.sign(p.vel.x) * 0.45;
                eh.root.position.z += Math.sign(p.vel.z) * 0.45;
                for (let k = 0; k < 7; k++) {
                  const sm = new THREE.Mesh(
                    new THREE.SphereGeometry(0.12, 6, 6),
                    new THREE.MeshBasicMaterial({ color: p.color })
                  );
                  sm.position.copy(eh.root.position).setY(eh.root.position.y + 1.0);
                  ctx.scene.add(sm);
                  const ang = (k / 7) * Math.PI * 2;
                  runtime.sparks.push({
                    mesh: sm,
                    vel: new THREE.Vector3(Math.cos(ang) * 4.2, 2.2 + Math.random() * 2.5, Math.sin(ang) * 4.2),
                    life: 0.42,
                    maxLife: 0.42,
                  });
                }
              }
              break;
            }
          }
        }
        if (hit || p.life <= 0) {
          ctx.scene.remove(p.mesh);
          p.mesh.geometry.dispose();
          (p.mesh.material as THREE.Material).dispose();
          runtime.projectiles.splice(i, 1);
        }
      }

      // Update VFX Sparks
      for (let i = runtime.sparks.length - 1; i >= 0; i--) {
        const s = runtime.sparks[i];
        s.mesh.position.addScaledVector(s.vel, dt);
        s.life -= dt;
        const ratio = Math.max(0.05, s.life / s.maxLife);
        s.mesh.scale.setScalar(ratio);
        if (s.life <= 0) {
          ctx.scene.remove(s.mesh);
          s.mesh.geometry.dispose();
          (s.mesh.material as THREE.Material).dispose();
          runtime.sparks.splice(i, 1);
        }
      }
    };

    const requestRender = () => {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const shouldStep = isPlayingRef.current && (!isPausedRef.current || stepOneFrameRef.current);
        if (shouldStep) {
          stepOneFrameRef.current = false;
          stepPlayMode(dt);
        } else if (!isPlayingRef.current && mecanimOpenRef.current) {
          // Live Edit-mode Mecanim Preview on selected character
          const ctx = engineRef.current;
          const proj = projectRef.current;
          const targetEnt =
            proj.entities.find(
              (e): e is CharacterEntity => e.kind === 'character' && e.id === selectedIdRef.current
            ) ??
            proj.entities.find((e): e is CharacterEntity => e.kind === 'character' && e.role === 'player');
          const handle = targetEnt && ctx ? ctx.handles.get(targetEnt.id) : null;
          if (targetEnt && handle?.rig && targetEnt.mecanim?.previewActive) {
            playRuntimeRef.current.elapsed += dt;
            const t = playRuntimeRef.current.elapsed;
            const mec = targetEnt.mecanim;
            const spd = mec.params.find((p) => p.name === 'Speed')?.floatVal ?? 0;
            const dir = mec.params.find((p) => p.name === 'Direction')?.floatVal ?? 0;
            const jumpOn = Boolean(mec.params.find((p) => p.name === 'Jump')?.boolVal);
            const waveOn = Boolean(mec.params.find((p) => p.name === 'Wave')?.boolVal);
            const waveLayer = mec.layers[1];
            const spdAbs = Math.min(1.2, Math.abs(spd));
            const freq = 6 + spdAbs * 7;
            const swing = spdAbs > 0.08 ? Math.sin(t * freq) * Math.min(0.85, spdAbs * 0.65) : 0;

            handle.rig.leftLeg.rotation.x = jumpOn ? -0.55 : swing;
            handle.rig.rightLeg.rotation.x = jumpOn ? 0.38 : -swing;
            handle.rig.leftLeg.rotation.z = -mec.muscles.legSpread * 0.35;
            handle.rig.rightLeg.rotation.z = mec.muscles.legSpread * 0.35;

            handle.rig.leftArm.rotation.x = (jumpOn ? -0.85 : -swing * 0.75) - mec.muscles.leftArmRaise * 1.1;
            handle.rig.leftArm.rotation.z = Math.max(0, mec.muscles.leftArmRaise) * 0.6;
            handle.rig.rightArm.rotation.x = (jumpOn ? -0.85 : swing * 0.75) - mec.muscles.rightArmRaise * 1.1;
            handle.rig.rightArm.rotation.z = -Math.max(0, mec.muscles.rightArmRaise) * 0.6;

            // Layer 2 (Wave) + Avatar Mask evaluation
            if (waveOn && waveLayer && waveLayer.weight > 0.05) {
              const w = waveLayer.weight;
              const waveSwing = Math.sin(t * 7.5) * 0.36;
              if (!waveLayer.useMask || waveLayer.mask.rightArm) {
                handle.rig.rightArm.rotation.z = (2.15 + waveSwing) * w;
                handle.rig.rightArm.rotation.x = -0.3 * w;
              }
              if (!waveLayer.useMask || waveLayer.mask.leftArm) {
                handle.rig.leftArm.rotation.z = (-2.15 - waveSwing) * w;
              }
            }

            // Torso lean (Direction) + Muscles spine + Jump arc
            handle.rig.torso.rotation.z = -dir * 0.22;
            handle.rig.torso.rotation.x = mec.muscles.spineFrontBack * 0.45;
            handle.rig.torso.position.y =
              0.88 +
              (jumpOn
                ? Math.abs(Math.sin(t * 4.2)) * 0.75
                : spdAbs > 0.08
                  ? Math.abs(Math.sin(t * freq)) * 0.06
                  : Math.sin(t * 2.5) * 0.015);

            // Head LookAt IK + Muscle Head Nod
            if (mec.ik.enabled) {
              handle.rig.head.rotation.y =
                THREE.MathUtils.clamp(mec.ik.lookAtTarget[0] * 0.4, -0.85, 0.85) * mec.ik.lookAtHeadWeight;
              if (mec.ik.rightHandWeight > 0.05) {
                handle.rig.rightArm.rotation.x = -1.35 * mec.ik.rightHandWeight;
              }
            } else {
              handle.rig.head.rotation.y = waveOn && waveLayer?.mask.head ? Math.sin(t * 3) * 0.15 : 0;
            }
            handle.rig.head.rotation.x = mec.muscles.headNod * 0.45;

            // ColliderHeight Curve Wireframe Visualization
            const colH = jumpOn ? 1.12 : 1.8;
            handle.rig.colliderWireframe.visible = true;
            handle.rig.colliderWireframe.scale.y = (colH / 1.8) * 2.2;
            handle.rig.colliderWireframe.position.y = (colH / 1.8) * 1.1;
          }
        }

        orbit.update();
        renderer.render(scene, camera);

        if (showStatsRef.current) {
          fpsRef.current.frames += 1;
          if (now - fpsRef.current.since >= 400) {
            const fps = Math.round((fpsRef.current.frames * 1000) / Math.max(1, now - fpsRef.current.since));
            setStats({
              fps,
              calls: renderer.info.render.calls,
              tris: renderer.info.render.triangles,
            });
            fpsRef.current = { frames: 0, since: now };
          }
        }

        const shouldLoopPreview = !isPlayingRef.current && mecanimOpenRef.current;
        const done = () => {
          renderBusy = false;
          if (renderDirty || (isPlayingRef.current && !isPausedRef.current) || shouldLoopPreview) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    // Disable OrbitControls while dragging gizmo; commit transform on release
    gizmo.addEventListener('dragging-changed', (ev) => {
      const dragging = Boolean(ev.value);
      orbit.enabled = !dragging;
      if (engineRef.current) {
        engineRef.current.gizmoDragging = dragging;
      }
      if (!dragging && gizmo.object && selectedIdRef.current) {
        const obj = gizmo.object;
        callbacksRef.current.onTransformCommit(selectedIdRef.current, {
          position: [
            Number(obj.position.x.toFixed(2)),
            Number(obj.position.y.toFixed(2)),
            Number(obj.position.z.toFixed(2)),
          ],
          rotation: [
            Number(THREE.MathUtils.radToDeg(obj.rotation.x).toFixed(1)),
            Number(THREE.MathUtils.radToDeg(obj.rotation.y).toFixed(1)),
            Number(THREE.MathUtils.radToDeg(obj.rotation.z).toFixed(1)),
          ],
          scale: [
            Number(obj.scale.x.toFixed(2)),
            Number(obj.scale.y.toFixed(2)),
            Number(obj.scale.z.toFixed(2)),
          ],
        });
      }
    });
    gizmo.addEventListener('change', requestRender);
    orbit.addEventListener('change', requestRender);

    // Raycast selection (click without drag)
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      if (engineRef.current?.gizmoDragging) return;
      const box = renderer.domElement.getBoundingClientRect();
      _ndc.x = ((e.clientX - box.left) / box.width) * 2 - 1;
      _ndc.y = -((e.clientY - box.top) / box.height) * 2 + 1;
      _raycaster.setFromCamera(_ndc, camera);

      const pickRoots: THREE.Object3D[] = [];
      engineRef.current?.handles.forEach((h) => {
        if (h.root.visible) pickRoots.push(h.root);
      });
      const hits = _raycaster.intersectObjects(pickRoots, true);
      if (hits.length > 0) {
        const entityId = hits[0].object.userData.entityId as string | undefined;
        if (entityId) {
          if (isPlayingRef.current) {
            callbacksRef.current.onPlayEntityClick(entityId);
          } else {
            callbacksRef.current.onSelect(entityId);
          }
          return;
        }
      }
      if (!isPlayingRef.current) {
        callbacksRef.current.onSelect(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    engineRef.current = {
      renderer,
      scene,
      camera,
      orbit,
      gizmo,
      hemi,
      groundMat,
      gridHelper,
      materialsMap: new Map(),
      handles: new Map(),
      handleSignatures: new Map(),
      isSoftwareGl,
      requestRender,
      gizmoDragging: false,
      savedEditCamPos: null,
      savedEditTarget: null,
    };

    const resizeObserver = new ResizeObserver(() => {
      const b = container.getBoundingClientRect();
      if (b.width <= 0 || b.height <= 0) return;
      camera.aspect = b.width / b.height;
      camera.updateProjectionMatrix();
      renderer.setSize(b.width, b.height);
      requestRender();
    });
    resizeObserver.observe(container);

    requestRender();

    return () => {
      resizeObserver.disconnect();
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      engineRef.current?.handles.forEach((h) => h.dispose());
      engineRef.current?.materialsMap.forEach((m) => m.dispose());
      gridTex.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      rimLight.dispose();
      gizmo.dispose();
      orbit.dispose();
      renderer.dispose();
      engineRef.current = null;
    };
  }, []);

  // Fire active level 3D weapon
  fireWeapon3DRef.current = () => {
    const ctx = engineRef.current;
    const proj = projectRef.current;
    const runtime = playRuntimeRef.current;
    if (!ctx || !isPlayingRef.current || isPausedRef.current) return;
    const now = performance.now();
    if (now - runtime.lastFireAt < 140) return;
    runtime.lastFireAt = now;

    const playerEnt = proj.entities.find(
      (e): e is CharacterEntity => e.kind === 'character' && e.role === 'player' && e.visible
    );
    const playerHandle = playerEnt ? ctx.handles.get(playerEnt.id) : null;
    if (!playerHandle) return;

    const weapon = proj.activeLevelMeta?.weapon ?? {
      id: 'w-default',
      name: 'Pulse Blaster',
      nameAr: 'مدفع النبض',
      color: '#38BDF8',
      projectileCount: 1,
      damage: 25,
      speed: 14,
      toneHz: 480,
    };

    const count = weapon.projectileCount;
    const yaw = playerHandle.root.rotation.y;
    const angles = count === 3 ? [-0.18, 0, 0.18] : count === 2 ? [-0.1, 0.1] : [0];
    for (const a of angles) {
      const bolt = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 8, 8),
        new THREE.MeshBasicMaterial({ color: weapon.color })
      );
      bolt.position.set(
        playerHandle.root.position.x + Math.sin(yaw + a) * 0.9,
        playerHandle.root.position.y + 1.05,
        playerHandle.root.position.z + Math.cos(yaw + a) * 0.9
      );
      ctx.scene.add(bolt);
      runtime.projectiles.push({
        mesh: bolt,
        vel: new THREE.Vector3(Math.sin(yaw + a) * (weapon.speed * 1.4), 0, Math.cos(yaw + a) * (weapon.speed * 1.4)),
        life: 1.4,
        damage: weapon.damage,
        color: weapon.color,
      });
    }
    playLevelSfx('shoot', true, weapon.toneHz);
  };

  // Keyboard bindings for Play Mode WASD/Jump/Fire/Logic triggers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (isPlayingRef.current) {
        playRuntimeRef.current.keys[e.code] = true;
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
          e.preventDefault();
        }
        if (e.code === 'KeyF' && !e.repeat) {
          fireWeapon3DRef.current();
        }
        callbacksRef.current.onPlayKeyEvent(e.code);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      playRuntimeRef.current.keys[e.code] = false;
    };
    const onBlur = () => {
      playRuntimeRef.current.keys = {};
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Procedural level music when 3D Play Mode is active
  useEffect(() => {
    if (isPlaying && !isPaused) {
      startLevelMusic(project.activeLevelMeta?.music, true);
    } else {
      stopLevelMusic();
    }
    return () => stopLevelMusic();
  }, [isPlaying, isPaused, project.activeLevelId, project.activeLevelMeta]);

  // Sync Scene Environment, Materials, and Entities live
  useEffect(() => {
    const ctx = engineRef.current;
    if (!ctx) return;

    ctx.scene.background = new THREE.Color(project.skyColor);
    if (ctx.scene.fog instanceof THREE.FogExp2) {
      ctx.scene.fog.color.set(project.skyColor);
      ctx.scene.fog.density = project.fogDensity;
    }
    ctx.groundMat.color.set(project.groundColor);
    ctx.hemi.intensity = project.ambientIntensity;

    // 1. Sync PBR Materials map
    const nextMatIds = new Set(project.materials.map((m) => m.id));
    ctx.materialsMap.forEach((mat, id) => {
      if (!nextMatIds.has(id)) {
        mat.dispose();
        ctx.materialsMap.delete(id);
      }
    });
    for (const asset of project.materials) {
      const existing = ctx.materialsMap.get(asset.id);
      if (existing) {
        syncThreeMaterialFromAsset(existing, asset, wireframe);
      } else {
        const m = createThreeMaterial(asset);
        m.wireframe = wireframe || asset.wireframe;
        ctx.materialsMap.set(asset.id, m);
      }
    }

    // 2. Remove deleted entities
    const validIds = new Set(project.entities.map((e) => e.id));
    ctx.handles.forEach((handle, id) => {
      if (!validIds.has(id)) {
        if (ctx.gizmo.object === handle.root) {
          ctx.gizmo.detach();
        }
        ctx.scene.remove(handle.root);
        handle.dispose();
        ctx.handles.delete(id);
        ctx.handleSignatures.delete(id);
      }
    });

    // 3. Create or update entities
    for (const entity of project.entities) {
      const sig = JSON.stringify({
        kind: entity.kind,
        sub:
          entity.kind === 'character'
            ? `${entity.archetype}-${entity.accentColor}-${entity.materialId}`
            : entity.kind === 'prop'
              ? `${entity.propKind}-${entity.materialId}`
              : entity.kind === 'light'
                ? `${entity.lightKind}-${entity.color}-${entity.intensity}-${entity.distance}-${entity.castShadow}-${entity.enabled}`
                : `${entity.fov}-${entity.cameraMode}`,
      });

      const prevSig = ctx.handleSignatures.get(entity.id);
      let handle = ctx.handles.get(entity.id);

      if (!handle || prevSig !== sig) {
        if (handle) {
          if (ctx.gizmo.object === handle.root) ctx.gizmo.detach();
          ctx.scene.remove(handle.root);
          handle.dispose();
        }
        handle = buildEntityHandle(entity, ctx.materialsMap);
        ctx.scene.add(handle.root);
        ctx.handles.set(entity.id, handle);
        ctx.handleSignatures.set(entity.id, sig);
      } else if (!ctx.gizmoDragging) {
        // Avoid overwriting while Play Mode moves characters
        if (!isPlaying || entity.kind !== 'character') {
          applyEntityTransform(handle.root, entity);
        }
      }

      handle.root.visible =
        entity.visible &&
        !hiddenCategories.includes(entity.kind) &&
        !(isPlaying && playRuntimeRef.current.collectedIds.has(entity.id));
      if (handle.helperMesh) {
        handle.helperMesh.visible = !isPlaying && showGizmo;
      }
    }

    ctx.gridHelper.visible = !isPlaying && showGrid;

    // Attach TransformControls gizmo to selected entity in Edit mode
    if (isPlaying || !selectedId || !showGizmo || !gizmoEnabled) {
      ctx.gizmo.detach();
    } else {
      const targetHandle = ctx.handles.get(selectedId);
      if (targetHandle) {
        ctx.gizmo.attach(targetHandle.root);
      } else {
        ctx.gizmo.detach();
      }
    }

    ctx.requestRender();
  }, [project, selectedId, isPlaying, showGrid, wireframe, hiddenCategories, showGizmo, gizmoEnabled]);

  // Switch gizmo mode, coordinate space & snapping
  useEffect(() => {
    const ctx = engineRef.current;
    if (!ctx) return;
    ctx.gizmo.setMode(gizmoMode);
    ctx.gizmo.setSpace(gizmoSpace);
    ctx.gizmo.setTranslationSnap(snapEnabled ? 0.5 : null);
    ctx.gizmo.setRotationSnap(snapEnabled ? THREE.MathUtils.degToRad(15) : null);
    ctx.gizmo.setScaleSnap(snapEnabled ? 0.25 : null);
    ctx.requestRender();
  }, [gizmoMode, gizmoSpace, snapEnabled]);

  // Reset Editor camera view
  useEffect(() => {
    if (resetCameraNonce === 0) return;
    const ctx = engineRef.current;
    if (!ctx) return;
    ctx.camera.fov = 45;
    ctx.camera.updateProjectionMatrix();
    ctx.camera.position.set(10.5, 6.8, 11.8);
    ctx.orbit.target.set(0, 1.2, 0);
    ctx.orbit.update();
    ctx.requestRender();
  }, [resetCameraNonce]);

  // Wake loop when unpausing Play Mode or opening Mecanim preview
  useEffect(() => {
    const ctx = engineRef.current;
    if (!ctx) return;
    if ((isPlaying && !isPaused) || (!isPlaying && mecanimOpen)) {
      ctx.requestRender();
    } else if (!isPlaying && !mecanimOpen) {
      for (const e of projectRef.current.entities) {
        const h = ctx.handles.get(e.id);
        if (h?.rig) {
          h.rig.leftArm.rotation.set(0, 0, 0);
          h.rig.rightArm.rotation.set(0, 0, 0);
          h.rig.leftLeg.rotation.set(0, 0, 0);
          h.rig.rightLeg.rotation.set(0, 0, 0);
          h.rig.torso.rotation.set(0, 0, 0);
          h.rig.torso.position.y = 0.88;
          h.rig.head.rotation.set(0, 0, 0);
          h.rig.colliderWireframe.visible = false;
        }
      }
      ctx.requestRender();
    }
  }, [isPlaying, isPaused, mecanimOpen]);

  // Advance a single simulation frame when Step is clicked
  useEffect(() => {
    if (stepNonce === 0 || !isPlaying) return;
    stepOneFrameRef.current = true;
    engineRef.current?.requestRender();
  }, [stepNonce, isPlaying]);

  // Reset runtime state when entering/exiting Play Mode
  useEffect(() => {
    const ctx = engineRef.current;
    if (!ctx) return;
    if (isPlaying) {
      ctx.savedEditCamPos = ctx.camera.position.clone();
      ctx.savedEditTarget = ctx.orbit.target.clone();
      playRuntimeRef.current.keys = {};
      playRuntimeRef.current.collectedIds.clear();
      playRuntimeRef.current.patrolAnchors.clear();
      playRuntimeRef.current.playerVelY = 0;
      playRuntimeRef.current.playerGrounded = true;
      ctx.gizmo.detach();
      ctx.requestRender();
    } else {
      playRuntimeRef.current.keys = {};
      playRuntimeRef.current.collectedIds.clear();
      for (const p of playRuntimeRef.current.projectiles) {
        ctx.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
      }
      playRuntimeRef.current.projectiles = [];
      for (const s of playRuntimeRef.current.sparks) {
        ctx.scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        (s.mesh.material as THREE.Material).dispose();
      }
      playRuntimeRef.current.sparks = [];
      // Restore all entities strictly to Edit Mode saved transforms
      for (const e of projectRef.current.entities) {
        const h = ctx.handles.get(e.id);
        if (h) {
          applyEntityTransform(h.root, e);
          h.root.visible = e.visible;
          if (h.rig) {
            h.rig.leftArm.rotation.set(0, 0, 0);
            h.rig.rightArm.rotation.set(0, 0, 0);
            h.rig.leftLeg.rotation.set(0, 0, 0);
            h.rig.rightLeg.rotation.set(0, 0, 0);
            h.rig.torso.rotation.set(0, 0, 0);
            h.rig.torso.position.y = 0.88;
            h.rig.head.rotation.set(0, 0, 0);
            h.rig.colliderWireframe.visible = false;
          }
        }
      }
      if (ctx.savedEditCamPos && ctx.savedEditTarget) {
        ctx.camera.position.copy(ctx.savedEditCamPos);
        ctx.orbit.target.copy(ctx.savedEditTarget);
        ctx.orbit.update();
      }
      ctx.requestRender();
    }
  }, [isPlaying]);

  // Focus selected entity (shortcut F or Inspector Focus button)
  useEffect(() => {
    if (focusNonce === 0 || !selectedId) return;
    const ctx = engineRef.current;
    const handle = ctx?.handles.get(selectedId);
    if (!ctx || !handle) return;
    const target = handle.root.position.clone();
    target.y += 1.0;
    ctx.orbit.target.copy(target);
    ctx.camera.position.set(target.x + 6.5, target.y + 4.2, target.z + 6.8);
    ctx.orbit.update();
    ctx.requestRender();
  }, [focusNonce, selectedId]);

  // Preview active scene camera
  useEffect(() => {
    if (previewCameraNonce === 0) return;
    const ctx = engineRef.current;
    const camEnt = projectRef.current.entities.find(
      (e): e is CameraEntity => e.kind === 'camera' && e.id === projectRef.current.activeCameraId
    );
    if (!ctx || !camEnt) return;
    ctx.camera.fov = camEnt.fov;
    ctx.camera.updateProjectionMatrix();
    ctx.camera.position.set(...camEnt.transform.position);
    ctx.orbit.target.set(...camEnt.target);
    ctx.orbit.update();
    ctx.requestRender();
  }, [previewCameraNonce]);

  const activeLightCount = project.entities.filter(
    (e): e is LightEntity => e.kind === 'light' && e.enabled
  ).length;
  const charCount = project.entities.filter((e) => e.kind === 'character').length;

  return (
    <div className="relative w-full h-full min-h-[540px] rounded-xl overflow-hidden border border-[#D8DCE3] bg-[#E8ECF2]">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {contextLost && (
        <div className="absolute inset-0 bg-[#F4F5F7] flex items-center justify-center p-6 text-center z-30">
          <p className="text-sm font-medium text-[#111827]">
            WebGL context paused — reload the tab to restore the 3D viewport.
          </p>
        </div>
      )}

      {/* Minimal Mode & Level Progression HUD */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-col gap-1.5 items-start">
        <div className="px-2.5 py-1 rounded-md bg-white/92 border border-[#D8DCE3] text-[11px] font-medium text-[#111827] tabular-nums shadow-sm">
          {isPlaying
            ? `${isPaused ? 'PAUSED' : 'PLAY MODE'} · Score: ${playScore}${
                project.activeLevelMeta
                  ? ` · Lv.${project.activeLevelMeta.stageNumber}/10 · ${project.activeLevelMeta.difficultyLabel}`
                  : ''
              }`
            : `EDIT MODE · ${charCount} characters · ${activeLightCount} lights${wireframe ? ' · Wireframe' : ''}`}
        </div>
        {isPlaying && project.activeLevelMeta && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#111827]/90 border border-[#374151] text-[10.5px] text-white shadow">
            <span className="font-semibold text-[#38BDF8]">{project.activeLevelMeta.heroEvolution.rank}</span>
            <span className="text-[#9CA3AF]">·</span>
            <span className="font-code" style={{ color: project.activeLevelMeta.weapon.color }}>
              {project.activeLevelMeta.weapon.name} ({project.activeLevelMeta.weapon.projectileCount}x)
            </span>
            <button
              type="button"
              onClick={() => fireWeapon3DRef.current()}
              className="ml-1 px-2 py-0.5 rounded bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold cursor-pointer"
            >
              Fire (F)
            </button>
            {onNextLevel && (project.levels?.length ?? 0) > 1 && (
              <button
                type="button"
                onClick={onNextLevel}
                className="px-2 py-0.5 rounded bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold cursor-pointer"
              >
                Next Lv →
              </button>
            )}
          </div>
        )}
      </div>

      {/* Unity 3D Graphics Statistics Overlay */}
      {showStats && (
        <div className="pointer-events-none absolute top-3 right-3 z-10 w-44 rounded-lg bg-[#1F242B]/90 border border-[#3B424D] p-2.5 text-[10.5px] font-code text-[#E5E7EB] space-y-1 shadow-lg">
          <div className="font-semibold text-white border-b border-[#374151] pb-1">Graphics Statistics</div>
          <div className="flex justify-between"><span>FPS:</span><span className="text-emerald-400">{stats.fps} ({(1000 / Math.max(1, stats.fps)).toFixed(1)} ms)</span></div>
          <div className="flex justify-between"><span>Draw Calls:</span><span>{stats.calls}</span></div>
          <div className="flex justify-between"><span>Triangles:</span><span>{stats.tris.toLocaleString()}</span></div>
          <div className="flex justify-between"><span>Entities:</span><span>{project.entities.length}</span></div>
          <div className="flex justify-between"><span>Materials:</span><span>{project.materials.length}</span></div>
        </div>
      )}

      {/* Play Mode Message Banner */}
      {isPlaying && playMessage && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-md bg-[#111827] text-white text-xs font-medium shadow">
          {playMessage}
        </div>
      )}

      {/* Minimal Bottom Hint Bar */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-md bg-white/92 border border-[#D8DCE3] text-[11px] text-[#374151] whitespace-nowrap">
        {isPlaying
          ? 'WASD / Arrows Move · Shift Sprint · Space Jump · F Fire Weapon · L / E Trigger Logic'
          : 'Q Hand · W/G Move · E/R Rotate · R/S Scale · F Focus · Ctrl+Z/Y Undo/Redo · Ctrl+D Dup'}
      </div>
    </div>
  );
}

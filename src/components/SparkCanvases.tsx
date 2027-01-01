import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CharacterEntity, ForgeProject, PropEntity } from '../types/forge';
import { SparkWgslConfig } from '../types/spark';
import { buildEntityHandle, createThreeMaterial, EntityHandle } from '../three/entityFactory';
import { playBoundSparkSfx } from '../utils/sparkAudio';

interface SparkLiveSceneCanvasProps {
  project: ForgeProject;
  selectedTargetId: string | null;
  playtestActive: boolean;
  onSelectTarget: (id: string | null) => void;
  onPlaytestScoreChange: (score: number) => void;
}

export function SparkLiveSceneCanvas({
  project,
  selectedTargetId,
  playtestActive,
  onSelectTarget,
  onPlaytestScoreChange,
}: SparkLiveSceneCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);

  const selectedRef = useRef(selectedTargetId);
  selectedRef.current = selectedTargetId;
  const playtestRef = useRef(playtestActive);
  playtestRef.current = playtestActive;
  const onSelectRef = useRef(onSelectTarget);
  onSelectRef.current = onSelectTarget;
  const onScoreRef = useRef(onPlaytestScoreChange);
  onScoreRef.current = onPlaytestScoreChange;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth || 640, host.clientHeight || 420);
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(renderer.domElement);

    const handleLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', handleLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(project.skyColor || '#E8EEF5');
    if (project.fogDensity > 0) {
      scene.fog = new THREE.FogExp2(project.skyColor || '#E8EEF5', project.fogDensity);
    }

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(
      52,
      (host.clientWidth || 640) / (host.clientHeight || 420),
      0.1,
      180
    );
    camera.position.set(8.5, 6.2, 10.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.48;

    scene.add(new THREE.AmbientLight('#ffffff', Math.max(0.55, project.ambientIntensity)));
    const key = new THREE.DirectionalLight('#fff8ed', 1.35);
    key.position.set(9, 14, 7);
    key.castShadow = true;
    scene.add(key);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 44),
      new THREE.MeshStandardMaterial({ color: project.groundColor || '#CBD5E1', roughness: 0.85 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    scene.add(new THREE.GridHelper(44, 22, 0x64748b, 0xcbd5e1));

    const matMap = new Map<string, THREE.MeshPhysicalMaterial>();
    for (const m of project.materials) {
      matMap.set(m.id, createThreeMaterial(m));
    }

    const handles = new Map<string, EntityHandle>();
    const propCollectibles: { id: string; root: THREE.Group; score: number; collected: boolean }[] = [];
    const patrols: { id: string; root: THREE.Group; baseX: number; baseZ: number; radius: number; speed: number }[] = [];
    let playerHandle: EntityHandle | null = null;
    let playerInitPos = new THREE.Vector3(0, 0, 0);

    for (const ent of project.entities) {
      const h = buildEntityHandle(ent, matMap);
      scene.add(h.root);
      handles.set(ent.id, h);
      if (ent.kind === 'character') {
        const ch = ent as CharacterEntity;
        if (ch.role === 'player' && !playerHandle) {
          playerHandle = h;
          playerInitPos = h.root.position.clone();
        } else if (ch.patrol) {
          patrols.push({
            id: ch.id,
            root: h.root,
            baseX: h.root.position.x,
            baseZ: h.root.position.z,
            radius: ch.patrolRadius || 2.5,
            speed: ch.moveSpeed || 2.2,
          });
        }
      } else if (ent.kind === 'prop') {
        const p = ent as PropEntity;
        if (p.collectible) {
          propCollectibles.push({
            id: p.id,
            root: h.root,
            score: p.scoreValue || 50,
            collected: false,
          });
        }
      }
    }

    // Spatial selection halo ring for Point & Prompt editing
    const ringGeo = new THREE.RingGeometry(0.95, 1.18, 40);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x2563eb,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const selectionRing = new THREE.Mesh(ringGeo, ringMat);
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.visible = false;
    scene.add(selectionRing);

    // Raycast click to select entity for Point & Prompt
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (playtestRef.current) return;
      const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (moved > 5) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      for (const hit of hits) {
        const id = hit.object.userData?.entityId as string | undefined;
        if (id) {
          onSelectRef.current(id);
          return;
        }
      }
      onSelectRef.current(null);
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Playtest keyboard loop
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
      if (playtestRef.current && e.code === 'KeyE') {
        playBoundSparkSfx('on_key_press');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let playerVy = 0;
    let totalScore = 0;
    let wasPlaying = false;
    let prevTime = performance.now();
    let raf = 0;

    const animate = (now: number) => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      const playing = playtestRef.current;
      if (playing && !wasPlaying) {
        wasPlaying = true;
        totalScore = 0;
        onScoreRef.current(0);
        playBoundSparkSfx('on_play_start');
        for (const c of propCollectibles) {
          c.collected = false;
          c.root.visible = true;
        }
      } else if (!playing && wasPlaying) {
        wasPlaying = false;
        if (playerHandle) playerHandle.root.position.copy(playerInitPos);
        for (const c of propCollectibles) {
          c.collected = false;
          c.root.visible = true;
        }
      }

      if (playing) {
        controls.enabled = false;
        if (playerHandle) {
          let dx = 0;
          let dz = 0;
          if (keys.KeyW || keys.ArrowUp) dz -= 1;
          if (keys.KeyS || keys.ArrowDown) dz += 1;
          if (keys.KeyA || keys.ArrowLeft) dx -= 1;
          if (keys.KeyD || keys.ArrowRight) dx += 1;
          const len = Math.hypot(dx, dz);
          if (len > 0) {
            const speed = 5.5 * dt;
            playerHandle.root.position.x += (dx / len) * speed;
            playerHandle.root.position.z += (dz / len) * speed;
            playerHandle.root.rotation.y = Math.atan2(dx, dz);
          }
          if (keys.Space && playerHandle.root.position.y <= playerInitPos.y + 0.04) {
            playerVy = 6.2;
          }
          playerVy -= 15.5 * dt;
          playerHandle.root.position.y = Math.max(playerInitPos.y, playerHandle.root.position.y + playerVy * dt);
          if (playerHandle.root.position.y <= playerInitPos.y) playerVy = 0;

          const desiredCam = new THREE.Vector3(
            playerHandle.root.position.x,
            playerHandle.root.position.y + 5.2,
            playerHandle.root.position.z + 8.4
          );
          camera.position.lerp(desiredCam, 0.12);
          camera.lookAt(
            playerHandle.root.position.x,
            playerHandle.root.position.y + 0.9,
            playerHandle.root.position.z
          );

          for (const c of propCollectibles) {
            if (c.collected) continue;
            c.root.rotation.y += dt * 2.2;
            const dist = c.root.position.distanceTo(playerHandle.root.position);
            if (dist < 1.35) {
              c.collected = true;
              c.root.visible = false;
              totalScore += c.score;
              onScoreRef.current(totalScore);
              playBoundSparkSfx('on_collect');
            }
          }
        }
        const t = now * 0.001;
        for (const p of patrols) {
          p.root.position.x = p.baseX + Math.sin(t * p.speed * 0.65) * p.radius;
          p.root.position.z = p.baseZ + Math.cos(t * p.speed * 0.65) * p.radius;
        }
      } else {
        controls.enabled = true;
        controls.update();
      }

      const selId = selectedRef.current;
      const selHandle = selId ? handles.get(selId) : undefined;
      if (selHandle && !playing) {
        selectionRing.visible = true;
        selectionRing.position.set(selHandle.root.position.x, 0.04, selHandle.root.position.z);
        const s = 1 + 0.08 * Math.sin(now * 0.006);
        selectionRing.scale.set(s, s, s);
      } else {
        selectionRing.visible = false;
      }

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || 640;
      const h = host.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleRestored);
      controls.dispose();
      handles.forEach((h) => h.dispose());
      matMap.forEach((m) => m.dispose());
      ringGeo.dispose();
      ringMat.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, [project]);

  return (
    <div ref={hostRef} className="relative w-full h-full min-h-[380px] rounded-xl overflow-hidden bg-[#E8EEF5] border border-[#E2E5EA]">
      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0F172A]/85 text-white text-xs font-medium">
          Graphics context suspended — restoring WebGL/WebGPU surface...
        </div>
      )}
    </div>
  );
}

export function SparkWgslShaderCanvas({ config }: { config: SparkWgslConfig }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const configRef = useRef(config);
  configRef.current = config;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth || 320, host.clientHeight || 280);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0F172A');
    const camera = new THREE.PerspectiveCamera(45, (host.clientWidth || 320) / (host.clientHeight || 280), 0.1, 50);
    camera.position.set(0, 0.35, 3.2);

    const uniforms = {
      uTime: { value: 0 },
      uPrimary: { value: new THREE.Color(config.primaryColor) },
      uAccent: { value: new THREE.Color(config.accentColor) },
      uPulseSpeed: { value: config.pulseSpeed },
      uFresnelPower: { value: config.fresnelPower },
      uScanDensity: { value: config.scanDensity },
      uOpacity: { value: config.opacity },
      uPreset: { value: 0 },
    };

    const vertexShader = `
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `;

    const fragmentShader = `
      uniform float uTime;
      uniform vec3 uPrimary;
      uniform vec3 uAccent;
      uniform float uPulseSpeed;
      uniform float uFresnelPower;
      uniform float uScanDensity;
      uniform float uOpacity;
      uniform float uPreset;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(dot(normalize(vNormal), viewDir), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, uFresnelPower);
        float pulse = 0.5 + 0.5 * sin(uTime * uPulseSpeed + vWorldPos.y * uScanDensity);
        vec3 col = uPrimary;
        float alpha = uOpacity;

        if (uPreset < 0.5) {
          float scan = step(0.45, fract(vWorldPos.y * uScanDensity - uTime * 0.8));
          col = mix(uPrimary, uAccent, fresnel * 0.85 + scan * 0.35) * (0.75 + 0.45 * pulse);
          alpha = clamp(fresnel + 0.32, 0.15, uOpacity);
        } else if (uPreset < 1.5) {
          float ndotl = dot(normalize(vNormal), normalize(vec3(0.5, 0.85, 0.4)));
          float band = ndotl > 0.58 ? 1.0 : (ndotl > 0.15 ? 0.72 : 0.35);
          col = uPrimary * band + uAccent * step(0.65, fresnel);
        } else if (uPreset < 2.5) {
          float wave = sin(vUv.x * uScanDensity * 3.0 + uTime * uPulseSpeed) * cos(vUv.y * uScanDensity * 3.0 - uTime);
          col = mix(uPrimary, uAccent, 0.5 + 0.5 * wave) + uAccent * fresnel * 0.6;
        } else if (uPreset < 3.5) {
          float gx = abs(fract(vUv.x * uScanDensity * 2.5) - 0.5);
          float gy = abs(fract(vUv.y * uScanDensity * 2.5) - 0.5);
          float wire = 1.0 - smoothstep(0.02, 0.08, min(gx, gy));
          col = mix(uPrimary * 0.35, uAccent * (1.2 + 0.4 * pulse), max(wire, fresnel * 0.7));
        } else {
          col = mix(uPrimary, uAccent, fresnel) * (0.85 + 0.25 * pulse);
        }
        gl_FragColor = vec4(col, alpha);
      }
    `;

    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
    });
    const sphere = new THREE.Mesh(new THREE.TorusKnotGeometry(0.68, 0.24, 128, 32), mat);
    scene.add(sphere);

    const presetToFloat = (p: SparkWgslConfig['preset']) =>
      p === 'hologram' ? 0 : p === 'toon' ? 1 : p === 'plasma' ? 2 : p === 'cyber_grid' ? 3 : 4;

    let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const c = configRef.current;
      uniforms.uTime.value = now * 0.001;
      uniforms.uPrimary.value.set(c.primaryColor);
      uniforms.uAccent.value.set(c.accentColor);
      uniforms.uPulseSpeed.value = c.pulseSpeed;
      uniforms.uFresnelPower.value = c.fresnelPower;
      uniforms.uScanDensity.value = c.scanDensity;
      uniforms.uOpacity.value = c.opacity;
      uniforms.uPreset.value = presetToFloat(c.preset);
      sphere.rotation.y += 0.008;
      sphere.rotation.x += 0.003;
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      sphere.geometry.dispose();
      mat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={hostRef} className="w-full h-[280px] rounded-xl overflow-hidden border border-[#1E293B] bg-[#0F172A]" />;
}

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Box,
  Camera,
  Download,
  Film,
  Pause,
  Play,
  RotateCcw,
  Video,
  X,
} from 'lucide-react';
import {
  buildEntityHandle,
  createThreeMaterial,
  EntityHandle,
} from '../three/entityFactory';
import {
  createArchitecturalGridTexture,
  createContactShadowTexture,
} from '../three/proceduralTextures';
import {
  CameraEntity,
  CharacterEntity,
  ForgeProject,
  Language,
} from '../types/forge';
import { WorkflowCategoryId } from '../types/workflow';

const CLIP_DURATION = 6.0;

type PreviewCameraStyle = 'auto' | 'active_cam' | 'drone_orbit';

interface WorkflowPreviewPlayerProps {
  project: ForgeProject;
  language: Language;
  title: string;
  titleAr: string;
  summary: string;
  category: Exclude<WorkflowCategoryId, 'all'> | 'chain';
  onClose: () => void;
  onOpenEditor: () => void;
  onPlayInEditor: () => void;
}

export function WorkflowPreviewPlayer({
  project,
  language,
  title,
  titleAr,
  summary,
  category,
  onClose,
  onOpenEditor,
  onPlayInEditor,
}: WorkflowPreviewPlayerProps) {
  const isAr = language === 'ar';
  const mountRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [camStyle, setCamStyle] = useState<PreviewCameraStyle>('auto');
  const [progressSec, setProgressSec] = useState(0);
  const [activeCamBadge, setActiveCamBadge] = useState('');
  const [recording, setRecording] = useState(false);
  const [recordNotice, setRecordNotice] = useState('');

  const isPlayingRef = useRef(true);
  isPlayingRef.current = isPlaying;
  const camStyleRef = useRef<PreviewCameraStyle>('auto');
  camStyleRef.current = camStyle;
  const timeRef = useRef(0);
  const projectRef = useRef(project);
  projectRef.current = project;
  const categoryRef = useRef(category);
  categoryRef.current = category;

  const camerasList = useMemo(
    () => project.entities.filter((e): e is CameraEntity => e.kind === 'camera'),
    [project.entities]
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const rect = container.getBoundingClientRect();
    const w = Math.max(480, rect.width || 800);
    const h = Math.max(270, rect.height || 450);
    renderer.setSize(w, h);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    canvasRef.current = renderer.domElement;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(project.skyColor);
    scene.fog = new THREE.FogExp2(project.skyColor, project.fogDensity);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(52, w / h, 0.15, 180);

    const hemi = new THREE.HemisphereLight(0xeef4ff, 0x7b7e85, project.ambientIntensity);
    scene.add(hemi);

    const fallbackSun = new THREE.DirectionalLight(0xffffff, 1.35);
    fallbackSun.position.set(10, 14, 8);
    fallbackSun.castShadow = true;
    scene.add(fallbackSun);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const gridTex = createArchitecturalGridTexture(maxAniso, false);
    const groundMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(project.groundColor),
      map: gridTex,
      roughness: 0.9,
      metalness: 0.04,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const shadowTex = createContactShadowTexture();
    const shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.25,
      })
    );
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.006;
    scene.add(shadowMesh);

    // Build Materials & Entities
    const materialsMap = new Map<string, THREE.MeshPhysicalMaterial>();
    for (const m of project.materials) {
      materialsMap.set(m.id, createThreeMaterial(m));
    }

    const handles = new Map<string, EntityHandle>();
    const basePositions = new Map<string, THREE.Vector3>();
    for (const ent of project.entities) {
      const hdl = buildEntityHandle(ent, materialsMap);
      if (ent.kind === 'camera' && hdl.helperMesh) {
        // Keep subtle camera frustum marker visible in drone view, hidden in POV
        hdl.helperMesh.visible = true;
      }
      handles.set(ent.id, hdl);
      basePositions.set(ent.id, hdl.root.position.clone());
      scene.add(hdl.root);
    }

    // If Materials workflow was executed, spawn 2 rotating showcase spheres for the latest materials
    const showcaseGroup = new THREE.Group();
    const showcaseDisposables: THREE.BufferGeometry[] = [];
    if (category === 'materials' && project.materials.length > 0) {
      const latestMats = project.materials.slice(-2);
      latestMats.forEach((m, idx) => {
        const geo = new THREE.SphereGeometry(0.75, 32, 24);
        showcaseDisposables.push(geo);
        const threeMat = materialsMap.get(m.id);
        if (threeMat) {
          const sphere = new THREE.Mesh(geo, threeMat);
          sphere.position.set(idx === 0 ? -1.4 : 1.4, 1.35, 3.2);
          sphere.castShadow = true;
          showcaseGroup.add(sphere);
        }
      });
      scene.add(showcaseGroup);
    }

    let rafId = 0;
    let lastNow = performance.now();
    let uiSyncAccumulator = 0;

    const animateAtTime = (t: number) => {
      const proj = projectRef.current;
      const cat = categoryRef.current;
      const style = camStyleRef.current;
      const loopT = ((t % CLIP_DURATION) + CLIP_DURATION) % CLIP_DURATION;
      const norm = loopT / CLIP_DURATION; // 0..1

      // 1) Animate Characters (Player run/jump physics + Patrol Bots)
      const grav = Math.max(2, proj.physics?.gravity ?? 9.81);
      const jumpMult = proj.physics?.jumpMultiplier ?? 1;
      const speedMult = proj.physics?.playerSpeedMultiplier ?? 1;
      const bounce = proj.physics?.bounciness ?? 0.15;

      let playerWorldPos = new THREE.Vector3(0, 0.9, 0);

      for (const ent of proj.entities) {
        const hdl = handles.get(ent.id);
        const base = basePositions.get(ent.id);
        if (!hdl || !base) continue;

        if (ent.kind === 'character') {
          const charEnt = ent as CharacterEntity;
          if (charEnt.role === 'player') {
            // Smooth continuous loop motion: circular run + periodic physics jump
            const ang = norm * Math.PI * 2 * Math.min(1.6, speedMult);
            const rx = 2.6;
            const rz = 2.0;
            const px = base.x + Math.sin(ang) * rx;
            const pz = base.z + (Math.cos(ang) - 1) * rz;

            // Compute realistic parabolic jump arc respecting gravity & jumpMultiplier
            const jumpPhase = (loopT % 2.0) / 2.0; // jumps every 2 seconds
            const peakHeight = Math.min(
              4.2,
              ((charEnt.jumpForce * jumpMult) ** 2 / (2 * grav)) * 0.42
            );
            let py = 0;
            if (jumpPhase < 0.58) {
              const p = jumpPhase / 0.58;
              py = 4 * peakHeight * p * (1 - p);
            } else if (bounce > 0.25 && jumpPhase < 0.85) {
              const p2 = (jumpPhase - 0.58) / 0.27;
              py = 4 * (peakHeight * bounce * 0.55) * p2 * (1 - p2);
            }

            hdl.root.position.set(px, base.y + py, pz);
            // Tangent direction yaw
            const vx = Math.cos(ang) * rx;
            const vz = -Math.sin(ang) * rz;
            hdl.root.rotation.y = Math.atan2(vx, vz);
            playerWorldPos.set(px, base.y + py + 1.0, pz);

            if (hdl.rig) {
              const swing = Math.sin(loopT * 10 * speedMult) * 0.6;
              const airborne = py > 0.12;
              hdl.rig.leftLeg.rotation.x = airborne ? -0.5 : swing;
              hdl.rig.rightLeg.rotation.x = airborne ? 0.35 : -swing;
              hdl.rig.leftArm.rotation.x = airborne ? -0.75 : -swing * 0.75;
              hdl.rig.rightArm.rotation.x = airborne ? -0.75 : swing * 0.75;
            }
          } else if (charEnt.patrol) {
            const pAng = loopT * (charEnt.moveSpeed * 0.55);
            const nx = base.x + Math.cos(pAng) * charEnt.patrolRadius;
            const nz = base.z + Math.sin(pAng) * charEnt.patrolRadius * 0.65;
            hdl.root.rotation.y = Math.atan2(nx - hdl.root.position.x, nz - hdl.root.position.z);
            hdl.root.position.set(nx, base.y, nz);
            if (hdl.rig) {
              const swing = Math.sin(loopT * 8) * 0.5;
              hdl.rig.leftLeg.rotation.x = swing;
              hdl.rig.rightLeg.rotation.x = -swing;
              hdl.rig.leftArm.rotation.x = -swing * 0.65;
              hdl.rig.rightArm.rotation.x = swing * 0.65;
            }
          }
        } else if (ent.kind === 'prop') {
          if (ent.collectible) {
            hdl.root.rotation.y = loopT * 2.6;
            hdl.root.position.y = base.y + Math.sin(loopT * 3.4) * 0.16;
          } else if (/lift/i.test(ent.name)) {
            hdl.root.position.y = base.y + (Math.sin(loopT * 2.1) * 0.5 + 0.5) * 1.4;
          }
        } else if (ent.kind === 'light' && hdl.lightObj) {
          if (cat === 'lighting' || cat === 'audio_vfx') {
            hdl.lightObj.intensity = ent.intensity * (0.85 + Math.sin(loopT * 3.2) * 0.2);
          }
        }
      }

      if (showcaseGroup.children.length > 0) {
        showcaseGroup.children.forEach((child, idx) => {
          child.rotation.y = loopT * 1.4 + idx;
          child.position.y = 1.35 + Math.sin(loopT * 2.5 + idx) * 0.12;
        });
      }

      // 2) Animate Camera Cutscene Video Path!
      const cams = proj.entities.filter((e): e is CameraEntity => e.kind === 'camera');
      const primaryCam =
        cams.find((c) => c.id === proj.activeCameraId) ?? cams[0] ?? null;

      // Determine effective camera choreography
      const useActiveCam =
        style === 'active_cam' || (style === 'auto' && cat === 'cameras' && primaryCam !== null);

      if (useActiveCam && primaryCam) {
        // Hide camera wireframe helpers during POV playback so the shot looks like a real game video
        cams.forEach((c) => {
          const hm = handles.get(c.id)?.helperMesh;
          if (hm) hm.visible = false;
        });

        // If 2+ cameras exist and this is a camera workflow (like Dual Switcher), cut between Cam 1 and Cam 2 at t=3.0s!
        const cutToSecond = cams.length >= 2 && loopT >= CLIP_DURATION / 2;
        const shotCam = cutToSecond ? cams[cams.length - 1] : primaryCam;

        camera.fov = shotCam.fov;
        camera.updateProjectionMatrix();

        if (shotCam.cameraMode === 'follow') {
          // Moving Follow Camera tracking the running/jumping Player Hero smoothly!
          const swayX = Math.sin(norm * Math.PI * 2) * 1.4;
          camera.position.set(
            playerWorldPos.x + swayX,
            Math.max(2.6, playerWorldPos.y + 3.4),
            playerWorldPos.z + 7.2
          );
          camera.lookAt(playerWorldPos.x, playerWorldPos.y + 0.3, playerWorldPos.z);
        } else {
          // Smooth dolly arc gliding through the new Overview / Isometric / Perspective Camera rig
          const bx = shotCam.transform.position[0];
          const by = shotCam.transform.position[1];
          const bz = shotCam.transform.position[2];
          const panAngle = (norm - 0.5) * 0.55;
          const cosA = Math.cos(panAngle);
          const sinA = Math.sin(panAngle);
          camera.position.set(
            bx * cosA - bz * sinA,
            Math.max(1.8, by + Math.sin(norm * Math.PI * 2) * 0.65),
            bx * sinA + bz * cosA
          );
          camera.lookAt(0, 1.1, 0);
        }
        setActiveCamBadge(`${shotCam.name} · ${shotCam.cameraMode.toUpperCase()} · FOV ${shotCam.fov}°`);
      } else {
        // Show camera wireframe helpers when viewing Drone Showcase so users see where cameras sit!
        cams.forEach((c) => {
          const hm = handles.get(c.id)?.helperMesh;
          if (hm) hm.visible = true;
        });

        camera.fov = 48;
        camera.updateProjectionMatrix();

        // Smooth 360-degree Cinematic Drone Flyover sweeping altitude and radius
        const orbitAngle = norm * Math.PI * 2 + 0.65;
        const radius = cat === 'materials' ? 8.2 : 12.2 - Math.sin(norm * Math.PI) * 2.2;
        const height = 5.4 + Math.sin(norm * Math.PI * 2) * 1.6;
        camera.position.set(Math.cos(orbitAngle) * radius, height, Math.sin(orbitAngle) * radius);
        camera.lookAt(0, 1.0, 0);
        setActiveCamBadge(isAr ? 'تصوير درون سينمائي 360°' : 'Cinematic Drone Flythrough 360°');
      }

      renderer.render(scene, camera);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      if (isPlayingRef.current) {
        timeRef.current = (timeRef.current + dt) % CLIP_DURATION;
        uiSyncAccumulator += dt;
        if (uiSyncAccumulator >= 0.05) {
          uiSyncAccumulator = 0;
          setProgressSec(timeRef.current);
        }
      }

      animateAtTime(timeRef.current);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const r = container.getBoundingClientRect();
      const nw = Math.max(320, r.width);
      const nh = Math.max(200, r.height);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      for (const hdl of handles.values()) hdl.dispose();
      for (const mat of materialsMap.values()) mat.dispose();
      for (const g of showcaseDisposables) g.dispose();
      gridTex.dispose();
      shadowTex.dispose();
      ground.geometry.dispose();
      groundMat.dispose();
      shadowMesh.geometry.dispose();
      (shadowMesh.material as THREE.Material).dispose();
      envTarget.dispose();
      renderer.dispose();
    };
  }, [project, category, isAr]);

  const handleRecordWebm = () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      setRecordNotice(
        isAr
          ? 'المتصفح الحالي لا يدعم تسجيل الفيديو المباشر (.webm).'
          : 'Live .webm recording is not supported in this browser.'
      );
      return;
    }
    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${project.name.replace(/\s+/g, '_')}_workflow_preview.webm`;
        a.click();
        URL.revokeObjectURL(url);
        setRecording(false);
        setRecordNotice(isAr ? 'تم تنزيل فيديو النتيجة (.webm) بنجاح!' : 'Saved workflow video clip (.webm).');
      };
      timeRef.current = 0;
      setProgressSec(0);
      setIsPlaying(true);
      setRecording(true);
      setRecordNotice(isAr ? 'جاري تسجيل مقطع 4 ثوانٍ...' : 'Recording 4s video preview...');
      recorder.start();
      window.setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      }, 4000);
    } catch {
      setRecording(false);
      setRecordNotice(isAr ? 'تعذر بدء التسجيل في المتصفح.' : 'Could not start video recording.');
    }
  };

  return (
    <div className="rounded-xl bg-white border border-[#2563EB] shadow-lg overflow-hidden">
      {/* Theater Header Bar */}
      <div className="px-4 py-3 bg-[#111827] text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Film className="w-4 h-4 text-[#38BDF8] shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold truncate">
              {isAr ? `معاينة الفيديو والنتيجة النهائية · ${titleAr}` : `Workflow Result Video · ${title}`}
            </div>
            <div className="text-[11px] text-[#CBD5E1] truncate">{summary}</div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRecordWebm}
            disabled={recording}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white text-xs font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {recording
                ? isAr
                  ? 'جاري التسجيل...'
                  : 'Recording...'
                : isAr
                  ? 'حفظ الفيديو (.webm)'
                  : 'Save Video (.webm)'}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenEditor}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            <Box className="w-3.5 h-3.5" />
            <span>{isAr ? 'فتح في المحرر' : 'Open Editor'}</span>
          </button>
          <button
            type="button"
            onClick={onPlayInEditor}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isAr ? 'العب الآن' : 'Play Live'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Video Preview"
            className="p-1.5 rounded-md hover:bg-white/15 text-[#CBD5E1] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live 3D WebGL Video Stage */}
      <div className="relative bg-[#0F172A]">
        <div ref={mountRef} className="w-full h-[360px] sm:h-[420px]" />

        {/* Subtle Top-Left Live Camera Readout */}
        <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-black/60 backdrop-blur-sm text-white text-[11px] flex items-center gap-1.5 pointer-events-none">
          <Video className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span className="font-code">{activeCamBadge || '3D Render Preview'}</span>
        </div>

        {/* Camera Angle Mode Switcher Overlay */}
        <div className="absolute top-3 right-3 flex items-center gap-1 bg-black/60 backdrop-blur-sm p-1 rounded-lg">
          {(
            [
              ['auto', isAr ? 'تلقائي' : 'Auto Cutscene'],
              ['active_cam', isAr ? `كاميرا المشهد (${camerasList.length})` : `Camera POV (${camerasList.length})`],
              ['drone_orbit', isAr ? 'طيران درون' : 'Drone Orbit'],
            ] as const
          ).map(([mode, lbl]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setCamStyle(mode)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                camStyle === mode
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#E2E8F0] hover:bg-white/10'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Video Player Timeline & Scrubber Footer */}
      <div className="px-4 py-2.5 bg-[#F8FAFC] border-t border-[#E2E5EA] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#111827] text-white text-xs font-semibold cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isPlaying ? (isAr ? 'إيقاف' : 'Pause') : isAr ? 'تشغيل' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              timeRef.current = 0;
              setProgressSec(0);
              setIsPlaying(true);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#D8DCE3] text-xs font-medium text-[#111827] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة' : 'Replay'}</span>
          </button>
        </div>

        <div className="flex-1 min-w-[180px] flex items-center gap-2.5">
          <span className="font-code text-[11px] text-[#374151] tabular-nums shrink-0">
            {progressSec.toFixed(1)}s
          </span>
          <input
            type="range"
            min={0}
            max={CLIP_DURATION}
            step={0.05}
            value={progressSec}
            onChange={(e) => {
              const v = Number(e.target.value);
              timeRef.current = v;
              setProgressSec(v);
              setIsPlaying(false);
            }}
            aria-label="Video timeline scrubber"
            className="studio-slider flex-1"
          />
          <span className="font-code text-[11px] text-[#5B6472] tabular-nums shrink-0">
            {CLIP_DURATION.toFixed(1)}s
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-[#5B6472] font-code tabular-nums shrink-0">
          <span className="inline-flex items-center gap-1">
            <Camera className="w-3.5 h-3.5 text-[#2563EB]" />
            {project.entities.length} Entities · g={Number(project.physics?.gravity ?? 9.81).toFixed(1)}
          </span>
          {recordNotice && <span className="font-sans font-medium text-[#2563EB]">{recordNotice}</span>}
        </div>
      </div>
    </div>
  );
}

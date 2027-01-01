import { ForgeProject } from '../types/forge';
import { SparkAssetCredit, SparkStorePack, SparkWgslConfig } from '../types/spark';

export const SPARK_STARTER_PROMPTS = [
  {
    id: 'scifi-hangar',
    genre: 'Sci-Fi Action',
    label: 'Sci-Fi Hangar Escape',
    prompt:
      'Transform the scene into a futuristic sci-fi hangar with dark slate metal floors, cyan holographic checkpoints, 2 patrolling security robots, and glowing energy coins to collect.',
  },
  {
    id: 'dungeon-quest',
    genre: 'Fantasy RPG',
    label: 'Obsidian Vault Quest',
    prompt:
      'Build a dungeon treasure vault with stone pillars, warm amber torch point lights, knight guards on patrol, and high-value gold coins across raised platforms.',
  },
  {
    id: 'neon-obby',
    genre: 'Parkour Obby',
    label: 'Neon Sky Obby',
    prompt:
      'Create a stylized neon parkour obstacle course with stepped floating platforms, vibrant cobalt and coral materials, and a high-angle follow camera.',
  },
  {
    id: 'rover-arena',
    genre: 'Vehicle Sandbox',
    label: 'Desert Rover Outpost',
    prompt:
      'Arrange a desert proving ground with warm sandstone terrain, GT rovers, boulder obstacles, and collectible fuel cores.',
  },
];

export const SPARK_ASSET_PACKS: SparkStorePack[] = [
  {
    id: 'synty-scifi-crate',
    title: 'POLYGON Sci-Fi Cargo Crate',
    creator: 'Synty Studios',
    license: 'Unity Asset Store Standard',
    category: 'Sci-Fi',
    description: 'Hard-surface modular sci-fi container with beveled armor plating and emissive seam.',
    propKind: 'crate',
    color: '#334155',
    emissive: '#38BDF8',
    emissiveIntensity: 0.45,
    metalness: 0.72,
    roughness: 0.34,
  },
  {
    id: 'synty-dungeon-pillar',
    title: 'POLYGON Dungeon Obsidian Pillar',
    creator: 'Synty Studios',
    license: 'Unity Asset Store Standard',
    category: 'Fantasy',
    description: 'Carved stone temple column suited for boss arenas and dungeon corridors.',
    propKind: 'pillar',
    color: '#57534E',
    metalness: 0.12,
    roughness: 0.82,
  },
  {
    id: 'unity-starter-coin',
    title: 'Spark Arcade Collectible Core',
    creator: 'Unity Starter Assets',
    license: 'Unity Companion License',
    category: 'Starter',
    description: 'Spinning high-visibility pickup token pre-wired with collectible score trigger.',
    propKind: 'coin',
    color: '#F59E0B',
    emissive: '#FBBF24',
    emissiveIntensity: 0.6,
    metalness: 0.88,
    roughness: 0.18,
    collectible: true,
    scoreValue: 50,
  },
  {
    id: 'synty-rover-gt',
    title: 'POLYGON Cyber Patrol Vehicle',
    creator: 'Synty Studios',
    license: 'Unity Asset Store Standard',
    category: 'Sci-Fi',
    description: 'Low-poly stylized exploration rover ready for desert or orbital outposts.',
    propKind: 'vehicle',
    color: '#2563EB',
    emissive: '#60A5FA',
    emissiveIntensity: 0.25,
    metalness: 0.68,
    roughness: 0.28,
  },
  {
    id: 'nature-pine-pack',
    title: 'Stylized Pine Biome Tree',
    creator: 'Brackeys Community Kit',
    license: 'CC-BY 4.0',
    category: 'Environment',
    description: 'Lightweight stylized conifer tree optimized for WebGPU instanced foliage.',
    propKind: 'tree',
    color: '#15803D',
    metalness: 0.04,
    roughness: 0.78,
  },
  {
    id: 'glass-pavilion-kit',
    title: 'WebGPU Glass Command Pavilion',
    creator: 'Unity Spark Library',
    license: 'Unity Companion License',
    category: 'FX',
    description: 'Translucent architectural pavilion demonstrating physical clearcoat and refraction.',
    propKind: 'pavilion',
    color: '#BAE6FD',
    emissive: '#0EA5E9',
    emissiveIntensity: 0.2,
    metalness: 0.15,
    roughness: 0.1,
  },
  {
    id: 'arch-portal-gate',
    title: 'Portal Ruin Archway',
    creator: 'Synty Studios',
    license: 'Unity Asset Store Standard',
    category: 'Fantasy',
    description: 'Monumental stone archway landmark for spawn zones and level exits.',
    propKind: 'arch',
    color: '#64748B',
    metalness: 0.22,
    roughness: 0.65,
  },
  {
    id: 'elevated-deck-platform',
    title: 'Modular Hover Platform',
    creator: 'Unity Starter Assets',
    license: 'Unity Companion License',
    category: 'Starter',
    description: 'Elevated walkway deck for platformers and vertical combat stages.',
    propKind: 'platform',
    color: '#475569',
    emissive: '#38BDF8',
    emissiveIntensity: 0.18,
    metalness: 0.55,
    roughness: 0.4,
  },
];

export const DEFAULT_SPARK_CREDITS: SparkAssetCredit[] = [
  {
    id: 'cred-1',
    assetTitle: 'ForgeView Character Rig & Locomotion',
    creator: 'Unity Starter Assets',
    source: 'Unity Asset Store',
    license: 'Unity Companion License',
    addedAt: '2026-12-25',
  },
  {
    id: 'cred-2',
    assetTitle: 'Base Arena Modular Props',
    creator: 'Synty Studios',
    source: 'Synty Studios',
    license: 'Unity Asset Store Standard',
    addedAt: '2026-12-25',
  },
];

function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '');
  const n = Number.parseInt(clean.length === 6 ? clean : '2563EB', 16);
  const r = (((n >> 16) & 255) / 255).toFixed(3);
  const g = (((n >> 8) & 255) / 255).toFixed(3);
  const b = ((n & 255) / 255).toFixed(3);
  return `vec3<f32>(${r}, ${g}, ${b})`;
}

export function buildWgslShaderSource(cfg: SparkWgslConfig): string {
  const primary = hexToRgbTuple(cfg.primaryColor);
  const accent = hexToRgbTuple(cfg.accentColor);

  return `// Unity Spark WebGPU Shader (WGSL) — Preset: ${cfg.preset}
struct SparkUniforms {
  mvp: mat4x4<f32>,
  model: mat4x4<f32>,
  cameraPos: vec3<f32>,
  time: f32,
  pulseSpeed: f32,
  fresnelPower: f32,
  scanDensity: f32,
  opacity: f32,
};

@group(0) @binding(0) var<uniform> u: SparkUniforms;

struct VertexIn {
  @location(0) position: vec3<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) uv: vec2<f32>,
};

struct VertexOut {
  @builtin(position) clipPos: vec4<f32>,
  @location(0) worldNormal: vec3<f32>,
  @location(1) worldPos: vec3<f32>,
  @location(2) uv: vec2<f32>,
};

@vertex
fn vs_main(in: VertexIn) -> VertexOut {
  var out: VertexOut;
  let world = u.model * vec4<f32>(in.position, 1.0);
  out.clipPos = u.mvp * vec4<f32>(in.position, 1.0);
  out.worldNormal = normalize((u.model * vec4<f32>(in.normal, 0.0)).xyz);
  out.worldPos = world.xyz;
  out.uv = in.uv;
  return out;
}

@fragment
fn fs_main(in: VertexOut) -> @location(0) vec4<f32> {
  let primaryCol = ${primary};
  let accentCol = ${accent};
  let viewDir = normalize(u.cameraPos - in.worldPos);
  let ndotv = clamp(dot(normalize(in.worldNormal), viewDir), 0.0, 1.0);
  let fresnel = pow(1.0 - ndotv, ${cfg.fresnelPower.toFixed(2)});
  let pulse = 0.5 + 0.5 * sin(u.time * ${cfg.pulseSpeed.toFixed(2)} + in.worldPos.y * ${cfg.scanDensity.toFixed(2)});

${
  cfg.preset === 'hologram'
    ? `  let scan = step(0.45, fract(in.worldPos.y * ${cfg.scanDensity.toFixed(2)} - u.time * 0.8));
  let col = mix(primaryCol, accentCol, fresnel * 0.85 + scan * 0.35);
  return vec4<f32>(col * (0.75 + 0.45 * pulse), clamp(fresnel + 0.32, 0.15, ${cfg.opacity.toFixed(2)}));`
    : cfg.preset === 'toon'
      ? `  let lightDir = normalize(vec3<f32>(0.5, 0.85, 0.4));
  let ndotl = dot(normalize(in.worldNormal), lightDir);
  let band = select(select(0.35, 0.72, ndotl > 0.15), 1.0, ndotl > 0.58);
  let col = primaryCol * band + accentCol * step(0.65, fresnel);
  return vec4<f32>(col, ${cfg.opacity.toFixed(2)});`
      : cfg.preset === 'plasma'
        ? `  let wave = sin(in.uv.x * ${cfg.scanDensity.toFixed(2)} + u.time * ${cfg.pulseSpeed.toFixed(2)}) * cos(in.uv.y * ${cfg.scanDensity.toFixed(2)} - u.time);
  let col = mix(primaryCol, accentCol, 0.5 + 0.5 * wave) + accentCol * fresnel * 0.6;
  return vec4<f32>(col, ${cfg.opacity.toFixed(2)});`
        : cfg.preset === 'cyber_grid'
          ? `  let gx = abs(fract(in.uv.x * ${cfg.scanDensity.toFixed(2)}) - 0.5);
  let gy = abs(fract(in.uv.y * ${cfg.scanDensity.toFixed(2)}) - 0.5);
  let wire = 1.0 - smoothstep(0.02, 0.08, min(gx, gy));
  let col = mix(primaryCol * 0.35, accentCol * (1.2 + 0.4 * pulse), max(wire, fresnel * 0.7));
  return vec4<f32>(col, ${cfg.opacity.toFixed(2)});`
          : `  let col = mix(primaryCol, accentCol, fresnel) * (0.85 + 0.25 * pulse);
  return vec4<f32>(col, ${cfg.opacity.toFixed(2)});`
}
}
`;
}

export function buildSparkPlayableHtml(
  project: ForgeProject,
  credits: SparkAssetCredit[],
  publishTitle: string
): string {
  const payload = JSON.stringify({
    name: publishTitle || project.name,
    skyColor: project.skyColor,
    groundColor: project.groundColor,
    entities: project.entities,
    materials: project.materials,
  });

  const creditsHtml = credits
    .map((c) => `<li>${c.assetTitle} — <strong>${c.creator}</strong> (${c.source})</li>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${publishTitle || project.name} — Unity Spark Web Export</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; overflow: hidden; }
    #hud { position: fixed; top: 14px; left: 14px; right: 14px; display: flex; justify-content: space-between; pointer-events: none; z-index: 10; }
    .panel { background: rgba(15, 23, 42, 0.72); border: 1px solid rgba(255,255,255,0.14); padding: 10px 14px; border-radius: 10px; backdrop-filter: blur(8px); font-size: 13px; }
    #credits { position: fixed; bottom: 14px; left: 14px; font-size: 11px; color: #cbd5e1; max-width: 360px; }
    canvas { display: block; width: 100vw; height: 100vh; }
  </style>
</head>
<body>
  <div id="hud">
    <div class="panel"><strong>${publishTitle || project.name}</strong> · WASD / Arrows to Move · Space to Jump</div>
    <div class="panel">Score: <span id="score">0</span></div>
  </div>
  <div id="credits" class="panel">
    <div style="font-weight:600;margin-bottom:4px;">Asset Attribution</div>
    <ul style="padding-left:16px;">${creditsHtml}</ul>
  </div>
  <script type="module">
    import * as THREE from 'https://unpkg.com/three@0.172.0/build/three.module.js';
    const SCENE_DATA = ${payload};
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(SCENE_DATA.skyColor || '#0f172a');
    const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 200);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(innerWidth, innerHeight);
    document.body.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight('#ffffff', 0.85));
    const sun = new THREE.DirectionalLight('#fff5e6', 1.4);
    sun.position.set(8, 14, 6);
    scene.add(sun);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(48, 48),
      new THREE.MeshStandardMaterial({ color: SCENE_DATA.groundColor || '#1e293b', roughness: 0.85 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
    scene.add(new THREE.GridHelper(48, 24, 0x334155, 0x1e293b));

    let playerMesh = null;
    const collectibles = [];
    const matMap = new Map(SCENE_DATA.materials.map((m) => [m.id, m]));

    for (const ent of SCENE_DATA.entities) {
      if (!ent.visible) continue;
      if (ent.kind === 'character') {
        const m = matMap.get(ent.materialId);
        const geo = new THREE.CapsuleGeometry(0.42, 0.9, 6, 12);
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: m ? m.baseColor : '#2563EB' }));
        mesh.position.set(ent.transform.position[0], 0.95, ent.transform.position[2]);
        scene.add(mesh);
        if (ent.role === 'player' && !playerMesh) playerMesh = mesh;
      } else if (ent.kind === 'prop') {
        const m = matMap.get(ent.materialId);
        const isCoin = ent.propKind === 'coin';
        const geo = isCoin ? new THREE.CylinderGeometry(0.4, 0.4, 0.14, 18) : new THREE.BoxGeometry(1.2, 1.2, 1.2);
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
          color: m ? m.baseColor : '#F59E0B',
          emissive: m && m.emissive ? m.emissive : '#000000',
          emissiveIntensity: m ? (m.emissiveIntensity || 0) : 0,
        }));
        mesh.position.set(ent.transform.position[0], isCoin ? 0.9 : 0.6, ent.transform.position[2]);
        if (isCoin) mesh.rotation.x = Math.PI / 2;
        scene.add(mesh);
        if (ent.collectible) collectibles.push({ mesh, score: ent.scoreValue || 50, taken: false });
      }
    }

    const keys = {};
    addEventListener('keydown', (e) => { keys[e.code] = true; });
    addEventListener('keyup', (e) => { keys[e.code] = false; });
    let vy = 0;
    let score = 0;
    const scoreEl = document.getElementById('score');

    function tick() {
      requestAnimationFrame(tick);
      if (playerMesh) {
        let dx = 0, dz = 0;
        if (keys.KeyW || keys.ArrowUp) dz -= 1;
        if (keys.KeyS || keys.ArrowDown) dz += 1;
        if (keys.KeyA || keys.ArrowLeft) dx -= 1;
        if (keys.KeyD || keys.ArrowRight) dx += 1;
        const len = Math.hypot(dx, dz) || 1;
        playerMesh.position.x += (dx / len) * 0.11;
        playerMesh.position.z += (dz / len) * 0.11;
        if (keys.Space && playerMesh.position.y <= 0.96) vy = 0.22;
        vy -= 0.012;
        playerMesh.position.y = Math.max(0.95, playerMesh.position.y + vy);
        if (playerMesh.position.y <= 0.95) vy = 0;
        camera.position.lerp(new THREE.Vector3(playerMesh.position.x, playerMesh.position.y + 5.5, playerMesh.position.z + 8.5), 0.1);
        camera.lookAt(playerMesh.position);

        for (const c of collectibles) {
          if (c.taken) continue;
          c.mesh.rotation.z += 0.04;
          if (c.mesh.position.distanceTo(playerMesh.position) < 1.1) {
            c.taken = true;
            c.mesh.visible = false;
            score += c.score;
            scoreEl.textContent = String(score);
          }
        }
      }
      renderer.render(scene, camera);
    }
    tick();
  </script>
</body>
</html>`;
}

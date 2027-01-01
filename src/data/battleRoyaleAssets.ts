import * as THREE from 'three';
import type {
  BrBuildingCollider,
  BrLootItem,
  BrSkinSpec,
  BrWeaponId,
} from '../types/battleRoyale';
import {
  BR_ISLAND_RADIUS,
  BR_OCEAN_LEVEL,
  BR_SKINS,
  BR_WEAPONS,
  brTerrainHeight,
  mulberry32,
} from './battleRoyaleShared';

export interface BrFighterRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Group;
  weaponHolder: THREE.Group;
  holsteredHolder: THREE.Group;
  muzzleFlash: THREE.Mesh;
  parachute: THREE.Group;
  nameSprite: THREE.Sprite;
  teamDiamond: THREE.Mesh;
  hitMaterials: THREE.MeshStandardMaterial[];
  baseColors: THREE.Color[];
  currentWeapon: BrWeaponId;
  currentHolstered: BrWeaponId;
  recoil: number;
  flashUntil: number;
}

function makeContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(0,0,0,0.52)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTerrainDetailTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#EAEAEA';
  ctx.fillRect(0, 0, 256, 256);
  const rng = mulberry32(4242);
  for (let i = 0; i < 4500; i++) {
    const x = Math.floor(rng() * 256);
    const y = Math.floor(rng() * 256);
    const v = 205 + Math.floor(rng() * 50);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeClockFaceTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FEFCE8';
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 8;
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 42, 64 + Math.sin(a) * 42);
    ctx.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50);
    ctx.lineWidth = i % 3 === 0 ? 5 : 2;
    ctx.stroke();
  }
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(64, 28);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(92, 54);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeNameTagSprite(name: string, teamColor: string, isTeammate: boolean): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);
  ctx.fillStyle = isTeammate ? 'rgba(10, 22, 36, 0.82)' : 'rgba(28, 12, 14, 0.72)';
  ctx.beginPath();
  ctx.roundRect(18, 12, 220, 38, 10);
  ctx.fill();
  ctx.strokeStyle = teamColor;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.font = 'bold 24px "DM Sans", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.slice(0, 14), 128, 32);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.5, 0.62, 1);
  sprite.renderOrder = 20;
  return sprite;
}

export function createBrSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(520, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#1A6BB8') },
      midColor: { value: new THREE.Color('#5CB8F2') },
      horizonColor: { value: new THREE.Color('#E3F4FF') },
      sunDir: { value: new THREE.Vector3(0.55, 0.42, 0.72).normalize() },
      sunColor: { value: new THREE.Color('#FFF4CC') },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      varying vec3 vWorldDir;
      void main() {
        float h = clamp(vWorldDir.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.35, h));
        col = mix(col, topColor, smoothstep(0.32, 0.92, h));
        float sunDot = max(dot(normalize(vWorldDir), sunDir), 0.0);
        col += sunColor * pow(sunDot, 220.0) * 1.15;
        col += vec3(1.0, 0.93, 0.75) * pow(sunDot, 16.0) * 0.25;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

export function createBrClouds(): THREE.Group {
  const clouds = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.96,
    metalness: 0,
    transparent: true,
    opacity: 0.88,
  });
  const rng = mulberry32(7731);
  for (let i = 0; i < 18; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + Math.floor(rng() * 3);
    for (let p = 0; p < puffs; p++) {
      const r = 8 + rng() * 9;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat);
      puff.position.set((p - puffs * 0.5) * 9, rng() * 3.5, (rng() - 0.5) * 7);
      puff.scale.set(1.3, 0.52, 1.0);
      cg.add(puff);
    }
    const ang = (i / 18) * Math.PI * 2 + rng() * 0.25;
    const dist = 70 + rng() * 195;
    cg.position.set(Math.cos(ang) * dist, 72 + rng() * 34, Math.sin(ang) * dist);
    clouds.add(cg);
  }
  return clouds;
}

export function createBrIslandTerrain(maxAniso: number): {
  island: THREE.Mesh;
  ocean: THREE.Mesh;
  foamRing: THREE.Mesh;
  mountains: THREE.Group;
} {
  // Island heightfield mesh
  const size = BR_ISLAND_RADIUS * 2.25;
  const segs = 96;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = brTerrainHeight(x, z);
    pos.setY(i, y);

    const dist = Math.hypot(x, z);
    if (y < -0.55) {
      c.set('#C9B483'); // submerged sand
    } else if (y < 0.75 || dist > BR_ISLAND_RADIUS - 18) {
      c.set('#E6D29E'); // warm tropical beach sand
    } else if (y < 4.2) {
      const n = Math.sin(x * 0.14) * Math.cos(z * 0.14) * 0.5 + 0.5;
      c.set(n > 0.5 ? '#4FA148' : '#3E8E41'); // lush grass
    } else {
      c.set('#6E8B4B'); // sunlit ridge grass
    }
    // Slight dirt road cross-paths around Clock Tower
    const roadCross = Math.min(Math.abs(x), Math.abs(z));
    if (dist < 66 && roadCross < 3.6 && y > 0.6) {
      c.lerp(new THREE.Color('#C5A880'), 0.72);
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const detailTex = makeTerrainDetailTexture(maxAniso);
  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: detailTex,
    roughness: 0.88,
    metalness: 0.02,
  });
  const island = new THREE.Mesh(geo, terrainMat);
  island.receiveShadow = true;

  // Vast turquoise tropical ocean
  const oceanGeo = new THREE.CircleGeometry(510, 48);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshPhysicalMaterial({
    color: '#0D96B8',
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22,
    transparent: true,
    opacity: 0.9,
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.position.y = BR_OCEAN_LEVEL;

  // Shimmering white coastal surf foam ring around the beach
  const foamGeo = new THREE.RingGeometry(BR_ISLAND_RADIUS - 14, BR_ISLAND_RADIUS - 5, 72);
  foamGeo.rotateX(-Math.PI / 2);
  const foamMat = new THREE.MeshBasicMaterial({
    color: '#E0F7FF',
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const foamRing = new THREE.Mesh(foamGeo, foamMat);
  foamRing.position.y = BR_OCEAN_LEVEL + 0.08;

  // Distant island silhouette mountains around horizon
  const mountains = new THREE.Group();
  const rng = mulberry32(9911);
  const mMat = new THREE.MeshStandardMaterial({
    color: '#6C92A8',
    roughness: 0.95,
    metalness: 0,
  });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + rng() * 0.2;
    const d = 295 + rng() * 95;
    const h = 28 + rng() * 38;
    const r = 34 + rng() * 26;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mMat);
    peak.position.set(Math.cos(a) * d, h * 0.42 - 3, Math.sin(a) * d);
    peak.rotation.y = rng() * Math.PI;
    mountains.add(peak);
  }

  return { island, ocean, foamRing, mountains };
}

export function createBrFoliageInstanced(
  buildings: BrBuildingCollider[],
  seed = 2026
): THREE.Group {
  const group = new THREE.Group();
  const rng = mulberry32(seed + 77);
  const spots: Array<{ x: number; y: number; z: number; s: number; rot: number }> = [];

  for (let i = 0; i < 155; i++) {
    const a = rng() * Math.PI * 2;
    const r = 16 + Math.sqrt(rng()) * (BR_ISLAND_RADIUS - 26);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = brTerrainHeight(x, z);
    if (y < 0.2) continue;
    if (buildings.some((b) => Math.hypot(b.x - x, b.z - z) < Math.max(b.w, b.d) * 0.65 + 3.2)) {
      continue;
    }
    spots.push({ x, y, z, s: 0.85 + rng() * 0.35, rot: rng() * Math.PI * 2 });
  }

  // Trunk instances
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.32, 4.6, 6);
  trunkGeo.translate(0, 2.3, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#7A5437', roughness: 0.92 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length);
  trunks.castShadow = true;
  trunks.receiveShadow = true;

  // Canopy instances (clustered tropical crown)
  const crownGeo = new THREE.ConeGeometry(2.35, 3.2, 7);
  crownGeo.translate(0, 4.8, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: '#2F855A', roughness: 0.78 });
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, spots.length);
  crowns.castShadow = true;

  const crown2Geo = new THREE.ConeGeometry(1.75, 2.4, 7);
  crown2Geo.translate(0, 6.2, 0);
  const crowns2 = new THREE.InstancedMesh(crown2Geo, crownMat, spots.length);

  // Palm frond blades for a lush tropical silhouette on alternate trees
  const frondGeo = new THREE.BoxGeometry(0.65, 0.12, 3.3);
  frondGeo.translate(0, 4.9, 1.5);
  const frondMat = new THREE.MeshStandardMaterial({ color: '#38A169', roughness: 0.72 });
  const palmCount = Math.ceil(spots.length * 0.45);
  const fronds = new THREE.InstancedMesh(frondGeo, frondMat, palmCount * 5);

  // Low tropical shrubs/bushes scattered across open grass for cover aesthetics
  const bushSpots: Array<{ x: number; y: number; z: number; s: number }> = [];
  for (let i = 0; i < 90; i++) {
    const a = rng() * Math.PI * 2;
    const r = 12 + Math.sqrt(rng()) * (BR_ISLAND_RADIUS - 28);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = brTerrainHeight(x, z);
    if (y < 0.6) continue;
    if (buildings.some((b) => Math.hypot(b.x - x, b.z - z) < Math.max(b.w, b.d) * 0.6 + 2.0)) continue;
    bushSpots.push({ x, y, z, s: 0.7 + rng() * 0.55 });
  }
  const bushGeo = new THREE.DodecahedronGeometry(0.95, 0);
  bushGeo.translate(0, 0.45, 0);
  const bushMat = new THREE.MeshStandardMaterial({ color: '#2F855A', roughness: 0.85 });
  const bushes = new THREE.InstancedMesh(bushGeo, bushMat, bushSpots.length);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let fi = 0;
  spots.forEach((sp, i) => {
    dummy.position.set(sp.x, sp.y - 0.15, sp.z);
    dummy.rotation.set(0, sp.rot, 0);
    dummy.scale.set(sp.s, sp.s, sp.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    crowns.setMatrixAt(i, dummy.matrix);
    crowns2.setMatrixAt(i, dummy.matrix);

    const tint = i % 3 === 0 ? '#277746' : i % 3 === 1 ? '#36924E' : '#439E52';
    color.set(tint);
    crowns.setColorAt(i, color);
    color.offsetHSL(0.01, 0, 0.05);
    crowns2.setColorAt(i, color);

    if (fi < palmCount * 5) {
      for (let b = 0; b < 5 && fi < palmCount * 5; b++) {
        dummy.position.set(sp.x, sp.y + 0.1, sp.z);
        dummy.rotation.set(-0.28, sp.rot + (b * Math.PI * 2) / 5, 0);
        dummy.scale.set(sp.s, sp.s, sp.s);
        dummy.updateMatrix();
        fronds.setMatrixAt(fi++, dummy.matrix);
      }
    }
  });

  bushSpots.forEach((bp, i) => {
    dummy.position.set(bp.x, bp.y - 0.08, bp.z);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.set(bp.s * 1.15, bp.s * 0.72, bp.s);
    dummy.updateMatrix();
    bushes.setMatrixAt(i, dummy.matrix);
    color.set(i % 2 === 0 ? '#2E7D32' : '#43A047');
    bushes.setColorAt(i, color);
  });

  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  crowns2.computeBoundingSphere();
  fronds.computeBoundingSphere();
  bushes.computeBoundingSphere();
  group.add(trunks, crowns, crowns2, fronds, bushes);
  return group;
}

export function createBrBuildingMesh(b: BrBuildingCollider): THREE.Group {
  const g = new THREE.Group();
  const baseY = brTerrainHeight(b.x, b.z);
  g.position.set(b.x, baseY - 0.4, b.z);
  g.rotation.y = b.rotY;

  const wallMat = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.78, metalness: 0.08 });
  const roofMat = new THREE.MeshStandardMaterial({
    color: b.roofColor,
    roughness: b.kind === 'container' || b.kind === 'warehouse' ? 0.45 : 0.72,
    metalness: b.kind === 'container' || b.kind === 'warehouse' ? 0.55 : 0.05,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.65, metalness: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#F3F4F6', roughness: 0.7 });

  if (b.kind === 'clocktower') {
    // Ground base
    const base = new THREE.Mesh(new THREE.BoxGeometry(b.w, 6.2, b.d), wallMat);
    base.position.y = 3.1;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    // Mid shaft
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.68, 7.6, b.d * 0.68), wallMat);
    shaft.position.y = 9.8;
    shaft.castShadow = true;
    g.add(shaft);

    // Ledge trim
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.82, 0.55, b.d * 0.82), trimMat);
    ledge.position.y = 6.2;
    g.add(ledge);

    // Clock faces on all 4 sides
    const clockTex = makeClockFaceTexture();
    const clockMat = new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.45 });
    for (let s = 0; s < 4; s++) {
      const face = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20), clockMat);
      const a = (s * Math.PI) / 2;
      face.position.set(Math.sin(a) * (b.w * 0.345), 11.4, Math.cos(a) * (b.d * 0.345));
      face.rotation.y = a;
      g.add(face);
    }

    // Pyramid roof & spire
    const roof = new THREE.Mesh(new THREE.ConeGeometry(b.w * 0.58, 3.8, 4), roofMat);
    roof.position.y = 15.5;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    g.add(roof);

    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.22, 2.2, 8),
      new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.85, roughness: 0.22 })
    );
    spire.position.y = 18.2;
    g.add(spire);
  } else if (b.kind === 'house') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), wallMat);
    body.position.y = b.h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const foundation = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.4, 0.65, b.d + 0.4), darkMat);
    foundation.position.y = 0.32;
    g.add(foundation);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.72, 2.4, 4), roofMat);
    roof.position.y = b.h + 1.15;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(b.w / Math.max(b.w, b.d), 1, b.d / Math.max(b.w, b.d));
    roof.castShadow = true;
    g.add(roof);

    // Door & recessed windows
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.14), new THREE.MeshStandardMaterial({ color: '#5C3A21', roughness: 0.85 }));
    door.position.set(0, 1.35, b.d * 0.5 + 0.03);
    g.add(door);

    const winGeo = new THREE.BoxGeometry(1.4, 1.2, 0.14);
    const winMat = new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.18, metalness: 0.55 });
    for (const sx of [-1, 1]) {
      const wFront = new THREE.Mesh(winGeo, winMat);
      wFront.position.set(sx * (b.w * 0.28), b.h * 0.58, b.d * 0.5 + 0.04);
      g.add(wFront);
      const wBack = wFront.clone();
      wBack.position.z = -(b.d * 0.5 + 0.04);
      g.add(wBack);
    }
  } else if (b.kind === 'warehouse') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), wallMat);
    body.position.y = b.h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.8, 0.55, b.d + 0.8), roofMat);
    roof.position.y = b.h + 0.22;
    roof.castShadow = true;
    g.add(roof);

    const bayDoor = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.8, 0.18), darkMat);
    bayDoor.position.set(0, 2.0, b.d * 0.5 + 0.06);
    g.add(bayDoor);
  } else if (b.kind === 'container') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), roofMat);
    body.position.y = b.h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Corrugated ribs accent
    for (let i = -3; i <= 3; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.22, b.h - 0.35, b.d + 0.12), roofMat);
      rib.position.set(i * 1.0, b.h * 0.5, 0);
      g.add(rib);
    }
  } else if (b.kind === 'tower') {
    const legGeo = new THREE.BoxGeometry(0.45, b.h * 0.68, 0.45);
    const legMat = new THREE.MeshStandardMaterial({ color: '#57534E', roughness: 0.82 });
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, legMat);
        leg.position.set(sx * (b.w * 0.38), b.h * 0.34, sz * (b.d * 0.38));
        leg.castShadow = true;
        g.add(leg);
      }
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.5, b.d), wallMat);
    deck.position.y = b.h * 0.68;
    deck.castShadow = true;
    g.add(deck);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(b.w, 1.15, b.d), legMat);
    rail.position.y = b.h * 0.68 + 0.8;
    g.add(rail);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(b.w * 0.78, 2.1, 4), roofMat);
    cap.position.y = b.h + 0.4;
    cap.rotation.y = Math.PI / 4;
    g.add(cap);
  } else if (b.kind === 'bunker') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), wallMat);
    base.position.y = b.h * 0.5;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.35, 0.4, b.d + 0.35), roofMat);
    cap.position.y = b.h;
    g.add(cap);
  } else {
    // Faceted rock boulder
    const rMain = new THREE.Mesh(
      new THREE.DodecahedronGeometry(Math.max(b.w, b.d) * 0.48, 0),
      wallMat
    );
    rMain.scale.set(1, b.h / Math.max(b.w, b.d), b.d / b.w);
    rMain.position.y = b.h * 0.36;
    rMain.castShadow = true;
    rMain.receiveShadow = true;
    g.add(rMain);
  }

  return g;
}

export function createBrWeaponMesh(weaponId: BrWeaponId): THREE.Group {
  const wg = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#1F2937', metalness: 0.78, roughness: 0.3 });
  const accent = new THREE.MeshStandardMaterial({
    color: BR_WEAPONS[weaponId].color,
    metalness: 0.45,
    roughness: 0.32,
  });

  if (weaponId === 'awm') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.92), accent);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.78, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 0.65;
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.36, 10), metal);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.11, 0.15);
    wg.add(stock, barrel, scope);
  } else if (weaponId === 'ak47') {
    const wood = new THREE.MeshStandardMaterial({ color: '#9A3412', roughness: 0.68 });
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.32), wood);
    stock.position.set(0, -0.02, -0.28);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.13, 0.56), accent);
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.24), wood);
    handguard.position.set(0, 0, 0.28);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.44, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 0.5;
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.09), metal);
    mag.position.set(0, -0.15, 0.12);
    mag.rotation.x = -0.32;
    wg.add(stock, body, handguard, barrel, mag);
  } else if (weaponId === 'm1887') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.34), accent);
    stock.position.set(0, -0.03, -0.22);
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.34), metal);
    const barrelTop = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 8), metal);
    barrelTop.rotation.x = Math.PI / 2;
    barrelTop.position.set(0, 0.035, 0.34);
    const barrelBot = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 8), accent);
    barrelBot.rotation.x = Math.PI / 2;
    barrelBot.position.set(0, -0.025, 0.34);
    wg.add(stock, receiver, barrelTop, barrelBot);
  } else if (weaponId === 'm1014') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.66), metal);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.3), accent);
    grip.position.set(0, -0.04, 0.25);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.48, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 0.44;
    wg.add(body, grip, barrel);
  } else if (weaponId === 'groza') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.56), accent);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 0.28), metal);
    handle.position.set(0, 0.11, 0.04);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.32, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 0.38;
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.22, 0.09), metal);
    mag.position.set(0, -0.14, -0.12);
    mag.rotation.x = -0.2;
    wg.add(body, handle, barrel, mag);
  } else if (weaponId === 'p90') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.52), accent);
    const topMag = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.045, 0.38), metal);
    topMag.position.set(0, 0.085, 0.04);
    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.1), metal);
    sight.position.set(0, 0.13, 0.14);
    wg.add(body, topMag, sight);
  } else if (weaponId === 'deagle') {
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.38), accent);
    const barrelTip = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.09, 0.14), metal);
    barrelTip.position.set(0, 0.01, 0.22);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.16, 0.09), metal);
    grip.position.set(0, -0.1, -0.09);
    wg.add(slide, barrelTip, grip);
  } else if (weaponId === 'mp40') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.48), accent);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.07), metal);
    mag.position.set(0, -0.14, 0.16);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 0.34;
    wg.add(body, mag, barrel);
  } else if (weaponId === 'pistol') {
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.28), metal);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.13, 0.08), accent);
    grip.position.set(0, -0.08, -0.06);
    wg.add(slide, grip);
  } else {
    // SCAR Titan AR
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.62), accent);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 0.45;
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.2, 0.09), metal);
    mag.position.set(0, -0.12, 0.1);
    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.065, 0.14), metal);
    sight.position.set(0, 0.1, 0.05);
    wg.add(body, barrel, mag, sight);
  }
  return wg;
}

const _sharedShadowTex = typeof document !== 'undefined' ? makeContactShadowTexture() : null;

export function createBrFighterRig(
  name: string,
  skinId: string,
  teamColor: string,
  isTeammate: boolean,
  isSelf: boolean,
  initialWeapon: BrWeaponId
): BrFighterRig {
  const skin: BrSkinSpec = BR_SKINS.find((s) => s.id === skinId) ?? BR_SKINS[0];
  const root = new THREE.Group();

  // Contact shadow disc
  if (_sharedShadowTex) {
    const sMat = new THREE.MeshBasicMaterial({
      map: _sharedShadowTex,
      transparent: true,
      depthWrite: false,
    });
    const sMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), sMat);
    sMesh.rotation.x = -Math.PI / 2;
    sMesh.position.y = 0.04;
    root.add(sMesh);
  }

  const hitMaterials: THREE.MeshStandardMaterial[] = [];
  const baseColors: THREE.Color[] = [];
  const trackMat = (mat: THREE.MeshStandardMaterial) => {
    hitMaterials.push(mat);
    baseColors.push(mat.color.clone());
    return mat;
  };

  const jacketMat = trackMat(new THREE.MeshStandardMaterial({ color: skin.jacketColor, roughness: 0.62 }));
  const vestMat = trackMat(new THREE.MeshStandardMaterial({ color: skin.vestColor, roughness: 0.42, metalness: 0.35 }));
  const accentMat = trackMat(new THREE.MeshStandardMaterial({ color: skin.accentColor, roughness: 0.35, metalness: 0.5 }));
  const pantsMat = trackMat(new THREE.MeshStandardMaterial({ color: skin.pantsColor, roughness: 0.78 }));
  const helmetMat = trackMat(new THREE.MeshStandardMaterial({ color: skin.helmetColor, roughness: 0.38, metalness: 0.42 }));
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E2B48D', roughness: 0.75 }));
  const teamBandMat = new THREE.MeshStandardMaterial({
    color: teamColor,
    emissive: teamColor,
    emissiveIntensity: 0.38,
    roughness: 0.4,
  });

  // Legs pivoted from hip
  const legGeo = new THREE.BoxGeometry(0.24, 0.72, 0.24);
  legGeo.translate(0, -0.36, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.16, 0.74, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.16, 0.74, 0);
  rightLeg.castShadow = true;
  root.add(leftLeg, rightLeg);

  // Torso group
  const body = new THREE.Group();
  body.position.y = 0.74;
  root.add(body);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.36), jacketMat);
  torso.position.y = 0.34;
  torso.castShadow = true;
  body.add(torso);

  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.46, 0.4), vestMat);
  vest.position.y = 0.36;
  body.add(vest);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.22), accentMat);
  pack.position.set(0, 0.36, -0.26);
  body.add(pack);

  const teamBand = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.42), teamBandMat);
  teamBand.position.y = 0.14;
  body.add(teamBand);

  // Head + tactical helmet + visor
  const head = new THREE.Group();
  head.position.y = 0.74;
  body.add(head);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), skinMat);
  skull.position.y = 0.22;
  skull.castShadow = true;
  head.add(skull);

  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.24, 0.44), helmetMat);
  helmet.position.y = 0.34;
  head.add(helmet);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.09, 0.08),
    new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#0284C7', emissiveIntensity: 0.4, metalness: 0.8, roughness: 0.15 })
  );
  visor.position.set(0, 0.25, 0.21);
  head.add(visor);

  // Arms
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.18), jacketMat);
  leftArm.position.set(-0.4, 0.42, 0.14);
  leftArm.rotation.x = -0.65;
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.4, 0.56, 0.06);
  body.add(rightArm);

  const rightArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.18), jacketMat);
  rightArmMesh.position.set(0, -0.1, 0.2);
  rightArmMesh.rotation.x = Math.PI / 2 - 0.15;
  rightArm.add(rightArmMesh);

  // Holstered secondary weapon slung diagonally across the fighter's backpack so the arsenal is visibly carried!
  const holsteredHolder = new THREE.Group();
  holsteredHolder.position.set(-0.02, 0.42, -0.4);
  holsteredHolder.rotation.set(0.2, Math.PI * 0.5, 0.65);
  holsteredHolder.scale.setScalar(1.22);
  const initialHolstered: BrWeaponId = initialWeapon === 'awm' ? 'mp40' : 'awm';
  holsteredHolder.add(createBrWeaponMesh(initialHolstered));
  body.add(holsteredHolder);

  const weaponHolder = new THREE.Group();
  weaponHolder.position.set(-0.05, -0.05, 0.52);
  weaponHolder.scale.setScalar(1.42);
  weaponHolder.add(createBrWeaponMesh(initialWeapon));
  rightArm.add(weaponHolder);

  // Muzzle flash burst sphere right at the barrel tip
  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshBasicMaterial({ color: '#FEF08A', transparent: true, opacity: 0.95 })
  );
  muzzleFlash.position.set(-0.05, -0.02, 1.55);
  muzzleFlash.visible = false;
  rightArm.add(muzzleFlash);

  // Sleek Free Fire Parachute Canopy (visible while dropping!)
  const parachute = new THREE.Group();
  parachute.position.y = 2.6;
  parachute.visible = false;
  const canopyGeo = new THREE.CylinderGeometry(2.6, 3.0, 1.0, 10, 1, true, 0, Math.PI * 2);
  const canopyMat = new THREE.MeshStandardMaterial({
    color: teamColor,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.y = 1.6;
  canopy.scale.set(1, 0.5, 0.65);
  parachute.add(canopy);
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(2.65, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.48),
    new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.65, side: THREE.DoubleSide })
  );
  cap.position.y = 1.3;
  cap.scale.set(1, 0.52, 0.65);
  parachute.add(cap);
  const strapMat = new THREE.LineBasicMaterial({ color: '#1F2937' });
  for (const sx of [-1.4, 1.4]) {
    const pts = [new THREE.Vector3(sx, 1.2, 0), new THREE.Vector3(sx * 0.2, -0.9, 0)];
    const strap = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), strapMat);
    parachute.add(strap);
  }
  root.add(parachute);

  // Floating squad marker diamond
  const teamDiamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshBasicMaterial({ color: teamColor })
  );
  teamDiamond.position.y = 2.65;
  teamDiamond.visible = isTeammate && !isSelf;
  root.add(teamDiamond);

  // Overhead name sprite
  const nameSprite = makeNameTagSprite(name, teamColor, isTeammate);
  nameSprite.position.y = 2.95;
  nameSprite.visible = !isSelf;
  root.add(nameSprite);

  return {
    root,
    body,
    head,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    weaponHolder,
    holsteredHolder,
    muzzleFlash,
    parachute,
    nameSprite,
    teamDiamond,
    hitMaterials,
    baseColors,
    currentWeapon: initialWeapon,
    currentHolstered: initialHolstered,
    recoil: 0,
    flashUntil: 0,
  };
}

export function createBrGlooWallMesh(w: number, h: number, teamColor: string): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, 0.38);
  geo.translate(0, h * 0.5, 0);
  const mat = new THREE.MeshPhysicalMaterial({
    color: '#38BDF8',
    emissive: teamColor,
    emissiveIntensity: 0.25,
    roughness: 0.14,
    metalness: 0.2,
    clearcoat: 1,
    transparent: true,
    opacity: 0.84,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

export function createBrAirdropMesh(): THREE.Group {
  const g = new THREE.Group();
  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 2.0, 2.4),
    new THREE.MeshStandardMaterial({ color: '#EAB308', metalness: 0.45, roughness: 0.38 })
  );
  crate.position.y = 1.0;
  crate.castShadow = true;
  g.add(crate);

  const band = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.45, 2.5),
    new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.5 })
  );
  band.position.y = 1.0;
  g.add(band);

  // Tall glowing golden beacon beam + red flare smoke ribbon so players spot airdrops across the island
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.55, 48, 8, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#FDE047',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  beam.position.y = 24;
  g.add(beam);

  const flareMat = new THREE.MeshBasicMaterial({
    color: '#EF4444',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1.1 + i * 0.45, 7, 6), flareMat);
    puff.position.set(i * 0.5, 4 + i * 4.5, (i % 2 === 0 ? 1 : -1) * 0.4);
    g.add(puff);
  }

  return g;
}

export function createBrLootMesh(item: BrLootItem): THREE.Group {
  const g = new THREE.Group();
  let color = '#22C55E';
  if (item.kind === 'weapon' && item.weaponId) {
    color = BR_WEAPONS[item.weaponId].color;
  } else if (item.kind === 'medkit') {
    color = '#EF4444';
  } else if (item.kind === 'armor') {
    color = '#06B6D4';
  } else if (item.kind === 'gloo') {
    color = '#38BDF8';
  } else if (item.kind === 'grenade') {
    color = '#F59E0B';
  }
  if (item.isAirdrop) {
    color = '#FACC15';
  }

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.66, 16),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  g.add(ring);

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, item.kind === 'weapon' ? 0.25 : 0.42, item.kind === 'weapon' ? 0.95 : 0.52),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.45,
    })
  );
  box.position.y = 0.48;
  g.add(box);

  return g;
}

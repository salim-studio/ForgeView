import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  attachWindSway,
  createBarkPbr,
  createBirchBarkPbr,
  createLeafFoliagePbr,
  createLeafSprigCardPbr,
  createPineNeedlePbr,
  createPineSprigCardPbr,
  createRockPbr,
  createWildShrubCardPbr,
} from './legendPbrTextures';

export interface RealisticTreeAssets {
  barkMat: THREE.MeshStandardMaterial;
  birchBarkMat: THREE.MeshStandardMaterial;
  leafMat: THREE.MeshStandardMaterial;
  leafCardMat: THREE.MeshStandardMaterial;
  pineMat: THREE.MeshStandardMaterial;
  pineCardMat: THREE.MeshStandardMaterial;
  shrubCardMat: THREE.MeshStandardMaterial;
  grassSwayMat: THREE.MeshStandardMaterial;
  flowerSwayMat: THREE.MeshStandardMaterial;
  rockMat: THREE.MeshStandardMaterial;
  oakTrunkGeo: THREE.BufferGeometry;
  oakCanopyGeo: THREE.BufferGeometry;
  oakSprigGeo: THREE.BufferGeometry;
  pineTrunkGeo: THREE.BufferGeometry;
  pineCanopyGeo: THREE.BufferGeometry;
  pineSprigGeo: THREE.BufferGeometry;
  sakuraTrunkGeo: THREE.BufferGeometry;
  sakuraCanopyGeo: THREE.BufferGeometry;
  sakuraSprigGeo: THREE.BufferGeometry;
  willowTrunkGeo: THREE.BufferGeometry;
  willowCanopyGeo: THREE.BufferGeometry;
  willowSprigGeo: THREE.BufferGeometry;
  birchTrunkGeo: THREE.BufferGeometry;
  birchCanopyGeo: THREE.BufferGeometry;
  birchSprigGeo: THREE.BufferGeometry;
  fallenLogGeo: THREE.BufferGeometry;
  shrubGeo: THREE.BufferGeometry;
  mesaOutcropGeo: THREE.BufferGeometry;
  deadSnagGeo: THREE.BufferGeometry;
  tallReedGeo: THREE.BufferGeometry;
  rockGeoA: THREE.BufferGeometry;
  rockGeoB: THREE.BufferGeometry;
  grassTuftGeo: THREE.BufferGeometry;
  flowerGeo: THREE.BufferGeometry;
}

/** Normalizes any geometry to non-indexed with position, normal, uv, and vertex color AO. */
function prepForMerge(
  rawGeo: THREE.BufferGeometry,
  aoFn: (x: number, y: number, z: number, c: THREE.Color) => void
): THREE.BufferGeometry {
  const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position as THREE.BufferAttribute;
  if (!g.attributes.uv) {
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = pos.getX(i) * 0.28 + 0.5;
      uvs[i * 2 + 1] = pos.getY(i) * 0.28 + 0.5;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  const cols = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    c.setRGB(1, 1, 1);
    aoFn(pos.getX(i), pos.getY(i), pos.getZ(i), c);
    cols[i * 3] = c.r;
    cols[i * 3 + 1] = c.g;
    cols[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return g;
}

function buildSculptedTrunkAndBranches(opts: {
  height: number;
  baseRadius: number;
  topRadius: number;
  leanX: number;
  branchCount: number;
  branchSpread: number;
}): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const trunk = new THREE.CylinderGeometry(opts.topRadius, opts.baseRadius, opts.height, 14, 10);
  trunk.translate(0, opts.height * 0.5, 0);
  const tp = trunk.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tp.count; i++) {
    let x = tp.getX(i);
    const y = tp.getY(i);
    let z = tp.getZ(i);
    const t = Math.max(0, Math.min(1, y / opts.height));
    const ang = Math.atan2(z, x);
    // Flared buttress roots gripping soil + organic trunk sweep & gnarl
    const rootFlare = 1 + Math.pow(1 - t, 2.5) * (0.58 + 0.42 * Math.cos(ang * 5 + 0.4));
    const barkRipple = 1 + 0.08 * Math.sin(ang * 7 + y * 1.5);
    x = x * rootFlare * barkRipple + Math.sin(t * Math.PI * 0.92) * opts.leanX;
    z = z * rootFlare * barkRipple + Math.cos(t * Math.PI * 1.1) * opts.leanX * 0.46;
    tp.setXYZ(i, x, y, z);
  }
  trunk.computeVertexNormals();
  parts.push(
    prepForMerge(trunk, (_x, y, _z, c) => {
      const t = Math.max(0, Math.min(1, y / opts.height));
      const shade = 0.62 + t * 0.38;
      // Subtle forest moss creeping up the lower root collar
      const mossMix = Math.max(0, 1 - t * 4.5);
      c.setRGB(
        shade * (1 - mossMix * 0.18),
        shade * (0.96 + mossMix * 0.12),
        shade * (0.92 - mossMix * 0.22)
      );
    })
  );

  // Exposed surface root ridges anchored at y = 0
  for (let r = 0; r < 4; r++) {
    const ra = (r / 4) * Math.PI * 2 + 0.3;
    const rootLen = opts.baseRadius * 2.1;
    const root = new THREE.CylinderGeometry(opts.baseRadius * 0.16, opts.baseRadius * 0.36, rootLen, 6, 1);
    root.rotateZ(Math.PI * 0.38);
    root.rotateY(ra);
    root.translate(Math.cos(ra) * opts.baseRadius * 0.85, opts.baseRadius * 0.22, Math.sin(ra) * opts.baseRadius * 0.85);
    root.computeVertexNormals();
    parts.push(
      prepForMerge(root, (_x, _y, _z, c) => {
        c.setRGB(0.62, 0.68, 0.56);
      })
    );
  }

  // Forked primary limbs + secondary twigs reaching outward into the canopy
  for (let b = 0; b < opts.branchCount; b++) {
    const a = (b / opts.branchCount) * Math.PI * 2 + 0.45;
    const len = 2.0 + (b % 2) * 0.65;
    const br = new THREE.CylinderGeometry(opts.topRadius * 0.32, opts.topRadius * 0.72, len, 7, 2);
    br.translate(0, len * 0.5, 0);
    br.rotateZ(-opts.branchSpread);
    br.rotateY(a);
    const attachY = opts.height * (0.66 + (b % 2) * 0.12);
    br.translate(opts.leanX * 0.7, attachY, 0);
    br.computeVertexNormals();
    parts.push(
      prepForMerge(br, (_x, _y, _z, c) => {
        c.setRGB(0.78, 0.75, 0.71);
      })
    );

    // Secondary forked sub-branch
    const subLen = 1.15;
    const sub = new THREE.CylinderGeometry(opts.topRadius * 0.16, opts.topRadius * 0.34, subLen, 5, 1);
    sub.translate(0, subLen * 0.5, 0);
    sub.rotateZ(-opts.branchSpread * 0.52);
    sub.rotateY(a + 0.55);
    const tipDist = Math.sin(opts.branchSpread) * len * 0.75;
    sub.translate(
      opts.leanX * 0.7 + Math.cos(a) * tipDist,
      attachY + Math.cos(opts.branchSpread) * len * 0.75,
      Math.sin(a) * tipDist
    );
    sub.computeVertexNormals();
    parts.push(
      prepForMerge(sub, (_x, _y, _z, c) => {
        c.setRGB(0.72, 0.7, 0.66);
      })
    );
  }

  return mergeGeometries(parts, false);
}

/** Organic displaced foliage lobe (eliminates geometric sphere/cone flatness) */
function makeOrganicLeafCluster(
  radX: number,
  radY: number,
  radZ: number,
  cx: number,
  cy: number,
  cz: number,
  seed: number,
  aoBase = 0.52
): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i);
    const vy = p.getY(i);
    const vz = p.getZ(i);
    const noise =
      1 +
      0.19 * Math.sin(vx * 3.4 + seed) * Math.cos(vy * 3.1 - seed * 0.7) +
      0.12 * Math.cos(vz * 4.5 + vy * 2.8 + seed * 1.3) +
      0.08 * Math.sin((vx + vy + vz) * 6.5);
    p.setXYZ(i, vx * radX * noise + cx, vy * radY * noise + cy, vz * radZ * noise + cz);
  }
  g.computeVertexNormals();
  return prepForMerge(g, (x, y, z, c) => {
    const relY = Math.max(0, Math.min(1, (y - (cy - radY)) / (radY * 2)));
    const distCenter = Math.hypot(x - cx, z - cz) / Math.max(0.1, Math.max(radX, radZ));
    const ao = Math.min(1.08, aoBase + relY * 0.44 + distCenter * 0.14);
    c.setRGB(ao * 0.96, ao, ao * 0.91);
  });
}

/** Builds 3-plane crossed botanical leaf-spray cards framing the outer tree crown for genuine volumetric silhouettes */
function buildOuterSprigCards(
  centers: Array<[number, number, number, number]>,
  aoBase = 0.68
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < centers.length; i++) {
    const [cx, cy, cz, sz] = centers[i];
    for (let p = 0; p < 3; p++) {
      const plane = new THREE.PlaneGeometry(sz, sz * 0.96);
      plane.rotateY((i * 1.17 + (p * Math.PI) / 3) % Math.PI);
      plane.rotateX(((i + p) % 3 - 1) * 0.34);
      plane.rotateZ(p === 2 ? 0.36 : 0);
      plane.translate(cx, cy, cz);
      parts.push(
        prepForMerge(plane, (_x, y, _z, c) => {
          const sunBoost = Math.min(1.12, aoBase + Math.max(0, (y - 4.0) * 0.08));
          c.setRGB(sunBoost * 0.97, sunBoost, sunBoost * 0.92);
        })
      );
    }
  }
  return mergeGeometries(parts, false);
}

function buildPineCanopyGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const tiers = [
    { y: 3.7, rad: 3.35, h: 3.2, fingers: 11 },
    { y: 4.95, rad: 2.85, h: 2.95, fingers: 10 },
    { y: 6.2, rad: 2.35, h: 2.75, fingers: 9 },
    { y: 7.4, rad: 1.82, h: 2.45, fingers: 8 },
    { y: 8.5, rad: 1.32, h: 2.1, fingers: 7 },
    { y: 9.55, rad: 0.78, h: 1.75, fingers: 6 },
  ];

  tiers.forEach((tier, idx) => {
    const cone = new THREE.ConeGeometry(tier.rad, tier.h, 20, 4);
    const cp = cone.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) {
      let x = cp.getX(i);
      let y = cp.getY(i);
      let z = cp.getZ(i);
      const r = Math.hypot(x, z);
      const rFrac = Math.min(1, r / tier.rad);
      const ang = Math.atan2(z, x);
      const fingerScale =
        1 +
        rFrac *
          (0.28 * Math.sin(ang * tier.fingers + idx * 1.7) +
            0.12 * Math.cos(ang * (tier.fingers * 2) - idx));
      x *= fingerScale;
      z *= fingerScale;
      y -= Math.pow(rFrac, 1.45) * (0.72 - idx * 0.08);
      cp.setXYZ(i, x, y + tier.y, z);
    }
    cone.computeVertexNormals();
    parts.push(
      prepForMerge(cone, (x, y, z, c) => {
        const radial = Math.min(1, Math.hypot(x, z) / tier.rad);
        const hNorm = Math.max(0, Math.min(1, (y - (tier.y - tier.h * 0.5)) / tier.h));
        const ao = Math.min(1.1, 0.45 + hNorm * 0.38 + radial * 0.27);
        c.setRGB(ao * 0.94, ao, ao * 0.95);
      })
    );
  });

  return mergeGeometries(parts, false);
}

/** Alpha-cutout conifer pine bough sprig cards projecting radially from pine tiers */
function buildPineSprigsGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const tierSpec = [
    { y: 3.15, rad: 3.05, count: 6, sz: 2.35 },
    { y: 4.55, rad: 2.55, count: 5, sz: 2.15 },
    { y: 5.95, rad: 2.05, count: 5, sz: 1.9 },
    { y: 7.35, rad: 1.5, count: 4, sz: 1.65 },
  ];
  tierSpec.forEach((tr, ti) => {
    for (let i = 0; i < tr.count; i++) {
      const ang = (i / tr.count) * Math.PI * 2 + ti * 0.65;
      for (let p = 0; p < 2; p++) {
        const bough = new THREE.PlaneGeometry(tr.sz, tr.sz * 0.92);
        bough.rotateX(p === 0 ? -0.95 : -0.45);
        bough.rotateZ(p === 0 ? 0.15 : -0.25);
        bough.rotateY(-ang + Math.PI * 0.5);
        bough.translate(Math.cos(ang) * tr.rad, tr.y, Math.sin(ang) * tr.rad);
        parts.push(
          prepForMerge(bough, (_x, y, _z, c) => {
            const ao = Math.min(1.08, 0.58 + (y - 3.0) * 0.08);
            c.setRGB(ao * 0.94, ao, ao * 0.95);
          })
        );
      }
    }
  });
  return mergeGeometries(parts, false);
}

function buildOakCanopyGeometry(): THREE.BufferGeometry {
  const clusters: Array<[number, number, number, number, number, number, number]> = [
    [2.35, 1.7, 2.35, 0, 5.8, 0, 1.1],
    [1.85, 1.45, 1.85, -1.55, 5.2, 0.85, 2.4],
    [1.9, 1.5, 1.8, 1.55, 5.35, 0.65, 3.7],
    [1.75, 1.38, 1.85, 0.25, 5.15, -1.55, 4.9],
    [1.65, 1.3, 1.65, -1.15, 6.25, -0.9, 6.1],
    [1.7, 1.35, 1.7, 1.1, 6.45, -0.6, 7.3],
    [1.55, 1.25, 1.55, -0.3, 7.1, 0.45, 8.5],
    [1.45, 1.15, 1.45, 0.8, 4.65, 1.3, 9.7],
  ];
  return mergeGeometries(
    clusters.map(([rx, ry, rz, cx, cy, cz, s]) => makeOrganicLeafCluster(rx, ry, rz, cx, cy, cz, s, 0.52)),
    false
  );
}

function buildOakSprigsGeometry(): THREE.BufferGeometry {
  return buildOuterSprigCards(
    [
      [-2.35, 5.4, 1.05, 2.55],
      [2.35, 5.5, 0.95, 2.55],
      [0.35, 5.2, -2.35, 2.45],
      [-1.55, 6.6, -1.35, 2.35],
      [1.45, 6.8, -0.9, 2.35],
      [-0.35, 7.85, 0.6, 2.3],
      [1.15, 4.75, 2.05, 2.25],
      [-1.65, 4.85, -0.5, 2.2],
    ],
    0.72
  );
}

function buildSakuraCanopyGeometry(): THREE.BufferGeometry {
  const clusters: Array<[number, number, number, number, number, number, number]> = [
    [2.65, 1.05, 2.55, 0.2, 5.5, 0, 1.5],
    [2.1, 0.9, 2.0, -1.75, 5.05, 0.75, 2.9],
    [2.15, 0.92, 1.95, 1.85, 5.25, -0.65, 4.1],
    [1.85, 0.84, 1.85, -0.55, 5.95, -1.25, 5.4],
    [1.9, 0.88, 1.85, 0.95, 6.1, 1.1, 6.8],
    [1.6, 0.78, 1.6, 0.15, 6.65, 0.1, 8.0],
  ];
  return mergeGeometries(
    clusters.map(([rx, ry, rz, cx, cy, cz, s]) => makeOrganicLeafCluster(rx, ry, rz, cx, cy, cz, s, 0.64)),
    false
  );
}

function buildSakuraSprigsGeometry(): THREE.BufferGeometry {
  return buildOuterSprigCards(
    [
      [-2.55, 5.15, 0.95, 2.45],
      [2.6, 5.3, -0.8, 2.45],
      [-0.75, 6.2, -1.85, 2.25],
      [1.25, 6.25, 1.55, 2.25],
      [0.2, 7.15, 0.15, 2.2],
      [0.5, 4.85, 2.15, 2.1],
    ],
    0.8
  );
}

function buildWillowCanopyGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [
    makeOrganicLeafCluster(2.4, 1.35, 2.4, 0, 6.2, 0, 1.2, 0.58),
    makeOrganicLeafCluster(1.9, 1.15, 1.9, -1.25, 5.7, 0.75, 2.6, 0.54),
    makeOrganicLeafCluster(1.9, 1.15, 1.9, 1.25, 5.75, -0.75, 3.9, 0.54),
  ];

  // Cascading weeping vine curtains hanging down around the crown
  const curtainCount = 12;
  for (let i = 0; i < curtainCount; i++) {
    const a = (i / curtainCount) * Math.PI * 2;
    const rad = 1.85 + (i % 2) * 0.5;
    const h = 3.3 + (i % 3) * 0.55;
    const frond = new THREE.ConeGeometry(0.46, h, 7, 4);
    frond.rotateX(Math.PI);
    const fp = frond.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < fp.count; k++) {
      const fx = fp.getX(k);
      const fy = fp.getY(k);
      const fz = fp.getZ(k);
      const sway = Math.sin(fy * 1.4 + i) * 0.14;
      fp.setXYZ(k, fx + Math.cos(a) * rad + sway, fy + 4.35, fz + Math.sin(a) * rad);
    }
    frond.computeVertexNormals();
    parts.push(
      prepForMerge(frond, (_x, y, _z, c) => {
        const ao = Math.max(0.46, Math.min(0.98, 0.46 + (y - 2.2) * 0.12));
        c.setRGB(ao * 0.92, ao, ao * 0.9);
      })
    );
  }
  return mergeGeometries(parts, false);
}

/** Weeping willow botanical sprig cards along upper dome & hanging curtain tips */
function buildWillowSprigsGeometry(): THREE.BufferGeometry {
  return buildOuterSprigCards(
    [
      [-2.15, 5.5, 1.05, 2.35],
      [2.15, 5.6, -1.0, 2.35],
      [0.3, 6.95, 0.25, 2.45],
      [-1.55, 4.15, -1.55, 2.15],
      [1.65, 4.25, 1.45, 2.15],
      [-0.4, 4.0, 2.15, 2.1],
      [0.45, 4.1, -2.15, 2.1],
    ],
    0.72
  );
}

/** Craggy geological granite boulder cluster grounded cleanly at y = 0 with moss-tinted crest and basal collar stones */
function buildSculptedRockCluster(seed: number, wide = false): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const stones: Array<[number, number, number, number, number, number, number]> = wide
    ? [
        [1.45, 1.05, 1.25, 0, 0.68, 0, seed],
        [0.85, 0.68, 0.78, -1.12, 0.42, 0.45, seed + 2.1],
        [0.72, 0.56, 0.75, 1.05, 0.36, -0.35, seed + 4.3],
        [0.46, 0.28, 0.42, 0.48, 0.14, 1.08, seed + 6.4],
        [0.42, 0.26, 0.48, -0.68, 0.13, -0.95, seed + 8.1],
        [0.36, 0.22, 0.34, 1.38, 0.11, 0.52, seed + 9.7],
      ]
    : [
        [1.22, 1.35, 1.15, 0, 0.85, 0, seed],
        [0.78, 0.64, 0.72, 0.92, 0.42, 0.48, seed + 3.1],
        [0.44, 0.26, 0.42, -0.95, 0.13, 0.35, seed + 5.7],
        [0.38, 0.24, 0.45, -0.35, 0.12, -1.02, seed + 7.2],
        [0.35, 0.2, 0.35, 0.62, 0.1, -0.82, seed + 8.9],
      ];

  for (const [rx, ry, rz, cx, cy, cz, s] of stones) {
    const g = new THREE.IcosahedronGeometry(1, 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i);
      let y = p.getY(i);
      let z = p.getZ(i);
      // Angular ridge-fracture stratification
      const ridge1 = 1 - Math.abs(Math.sin(x * 3.1 + y * 2.2 + s)) * 0.24;
      const ridge2 = 1 - Math.abs(Math.cos(z * 3.7 - y * 1.9 + s * 1.4)) * 0.18;
      const terrace = 1 + 0.08 * Math.sin(y * 7.5 + s);
      x *= rx * ridge1 * terrace;
      y *= ry * ridge2;
      z *= rz * ridge1 * terrace;
      // Flatten underside cleanly into terrain
      if (y < -ry * 0.45) y = -ry * 0.45;
      p.setXYZ(i, x + cx, Math.max(-0.08, y + cy), z + cz);
    }
    g.computeVertexNormals();
    parts.push(
      prepForMerge(g, (_x, y, _z, c) => {
        const h = Math.max(0, Math.min(1, y / (ry * 1.65)));
        const base = 0.56 + h * 0.44;
        // Subtle green moss tint along top ridge faces
        const moss = Math.max(0, (h - 0.58) * 0.45);
        c.setRGB(base * (1 - moss * 0.2), base * (1 + moss * 0.08), base * (1 - moss * 0.3));
      })
    );
  }
  return mergeGeometries(parts, false);
}

/** Realistic multi-blade curved meadow grass tuft anchored at y = 0 */
function buildGrassTuftGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const blades = 6;
  for (let i = 0; i < blades; i++) {
    const ang = (i / blades) * Math.PI * 2 + (i % 2) * 0.25;
    const h = 0.95 + (i % 3) * 0.25;
    const blade = new THREE.PlaneGeometry(0.16, h, 1, 3);
    blade.translate(0, h * 0.5, 0);
    const bp = blade.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < bp.count; k++) {
      const bx = bp.getX(k);
      const by = bp.getY(k);
      const t = by / h;
      // Taper to sharp blade tip & arch gracefully outward
      const wScale = Math.max(0.05, 1 - t * 0.92);
      const bend = t * t * 0.32;
      bp.setXYZ(k, bx * wScale, by, bend);
    }
    blade.rotateY(ang);
    blade.computeVertexNormals();
    parts.push(
      prepForMerge(blade, (_x, y, _z, c) => {
        const shade = 0.45 + Math.min(0.65, (y / 1.4) * 0.65);
        c.setRGB(shade * 0.85, shade, shade * 0.78);
      })
    );
  }
  return mergeGeometries(parts, false);
}

/** Sculpted 5-petal wildflower blossom with leafy stem anchored at y = 0 */
function buildFlowerBlossomGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const stem = new THREE.CylinderGeometry(0.025, 0.035, 0.42, 5);
  stem.translate(0, 0.21, 0);
  parts.push(
    prepForMerge(stem, (_x, _y, _z, c) => {
      c.setRGB(0.28, 0.55, 0.24);
    })
  );
  // Two basal leaves
  for (const side of [-1, 1]) {
    const lf = new THREE.PlaneGeometry(0.16, 0.08);
    lf.rotateX(-0.55);
    lf.rotateY(side * 0.8);
    lf.translate(side * 0.08, 0.14, 0.03);
    parts.push(
      prepForMerge(lf, (_x, _y, _z, c) => {
        c.setRGB(0.32, 0.64, 0.28);
      })
    );
  }
  // 5 petals
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    const petal = new THREE.CircleGeometry(0.11, 6);
    petal.scale(0.75, 1.25, 1);
    petal.rotateX(-Math.PI * 0.42);
    petal.rotateY(a);
    petal.translate(Math.sin(a) * 0.11, 0.44, Math.cos(a) * 0.11);
    parts.push(
      prepForMerge(petal, (_x, _y, _z, c) => {
        c.setRGB(1, 1, 1);
      })
    );
  }
  const center = new THREE.SphereGeometry(0.065, 6, 5);
  center.translate(0, 0.45, 0);
  parts.push(
    prepForMerge(center, (_x, _y, _z, c) => {
      c.setRGB(1.0, 0.86, 0.22);
    })
  );
  return mergeGeometries(parts, false);
}

/** Tall, airy golden-amber Quaking Aspen / Silver Birch crown clusters */
function buildBirchCanopyGeometry(): THREE.BufferGeometry {
  const clusters: Array<[number, number, number, number, number, number, number]> = [
    [1.45, 1.85, 1.45, 0, 6.4, 0, 1.9],
    [1.25, 1.5, 1.25, -0.95, 5.75, 0.55, 3.2],
    [1.25, 1.55, 1.2, 0.92, 5.95, -0.5, 4.7],
    [1.15, 1.45, 1.15, 0.15, 7.65, 0.15, 6.1],
    [1.05, 1.25, 1.05, -0.55, 7.15, -0.65, 7.4],
  ];
  return mergeGeometries(
    clusters.map(([rx, ry, rz, cx, cy, cz, s]) => makeOrganicLeafCluster(rx, ry, rz, cx, cy, cz, s, 0.62)),
    false
  );
}

function buildBirchSprigsGeometry(): THREE.BufferGeometry {
  return buildOuterSprigCards(
    [
      [-1.55, 5.9, 0.65, 2.05],
      [1.5, 6.1, -0.6, 2.05],
      [0.2, 8.2, 0.25, 2.15],
      [-0.85, 7.4, -0.95, 1.95],
      [0.8, 7.3, 0.85, 1.95],
      [0.1, 5.35, 1.15, 1.85],
    ],
    0.78
  );
}

/** Mossy fallen frontier timber log resting flush on ground with jagged broken end & protruding stubs */
function buildFallenLogGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const log = new THREE.CylinderGeometry(0.42, 0.52, 5.8, 12, 6);
  log.rotateZ(Math.PI / 2);
  log.translate(0, 0.34, 0);
  const lp = log.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i);
    let y = lp.getY(i);
    let z = lp.getZ(i);
    const wave = Math.sin(x * 0.9) * 0.09 + Math.cos(z * 5.2 + x * 1.4) * 0.04;
    y += wave;
    z += Math.sin(x * 0.65) * 0.14;
    if (y < 0.0) y = 0.0;
    lp.setXYZ(i, x, y, z);
  }
  log.computeVertexNormals();
  parts.push(
    prepForMerge(log, (x, y, _z, c) => {
      const moss = Math.max(0, Math.min(1, (y - 0.42) * 2.2));
      const endWear = Math.max(0, (Math.abs(x) - 2.3) * 0.5);
      c.setRGB(
        0.72 * (1 - moss * 0.35) + endWear * 0.22,
        0.66 * (1 + moss * 0.22) + endWear * 0.14,
        0.58 * (1 - moss * 0.38) + endWear * 0.06
      );
    })
  );

  // Two snapped side-stubs
  for (const [sx, sz, rz, ry] of [
    [-1.1, 0.32, 0.45, 0.6],
    [1.35, -0.28, -0.52, -0.8],
  ]) {
    const stub = new THREE.CylinderGeometry(0.11, 0.18, 0.95, 7);
    stub.rotateZ(rz);
    stub.rotateY(ry);
    stub.translate(sx, 0.68, sz);
    stub.computeVertexNormals();
    parts.push(prepForMerge(stub, (_x, _y, _z, c) => c.setRGB(0.68, 0.6, 0.52)));
  }

  return mergeGeometries(parts, false);
}

/** Multi-plane crossed wild fern & sagebrush understory cluster anchored at y = 0 */
function buildWildShrubGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let p = 0; p < 3; p++) {
    const plane = new THREE.PlaneGeometry(2.15, 1.48);
    plane.translate(0, 0.64, 0);
    plane.rotateX((p - 1) * 0.18);
    plane.rotateY((p * Math.PI) / 3);
    parts.push(
      prepForMerge(plane, (_x, y, _z, c) => {
        const shade = Math.min(1.06, 0.54 + y * 0.38);
        c.setRGB(shade * 0.9, shade, shade * 0.8);
      })
    );
  }
  return mergeGeometries(parts, false);
}

/** Stratified flat-top RDR2 sandstone/granite mesa outcrop with stepped ledges */
function buildMesaOutcropGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const tiers: Array<[number, number, number, number, number, number]> = [
    [3.8, 1.35, 3.0, 0, 0.55, 0],
    [2.9, 1.45, 2.3, -0.35, 1.65, 0.18],
    [2.05, 1.35, 1.65, 0.25, 2.85, -0.15],
  ];
  tiers.forEach(([rx, ry, rz, cx, cy, cz], ti) => {
    const g = new THREE.CylinderGeometry(rx * 0.86, rx, ry, 10, 3);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i);
      const y = p.getY(i);
      let z = p.getZ(i);
      const ang = Math.atan2(z, x);
      const crag = 1 + 0.18 * Math.sin(ang * 5 + ti * 1.9) + 0.09 * Math.cos(y * 4.5 + ti);
      x *= crag;
      z *= (rz / rx) * crag;
      p.setXYZ(i, x + cx, y + cy, z + cz);
    }
    g.computeVertexNormals();
    parts.push(
      prepForMerge(g, (_x, y, _z, c) => {
        const h = Math.max(0, Math.min(1, y / 3.8));
        const strata = 0.88 + 0.12 * Math.sin(y * 4.8);
        const warm = 0.68 + h * 0.28;
        c.setRGB(warm * strata * 1.04, warm * strata * 0.9, warm * strata * 0.78);
      })
    );
  });
  return mergeGeometries(parts, false);
}

/** Weathered dead pine snag tree with gnarled bare limbs for dramatic RDR2 ridgelines */
function buildDeadSnagGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const trunk = new THREE.CylinderGeometry(0.11, 0.44, 6.8, 8, 6);
  trunk.translate(0, 3.4, 0);
  const tp = trunk.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tp.count; i++) {
    const t = tp.getY(i) / 6.8;
    tp.setXYZ(
      i,
      tp.getX(i) + Math.sin(t * 2.8) * 0.34,
      tp.getY(i),
      tp.getZ(i) + Math.cos(t * 2.2) * 0.18
    );
  }
  trunk.computeVertexNormals();
  parts.push(
    prepForMerge(trunk, (_x, y, _z, c) => {
      const s = 0.58 + (y / 6.8) * 0.3;
      c.setRGB(s * 0.96, s * 0.92, s * 0.86);
    })
  );
  for (let b = 0; b < 5; b++) {
    const a = b * 1.35 + 0.4;
    const len = 1.65 + (b % 2) * 0.65;
    const br = new THREE.CylinderGeometry(0.03, 0.11, len, 6);
    br.translate(0, len * 0.5, 0);
    br.rotateZ(-0.92 - (b % 2) * 0.22);
    br.rotateY(a);
    br.translate(0.12, 2.8 + b * 0.75, 0);
    br.computeVertexNormals();
    parts.push(prepForMerge(br, (_x, _y, _z, c) => c.setRGB(0.68, 0.64, 0.6)));
  }
  return mergeGeometries(parts, false);
}

/** Tall golden riverbank cattail & prairie reed clump anchored at y = 0 */
function buildTallReedGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.2;
    const r = i === 0 ? 0.04 : 0.22 + (i % 2) * 0.12;
    const h = 1.45 + (i % 3) * 0.38;
    const stalk = new THREE.CylinderGeometry(0.018, 0.038, h, 5, 3);
    stalk.translate(0, h * 0.5, 0);
    const sp = stalk.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < sp.count; k++) {
      const sy = sp.getY(k);
      const t = sy / h;
      sp.setXYZ(k, sp.getX(k) + Math.cos(a) * (r + t * t * 0.26), sy, sp.getZ(k) + Math.sin(a) * (r + t * t * 0.26));
    }
    stalk.computeVertexNormals();
    parts.push(
      prepForMerge(stalk, (_x, y, _z, c) => {
        const t = Math.min(1, y / h);
        c.setRGB(0.34 + t * 0.36, 0.46 + t * 0.26, 0.22 + t * 0.1);
      })
    );
    if (i % 2 === 0) {
      const head = new THREE.CylinderGeometry(0.048, 0.048, 0.28, 6);
      head.translate(Math.cos(a) * (r + 0.22), h - 0.18, Math.sin(a) * (r + 0.22));
      parts.push(prepForMerge(head, (_x, _y, _z, c) => c.setRGB(0.38, 0.22, 0.12)));
    }
  }
  return mergeGeometries(parts, false);
}

/** Creates high-detail composite geometries & textured PBR materials for RDR2 frontier trees, rocks, logs, shrubs, reeds, grass, and wildflowers. */
export function createRealisticTreeAssets(): RealisticTreeAssets {
  const barkPbr = createBarkPbr(2, 3);
  const birchBarkPbr = createBirchBarkPbr(1, 3);
  const leafPbr = createLeafFoliagePbr(2, 2);
  const sprigPbr = createLeafSprigCardPbr();
  const pinePbr = createPineNeedlePbr(2, 2);
  const pineSprigPbr = createPineSprigCardPbr();
  const shrubPbr = createWildShrubCardPbr();
  const rockPbr = createRockPbr(2, 2);

  const barkMat = new THREE.MeshStandardMaterial({
    map: barkPbr.map,
    bumpMap: barkPbr.bumpMap,
    bumpScale: 0.42,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.04,
  });

  const birchBarkMat = new THREE.MeshStandardMaterial({
    map: birchBarkPbr.map,
    bumpMap: birchBarkPbr.bumpMap,
    bumpScale: 0.36,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.02,
  });

  const leafMat = new THREE.MeshStandardMaterial({
    map: leafPbr.map,
    bumpMap: leafPbr.bumpMap,
    bumpScale: 0.4,
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.02,
  });

  const leafCardMat = new THREE.MeshStandardMaterial({
    map: sprigPbr.map,
    bumpMap: sprigPbr.bumpMap,
    bumpScale: 0.34,
    alphaMap: sprigPbr.alphaMap,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.02,
  });
  attachWindSway(leafCardMat, 0.09, 1.45, 3.6);

  const pineMat = new THREE.MeshStandardMaterial({
    map: pinePbr.map,
    bumpMap: pinePbr.bumpMap,
    bumpScale: 0.42,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.02,
  });

  const pineCardMat = new THREE.MeshStandardMaterial({
    map: pineSprigPbr.map,
    bumpMap: pineSprigPbr.bumpMap,
    bumpScale: 0.34,
    alphaMap: pineSprigPbr.alphaMap,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    vertexColors: true,
    roughness: 0.8,
    metalness: 0.02,
  });
  attachWindSway(pineCardMat, 0.06, 1.25, 2.8);

  const shrubCardMat = new THREE.MeshStandardMaterial({
    map: shrubPbr.map,
    bumpMap: shrubPbr.bumpMap,
    bumpScale: 0.28,
    alphaMap: shrubPbr.alphaMap,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    vertexColors: true,
    roughness: 0.84,
    metalness: 0.02,
  });
  attachWindSway(shrubCardMat, 0.16, 1.7, 0.08);

  const grassSwayMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  attachWindSway(grassSwayMat, 0.26, 2.1, 0.05);

  const flowerSwayMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  attachWindSway(flowerSwayMat, 0.18, 2.0, 0.04);

  const rockMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    bumpMap: rockPbr.bumpMap,
    bumpScale: 0.5,
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.08,
  });

  return {
    barkMat,
    birchBarkMat,
    leafMat,
    leafCardMat,
    pineMat,
    pineCardMat,
    shrubCardMat,
    grassSwayMat,
    flowerSwayMat,
    rockMat,
    oakTrunkGeo: buildSculptedTrunkAndBranches({
      height: 5.0,
      baseRadius: 0.64,
      topRadius: 0.28,
      leanX: 0.24,
      branchCount: 4,
      branchSpread: 0.8,
    }),
    oakCanopyGeo: buildOakCanopyGeometry(),
    oakSprigGeo: buildOakSprigsGeometry(),
    pineTrunkGeo: buildSculptedTrunkAndBranches({
      height: 6.4,
      baseRadius: 0.56,
      topRadius: 0.16,
      leanX: 0.08,
      branchCount: 3,
      branchSpread: 0.95,
    }),
    pineCanopyGeo: buildPineCanopyGeometry(),
    pineSprigGeo: buildPineSprigsGeometry(),
    sakuraTrunkGeo: buildSculptedTrunkAndBranches({
      height: 4.8,
      baseRadius: 0.54,
      topRadius: 0.24,
      leanX: 0.44,
      branchCount: 4,
      branchSpread: 0.92,
    }),
    sakuraCanopyGeo: buildSakuraCanopyGeometry(),
    sakuraSprigGeo: buildSakuraSprigsGeometry(),
    willowTrunkGeo: buildSculptedTrunkAndBranches({
      height: 5.2,
      baseRadius: 0.7,
      topRadius: 0.3,
      leanX: 0.3,
      branchCount: 4,
      branchSpread: 0.85,
    }),
    willowCanopyGeo: buildWillowCanopyGeometry(),
    willowSprigGeo: buildWillowSprigsGeometry(),
    birchTrunkGeo: buildSculptedTrunkAndBranches({
      height: 6.2,
      baseRadius: 0.34,
      topRadius: 0.14,
      leanX: 0.22,
      branchCount: 3,
      branchSpread: 0.58,
    }),
    birchCanopyGeo: buildBirchCanopyGeometry(),
    birchSprigGeo: buildBirchSprigsGeometry(),
    fallenLogGeo: buildFallenLogGeometry(),
    shrubGeo: buildWildShrubGeometry(),
    mesaOutcropGeo: buildMesaOutcropGeometry(),
    deadSnagGeo: buildDeadSnagGeometry(),
    tallReedGeo: buildTallReedGeometry(),
    rockGeoA: buildSculptedRockCluster(1.7, true),
    rockGeoB: buildSculptedRockCluster(5.3, false),
    grassTuftGeo: buildGrassTuftGeometry(),
    flowerGeo: buildFlowerBlossomGeometry(),
  };
}

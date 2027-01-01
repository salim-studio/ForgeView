import * as THREE from 'three';
import {
  createBarkPbr,
  createClothPbr,
  createCobblePbr,
  createGrassPbr,
  createLeafFoliagePbr,
  createLeatherPbr,
  createPlasterPbr,
  createRockPbr,
  createRoofTilePbr,
  createSmokePuffTex,
  createWoodPbr,
} from './legendPbrTextures';

/**
 * Deterministic analytical terrain heightfield for the 50x-expanded Hyrule realm.
 * Guarantees every tree, cottage, ruin, shrine, pot, enemy, and Link sit flush on the ground.
 */
export function getHyruleHeight(x: number, z: number, halfSpan: number): number {
  const normR = Math.hypot(x, z) / halfSpan;
  const riverZ = Math.sin(x * 0.0085) * 42;
  const distRiver = Math.abs(z - riverZ);
  if (distRiver < 16) {
    const t = distRiver / 16;
    return -1.8 + t * t * 1.8;
  }

  let h =
    Math.sin(x * 0.011) * Math.cos(z * 0.011) * 5.2 +
    Math.sin(x * 0.028 + 1.4) * Math.sin(z * 0.024 - 0.7) * 2.1 +
    Math.cos((x + z) * 0.006) * 3.4;

  const spawnDist = Math.hypot(x, z - 28);
  if (spawnDist < 42) {
    const f = Math.max(0, (spawnDist - 16) / 26);
    h *= f * f;
  }

  if (z < -halfSpan * 0.35) {
    const northT = Math.min(1, (-z - halfSpan * 0.35) / (halfSpan * 0.25));
    h += northT * northT * 10.5;
  }

  if (normR > 0.78) {
    const rimT = (normR - 0.78) / 0.22;
    h += rimT * rimT * 42;
  }

  return Math.max(-0.2, h);
}

export interface ZeldaRegionInfo {
  id: 'meadow' | 'river' | 'forest' | 'ridge' | 'citadel';
  nameEn: string;
  nameAr: string;
  accent: string;
}

export function getHyruleRegion(x: number, z: number, halfSpan: number): ZeldaRegionInfo {
  const riverZ = Math.sin(x * 0.0085) * 42;
  if (z < -halfSpan * 0.4) {
    return { id: 'citadel', nameEn: 'Sacred Triforce Citadel', nameAr: 'قلعة القوة الثلاثية المقدسة', accent: '#facc15' };
  }
  if (Math.abs(z - riverZ) < 55) {
    return { id: 'river', nameEn: "Zora's Azure River", nameAr: 'نهر زورا الفيروزي', accent: '#38bdf8' };
  }
  if (x < -halfSpan * 0.22) {
    return { id: 'forest', nameEn: 'Korok Emerald Forest', nameAr: 'غابة كوروك الزمردية', accent: '#34d399' };
  }
  if (x > halfSpan * 0.22) {
    return { id: 'ridge', nameEn: 'Eldin Volcanic Ridge', nameAr: 'سلسلة إلدين البركانية', accent: '#fb923c' };
  }
  return { id: 'meadow', nameEn: 'Central Hyrule Meadow', nameAr: 'مروج هايرول الوسطى', accent: '#a3e635' };
}

export interface LinkHero3D {
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  shield: THREE.Group;
  swordSlash: THREE.Mesh;
  glider: THREE.Group;
  scarf: THREE.Mesh;
  aura: THREE.Mesh;
}

function makeHylianShieldShape(w: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, h * 0.5);
  s.quadraticCurveTo(w * 0.34, h * 0.48, w * 0.5, h * 0.34);
  s.quadraticCurveTo(w * 0.52, -h * 0.05, 0, -h * 0.52);
  s.quadraticCurveTo(-w * 0.52, -h * 0.05, -w * 0.5, h * 0.34);
  s.quadraticCurveTo(-w * 0.34, h * 0.48, 0, h * 0.5);
  return s;
}

function makeTriangleShape(size: number): THREE.Shape {
  const s = new THREE.Shape();
  const h = size * 0.866;
  s.moveTo(0, h * 0.62);
  s.lineTo(-size * 0.5, -h * 0.38);
  s.lineTo(size * 0.5, -h * 0.38);
  s.closePath();
  return s;
}

/** Authentic sculpted Link 3D hero with woven green tunic, pleated skirt, leather boots, Hylian Shield, Master Sword & Scabbard, pointed Hylian ears, golden bangs, floppy Hero Cap & Paraglider. */
export function buildLinkHero3D(): LinkHero3D {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const greenClothPbr = createClothPbr('#15803d', 2, 2);
  const creamClothPbr = createClothPbr('#efe8d8', 2, 2);
  const leatherPbr = createLeatherPbr('#6b3410', 2, 2);

  const tunicMat = new THREE.MeshStandardMaterial({
    map: greenClothPbr.map,
    bumpMap: greenClothPbr.bumpMap,
    bumpScale: 0.16,
    roughness: 0.72,
    metalness: 0.04,
  });
  const capTrimMat = new THREE.MeshStandardMaterial({
    map: greenClothPbr.map,
    bumpMap: greenClothPbr.bumpMap,
    bumpScale: 0.12,
    color: '#86efac',
    roughness: 0.68,
  });
  const underMat = new THREE.MeshStandardMaterial({
    map: creamClothPbr.map,
    bumpMap: creamClothPbr.bumpMap,
    bumpScale: 0.1,
    roughness: 0.78,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f6c49d', roughness: 0.48, metalness: 0.02 });
  const leatherMat = new THREE.MeshStandardMaterial({
    map: leatherPbr.map,
    bumpMap: leatherPbr.bumpMap,
    bumpScale: 0.22,
    roughness: 0.56,
    metalness: 0.12,
  });
  const darkLeatherMat = new THREE.MeshStandardMaterial({
    map: leatherPbr.map,
    bumpMap: leatherPbr.bumpMap,
    bumpScale: 0.2,
    color: '#9a7b66',
    roughness: 0.62,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    metalness: 0.9,
    roughness: 0.2,
    emissive: '#b45309',
    emissiveIntensity: 0.16,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.48, metalness: 0.08 });
  const blueSteel = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    metalness: 0.95,
    roughness: 0.12,
    emissive: '#38bdf8',
    emissiveIntensity: 0.4,
  });

  // Legs + cuffed leather riding boots with rounded toes & brass buckles
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.2, 0.78, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.36, 6, 12), underMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;

    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.15, 0.34, 12), leatherMat);
    bootShaft.position.y = -0.46;
    bootShaft.castShadow = true;

    const bootCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.17, 0.11, 12), darkLeatherMat);
    bootCuff.position.y = -0.29;
    bootCuff.castShadow = true;

    const bootFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.24, 6, 10), leatherMat);
    bootFoot.rotation.x = Math.PI / 2;
    bootFoot.scale.set(1, 1, 0.82);
    bootFoot.position.set(0, -0.63, 0.11);
    bootFoot.castShadow = true;

    const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.48), new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.88 }));
    bootSole.position.set(0, -0.71, 0.09);

    const strapBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.04), goldMat);
    strapBuckle.position.set(side * 0.14, -0.45, 0.08);

    leg.add(thigh, bootShaft, bootCuff, bootFoot, bootSole, strapBuckle);
    return leg;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  body.add(leftLeg, rightLeg);

  // Pleated wavy Hero Tunic Skirt
  const skirtGeo = new THREE.CylinderGeometry(0.41, 0.58, 0.48, 20, 3);
  const sp = skirtGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i);
    const y = sp.getY(i);
    const z = sp.getZ(i);
    const ang = Math.atan2(z, x);
    const lowFrac = Math.max(0, 0.24 - y) / 0.48;
    const pleat = 1 + lowFrac * 0.1 * Math.cos(ang * 10);
    sp.setXYZ(i, x * pleat, y, z * pleat);
  }
  skirtGeo.computeVertexNormals();
  const skirt = new THREE.Mesh(skirtGeo, tunicMat);
  skirt.position.y = 0.84;
  skirt.castShadow = true;

  // Sculpted torso + cream collar V-neck
  const torsoGeo = new THREE.CylinderGeometry(0.42, 0.36, 0.78, 14, 2);
  torsoGeo.scale(1.02, 1, 0.66);
  const torso = new THREE.Mesh(torsoGeo, tunicMat);
  torso.position.y = 1.29;
  torso.castShadow = true;

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 8, 16), underMat);
  collar.rotation.x = Math.PI * 0.42;
  collar.position.set(0, 1.66, 0.02);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 10), skinMat);
  neck.position.y = 1.72;

  // Leather belt + brass Hylian buckle + diagonal chest baldric + hip Sheikah Slate & pouch
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.43, 0.13, 14), leatherMat);
  belt.scale.set(1.04, 1, 0.69);
  belt.position.y = 0.96;

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.08), goldMat);
  buckle.position.set(0, 0.96, 0.28);

  const baldric = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.94, 0.52), leatherMat);
  baldric.position.set(0, 1.32, 0);
  baldric.rotation.z = 0.56;

  const hipSlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.28, 0.22),
    new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.32 })
  );
  hipSlate.position.set(-0.42, 0.92, 0.05);
  const slateEye = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.055, 0),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' })
  );
  slateEye.position.set(-0.475, 0.92, 0.05);
  slateEye.userData.skipOutline = true;

  // Angled Master Sword Scabbard strapped across Link's back (indigo leather + golden chape & throat)
  const scabbardGroup = new THREE.Group();
  scabbardGroup.position.set(-0.04, 1.36, -0.32);
  scabbardGroup.rotation.z = -0.64;
  scabbardGroup.rotation.x = 0.14;
  const scabbardMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.48, metalness: 0.28 });
  const scabbardBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.45, 0.09), scabbardMat);
  scabbardBody.castShadow = true;
  const scabbardThroat = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.16, 0.11), goldMat);
  scabbardThroat.position.y = 0.66;
  const scabbardChape = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 4), goldMat);
  scabbardChape.rotation.z = Math.PI;
  scabbardChape.rotation.y = Math.PI / 4;
  scabbardChape.position.y = -0.8;
  scabbardGroup.add(scabbardBody, scabbardThroat, scabbardChape);

  body.add(skirt, torso, collar, neck, belt, buckle, baldric, hipSlate, slateEye, scabbardGroup);

  // Fluttering wind scarf
  const scarf = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 1.15, 2, 4),
    new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.65, side: THREE.DoubleSide })
  );
  scarf.position.set(0, 1.3, -0.35);
  scarf.rotation.x = 0.35;
  scarf.userData.skipOutline = true;
  body.add(scarf);

  // Left arm + leather bracer + iconic Beveled Hylian Heater Shield
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.5, 1.55, 0);
  const lSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.28, 6, 10), tunicMat);
  lSleeve.position.y = -0.17;
  lSleeve.castShadow = true;
  const lBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.24, 10), leatherMat);
  lBracer.position.y = -0.39;
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), skinMat);
  lHand.position.y = -0.54;
  leftArm.add(lSleeve, lBracer, lHand);

  const shield = new THREE.Group();
  shield.position.set(-0.22, -0.28, 0.24);
  const rimGeo = new THREE.ExtrudeGeometry(makeHylianShieldShape(0.84, 1.08), {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 2,
  });
  rimGeo.center();
  rimGeo.rotateY(-Math.PI / 2);
  const sTrim = new THREE.Mesh(
    rimGeo,
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.92, roughness: 0.16 })
  );
  sTrim.castShadow = true;

  const faceGeo = new THREE.ExtrudeGeometry(makeHylianShieldShape(0.7, 0.92), {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
  });
  faceGeo.center();
  faceGeo.rotateY(-Math.PI / 2);
  const sFace = new THREE.Mesh(
    faceGeo,
    new THREE.MeshStandardMaterial({ color: '#1d4ed8', metalness: 0.62, roughness: 0.26 })
  );
  sFace.position.x = -0.025;

  // Golden Triforce (3 equilateral triangles) + Crimson Loftwing bar on shield face
  const triMiniGeo = new THREE.ExtrudeGeometry(makeTriangleShape(0.13), { depth: 0.03, bevelEnabled: false });
  triMiniGeo.center();
  triMiniGeo.rotateY(-Math.PI / 2);
  const st1 = new THREE.Mesh(triMiniGeo, goldMat);
  st1.position.set(-0.085, 0.28, 0);
  const st2 = new THREE.Mesh(triMiniGeo, goldMat);
  st2.position.set(-0.085, 0.17, -0.068);
  const st3 = new THREE.Mesh(triMiniGeo, goldMat);
  st3.position.set(-0.085, 0.17, 0.068);

  const crimsonWing = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.16, 0.44),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.38, metalness: 0.3 })
  );
  crimsonWing.position.set(-0.085, -0.02, 0);
  shield.add(sTrim, sFace, st1, st2, st3, crimsonWing);
  leftArm.add(shield);

  // Right arm + leather bracer + Master Sword (winged indigo guard + Triforce gem + faceted diamond blade)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.5, 1.55, 0);
  const rSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.28, 6, 10), tunicMat);
  rSleeve.position.y = -0.17;
  rSleeve.castShadow = true;
  const rBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.24, 10), leatherMat);
  rBracer.position.y = -0.39;
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), skinMat);
  rHand.position.y = -0.54;

  const hiltMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.45 });
  const guardMat = new THREE.MeshStandardMaterial({ color: '#4338ca', metalness: 0.85, roughness: 0.18 });
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.44, 10), hiltMat);
  hilt.position.set(0, -0.52, 0.08);
  hilt.rotation.x = Math.PI * 0.48;
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), goldMat);
  pommel.position.set(0, -0.52, -0.14);

  const guardCenter = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.14), guardMat);
  guardCenter.position.set(0, -0.52, 0.3);
  const lWing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.085, 0.11), guardMat);
  lWing.position.set(-0.22, -0.52, 0.37);
  lWing.rotation.y = 0.42;
  const rWing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.085, 0.11), guardMat);
  rWing.position.set(0.22, -0.52, 0.37);
  rWing.rotation.y = -0.42;
  const guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), goldMat);
  guardGem.position.set(0, -0.45, 0.3);

  // Faceted double-edged Master Sword blade tapering to sharp point
  const bladeGeo = new THREE.CylinderGeometry(0.015, 0.1, 1.98, 4);
  bladeGeo.scale(1.4, 1, 0.38);
  const blade = new THREE.Mesh(bladeGeo, blueSteel);
  blade.position.set(0, -0.52, 1.29);
  blade.rotation.x = Math.PI * 0.48;
  blade.castShadow = true;
  rightArm.add(rSleeve, rBracer, rHand, hilt, pommel, guardCenter, lWing, rWing, guardGem, blade);
  body.add(leftArm, rightArm);

  // Glowing wide crescent sword slash arc + bright inner edge streak
  const swordSlash = new THREE.Mesh(
    new THREE.RingGeometry(1.72, 3.15, 24, 1, -Math.PI * 0.58, Math.PI * 1.16),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
  );
  swordSlash.rotation.x = -Math.PI / 2;
  swordSlash.position.y = 1.25;
  swordSlash.visible = false;
  swordSlash.userData.skipOutline = true;
  const innerSlash = new THREE.Mesh(
    new THREE.RingGeometry(2.35, 2.95, 24, 1, -Math.PI * 0.45, Math.PI * 0.9),
    new THREE.MeshBasicMaterial({ color: '#e0f2fe', side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
  );
  innerSlash.position.z = 0.03;
  innerSlash.userData.skipOutline = true;
  swordSlash.add(innerSlash);
  root.add(swordSlash);

  // Head + pointy Hylian elf ears + expressive blue anime eyes + layered golden bangs/sideburns + floppy Hero Cap
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.04, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 16), skinMat);
  head.scale.set(0.95, 1.06, 0.98);
  head.castShadow = true;

  // Long pointed Hylian ears angled slightly outward & back
  const earGeo = new THREE.ConeGeometry(0.075, 0.38, 7);
  earGeo.scale(0.6, 1, 1);
  const lEar = new THREE.Mesh(earGeo, skinMat);
  lEar.position.set(-0.34, 0.01, -0.05);
  lEar.rotation.z = Math.PI * 0.44;
  lEar.rotation.y = -0.35;
  const rEar = new THREE.Mesh(earGeo, skinMat);
  rEar.position.set(0.34, 0.01, -0.05);
  rEar.rotation.z = -Math.PI * 0.44;
  rEar.rotation.y = 0.35;

  // Subtle nose tip + expressive Hylian eyes (white sclera + azure iris + dark pupil + glint + golden eyebrows)
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.07, 6), skinMat);
  nose.rotation.x = Math.PI * 0.48;
  nose.position.set(0, -0.03, 0.345);

  const scleraMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const irisMat = new THREE.MeshBasicMaterial({ color: '#0284c7' });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
  for (const side of [-1, 1]) {
    const ex = side * 0.115;
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), scleraMat);
    sclera.scale.set(1.15, 0.95, 0.45);
    sclera.position.set(ex, 0.025, 0.295);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), irisMat);
    iris.scale.set(1, 1.1, 0.4);
    iris.position.set(ex, 0.025, 0.312);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), pupilMat);
    pupil.scale.set(1, 1, 0.4);
    pupil.position.set(ex, 0.025, 0.324);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), scleraMat);
    glint.position.set(ex - 0.014, 0.046, 0.332);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.03), hairMat);
    brow.position.set(ex, 0.105, 0.315);
    brow.rotation.z = side * -0.14;
    headGroup.add(sclera, iris, pupil, glint, brow);
  }

  // Multi-lock golden Hero hair: crown + swept parted bangs + sideburns framing cheeks
  const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.365, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hairCrown.scale.set(0.96, 1.05, 1.0);
  hairCrown.position.y = 0.05;

  const lSideburn = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.32, 6), hairMat);
  lSideburn.rotation.z = Math.PI - 0.18;
  lSideburn.position.set(-0.26, -0.02, 0.19);
  const rSideburn = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.32, 6), hairMat);
  rSideburn.rotation.z = -(Math.PI - 0.18);
  rSideburn.position.set(0.26, -0.02, 0.19);

  const lBang = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.3, 6), hairMat);
  lBang.rotation.z = Math.PI + 0.36;
  lBang.rotation.x = 0.35;
  lBang.position.set(-0.11, 0.16, 0.29);
  const rBang = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.32, 6), hairMat);
  rBang.rotation.z = -(Math.PI + 0.32);
  rBang.rotation.x = 0.35;
  rBang.position.set(0.1, 0.17, 0.29);
  const mBang = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 6), hairMat);
  mBang.rotation.x = Math.PI * 0.78;
  mBang.rotation.z = -0.18;
  mBang.position.set(-0.01, 0.17, 0.32);

  // Curved multi-segment Hero's Green Cap draping backward over shoulders
  const capRim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.065, 8, 20), capTrimMat);
  capRim.rotation.x = Math.PI * 0.44;
  capRim.position.set(0, 0.16, -0.02);

  const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.46, 14), tunicMat);
  capBase.position.set(0, 0.32, -0.14);
  capBase.rotation.x = -0.58;
  capBase.castShadow = true;

  const capTip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 12), tunicMat);
  capTip.position.set(0, 0.22, -0.56);
  capTip.rotation.x = -1.32;
  capTip.castShadow = true;

  headGroup.add(head, lEar, rEar, nose, hairCrown, lSideburn, rSideburn, lBang, rBang, mBang, capRim, capBase, capTip);
  body.add(headGroup);

  // Crisp Ground Contact Shadow Disc
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.88, 18),
    new THREE.MeshBasicMaterial({ color: '#020617', transparent: true, opacity: 0.34, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.04;
  contactShadow.userData.skipOutline = true;
  contactShadow.userData.preserveShader = true;
  root.add(contactShadow);

  // Sculpted Gull-Wing Cloth Paraglider (appears when soaring in air!)
  const glider = new THREE.Group();
  glider.position.set(0, 2.95, 0);
  const sailMat = new THREE.MeshStandardMaterial({
    map: creamClothPbr.map,
    bumpMap: creamClothPbr.bumpMap,
    bumpScale: 0.12,
    color: '#fef3c7',
    roughness: 0.58,
    side: THREE.DoubleSide,
    emissive: '#d97706',
    emissiveIntensity: 0.12,
  });
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.08, 1.55), sailMat);
    wing.position.set(side * 1.1, 0.04, 0);
    wing.rotation.z = side * -0.14;
    wing.castShadow = true;
    wing.userData.skipOutline = true;
    glider.add(wing);
  }
  const frameBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4.5, 8), leatherMat);
  frameBar.rotation.z = Math.PI / 2;
  frameBar.position.y = -0.06;
  const spineBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.75, 8), leatherMat);
  spineBar.rotation.x = Math.PI / 2;
  spineBar.position.y = -0.04;
  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), goldMat);
  emblem.position.set(0, 0.16, 0);
  glider.add(frameBar, spineBar, emblem);
  glider.visible = false;
  root.add(glider);

  // Shield / Ward aura
  const aura = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 18, 14),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.3, wireframe: true })
  );
  aura.position.y = 1.25;
  aura.visible = false;
  aura.userData.skipOutline = true;
  root.add(aura);

  return { root, body, leftArm, rightArm, leftLeg, rightLeg, shield, swordSlash, glider, scarf, aura };
}

/** Towering Engraved Ancient Sheikah Fast-Travel Tower with buttress ribs & skyward light beacon */
export function buildSheikahTower3D(): { root: THREE.Group; orb: THREE.Mesh; ring: THREE.Mesh; beam: THREE.Mesh } {
  const root = new THREE.Group();
  const stonePbr = createRockPbr(2, 4);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stonePbr.map,
    bumpMap: stonePbr.bumpMap,
    bumpScale: 0.35,
    color: '#475569',
    roughness: 0.62,
    metalness: 0.38,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#f97316',
    emissive: '#ea580c',
    emissiveIntensity: 0.65,
    roughness: 0.28,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 1.4, 8), stoneMat);
  plinth.position.y = 0.7;
  plinth.receiveShadow = true;

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 2.15, 16, 8), stoneMat);
  shaft.position.y = 8;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  // 4 carved stone buttress ribs + glowing rune collars
  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.45, 15.2, 0.55), stoneMat);
    rib.position.set(Math.cos(a) * 1.75, 8, Math.sin(a) * 1.75);
    rib.rotation.y = -a;
    root.add(rib);
  }
  for (const ry of [5.5, 11.0]) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(2.05 - ry * 0.04, 0.1, 6, 16), trimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = ry;
    root.add(collar);
  }

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 1.6, 1.8, 8), stoneMat);
  crown.position.y = 16.5;

  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), new THREE.MeshBasicMaterial({ color: '#f97316' }));
  orb.position.y = 19.2;

  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.16, 8, 28), new THREE.MeshBasicMaterial({ color: '#f97316' }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 16.5;
  ring.userData.skipOutline = true;

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 2.1, 48, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#f97316',
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  beam.position.y = 40;
  beam.userData.skipOutline = true;
  beam.userData.preserveShader = true;

  root.add(plinth, shaft, crown, orb, ring, beam);
  return { root, orb, ring, beam };
}

/** Realistic Hyrule Village Cottage with cobbled plinth, stucco plaster, shingled roof, mullioned windows & flower boxes */
export function buildCottage3D(roofColor = '#b91c1c'): THREE.Group {
  const g = new THREE.Group();
  const plasterPbr = createPlasterPbr(2, 2);
  const cobblePbr = createCobblePbr(3, 1);
  const roofPbr = createRoofTilePbr(roofColor, 3, 3);
  const woodPbr = createWoodPbr(2, 2);
  const rockPbr = createRockPbr(1, 2);

  const wallMat = new THREE.MeshStandardMaterial({
    map: plasterPbr.map,
    bumpMap: plasterPbr.bumpMap,
    bumpScale: 0.18,
    roughness: 0.85,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: cobblePbr.map,
    bumpMap: cobblePbr.bumpMap,
    bumpScale: 0.3,
    roughness: 0.9,
  });
  const chimneyStoneMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    bumpMap: rockPbr.bumpMap,
    bumpScale: 0.32,
    color: '#94a3b8',
    roughness: 0.88,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: roofPbr.map,
    bumpMap: roofPbr.bumpMap,
    bumpScale: 0.34,
    roughness: 0.68,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodPbr.map,
    bumpMap: woodPbr.bumpMap,
    bumpScale: 0.22,
    roughness: 0.78,
  });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.58, 6.4), stoneMat);
  plinth.position.y = 0.29;
  plinth.receiveShadow = true;

  // Front doorstep stone slab
  const step = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.26, 1.05), chimneyStoneMat);
  step.position.set(0, 0.13, 3.45);
  step.receiveShadow = true;

  const body = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.4, 5.8), wallMat);
  body.position.y = 2.55;
  body.castShadow = true;
  body.receiveShadow = true;

  // Timber corner & mid-wall half-timber framing beams
  for (const [bx, bz] of [
    [-3.52, -2.82],
    [3.52, -2.82],
    [-3.52, 2.82],
    [3.52, 2.82],
    [-1.2, 2.86],
    [1.2, 2.86],
  ]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.45, 0.28), woodMat);
    beam.position.set(bx, 2.55, bz);
    g.add(beam);
  }

  const eave = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.3, 6.8), woodMat);
  eave.position.y = 4.75;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.05, 3.75, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 6.52;
  roof.castShadow = true;

  // Framed arched timber doorway + brass doorknob
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.65, 0.26), woodMat);
  doorFrame.position.set(0, 1.62, 2.91);
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 2.42, 0.24),
    new THREE.MeshStandardMaterial({ map: woodPbr.map, bumpMap: woodPbr.bumpMap, color: '#9a5b25', roughness: 0.72 })
  );
  door.position.set(0, 1.54, 2.96);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.9, roughness: 0.2 })
  );
  knob.position.set(0.45, 1.42, 3.12);

  // Mullioned grid windows with timber shutters & flower boxes holding blossoms
  const blossomCols = ['#fb7185', '#facc15', '#38bdf8'];
  for (const wx of [-2.1, 2.1]) {
    const winPane = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.16, 0.14), winGlowMat);
    winPane.position.set(wx, 2.8, 2.93);
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.18, 0.18), woodMat);
    barV.position.set(wx, 2.8, 2.95);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.09, 0.18), woodMat);
    barH.position.set(wx, 2.8, 2.95);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.36, 0.1), woodMat);
    frame.position.set(wx, 2.8, 2.9);

    const box = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.34, 0.44), woodMat);
    box.position.set(wx, 2.02, 3.12);
    const soil = new THREE.Mesh(
      new THREE.BoxGeometry(1.28, 0.12, 0.32),
      new THREE.MeshStandardMaterial({ color: '#3f2718', roughness: 0.95 })
    );
    soil.position.set(wx, 2.18, 3.12);

    g.add(winPane, barV, barH, frame, box, soil);
    for (let f = -1; f <= 1; f++) {
      const fl = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.14, 0),
        new THREE.MeshStandardMaterial({ color: blossomCols[(f + 3) % blossomCols.length], roughness: 0.6 })
      );
      fl.position.set(wx + f * 0.36, 2.3, 3.14);
      g.add(fl);
    }
  }

  // Wrought-iron porch lantern
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.72), woodMat);
  hook.position.set(1.15, 3.45, 3.25);
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), winGlowMat);
  lantern.position.set(1.15, 3.12, 3.52);
  lantern.userData.skipOutline = true;

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.9, 1.0), chimneyStoneMat);
  chimney.position.set(2.2, 6.45, -1.2);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.28, 1.3), chimneyStoneMat);
  chimneyCap.position.set(2.2, 7.9, -1.2);

  g.add(plinth, step, body, eave, roof, doorFrame, door, knob, hook, lantern, chimney, chimneyCap);
  return g;
}

/** Floating Tears-of-the-Kingdom Sky Island with rugged rock cliff base, sculpted golden sky tree, ancient stone arch & waterfall */
export function buildSkyIsland3D(accentColor = '#38bdf8'): THREE.Group {
  const g = new THREE.Group();
  const grassPbr = createGrassPbr(3, 3);
  const rockPbr = createRockPbr(2, 2);
  const barkPbr = createBarkPbr(2, 2);
  const leafPbr = createLeafFoliagePbr(2, 2);

  const topMat = new THREE.MeshStandardMaterial({
    map: grassPbr.map,
    bumpMap: grassPbr.bumpMap,
    bumpScale: 0.24,
    roughness: 0.86,
  });
  const rockMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    bumpMap: rockPbr.bumpMap,
    bumpScale: 0.45,
    color: '#78716c',
    roughness: 0.9,
  });
  const barkMat = new THREE.MeshStandardMaterial({
    map: barkPbr.map,
    bumpMap: barkPbr.bumpMap,
    bumpScale: 0.35,
    roughness: 0.9,
  });
  const goldLeafMat = new THREE.MeshStandardMaterial({
    map: leafPbr.map,
    bumpMap: leafPbr.bumpMap,
    bumpScale: 0.3,
    color: '#eab308',
    roughness: 0.75,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    bumpMap: rockPbr.bumpMap,
    bumpScale: 0.28,
    color: '#cbd5e1',
    roughness: 0.6,
  });

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(14, 11, 2.6, 16), topMat);
  const under = new THREE.Mesh(new THREE.ConeGeometry(11, 14, 11), rockMat);
  under.rotation.x = Math.PI;
  under.position.y = -8;

  // Sculpted Golden Sky-Oak tree with multi-lobe canopy
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 5.2, 10), barkMat);
  trunk.position.set(-4.2, 3.4, 2.2);
  for (const [ox, oy, oz, rad] of [
    [-4.2, 7.3, 2.2, 2.8],
    [-5.8, 6.6, 2.8, 2.0],
    [-2.7, 6.7, 1.8, 2.1],
    [-4.1, 8.5, 2.0, 1.8],
  ]) {
    const lobe = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 1), goldLeafMat);
    lobe.position.set(ox, oy, oz);
    lobe.scale.set(1.15, 0.84, 1.15);
    g.add(lobe);
  }

  // Carved ancient stone Torii archway
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 6.2, 1.3), stoneMat);
  p1.position.set(3.2, 4.2, -2.5);
  const p2 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 6.2, 1.3), stoneMat);
  p2.position.set(7.2, 4.2, -2.5);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.05, 1.65), stoneMat);
  lintel.position.set(5.2, 7.4, -2.5);

  const waterfall = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 26),
    new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  waterfall.position.set(0, -11.5, 11.4);
  waterfall.userData.skipOutline = true;
  waterfall.userData.preserveShader = true;

  const rune = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.28, 8, 24), new THREE.MeshBasicMaterial({ color: accentColor }));
  rune.rotation.x = Math.PI / 2;
  rune.position.y = 2.6;
  rune.userData.skipOutline = true;

  g.add(disc, under, trunk, p1, p2, lintel, waterfall, rune);
  return g;
}

/** Glazed Terracotta Hylian Pottery Vase with cobalt stripe, inner shadow mouth & handles */
export function buildPot3D(): THREE.Group {
  const g = new THREE.Group();
  const clayMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.34, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.36, metalness: 0.22 });
  const innerMat = new THREE.MeshBasicMaterial({ color: '#1c1008' });

  const pot = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.45, 0.05),
        new THREE.Vector2(0.66, 0.48),
        new THREE.Vector2(0.56, 0.88),
        new THREE.Vector2(0.37, 1.06),
        new THREE.Vector2(0.5, 1.24),
      ],
      16
    ),
    clayMat
  );
  pot.castShadow = true;
  const mouthHole = new THREE.Mesh(new THREE.CircleGeometry(0.42, 14), innerMat);
  mouthHole.rotation.x = -Math.PI / 2;
  mouthHole.position.y = 1.21;
  mouthHole.userData.skipOutline = true;

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.055, 6, 18), trimMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.78;
  const lh = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 12), clayMat);
  lh.position.set(-0.56, 0.76, 0);
  const rh = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 12), clayMat);
  rh.position.set(0.56, 0.76, 0);
  g.add(pot, mouthHole, band, lh, rh);
  return g;
}

/** Realistic Roadside Timber & Wrought-Iron Hyrule Lantern Post */
export function buildPathLantern3D(glowHex = '#fde047'): THREE.Group {
  const g = new THREE.Group();
  const woodPbr = createWoodPbr(1, 3);
  const rockPbr = createRockPbr(1, 1);
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodPbr.map,
    bumpMap: woodPbr.bumpMap,
    bumpScale: 0.24,
    roughness: 0.82,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    bumpMap: rockPbr.bumpMap,
    bumpScale: 0.3,
    roughness: 0.88,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.75 });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.45, 7), plinthMat);
  plinth.position.y = 0.22;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.21, 3.8, 8), woodMat);
  post.position.y = 1.95;
  post.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.14), woodMat);
  arm.position.set(0.4, 3.68, 0);
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.1), woodMat);
  brace.position.set(0.24, 3.4, 0);
  brace.rotation.z = 0.72;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.28, 6), metalMat);
  cap.position.set(0.82, 3.45, 0);
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.1, 6), metalMat);
  basePlate.position.set(0.82, 2.86, 0);

  for (const [cx, cz] of [
    [-0.18, -0.18],
    [0.18, -0.18],
    [-0.18, 0.18],
    [0.18, 0.18],
  ]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.55, 4), metalMat);
    bar.position.set(0.82 + cx, 3.14, cz);
    g.add(bar);
  }

  const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: glowHex }));
  bulb.position.set(0.82, 3.14, 0);
  bulb.userData.skipOutline = true;
  g.add(plinth, post, arm, brace, cap, basePlate, bulb);
  return g;
}

/** Carved Pointed Trail Signpost anchored in Stone Cairn */
export function buildWaystoneSign3D(): THREE.Group {
  const g = new THREE.Group();
  const woodPbr = createWoodPbr(2, 2);
  const rockPbr = createRockPbr(1, 1);
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodPbr.map,
    bumpMap: woodPbr.bumpMap,
    bumpScale: 0.25,
    color: '#7c4a21',
    roughness: 0.82,
  });
  const boardMat = new THREE.MeshStandardMaterial({
    map: woodPbr.map,
    bumpMap: woodPbr.bumpMap,
    bumpScale: 0.22,
    color: '#b4692e',
    roughness: 0.74,
  });
  const rockMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    bumpMap: rockPbr.bumpMap,
    bumpScale: 0.35,
    roughness: 0.9,
  });

  const cairn = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), rockMat);
  cairn.scale.set(1.2, 0.6, 1.2);
  cairn.position.y = 0.22;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 2.25, 7), woodMat);
  post.position.y = 1.12;
  post.castShadow = true;

  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(-0.78, 0.32);
  arrowShape.lineTo(0.45, 0.32);
  arrowShape.lineTo(0.84, 0);
  arrowShape.lineTo(0.45, -0.32);
  arrowShape.lineTo(-0.78, -0.32);
  arrowShape.closePath();
  const boardGeo = new THREE.ExtrudeGeometry(arrowShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
  });
  boardGeo.center();
  const board = new THREE.Mesh(boardGeo, boardMat);
  board.position.set(0.06, 1.9, 0.14);
  board.rotation.z = 0.04;
  board.castShadow = true;

  g.add(cairn, post, board);
  return g;
}

/** Ancient Spider-Leg Laser Guardian */
export function buildGuardian3D(): { root: THREE.Group; eye: THREE.Mesh; head: THREE.Group } {
  const root = new THREE.Group();
  const rockPbr = createRockPbr(2, 2);
  const bodyMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    bumpMap: rockPbr.bumpMap,
    bumpScale: 0.32,
    color: '#3f3b38',
    roughness: 0.56,
    metalness: 0.44,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#f43f5e',
    emissive: '#e11d48',
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });

  const dome = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.1, 2.2, 12), bodyMat);
  dome.position.y = 1.9;
  dome.castShadow = true;
  const head = new THREE.Group();
  head.position.y = 3.1;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), bodyMat);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), new THREE.MeshBasicMaterial({ color: '#fb7185' }));
  eye.position.set(0, 0.45, 1.22);
  head.add(cap, eye);

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 3.2, 8), bodyMat);
    leg.position.set(Math.cos(ang) * 2.1, 1.25, Math.sin(ang) * 2.1);
    leg.rotation.z = -Math.cos(ang) * 0.55;
    leg.rotation.x = Math.sin(ang) * 0.55;
    leg.castShadow = true;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 6, 12), glowMat);
    band.position.set(Math.cos(ang) * 2.0, 1.25, Math.sin(ang) * 2.0);
    root.add(leg, band);
  }
  root.add(dome, head);
  return { root, eye, head };
}

/** Towering Sacred Triforce Altar at the Northern Citadel Summit with Textured Marble Columns, Beveled Triforce & God-Rays */
export function buildTriforceAltar3D(): { root: THREE.Group; triforce: THREE.Group; rayGroup: THREE.Group } {
  const root = new THREE.Group();
  const rockPbr = createRockPbr(2, 2);
  const marbleMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    bumpMap: rockPbr.bumpMap,
    bumpScale: 0.16,
    color: '#f1f5f9',
    roughness: 0.38,
    metalness: 0.18,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    metalness: 0.96,
    roughness: 0.12,
    emissive: '#f59e0b',
    emissiveIntensity: 0.85,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(12, 14, 2.2, 14), marbleMat);
  base.position.y = 1.1;
  base.receiveShadow = true;
  root.add(base);

  const floorSeal = new THREE.Mesh(
    new THREE.RingGeometry(6.8, 8.6, 32),
    new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
  );
  floorSeal.rotation.x = -Math.PI / 2;
  floorSeal.position.y = 2.26;
  floorSeal.userData.skipOutline = true;
  root.add(floorSeal);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.18, 14, 12), marbleMat);
    col.position.set(Math.cos(a) * 10.5, 8.2, Math.sin(a) * 10.5);
    col.castShadow = true;
    const crownCap = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 2.6), goldMat);
    crownCap.position.set(Math.cos(a) * 10.5, 15.2, Math.sin(a) * 10.5);
    root.add(col, crownCap);
  }

  const triforce = new THREE.Group();
  triforce.position.y = 7.6;
  const triGeo = new THREE.ExtrudeGeometry(makeTriangleShape(3.2), {
    depth: 0.65,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
  triGeo.center();
  const t1 = new THREE.Mesh(triGeo, goldMat);
  t1.position.set(0, 1.55, 0);
  const t2 = new THREE.Mesh(triGeo, goldMat);
  t2.position.set(-1.68, -1.3, 0);
  const t3 = new THREE.Mesh(triGeo, goldMat);
  t3.position.set(1.68, -1.3, 0);
  triforce.add(t1, t2, t3);

  const rayGroup = new THREE.Group();
  const rayMat = new THREE.MeshBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  for (let i = 0; i < 3; i++) {
    const ray = new THREE.Mesh(new THREE.CylinderGeometry(1.6 + i * 1.4, 5.5 + i * 2.5, 90, 14, 1, true), rayMat);
    ray.position.y = 44;
    ray.userData.skipOutline = true;
    ray.userData.preserveShader = true;
    rayGroup.add(ray);
  }
  root.add(triforce, rayGroup);
  return { root, triforce, rayGroup };
}

/** Weathered Cracked Fluted Hyrule Ruin Pillar with mossy cap, fallen capital stone & glowing rune seam */
export function buildMossyRuinPillar3D(): THREE.Group {
  const g = new THREE.Group();
  const rockPbr = createRockPbr(2, 3);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    bumpMap: rockPbr.bumpMap,
    bumpScale: 0.4,
    color: '#94a3b8',
    roughness: 0.88,
    metalness: 0.1,
  });
  const mossMat = new THREE.MeshStandardMaterial({ color: '#3f6212', roughness: 0.92 });
  const runeMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.58, 2.1), stoneMat);
  plinth.position.y = 0.29;
  plinth.receiveShadow = true;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, 4.4, 10), stoneMat);
  col.position.y = 2.68;
  col.castShadow = true;
  col.receiveShadow = true;

  // Chipped broken upper drum tilted slightly
  const topDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 1.05, 9), stoneMat);
  topDrum.position.set(0.08, 5.2, -0.04);
  topDrum.rotation.z = 0.14;
  topDrum.castShadow = true;

  // Glowing ancient seam ring carved around mid-column
  const runeSeam = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 6, 18), runeMat);
  runeSeam.rotation.x = Math.PI / 2;
  runeSeam.position.y = 2.9;
  runeSeam.userData.skipOutline = true;

  // Clinging forest moss patches
  const mossTop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), mossMat);
  mossTop.scale.set(1.25, 0.42, 1.15);
  mossTop.position.set(0.1, 5.65, 0.05);
  const mossBase = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), mossMat);
  mossBase.scale.set(1.35, 0.36, 1.1);
  mossBase.position.set(-0.78, 0.52, 0.68);

  // Fallen broken block beside the plinth
  const fallen = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.95), stoneMat);
  fallen.position.set(1.45, 0.34, 0.78);
  fallen.rotation.y = 0.48;
  fallen.castShadow = true;

  g.add(plinth, col, topDrum, runeSeam, mossTop, mossBase, fallen);
  return g;
}

/** Rustic Hyrule Village Oak Barrel & Slatted Wooden Supply Crate Cluster */
export function buildBarrelCrateCluster3D(): THREE.Group {
  const g = new THREE.Group();
  const woodPbr = createWoodPbr(2, 2);
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodPbr.map,
    bumpMap: woodPbr.bumpMap,
    bumpScale: 0.28,
    roughness: 0.78,
  });
  const crateMat = new THREE.MeshStandardMaterial({
    map: woodPbr.map,
    bumpMap: woodPbr.bumpMap,
    bumpScale: 0.24,
    color: '#c28b4e',
    roughness: 0.74,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.86, roughness: 0.32 });

  // Tall oak barrel with two forged iron hoops
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.44, 1.24, 12), woodMat);
  barrel.position.set(-0.55, 0.62, 0.15);
  barrel.castShadow = true;
  for (const hy of [0.25, 0.62, 0.98]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.485, 0.032, 6, 16), ironMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(-0.55, hy, 0.15);
    g.add(hoop);
  }

  // Wooden supply crate with diagonal cross-brace
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.98, 1.05), crateMat);
  crate.position.set(0.55, 0.49, -0.12);
  crate.rotation.y = 0.24;
  crate.castShadow = true;
  const brace = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 1.12), woodMat);
  brace.position.set(0.55, 0.49, -0.12);
  brace.rotation.y = 0.24;
  brace.rotation.z = 0.68;

  // Smaller upright mini barrel on top/side
  const keg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.78, 10), woodMat);
  keg.position.set(0.08, 0.39, 0.72);
  keg.castShadow = true;

  g.add(barrel, crate, brace, keg);
  return g;
}

export interface Campfire3D {
  root: THREE.Group;
  flames: THREE.Mesh[];
  light: THREE.PointLight;
  smokePuffs: Array<{ sprite: THREE.Sprite; phase: number; speed: number; driftX: number; driftZ: number }>;
}

/** RDR2 frontier stone-ring campfire with crossed charred logs, ember bed, layered flickering flames, warm light & rising smoke puffs */
export function buildCampfire3D(): Campfire3D {
  const root = new THREE.Group();
  const rockPbr = createRockPbr(1, 1);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    bumpMap: rockPbr.bumpMap,
    bumpScale: 0.35,
    color: '#78716c',
    roughness: 0.92,
  });
  const charMat = new THREE.MeshStandardMaterial({ color: '#29221d', roughness: 0.96 });
  const emberMat = new THREE.MeshBasicMaterial({ color: '#ea580c' });

  // Ring of 9 river stones around ash pit
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 + (i % 2) * 0.08, 0), stoneMat);
    st.scale.set(1.15, 0.72, 0.95);
    st.position.set(Math.cos(a) * 1.18, 0.16, Math.sin(a) * 1.18);
    st.rotation.y = a + 0.4;
    st.castShadow = true;
    st.receiveShadow = true;
    root.add(st);
  }

  // Ash bed & glowing coal core
  const ash = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.12, 0.14, 12), charMat);
  ash.position.y = 0.07;
  const coals = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), emberMat);
  coals.scale.set(1.25, 0.32, 1.25);
  coals.position.y = 0.16;
  coals.userData.skipOutline = true;
  root.add(ash, coals);

  // Crossed charred firewood logs
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.25;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.65, 7), charMat);
    log.position.set(Math.cos(a) * 0.38, 0.38, Math.sin(a) * 0.38);
    log.rotation.z = Math.cos(a) * 0.62;
    log.rotation.x = Math.sin(a) * 0.62;
    log.castShadow = true;
    root.add(log);
  }

  // Layered animated flame cones
  const flames: THREE.Mesh[] = [];
  const flameSpecs: Array<[number, number, string, number, number]> = [
    [0.44, 1.38, '#f97316', 0, 0.92],
    [0.32, 1.05, '#facc15', 0.06, 0.95],
    [0.24, 0.85, '#fef08a', -0.05, 0.9],
  ];
  flameSpecs.forEach(([rad, h, col, ox, op]) => {
    const f = new THREE.Mesh(
      new THREE.ConeGeometry(rad, h, 7),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: op,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    f.position.set(ox, 0.36 + h * 0.4, -ox * 0.7);
    f.userData.skipOutline = true;
    f.userData.preserveShader = true;
    root.add(f);
    flames.push(f);
  });

  const light = new THREE.PointLight('#fb923c', 2.4, 18, 1.6);
  light.position.set(0, 1.45, 0);
  root.add(light);

  // Drifting billowing woodsmoke sprites
  const smokeTex = createSmokePuffTex();
  const smokePuffs: Campfire3D['smokePuffs'] = [];
  for (let s = 0; s < 5; s++) {
    const smMat = new THREE.SpriteMaterial({
      map: smokeTex,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      color: '#cbd5e1',
    });
    const sprite = new THREE.Sprite(smMat);
    sprite.userData.skipOutline = true;
    sprite.userData.preserveShader = true;
    root.add(sprite);
    smokePuffs.push({
      sprite,
      phase: s / 5,
      speed: 0.14 + (s % 2) * 0.03,
      driftX: 0.8 + (s % 3) * 0.4,
      driftZ: -0.3 + (s % 2) * 0.35,
    });
  }

  return { root, flames, light, smokePuffs };
}

/** Weathered RDR2 frontier split-rail timber fence run */
export function buildSplitRailFence3D(segments = 4): THREE.Group {
  const g = new THREE.Group();
  const woodPbr = createWoodPbr(2, 1);
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodPbr.map,
    bumpMap: woodPbr.bumpMap,
    bumpScale: 0.26,
    color: '#7c5c3e',
    roughness: 0.88,
  });
  const segLen = 3.2;
  const startX = -((segments * segLen) / 2);
  for (let i = 0; i <= segments; i++) {
    const px = startX + i * segLen;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.55, 6), woodMat);
    post.position.set(px, 0.72, 0);
    post.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.04;
    post.castShadow = true;
    post.receiveShadow = true;
    g.add(post);
    if (i < segments) {
      for (const ry of [0.55, 1.12]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, segLen + 0.24, 5), woodMat);
        rail.rotation.z = Math.PI / 2 + (i % 2 === 0 ? 0.02 : -0.02);
        rail.position.set(px + segLen * 0.5, ry, (i % 2) * 0.04);
        rail.castShadow = true;
        g.add(rail);
      }
    }
  }
  return g;
}

export interface DeerStag3D {
  root: THREE.Group;
  legs: THREE.Group[];
  headPivot: THREE.Group;
}

/** Realistic RDR2-style White-Tail Deer Stag with sculpted ribcage, white rump & flag tail, sleek arched neck, delicate triangular head, curved TubeGeometry antlers & cloven-hoof legs */
export function buildDeerStag3D(): DeerStag3D {
  const root = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: '#9c683e', roughness: 0.78, metalness: 0.02 });
  const backMat = new THREE.MeshStandardMaterial({ color: '#6b4223', roughness: 0.82 });
  const flankLightMat = new THREE.MeshStandardMaterial({ color: '#b48052', roughness: 0.8 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: '#efe5d5', roughness: 0.88 });
  const earInnerMat = new THREE.MeshStandardMaterial({ color: '#d7b2a2', roughness: 0.86 });
  const noseMat = new THREE.MeshStandardMaterial({ color: '#1b1613', roughness: 0.25, metalness: 0.1 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: '#1d1612', roughness: 0.45, metalness: 0.12 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0d0c0c', roughness: 0.06, metalness: 0.35 });
  const eyeGlintMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
  const antlerMat = new THREE.MeshStandardMaterial({ color: '#e6dcc8', roughness: 0.56 });
  const antlerBaseMat = new THREE.MeshStandardMaterial({ color: '#b9aa90', roughness: 0.72 });

  // Sculpted cervine torso: deep chest brisket, lean tucked flank/waist, rounded sloped haunches & dark dorsal stripe
  const ribcage = new THREE.Mesh(new THREE.CapsuleGeometry(0.41, 0.92, 10, 16), coatMat);
  ribcage.rotation.x = Math.PI / 2;
  ribcage.position.set(0, 1.38, 0.04);
  ribcage.scale.set(0.76, 1.0, 0.98);
  ribcage.castShadow = true;
  ribcage.receiveShadow = true;

  const spineStripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 1.02, 6, 10), backMat);
  spineStripe.rotation.x = Math.PI / 2;
  spineStripe.position.set(0, 1.66, -0.02);
  spineStripe.scale.set(0.85, 1.0, 0.48);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.39, 12, 10), coatMat);
  chest.position.set(0, 1.35, 0.58);
  chest.scale.set(0.78, 1.06, 0.92);
  chest.castShadow = true;

  // White throat/chest bib & soft creamy underbelly tapering toward tucked waist
  const brisketWhite = new THREE.Mesh(new THREE.SphereGeometry(0.29, 10, 8), bellyMat);
  brisketWhite.position.set(0, 1.24, 0.77);
  brisketWhite.scale.set(0.68, 0.96, 0.56);

  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.78, 6, 12), bellyMat);
  belly.rotation.x = Math.PI / 2;
  belly.position.set(0, 1.09, 0.02);
  belly.scale.set(0.76, 1.0, 0.6);

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.41, 12, 10), flankLightMat);
  rump.position.set(0, 1.4, -0.56);
  rump.scale.set(0.8, 0.95, 1.05);
  rump.castShadow = true;

  const withers = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), backMat);
  withers.position.set(0, 1.64, 0.42);
  withers.scale.set(0.76, 0.58, 1.22);

  // Signature white-tail rump mirror patches
  for (const side of [-1, 1]) {
    const rumpWhite = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 7), bellyMat);
    rumpWhite.position.set(side * 0.14, 1.32, -0.88);
    rumpWhite.scale.set(0.68, 1.05, 0.45);
    root.add(rumpWhite);
  }

  // Authentic bushy white-tail deer "flag" tail (brown top, bright fluffy white underside)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.44, -0.92);
  tailPivot.rotation.x = -0.35;
  const tailTop = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 8), backMat);
  tailTop.position.set(0, -0.14, -0.06);
  tailTop.rotation.x = -Math.PI * 0.88;
  tailTop.scale.set(0.85, 1.0, 0.45);
  const tailUnder = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.44, 8), bellyMat);
  tailUnder.position.set(0, -0.14, -0.02);
  tailUnder.rotation.x = -Math.PI * 0.88;
  tailUnder.scale.set(0.92, 1.0, 0.42);
  tailPivot.add(tailUnder, tailTop);

  // Sleek arched muscular deer neck & white throat patch
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.54, 0.6);

  const neckLower = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.31, 0.62, 12), coatMat);
  neckLower.position.set(0, 0.25, 0.2);
  neckLower.rotation.x = 0.62;
  neckLower.scale.set(0.76, 1, 1.05);
  neckLower.castShadow = true;

  const neckUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.22, 0.62, 12), coatMat);
  neckUpper.position.set(0, 0.66, 0.43);
  neckUpper.rotation.x = 0.36;
  neckUpper.scale.set(0.78, 1, 1.04);
  neckUpper.castShadow = true;

  const neckNape = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.64, 5, 8), backMat);
  neckNape.position.set(0, 0.48, 0.2);
  neckNape.rotation.x = 0.48;
  neckNape.scale.set(0.7, 1, 0.8);

  const throatWhite = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.56, 6, 8), bellyMat);
  throatWhite.position.set(0, 0.46, 0.42);
  throatWhite.rotation.x = 0.46;
  throatWhite.scale.set(0.68, 1, 0.45);

  // Delicate sculpted triangular deer head (narrow tapered muzzle, wet black nose, glossy eyes & cupped ears)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.94, 0.56);
  headGroup.rotation.x = 0.36;

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 10), coatMat);
  cranium.scale.set(0.84, 0.88, 1.08);
  cranium.castShadow = true;

  const forehead = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), backMat);
  forehead.position.set(0, 0.08, 0.08);
  forehead.scale.set(0.9, 0.65, 1.15);

  const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.135, 0.48, 10), coatMat);
  noseBridge.rotation.x = Math.PI * 0.46;
  noseBridge.position.set(0, -0.02, 0.26);
  noseBridge.scale.set(0.78, 1, 0.86);
  noseBridge.castShadow = true;

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), bellyMat);
  jaw.position.set(0, -0.09, 0.05);
  jaw.scale.set(0.78, 0.72, 1.0);

  const muzzleRing = new THREE.Mesh(new THREE.SphereGeometry(0.09, 9, 8), bellyMat);
  muzzleRing.position.set(0, -0.05, 0.46);
  muzzleRing.scale.set(0.88, 0.78, 0.9);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.058, 9, 8), noseMat);
  noseTip.position.set(0, -0.03, 0.53);
  noseTip.scale.set(1.05, 0.78, 0.82);

  headGroup.add(cranium, forehead, noseBridge, jaw, muzzleRing, noseTip);

  const makeAntlerTine = (pts: Array<[number, number, number]>, rBase: number, rTip: number, mat: THREE.Material) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const geo = new THREE.TubeGeometry(curve, 12, rBase, 6, false);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const center = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const ringIdx = Math.floor(i / 7);
      const t = Math.min(1, ringIdx / 12);
      curve.getPointAt(t, center);
      v.fromBufferAttribute(pos, i).sub(center);
      const taper = rTip / rBase + (1 - rTip / rBase) * (1 - t);
      v.multiplyScalar(taper).add(center);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    return mesh;
  };

  for (const side of [-1, 1]) {
    // Expressive dark glossy eyes with subtle sky specular catchlight
    const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 7), backMat);
    eyeSocket.position.set(side * 0.125, 0.045, 0.12);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 9, 8), eyeMat);
    eye.position.set(side * 0.132, 0.046, 0.128);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 5, 5), eyeGlintMat);
    glint.position.set(side * 0.148, 0.058, 0.148);

    // Large cupped deer ears angled alertly outward & slightly back
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.125, 0.15, -0.05);
    earGroup.rotation.set(-0.24, side * 0.35, side * -0.78);
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.32, 7), coatMat);
    earOuter.position.y = 0.14;
    earOuter.scale.set(0.95, 1.0, 0.42);
    earOuter.castShadow = true;
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.23, 6), earInnerMat);
    earInner.position.set(0, 0.13, 0.02);
    earInner.scale.set(0.88, 1.0, 0.25);
    earGroup.add(earOuter, earInner);

    headGroup.add(eyeSocket, eye, glint, earGroup);

    // Curved organic white-tail buck antlers (pedicle + sweeping main beam + brow tine + G2/G3/G4 points)
    const antlerRoot = new THREE.Group();
    antlerRoot.position.set(side * 0.078, 0.155, 0.0);

    const burr = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.045, 7), antlerBaseMat);
    antlerRoot.add(burr);

    // Main curved sweeping beam arching up, outward, then forward like a real white-tail rack
    antlerRoot.add(
      makeAntlerTine(
        [
          [0, 0.01, 0],
          [side * 0.12, 0.22, -0.08],
          [side * 0.32, 0.42, -0.1],
          [side * 0.42, 0.54, 0.06],
          [side * 0.36, 0.59, 0.28],
        ],
        0.028,
        0.008,
        antlerMat
      )
    );
    // Brow tine (G1)
    antlerRoot.add(
      makeAntlerTine(
        [
          [side * 0.07, 0.13, -0.04],
          [side * 0.11, 0.24, 0.05],
          [side * 0.09, 0.34, 0.08],
        ],
        0.016,
        0.005,
        antlerMat
      )
    );
    // Tall G2 tine
    antlerRoot.add(
      makeAntlerTine(
        [
          [side * 0.22, 0.33, -0.09],
          [side * 0.25, 0.52, -0.08],
          [side * 0.22, 0.69, -0.03],
        ],
        0.019,
        0.005,
        antlerMat
      )
    );
    // Upright G3 tine
    antlerRoot.add(
      makeAntlerTine(
        [
          [side * 0.36, 0.47, -0.02],
          [side * 0.38, 0.64, 0.01],
          [side * 0.34, 0.77, 0.06],
        ],
        0.016,
        0.004,
        antlerMat
      )
    );
    // Forward G4 point
    antlerRoot.add(
      makeAntlerTine(
        [
          [side * 0.4, 0.55, 0.14],
          [side * 0.39, 0.66, 0.18],
          [side * 0.36, 0.73, 0.21],
        ],
        0.013,
        0.004,
        antlerMat
      )
    );

    headGroup.add(antlerRoot);
  }

  headPivot.add(neckLower, neckUpper, neckNape, throatWhite, headGroup);

  // Slender athletic 3-segment ungulate legs with true angular hock & cloven hooves sitting cleanly on y=0
  const legs: THREE.Group[] = [];
  const legSpecs: Array<[number, number, number, boolean]> = [
    [-0.22, 1.24, 0.54, true],
    [0.22, 1.24, 0.54, true],
    [-0.23, 1.28, -0.58, false],
    [0.23, 1.28, -0.58, false],
  ];
  for (const [lx, ly, lz, isFront] of legSpecs) {
    const leg = new THREE.Group();
    leg.position.set(lx, ly, lz);

    if (isFront) {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.145, 9, 8), coatMat);
      shoulder.scale.set(0.76, 1.42, 1.05);
      shoulder.position.set(0, -0.1, 0);
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.044, 0.54, 8), coatMat);
      forearm.position.set(0, -0.4, 0.01);
      forearm.castShadow = true;
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 7), backMat);
      knee.position.set(0, -0.66, 0.02);
      const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.48, 8), flankLightMat);
      cannon.position.set(0, -0.92, 0.01);
      cannon.castShadow = true;
      const fetlock = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 5), backMat);
      fetlock.position.set(0, -1.14, 0.0);
      // Cloven twin hoof toes resting solidly at y=0 (pivot y=1.24)
      for (const toe of [-1, 1]) {
        const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.1, 6), hoofMat);
        hoof.position.set(toe * 0.019, -1.19, 0.025);
        leg.add(hoof);
      }
      leg.add(shoulder, forearm, knee, cannon, fetlock);
    } else {
      const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), coatMat);
      haunch.scale.set(0.78, 1.4, 1.24);
      haunch.position.set(0, -0.12, -0.04);
      haunch.castShadow = true;
      const gaskin = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.05, 0.54, 8), coatMat);
      gaskin.position.set(0, -0.46, -0.13);
      gaskin.rotation.x = 0.34;
      gaskin.castShadow = true;
      const hock = new THREE.Mesh(new THREE.SphereGeometry(0.054, 8, 7), backMat);
      hock.position.set(0, -0.7, -0.22);
      const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.52, 8), flankLightMat);
      cannon.position.set(0, -0.97, -0.14);
      cannon.rotation.x = -0.2;
      cannon.castShadow = true;
      const fetlock = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 5), backMat);
      fetlock.position.set(0, -1.18, -0.08);
      // Cloven twin hoof toes resting solidly at y=0 (pivot y=1.28)
      for (const toe of [-1, 1]) {
        const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.1, 6), hoofMat);
        hoof.position.set(toe * 0.019, -1.23, -0.055);
        leg.add(hoof);
      }
      leg.add(haunch, gaskin, hock, cannon, fetlock);
    }

    legs.push(leg);
    root.add(leg);
  }

  root.add(ribcage, spineStripe, chest, brisketWhite, belly, rump, withers, tailPivot, headPivot);
  return { root, legs, headPivot };
}

export interface SoaringEagle3D {
  root: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
}

/** RDR2 frontier Bald/Golden Eagle silhouette soaring high on warm thermal currents */
export function buildSoaringEagle3D(): SoaringEagle3D {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#3b281a', roughness: 0.78 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#f5f0e6', roughness: 0.7 });
  const wingTipMat = new THREE.MeshStandardMaterial({ color: '#271b12', roughness: 0.8 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.72, 4, 8), bodyMat);
  body.rotation.x = Math.PI / 2;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), headMat);
  head.position.set(0, 0.04, 0.52);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.52, 4), headMat);
  tail.rotation.x = -Math.PI / 2;
  tail.scale.set(1.2, 1, 0.16);
  tail.position.set(0, 0.02, -0.62);

  const buildWing = (side: -1 | 1): THREE.Group => {
    const w = new THREE.Group();
    const inner = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.52), bodyMat);
    inner.position.set(side * 0.58, 0, 0.04);
    const outer = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.045, 0.34), wingTipMat);
    outer.position.set(side * 1.56, 0.06, -0.08);
    outer.rotation.y = side * 0.22;
    outer.rotation.z = side * 0.12;
    w.add(inner, outer);
    return w;
  };
  const leftWing = buildWing(-1);
  const rightWing = buildWing(1);

  root.add(body, head, tail, leftWing, rightWing);
  return { root, leftWing, rightWing };
}

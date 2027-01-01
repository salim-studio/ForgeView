import * as THREE from 'three';
import { createClothPbr, createLeatherPbr } from './legendPbrTextures';

export interface ArticulatedHero3D {
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  cape?: THREE.Mesh;
  sword?: THREE.Mesh;
  aura?: THREE.Mesh;
  headGroup: THREE.Group;
}

function makeShieldShape(w: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, h * 0.5);
  s.quadraticCurveTo(w * 0.34, h * 0.48, w * 0.5, h * 0.34);
  s.quadraticCurveTo(w * 0.52, -h * 0.05, 0, -h * 0.52);
  s.quadraticCurveTo(-w * 0.52, -h * 0.05, -w * 0.5, h * 0.34);
  s.quadraticCurveTo(-w * 0.34, h * 0.48, 0, h * 0.5);
  return s;
}

export function buildHero3D(opts: {
  torsoColor: string;
  pantsColor: string;
  skinColor?: string;
  hairColor?: string;
  capColor?: string;
  accentColor?: string;
  hasCape?: boolean;
  hasSword?: boolean;
  swordColor?: string;
  pointedHat?: boolean;
  headband?: boolean;
  armorMetallic?: number;
}): ArticulatedHero3D {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const isZeldaLink = Boolean(opts.pointedHat);
  const clothPbr = createClothPbr(opts.torsoColor, 2, 2);
  const leatherPbr = createLeatherPbr('#5c2d0c', 2, 2);

  const skinMat = new THREE.MeshStandardMaterial({
    color: opts.skinColor ?? '#f6c397',
    roughness: 0.5,
    metalness: 0.03,
  });
  const torsoMat = new THREE.MeshStandardMaterial({
    map: clothPbr.map,
    bumpMap: clothPbr.bumpMap,
    bumpScale: 0.14,
    roughness: opts.armorMetallic ? 0.35 : 0.68,
    metalness: opts.armorMetallic ?? 0.08,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: opts.pantsColor,
    roughness: 0.74,
    metalness: 0.06,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    map: leatherPbr.map,
    bumpMap: leatherPbr.bumpMap,
    bumpScale: 0.22,
    roughness: 0.56,
    metalness: 0.12,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: opts.accentColor ?? '#f59e0b',
    roughness: 0.3,
    metalness: 0.72,
    emissive: new THREE.Color(opts.accentColor ?? '#000000'),
    emissiveIntensity: 0.16,
  });

  // Legs & cuffed leather riding boots
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.2, 0.66, 0);
    const lLegMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.36, 6, 12), pantsMat);
    lLegMesh.position.y = -0.2;
    lLegMesh.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.165, 0.11, 10), leatherMat);
    cuff.position.y = -0.32;
    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.145, 0.26, 10), leatherMat);
    bootShaft.position.y = -0.44;
    const bootFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.22, 6, 10), leatherMat);
    bootFoot.rotation.x = Math.PI / 2;
    bootFoot.scale.set(1, 1, 0.8);
    bootFoot.position.set(0, -0.57, 0.09);
    bootFoot.castShadow = true;
    leg.add(lLegMesh, cuff, bootShaft, bootFoot);
    return leg;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  body.add(leftLeg, rightLeg);

  // Pleated Tunic Skirt for Link + Sculpted Torso
  if (isZeldaLink) {
    const skirtGeo = new THREE.CylinderGeometry(0.39, 0.54, 0.44, 18, 2);
    const sp = skirtGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i);
      const y = sp.getY(i);
      const z = sp.getZ(i);
      const ang = Math.atan2(z, x);
      const low = Math.max(0, 0.22 - y) / 0.44;
      const pleat = 1 + low * 0.1 * Math.cos(ang * 10);
      sp.setXYZ(i, x * pleat, y, z * pleat);
    }
    skirtGeo.computeVertexNormals();
    const skirt = new THREE.Mesh(skirtGeo, torsoMat);
    skirt.position.y = 0.7;
    skirt.castShadow = true;
    body.add(skirt);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 14), pantsMat);
    collar.rotation.x = Math.PI * 0.42;
    collar.position.set(0, 1.46, 0.02);
    const baldric = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.88, 0.48), leatherMat);
    baldric.position.set(0, 1.13, 0);
    baldric.rotation.z = 0.56;

    // Master Sword Scabbard across back
    const scabbard = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 1.28, 0.08),
      new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.46, metalness: 0.26 })
    );
    scabbard.position.set(-0.04, 1.15, -0.3);
    scabbard.rotation.z = -0.62;
    scabbard.rotation.x = 0.14;
    const chape = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.1), accentMat);
    chape.position.set(-0.34, 1.64, -0.37);
    chape.rotation.z = -0.62;
    body.add(collar, baldric, scabbard, chape);
  }

  const torsoGeo = new THREE.CylinderGeometry(0.4, 0.35, 0.78, 14);
  torsoGeo.scale(1.02, 1, 0.65);
  const torso = new THREE.Mesh(torsoGeo, torsoMat);
  torso.position.y = 1.1;
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // Leather belt & brass buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.42, 0.13, 14), isZeldaLink ? leatherMat : accentMat);
  belt.scale.set(1.04, 1, 0.68);
  belt.position.y = 0.76;
  belt.castShadow = true;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.08), accentMat);
  buckle.position.set(0, 0.76, 0.26);
  body.add(belt, buckle);

  // Shoulders pauldrons
  const pauldronGeo = new THREE.SphereGeometry(0.21, 12, 10);
  const lPauldron = new THREE.Mesh(pauldronGeo, opts.armorMetallic ? accentMat : torsoMat);
  lPauldron.position.set(-0.46, 1.38, 0);
  lPauldron.castShadow = true;
  const rPauldron = new THREE.Mesh(pauldronGeo, opts.armorMetallic ? accentMat : torsoMat);
  rPauldron.position.set(0.46, 1.38, 0);
  rPauldron.castShadow = true;
  body.add(lPauldron, rPauldron);

  // Arms + bracers
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.48, 1.36, 0);
  const lArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.28, 6, 10), torsoMat);
  lArmMesh.position.y = -0.18;
  lArmMesh.castShadow = true;
  const lBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.22, 10), leatherMat);
  lBracer.position.y = -0.38;
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), skinMat);
  lHand.position.y = -0.52;
  leftArm.add(lArmMesh, lBracer, lHand);

  // Iconic Hylian Heater Shield on left arm for Zelda/Link hero
  if (isZeldaLink) {
    const shieldGroup = new THREE.Group();
    shieldGroup.position.set(-0.18, -0.26, 0.22);
    const rimGeo = new THREE.ExtrudeGeometry(makeShieldShape(0.72, 0.92), {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 1,
    });
    rimGeo.center();
    rimGeo.rotateY(-Math.PI / 2);
    const rimMesh = new THREE.Mesh(
      rimGeo,
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.9, roughness: 0.18 })
    );
    const faceGeo = new THREE.ExtrudeGeometry(makeShieldShape(0.6, 0.78), { depth: 0.09, bevelEnabled: false });
    faceGeo.center();
    faceGeo.rotateY(-Math.PI / 2);
    const faceMesh = new THREE.Mesh(
      faceGeo,
      new THREE.MeshStandardMaterial({ color: '#1d4ed8', metalness: 0.6, roughness: 0.28 })
    );
    faceMesh.position.x = -0.02;
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), accentMat);
    emblem.position.set(-0.08, 0.12, 0);
    shieldGroup.add(rimMesh, faceMesh, emblem);
    leftArm.add(shieldGroup);
  }

  const rightArm = new THREE.Group();
  rightArm.position.set(0.48, 1.36, 0);
  const rArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.28, 6, 10), torsoMat);
  rArmMesh.position.y = -0.18;
  rArmMesh.castShadow = true;
  const rBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.22, 10), leatherMat);
  rBracer.position.y = -0.38;
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), skinMat);
  rHand.position.y = -0.52;
  rightArm.add(rArmMesh, rBracer, rHand);

  let sword: THREE.Mesh | undefined;
  if (opts.hasSword) {
    const sMat = new THREE.MeshStandardMaterial({
      color: opts.swordColor ?? '#e0f2fe',
      metalness: 0.94,
      roughness: 0.14,
      emissive: new THREE.Color(opts.swordColor ?? '#38bdf8'),
      emissiveIntensity: 0.42,
    });
    const bladeGeo = new THREE.CylinderGeometry(0.015, 0.09, 1.72, 4);
    bladeGeo.scale(1.35, 1, 0.36);
    sword = new THREE.Mesh(bladeGeo, sMat);
    sword.position.set(0, -0.56, 0.88);
    sword.rotation.x = Math.PI * 0.48;
    sword.castShadow = true;
    rightArm.add(sword);

    const guardColor = isZeldaLink ? '#4338ca' : opts.accentColor ?? '#f59e0b';
    const guardMat = new THREE.MeshStandardMaterial({ color: guardColor, metalness: 0.85, roughness: 0.2 });
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.09, 0.12), guardMat);
    guard.position.set(0, -0.52, 0.06);
    const hilt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.36, 8),
      new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.45 })
    );
    hilt.rotation.x = Math.PI * 0.48;
    hilt.position.set(0, -0.52, -0.1);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), accentMat);
    gem.position.set(0, -0.46, 0.06);
    rightArm.add(guard, hilt, gem);
  }
  body.add(leftArm, rightArm);

  // Head + pointy Hylian elf ears + expressive azure anime eyes + hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.78, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), skinMat);
  head.scale.set(0.95, 1.05, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  if (isZeldaLink) {
    const earGeo = new THREE.ConeGeometry(0.07, 0.34, 6);
    earGeo.scale(0.6, 1, 1);
    const le = new THREE.Mesh(earGeo, skinMat);
    le.position.set(-0.32, 0.01, -0.04);
    le.rotation.z = Math.PI * 0.44;
    le.rotation.y = -0.35;
    const re = new THREE.Mesh(earGeo, skinMat);
    re.position.set(0.32, 0.01, -0.04);
    re.rotation.z = -Math.PI * 0.44;
    re.rotation.y = 0.35;
    headGroup.add(le, re);
  }

  // Expressive Eyes
  const scleraMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const irisMat = new THREE.MeshBasicMaterial({ color: isZeldaLink ? '#0284c7' : '#0f172a' });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
  for (const side of [-1, 1]) {
    const ex = side * 0.105;
    if (isZeldaLink) {
      const scl = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), scleraMat);
      scl.scale.set(1.15, 0.95, 0.45);
      scl.position.set(ex, 0.03, 0.278);
      const ir = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), irisMat);
      ir.scale.set(1, 1.1, 0.4);
      ir.position.set(ex, 0.03, 0.292);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), pupilMat);
      pup.scale.set(1, 1, 0.4);
      pup.position.set(ex, 0.03, 0.304);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), scleraMat);
      gl.position.set(ex - 0.012, 0.046, 0.31);
      headGroup.add(scl, ir, pup, gl);
    } else {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), pupilMat);
      e.position.set(ex, 0.04, 0.28);
      headGroup.add(e);
    }
  }

  if (opts.hairColor) {
    const hMat = new THREE.MeshStandardMaterial({ color: opts.hairColor, roughness: 0.56 });
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hMat);
    hair.position.y = 0.03;
    hair.castShadow = true;
    headGroup.add(hair);

    if (isZeldaLink) {
      const lSide = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.28, 6), hMat);
      lSide.rotation.z = Math.PI - 0.18;
      lSide.position.set(-0.24, -0.02, 0.18);
      const rSide = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.28, 6), hMat);
      rSide.rotation.z = -(Math.PI - 0.18);
      rSide.position.set(0.24, -0.02, 0.18);
      const lBang = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.26, 6), hMat);
      lBang.rotation.z = Math.PI + 0.36;
      lBang.rotation.x = 0.34;
      lBang.position.set(-0.1, 0.15, 0.27);
      const rBang = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 6), hMat);
      rBang.rotation.z = -(Math.PI + 0.32);
      rBang.rotation.x = 0.34;
      rBang.position.set(0.1, 0.16, 0.27);
      headGroup.add(lSide, rSide, lBang, rBang);
    }
  }

  if (opts.capColor) {
    const capMat = new THREE.MeshStandardMaterial({ color: opts.capColor, roughness: 0.45, metalness: 0.08 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), capMat);
    dome.position.y = 0.04;
    dome.castShadow = true;
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.34), capMat);
    brim.position.set(0, 0.07, 0.25);
    brim.castShadow = true;
    headGroup.add(dome, brim);
  }

  if (opts.pointedHat) {
    const capRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.315, 0.06, 8, 18),
      new THREE.MeshStandardMaterial({ color: '#86efac', roughness: 0.65 })
    );
    capRim.rotation.x = Math.PI * 0.44;
    capRim.position.set(0, 0.14, -0.02);

    const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.42, 12), torsoMat);
    capBase.position.set(0, 0.29, -0.14);
    capBase.rotation.x = -0.58;
    capBase.castShadow = true;

    const capTip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.68, 12), torsoMat);
    capTip.position.set(0, 0.2, -0.52);
    capTip.rotation.x = -1.3;
    capTip.castShadow = true;
    headGroup.add(capRim, capBase, capTip);
  }

  if (opts.headband) {
    const hb = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 20), accentMat);
    hb.position.y = 0.1;
    hb.rotation.x = Math.PI / 2;
    headGroup.add(hb);
  }

  body.add(headGroup);

  let cape: THREE.Mesh | undefined;
  if (opts.hasCape) {
    cape = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84, 1.35, 4, 6),
      new THREE.MeshStandardMaterial({
        color: opts.accentColor ?? '#1e293b',
        roughness: 0.82,
        side: THREE.DoubleSide,
      })
    );
    cape.position.set(0, 0.92, -0.28);
    cape.rotation.x = 0.22;
    cape.castShadow = true;
    cape.userData.skipOutline = true;
    body.add(cape);
  }

  const aura = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 18, 14),
    new THREE.MeshBasicMaterial({
      color: '#facc15',
      transparent: true,
      opacity: 0.26,
      wireframe: true,
    })
  );
  aura.position.y = 1.05;
  aura.visible = false;
  aura.userData.skipOutline = true;
  root.add(aura);

  return { root, body, leftArm, rightArm, leftLeg, rightLeg, cape, sword, aura, headGroup };
}

export function buildLeshenBoss3D(): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: '#2b2618', roughness: 0.92, metalness: 0.08 });
  const antlerMat = new THREE.MeshStandardMaterial({
    color: '#92400e',
    roughness: 0.65,
    emissive: new THREE.Color('#f59e0b'),
    emissiveIntensity: 0.3,
  });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.85, 0.95), barkMat);
  torso.position.y = 2.0;
  torso.castShadow = true;
  g.add(torso);

  const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), new THREE.MeshStandardMaterial({ color: '#e7e5e4', roughness: 0.5 }));
  skull.position.set(0, 3.25, 0.15);
  skull.castShadow = true;
  g.add(skull);

  const eyeMat = new THREE.MeshBasicMaterial({ color: '#ff3b30' });
  const le = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeMat);
  le.position.set(-0.2, 3.28, 0.65);
  const re = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeMat);
  re.position.set(0.2, 3.28, 0.65);
  g.add(le, re);

  for (const side of [-1, 1]) {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.9, 8), antlerMat);
    branch.position.set(side * 0.72, 4.05, 0);
    branch.rotation.z = -side * 0.62;
    branch.castShadow = true;
    g.add(branch);
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 1.0, 8), antlerMat);
    fork.position.set(side * 1.15, 4.6, 0.1);
    fork.rotation.z = -side * 0.18;
    g.add(fork);
  }

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.35, 6, 10), barkMat);
    arm.position.set(side * 0.95, 2.0, 0.18);
    arm.rotation.z = side * 0.25;
    arm.castShadow = true;
    g.add(arm);
  }
  return g;
}

export function buildVampireBoss3D(): THREE.Group {
  const g = new THREE.Group();
  const cloakMat = new THREE.MeshStandardMaterial({
    color: '#4c0519',
    roughness: 0.55,
    metalness: 0.35,
    emissive: new THREE.Color('#881337'),
    emissiveIntensity: 0.28,
  });
  const robe = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.7, 12), cloakMat);
  robe.position.y = 1.4;
  robe.castShadow = true;
  g.add(robe);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.4 }));
  head.position.y = 2.85;
  g.add(head);

  const eyeMat = new THREE.MeshBasicMaterial({ color: '#fb7185' });
  const le = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), eyeMat);
  le.position.set(-0.16, 2.88, 0.38);
  const re = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), eyeMat);
  re.position.set(0.16, 2.88, 0.38);
  g.add(le, re);

  const wingMat = new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.5), wingMat);
    wing.position.set(side * 1.4, 2.35, -0.35);
    wing.rotation.y = side * 0.28;
    wing.rotation.z = side * 0.2;
    wing.userData.skipOutline = true;
    g.add(wing);
  }
  return g;
}

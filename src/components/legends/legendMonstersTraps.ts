import * as THREE from 'three';
import { createRockPbr, createWoodPbr } from './legendPbrTextures';

export type MonsterKind =
  | 'stalker'
  | 'skeleton'
  | 'golem'
  | 'wraith'
  | 'drake'
  | 'bokoblin'
  | 'lizalfos'
  | 'darknut'
  | 'chuchu';

export type TrapKind =
  | 'spike'
  | 'pendulum'
  | 'saw'
  | 'laser'
  | 'crusher'
  | 'geyser'
  | 'flame_spinner'
  | 'frost_nova'
  | 'rune_mine';

/** Builds composite multi-part procedural 3D monsters (bottom-center pivot) with named articulated pivots. */
export function buildMonster3D(kind: MonsterKind, elite = false): THREE.Group {
  const g = new THREE.Group();
  const scale = elite ? 1.45 : 1.0;
  g.scale.setScalar(scale);

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(kind === 'golem' || kind === 'darknut' ? 1.35 : kind === 'drake' ? 1.2 : 0.85, 16),
    new THREE.MeshBasicMaterial({ color: '#020617', transparent: true, opacity: 0.32, depthWrite: false })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  shadowDisc.userData.skipOutline = true;
  shadowDisc.userData.preserveShader = true;
  g.add(shadowDisc);

  if (kind === 'stalker') {
    const capColor = elite ? '#7e22ce' : '#b91c1c';
    const capMat = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.5, metalness: 0.08 });
    const stemMat = new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.78 });
    const spotMat = new THREE.MeshStandardMaterial({ color: elite ? '#facc15' : '#fff7ed', roughness: 0.45 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: elite ? '#facc15' : '#fb7185' });

    const bodyPivot = new THREE.Group();
    bodyPivot.name = 'bodyPivot';
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.58, 12), stemMat);
    stem.position.y = 0.29;
    stem.castShadow = true;
    const frill = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.22, 12), spotMat);
    frill.position.y = 0.54;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.65, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.68), capMat);
    cap.position.y = 0.54;
    cap.castShadow = true;
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), spotMat);
    s1.position.set(-0.28, 0.94, 0.28);
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), spotMat);
    s2.position.set(0.3, 0.88, 0.16);
    const s3 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), spotMat);
    s3.position.set(0.02, 1.06, -0.26);
    const le = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), eyeMat);
    le.position.set(-0.17, 0.64, 0.56);
    const re = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), eyeMat);
    re.position.set(0.17, 0.64, 0.56);
    bodyPivot.add(stem, frill, cap, s1, s2, s3, le, re);
    g.add(bodyPivot);
  } else if (kind === 'skeleton') {
    const boneMat = new THREE.MeshStandardMaterial({ color: '#e7e5e4', roughness: 0.56 });
    const armorMat = new THREE.MeshStandardMaterial({
      color: elite ? '#991b1b' : '#334155',
      roughness: 0.34,
      metalness: 0.74,
    });
    const bladeMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      metalness: 0.92,
      roughness: 0.16,
      emissive: elite ? '#f43f5e' : '#38bdf8',
      emissiveIntensity: 0.42,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: elite ? '#fb7185' : '#38bdf8' });

    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.82, 8), armorMat);
    legs.position.y = 0.41;
    legs.castShadow = true;
    const ribs = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.78, 0.42), boneMat);
    ribs.position.y = 1.15;
    ribs.castShadow = true;
    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.44, 0.48), armorMat);
    chestPlate.position.y = 1.28;
    const lPauldron = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), armorMat);
    lPauldron.position.set(-0.48, 1.48, 0);
    const rPauldron = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), armorMat);
    rPauldron.position.set(0.48, 1.48, 0);

    const head = new THREE.Group();
    head.name = 'head';
    head.position.y = 1.84;
    const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), boneMat);
    skull.castShadow = true;
    const lHorn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 6), armorMat);
    lHorn.position.set(-0.24, 0.24, 0);
    lHorn.rotation.z = 0.55;
    const rHorn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 6), armorMat);
    rHorn.position.set(0.24, 0.24, 0);
    rHorn.rotation.z = -0.55;
    const le = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), eyeMat);
    le.position.set(-0.11, 0.02, 0.26);
    const re = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), eyeMat);
    re.position.set(0.11, 0.02, 0.26);
    head.add(skull, lHorn, rHorn, le, re);

    const leftArm = new THREE.Group();
    leftArm.name = 'leftArm';
    leftArm.position.set(-0.52, 1.42, 0.06);
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.34, 0.1, 8), armorMat);
    shield.rotation.z = Math.PI / 2;
    shield.position.set(-0.08, -0.24, 0.12);
    leftArm.add(shield);

    const rightArm = new THREE.Group();
    rightArm.name = 'rightArm';
    rightArm.position.set(0.52, 1.42, 0.06);
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.55, 0.05), bladeMat);
    sword.position.set(0.05, -0.25, 0.48);
    sword.rotation.x = Math.PI * 0.42;
    rightArm.add(sword);

    g.add(legs, ribs, chestPlate, lPauldron, rPauldron, head, leftArm, rightArm);
  } else if (kind === 'golem') {
    const rockPbr = createRockPbr(2, 2);
    const stoneMat = new THREE.MeshStandardMaterial({
      map: rockPbr.map,
      bumpMap: rockPbr.bumpMap,
      bumpScale: 0.42,
      color: elite ? '#52525b' : '#78716c',
      roughness: 0.88,
      metalness: 0.16,
    });
    const mossMat = new THREE.MeshStandardMaterial({
      color: elite ? '#7c2d12' : '#15803d',
      roughness: 0.9,
    });
    const runeMat = new THREE.MeshStandardMaterial({
      color: elite ? '#f97316' : '#38bdf8',
      emissive: elite ? '#ea580c' : '#0284c7',
      emissiveIntensity: 1.0,
      roughness: 0.22,
    });
    const legs = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.88, 0.84), stoneMat);
    legs.position.y = 0.44;
    legs.castShadow = true;
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.96, 1), stoneMat);
    torso.position.y = 1.48;
    torso.scale.set(1.18, 1.06, 0.92);
    torso.castShadow = true;
    const lShoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), mossMat);
    lShoulder.position.set(-0.98, 2.02, -0.05);
    const rShoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), mossMat);
    rShoulder.position.set(0.98, 2.02, -0.05);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), runeMat);
    core.name = 'core';
    core.position.set(0, 1.52, 0.76);

    const leftArm = new THREE.Group();
    leftArm.name = 'leftArm';
    leftArm.position.set(-1.18, 1.82, 0.08);
    const lArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.38, 0.54), stoneMat);
    lArmMesh.position.y = -0.58;
    lArmMesh.rotation.z = 0.14;
    lArmMesh.castShadow = true;
    leftArm.add(lArmMesh);

    const rightArm = new THREE.Group();
    rightArm.name = 'rightArm';
    rightArm.position.set(1.18, 1.82, 0.08);
    const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.38, 0.54), stoneMat);
    rArmMesh.position.y = -0.58;
    rArmMesh.rotation.z = -0.14;
    rArmMesh.castShadow = true;
    rightArm.add(rArmMesh);

    const head = new THREE.Group();
    head.name = 'head';
    head.position.y = 2.28;
    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.54, 0.64), stoneMat);
    headMesh.castShadow = true;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.22), runeMat);
    visor.position.set(0, 0.02, 0.36);
    head.add(headMesh, visor);
    g.add(legs, torso, lShoulder, rShoulder, core, leftArm, rightArm, head);
  } else if (kind === 'wraith') {
    const shroudMat = new THREE.MeshStandardMaterial({
      color: elite ? '#3b0764' : '#0f172a',
      roughness: 0.68,
      metalness: 0.22,
      emissive: elite ? '#9333ea' : '#1e3a8a',
      emissiveIntensity: 0.48,
      transparent: true,
      opacity: 0.92,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: elite ? '#f43f5e' : '#38bdf8' });
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.78, 2.05, 10), shroudMat);
    robe.position.y = 1.25;
    robe.castShadow = true;
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), shroudMat);
    hood.position.y = 2.18;
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.045, 6, 20),
      new THREE.MeshBasicMaterial({ color: elite ? '#facc15' : '#67e8f9' })
    );
    halo.name = 'halo';
    halo.position.set(0, 2.42, -0.18);
    halo.userData.skipOutline = true;
    const le = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), eyeMat);
    le.position.set(-0.13, 2.18, 0.32);
    const re = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), eyeMat);
    re.position.set(0.13, 2.18, 0.32);

    const rightArm = new THREE.Group();
    rightArm.name = 'rightArm';
    rightArm.position.set(0.62, 1.55, 0.15);
    const scytheShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 2.35, 6),
      new THREE.MeshStandardMaterial({ color: '#451a03' })
    );
    scytheShaft.rotation.z = -0.22;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 0.16, 0.05),
      new THREE.MeshBasicMaterial({ color: elite ? '#fb7185' : '#7dd3fc' })
    );
    blade.position.set(-0.22, 1.05, 0.06);
    rightArm.add(scytheShaft, blade);

    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshBasicMaterial({ color: elite ? '#fde047' : '#38bdf8' })
    );
    lantern.name = 'core';
    lantern.position.set(-0.62, 1.48, 0.28);
    g.add(robe, hood, halo, le, re, rightArm, lantern);
  } else if (kind === 'bokoblin') {
    const skinMat = new THREE.MeshStandardMaterial({ color: elite ? '#1e293b' : '#b91c1c', roughness: 0.62 });
    const loinMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.82 });
    const woodMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.78 });
    const hornMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.45 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#fde047' });

    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.62, 8), skinMat);
    legs.position.y = 0.31;
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), skinMat);
    torso.scale.set(1.1, 1.05, 0.85);
    torso.position.y = 0.88;
    torso.castShadow = true;
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.34, 10), loinMat);
    wrap.position.y = 0.58;

    const head = new THREE.Group();
    head.name = 'head';
    head.position.y = 1.48;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), skinMat);
    skull.scale.set(1.12, 0.92, 1.04);
    skull.castShadow = true;
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.26), skinMat);
    snout.position.set(0, -0.06, 0.26);
    const bokoHorn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 6), hornMat);
    bokoHorn.position.set(0, 0.34, 0.04);
    bokoHorn.rotation.x = 0.25;
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 5), skinMat);
      ear.position.set(side * 0.42, 0.05, 0);
      ear.rotation.z = side * -1.25;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), eyeMat);
      eye.position.set(side * 0.13, 0.05, 0.3);
      head.add(ear, eye);
    }
    head.add(skull, snout, bokoHorn);

    const leftArm = new THREE.Group();
    leftArm.name = 'leftArm';
    leftArm.position.set(-0.54, 1.05, 0.06);
    const buckler = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.38, 0.1, 10), woodMat);
    buckler.rotation.z = Math.PI / 2;
    buckler.position.set(-0.1, -0.18, 0.15);
    leftArm.add(buckler);

    const rightArm = new THREE.Group();
    rightArm.name = 'rightArm';
    rightArm.position.set(0.54, 1.05, 0.06);
    const club = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.06, 1.15, 7), woodMat);
    club.rotation.x = Math.PI * 0.4;
    club.position.set(0.05, -0.18, 0.38);
    club.castShadow = true;
    rightArm.add(club);

    g.add(legs, torso, wrap, head, leftArm, rightArm);
  } else if (kind === 'lizalfos') {
    const scaleMat = new THREE.MeshStandardMaterial({
      color: elite ? '#0284c7' : '#15803d',
      roughness: 0.42,
      metalness: 0.18,
    });
    const bellyMat = new THREE.MeshStandardMaterial({ color: '#bef264', roughness: 0.65 });
    const spearMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.22 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#facc15' });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.85, 6, 10), scaleMat);
    torso.position.y = 0.96;
    torso.rotation.x = 0.36;
    torso.castShadow = true;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.62, 0.22), bellyMat);
    chest.position.set(0, 0.96, 0.2);
    chest.rotation.x = 0.36;

    const head = new THREE.Group();
    head.name = 'head';
    head.position.set(0, 1.56, 0.35);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.48), scaleMat);
    const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.56, 5), scaleMat);
    jaw.rotation.x = Math.PI / 2;
    jaw.position.set(0, -0.02, 0.38);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, 0.52), new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 }));
    crest.position.set(0, 0.24, -0.14);
    crest.rotation.x = -0.35;
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), eyeMat);
      eye.position.set(side * 0.17, 0.06, 0.16);
      head.add(eye);
    }
    head.add(skull, jaw, crest);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.65, 7), scaleMat);
    tail.name = 'tail';
    tail.rotation.x = -Math.PI * 0.62;
    tail.position.set(0, 0.72, -0.78);

    const rightArm = new THREE.Group();
    rightArm.name = 'rightArm';
    rightArm.position.set(0.42, 1.18, 0.2);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 6), new THREE.MeshStandardMaterial({ color: '#78350f' }));
    shaft.rotation.x = Math.PI * 0.48;
    shaft.position.z = 0.45;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 4), spearMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 1.52;
    rightArm.add(shaft, tip);

    g.add(torso, chest, head, tail, rightArm);
  } else if (kind === 'darknut') {
    const plateMat = new THREE.MeshStandardMaterial({
      color: elite ? '#3b0764' : '#1e293b',
      metalness: 0.88,
      roughness: 0.24,
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.92, roughness: 0.18 });
    const capeMat = new THREE.MeshStandardMaterial({
      color: elite ? '#9333ea' : '#991b1b',
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#f43f5e' });

    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.85, 0.62), plateMat);
    legs.position.y = 0.42;
    legs.castShadow = true;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.02, 0.74), plateMat);
    chest.position.y = 1.35;
    chest.castShadow = true;
    const cape = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.55), capeMat);
    cape.position.set(0, 1.1, -0.44);
    cape.rotation.x = 0.16;
    cape.userData.skipOutline = true;

    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), plateMat);
      pauldron.position.set(side * 0.72, 1.78, 0);
      g.add(pauldron);
    }

    const head = new THREE.Group();
    head.name = 'head';
    head.position.y = 2.15;
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.6, 8), plateMat);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.12), eyeMat);
    visor.position.set(0, 0.02, 0.32);
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.48, 6), trimMat);
      horn.position.set(side * 0.3, 0.34, 0);
      horn.rotation.z = side * -0.5;
      head.add(horn);
    }
    head.add(helm, visor);

    const leftArm = new THREE.Group();
    leftArm.name = 'leftArm';
    leftArm.position.set(-0.78, 1.55, 0.12);
    const heavyShield = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.25, 0.85), plateMat);
    heavyShield.position.set(-0.14, -0.22, 0.25);
    const shieldBoss = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), trimMat);
    shieldBoss.position.set(-0.24, -0.22, 0.25);
    leftArm.add(heavyShield, shieldBoss);

    const rightArm = new THREE.Group();
    rightArm.name = 'rightArm';
    rightArm.position.set(0.78, 1.55, 0.12);
    const greatsword = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.1, 0.07), new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.94, roughness: 0.14 }));
    greatsword.rotation.x = Math.PI * 0.38;
    greatsword.position.set(0.05, -0.25, 0.65);
    greatsword.castShadow = true;
    rightArm.add(greatsword);

    g.add(legs, chest, cape, head, leftArm, rightArm);
  } else if (kind === 'chuchu') {
    const bodyPivot = new THREE.Group();
    bodyPivot.name = 'bodyPivot';
    const jellyMat = new THREE.MeshPhysicalMaterial({
      color: elite ? '#f43f5e' : '#0ea5e9',
      emissive: elite ? '#be123c' : '#0369a1',
      emissiveIntensity: 0.45,
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.82,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 14), jellyMat);
    dome.scale.set(1.1, 0.95, 1.1);
    dome.position.y = 0.64;
    dome.castShadow = true;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshBasicMaterial({ color: elite ? '#fde047' : '#bae6fd' })
    );
    core.name = 'core';
    core.position.y = 0.62;
    core.userData.skipOutline = true;
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: '#0f172a' }));
      eye.position.set(side * 0.22, 0.72, 0.66);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
      pupil.position.set(side * 0.22, 0.73, 0.73);
      bodyPivot.add(eye, pupil);
    }
    bodyPivot.add(dome, core);
    g.add(bodyPivot);
  } else {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: elite ? '#991b1b' : '#b45309',
      roughness: 0.4,
      metalness: 0.32,
      emissive: elite ? '#dc2626' : '#7c2d12',
      emissiveIntensity: 0.3,
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: '#450a0a',
      roughness: 0.52,
      side: THREE.DoubleSide,
    });
    const hornMat = new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.45 });
    const mawMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 1.25, 6, 12), bodyMat);
    body.rotation.x = Math.PI / 2;
    body.position.y = 1.6;
    body.castShadow = true;

    const crest1 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 5), hornMat);
    crest1.position.set(0, 2.08, 0.15);
    const crest2 = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 5), hornMat);
    crest2.position.set(0, 2.02, -0.35);

    const head = new THREE.Group();
    head.name = 'head';
    head.position.set(0, 1.85, 0.98);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.92, 6), bodyMat);
    snout.rotation.x = Math.PI / 2;
    const maw = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), mawMat);
    maw.position.set(0, -0.05, 0.24);
    const lh = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.48, 5), hornMat);
    lh.position.set(-0.22, 0.28, -0.18);
    lh.rotation.x = -0.5;
    lh.rotation.z = 0.28;
    const rh = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.48, 5), hornMat);
    rh.position.set(0.22, 0.28, -0.18);
    rh.rotation.x = -0.5;
    rh.rotation.z = -0.28;
    head.add(snout, maw, lh, rh);

    const lWing = new THREE.Group();
    lWing.name = 'leftWing';
    lWing.position.set(-0.42, 1.92, -0.05);
    const lWingMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.18), wingMat);
    lWingMesh.position.set(-0.92, 0.12, -0.05);
    lWingMesh.rotation.y = 0.18;
    lWingMesh.rotation.z = 0.28;
    lWingMesh.userData.skipOutline = true;
    lWing.add(lWingMesh);

    const rWing = new THREE.Group();
    rWing.name = 'rightWing';
    rWing.position.set(0.42, 1.92, -0.05);
    const rWingMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.18), wingMat);
    rWingMesh.position.set(0.92, 0.12, -0.05);
    rWingMesh.rotation.y = -0.18;
    rWingMesh.rotation.z = -0.28;
    rWingMesh.userData.skipOutline = true;
    rWing.add(rWingMesh);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.4, 6), bodyMat);
    tail.name = 'tail';
    tail.rotation.x = -Math.PI * 0.65;
    tail.position.set(0, 1.42, -1.2);
    g.add(body, crest1, crest2, head, lWing, rWing, tail);
  }

  if (elite) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.98, 0.055, 6, 22),
      new THREE.MeshBasicMaterial({ color: '#facc15' })
    );
    ring.name = 'eliteRing';
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.1;
    ring.userData.skipOutline = true;
    g.add(ring);
  }

  return g;
}

/** Smoothly animates monster limbs, wings, hovering halos, and hit-recoil tilt every render frame. */
export function animateMonster3D(
  mesh: THREE.Group,
  kind: MonsterKind | 'guardian',
  time: number,
  phaseSeed: number,
  hitFlash: number
): void {
  const t = time + phaseSeed;
  const hitTilt = hitFlash > 0 ? Math.sin(hitFlash * 52) * 0.28 : 0;
  mesh.rotation.x = hitTilt;

  if (kind === 'guardian') return;

  if (kind === 'stalker') {
    const body = mesh.getObjectByName('bodyPivot');
    if (body) {
      const bounce = Math.abs(Math.sin(t * 5.2));
      body.position.y = bounce * 0.16;
      body.scale.set(1 + (1 - bounce) * 0.08, 0.92 + bounce * 0.14, 1 + (1 - bounce) * 0.08);
    }
  } else if (kind === 'skeleton') {
    const la = mesh.getObjectByName('leftArm');
    const ra = mesh.getObjectByName('rightArm');
    const hd = mesh.getObjectByName('head');
    if (la) la.rotation.x = Math.sin(t * 4.8) * 0.45;
    if (ra) ra.rotation.x = -0.35 + Math.cos(t * 4.8) * 0.55;
    if (hd) hd.rotation.z = Math.sin(t * 2.4) * 0.1;
  } else if (kind === 'golem') {
    const la = mesh.getObjectByName('leftArm');
    const ra = mesh.getObjectByName('rightArm');
    const core = mesh.getObjectByName('core');
    if (la) la.rotation.x = Math.sin(t * 2.8) * 0.36;
    if (ra) ra.rotation.x = -Math.sin(t * 2.8) * 0.36;
    if (core) {
      core.rotation.y = t * 2.2;
      core.rotation.z = t * 1.4;
    }
  } else if (kind === 'wraith') {
    const halo = mesh.getObjectByName('halo');
    const ra = mesh.getObjectByName('rightArm');
    const core = mesh.getObjectByName('core');
    if (halo) {
      halo.rotation.z = t * 1.8;
      halo.position.y = 2.42 + Math.sin(t * 3.4) * 0.08;
    }
    if (ra) ra.rotation.x = Math.sin(t * 3.0) * 0.25;
    if (core) core.rotation.y = t * 3.1;
  } else if (kind === 'bokoblin') {
    const la = mesh.getObjectByName('leftArm');
    const ra = mesh.getObjectByName('rightArm');
    const hd = mesh.getObjectByName('head');
    if (la) la.rotation.x = Math.sin(t * 5.6) * 0.45;
    if (ra) ra.rotation.x = -0.45 + Math.cos(t * 6.0) * 0.65;
    if (hd) hd.rotation.y = Math.sin(t * 3.1) * 0.18;
  } else if (kind === 'lizalfos') {
    const ra = mesh.getObjectByName('rightArm');
    const hd = mesh.getObjectByName('head');
    const tail = mesh.getObjectByName('tail');
    if (ra) ra.rotation.x = Math.sin(t * 6.5) * 0.4;
    if (hd) hd.rotation.y = Math.sin(t * 5.0) * 0.24;
    if (tail) tail.rotation.z = Math.sin(t * 7.2) * 0.35;
  } else if (kind === 'darknut') {
    const la = mesh.getObjectByName('leftArm');
    const ra = mesh.getObjectByName('rightArm');
    const hd = mesh.getObjectByName('head');
    if (la) la.rotation.y = Math.sin(t * 2.6) * 0.22;
    if (ra) ra.rotation.x = -0.3 + Math.cos(t * 3.4) * 0.48;
    if (hd) hd.rotation.y = Math.sin(t * 1.8) * 0.12;
  } else if (kind === 'chuchu') {
    const body = mesh.getObjectByName('bodyPivot');
    const core = mesh.getObjectByName('core');
    if (body) {
      const sq = Math.sin(t * 5.4);
      body.position.y = Math.max(0, sq * 0.28);
      body.scale.set(1 - sq * 0.12, 1 + sq * 0.16, 1 - sq * 0.12);
    }
    if (core) core.rotation.y = t * 3.5;
  } else if (kind === 'drake') {
    const lw = mesh.getObjectByName('leftWing');
    const rw = mesh.getObjectByName('rightWing');
    const tail = mesh.getObjectByName('tail');
    const flap = Math.sin(t * 9.2) * 0.52;
    if (lw) lw.rotation.z = flap;
    if (rw) rw.rotation.z = -flap;
    if (tail) tail.rotation.z = Math.sin(t * 4.4) * 0.22;
  }

  const ring = mesh.getObjectByName('eliteRing');
  if (ring) {
    ring.rotation.z = t * 1.4;
    ring.scale.setScalar(1 + Math.sin(t * 4.0) * 0.06);
  }
}

/** Builds animated lethal traps with unmistakable telegraph visuals. */
export function buildTrap3D(kind: TrapKind): { root: THREE.Group; activePart: THREE.Object3D; telegraph?: THREE.Mesh } {
  const root = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.85, roughness: 0.28 });
  const hazardMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 0.55,
    metalness: 0.6,
    roughness: 0.3,
  });

  if (kind === 'spike') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 2.2), ironMat);
    base.position.y = 0.08;
    root.add(base);
    const spikes = new THREE.Group();
    for (const [sx, sz] of [
      [-0.65, -0.65],
      [0.65, -0.65],
      [0, 0],
      [-0.65, 0.65],
      [0.65, 0.65],
    ]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.25, 6), hazardMat);
      cone.position.set(sx, 0.62, sz);
      cone.castShadow = true;
      spikes.add(cone);
    }
    root.add(spikes);
    return { root, activePart: spikes };
  }

  if (kind === 'pendulum') {
    const pivot = new THREE.Group();
    pivot.position.y = 6.2;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 5.1, 8), ironMat);
    beam.position.y = -2.55;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.15, 0.18), hazardMat);
    blade.position.y = -5.1;
    blade.castShadow = true;
    pivot.add(beam, blade);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.6, 0.5), ironMat);
    frame.position.set(0, 3.3, -1.3);
    root.add(frame, pivot);
    return { root, activePart: pivot };
  }

  if (kind === 'saw') {
    const track = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 0.36), ironMat);
    track.position.y = 0.08;
    root.add(track);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.14, 14), hazardMat);
    disc.rotation.x = Math.PI / 2;
    disc.position.y = 1.05;
    disc.castShadow = true;
    root.add(disc);
    return { root, activePart: disc };
  }

  if (kind === 'laser') {
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.2, 0.45), ironMat);
    p1.position.set(-2.0, 1.6, 0);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.2, 0.45), ironMat);
    p2.position.set(2.0, 1.6, 0);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 4.0, 8),
      new THREE.MeshBasicMaterial({ color: '#f43f5e' })
    );
    beam.rotation.z = Math.PI / 2;
    beam.position.y = 1.3;
    root.add(p1, p2, beam);
    return { root, activePart: beam };
  }

  if (kind === 'crusher') {
    const block = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2.4), ironMat);
    block.position.y = 4.6;
    block.castShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.3, 2.5), hazardMat);
    band.position.y = -0.9;
    block.add(band);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.25, 20),
      new THREE.MeshBasicMaterial({ color: '#ef4444', side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    root.add(block, ring);
    return { root, activePart: block, telegraph: ring };
  }

  if (kind === 'flame_spinner') {
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.35, 8), ironMat);
    hub.position.y = 0.68;
    hub.castShadow = true;
    root.add(hub);
    const spinner = new THREE.Group();
    spinner.position.y = 1.2;
    const armMat = new THREE.MeshStandardMaterial({ color: '#7c2d12', metalness: 0.7, roughness: 0.3 });
    const fireMat = new THREE.MeshBasicMaterial({ color: '#fb923c' });
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 0.14), armMat);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 5.6), armMat);
    spinner.add(bar1, bar2);
    for (const [fx, fz] of [
      [-2.75, 0],
      [2.75, 0],
      [0, -2.75],
      [0, 2.75],
      [-1.45, 0],
      [1.45, 0],
      [0, -1.45],
      [0, 1.45],
    ]) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 10), fireMat);
      orb.position.set(fx, 0.18, fz);
      orb.userData.skipOutline = true;
      spinner.add(orb);
    }
    root.add(spinner);
    return { root, activePart: spinner };
  }

  if (kind === 'frost_nova') {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.24, 8), ironMat);
    pad.position.y = 0.12;
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: '#67e8f9',
      emissive: '#0891b2',
      emissiveIntensity: 0.65,
      roughness: 0.15,
      transparent: true,
      opacity: 0.9,
    });
    const spikes = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.9, 5), iceMat);
      icicle.position.set(Math.cos(a) * 1.45, 0.9, Math.sin(a) * 1.45);
      icicle.rotation.z = -Math.cos(a) * 0.25;
      icicle.rotation.x = Math.sin(a) * 0.25;
      spikes.add(icicle);
    }
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.1, 2.55, 24),
      new THREE.MeshBasicMaterial({ color: '#22d3ee', side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    ring.userData.skipOutline = true;
    root.add(pad, spikes, ring);
    return { root, activePart: spikes, telegraph: ring };
  }

  if (kind === 'rune_mine') {
    const anchor = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 0.22, 8), ironMat);
    anchor.position.y = 0.11;
    const orb = new THREE.Group();
    orb.position.y = 1.45;
    const shell = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 0), ironMat);
    shell.castShadow = true;
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 10), new THREE.MeshBasicMaterial({ color: '#f43f5e' }));
    core.userData.skipOutline = true;
    orb.add(shell, core);
    for (let i = 0; i < 6; i++) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 5), hazardMat);
      if (i === 0) horn.position.y = 0.78;
      else if (i === 1) {
        horn.position.y = -0.78;
        horn.rotation.z = Math.PI;
      } else {
        const a = ((i - 2) / 4) * Math.PI * 2;
        horn.position.set(Math.cos(a) * 0.78, 0, Math.sin(a) * 0.78);
        horn.rotation.z = -Math.cos(a) * (Math.PI / 2);
        horn.rotation.x = Math.sin(a) * (Math.PI / 2);
      }
      orb.add(horn);
    }
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 2.35, 22),
      new THREE.MeshBasicMaterial({ color: '#f43f5e', side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    ring.userData.skipOutline = true;
    root.add(anchor, orb, ring);
    return { root, activePart: orb, telegraph: ring };
  }

  const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.05, 0.42, 10), ironMat);
  vent.position.y = 0.2;
  const plume = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.72, 4.6, 10),
    new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.85 })
  );
  plume.position.y = 2.4;
  root.add(vent, plume);
  return { root, activePart: plume };
}

/** Realistic Carved Stone Pedestal & Glowing Interactive Relic Seal */
export function buildPuzzleSeal3D(kind: 'seals' | 'switches' | 'keys' | 'chests' | 'slay'): {
  root: THREE.Group;
  core: THREE.Mesh;
} {
  const root = new THREE.Group();
  const rockPbr = createRockPbr(1, 1);
  const baseMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    bumpMap: rockPbr.bumpMap,
    bumpScale: 0.32,
    color: '#475569',
    roughness: 0.68,
    metalness: 0.3,
  });
  const color = kind === 'keys' ? '#facc15' : kind === 'switches' ? '#34d399' : '#38bdf8';
  const coreMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.9,
    metalness: 0.75,
    roughness: 0.16,
  });

  const stepBase = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.98, 0.26, 8), baseMat);
  stepBase.position.y = 0.13;
  stepBase.receiveShadow = true;
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.68, 0.52, 8), baseMat);
  ped.position.y = 0.52;
  ped.receiveShadow = true;

  const core = new THREE.Mesh(
    kind === 'switches' ? new THREE.BoxGeometry(0.65, 0.95, 0.28) : new THREE.OctahedronGeometry(0.56, 0),
    coreMat
  );
  core.position.y = 1.65;
  core.castShadow = true;

  const halo1 = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.055, 8, 22), new THREE.MeshBasicMaterial({ color }));
  halo1.rotation.x = Math.PI / 2;
  halo1.position.y = 1.65;
  halo1.userData.skipOutline = true;

  const halo2 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.04, 8, 20), new THREE.MeshBasicMaterial({ color }));
  halo2.rotation.y = Math.PI / 3;
  halo2.position.y = 1.65;
  halo2.userData.skipOutline = true;

  root.add(stepBase, ped, core, halo1, halo2);
  return { root, core };
}

/** Realistic Vaulted Oak & Brass Treasure Chest with Textured Planks, Forged Iron Straps & Triforce Lock */
export function buildChest3D(): { root: THREE.Group; lid: THREE.Mesh } {
  const root = new THREE.Group();
  const woodPbr = createWoodPbr(2, 1);
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodPbr.map,
    bumpMap: woodPbr.bumpMap,
    bumpScale: 0.24,
    roughness: 0.62,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.85, roughness: 0.34 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    metalness: 0.94,
    roughness: 0.18,
    emissive: '#d97706',
    emissiveIntensity: 0.35,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.72, 0.86), woodMat);
  base.position.y = 0.36;
  base.castShadow = true;

  const bandLeft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.76, 0.91), ironMat);
  bandLeft.position.set(-0.46, 0.38, 0);
  const bandRight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.76, 0.91), ironMat);
  bandRight.position.set(0.46, 0.38, 0);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.13, 0.9), goldMat);
  trim.position.y = 0.72;
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.12), goldMat);
  clasp.position.set(0, 0.72, 0.46);

  // Curved vaulted oak barrel lid (cylinder half-arch lying along X axis!)
  const lidGeo = new THREE.CylinderGeometry(0.43, 0.43, 1.32, 12, 1, false, 0, Math.PI);
  lidGeo.rotateZ(Math.PI / 2);
  const lid = new THREE.Mesh(lidGeo, woodMat);
  lid.position.set(0, 0.78, 0);
  lid.castShadow = true;
  const lidStrapL = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.045, 6, 12, Math.PI), ironMat);
  lidStrapL.rotation.y = Math.PI / 2;
  lidStrapL.position.x = -0.46;
  const lidStrapR = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.045, 6, 12, Math.PI), ironMat);
  lidStrapR.rotation.y = Math.PI / 2;
  lidStrapR.position.x = 0.46;
  lid.add(lidStrapL, lidStrapR);

  root.add(base, bandLeft, bandRight, trim, clasp, lid);
  return { root, lid };
}

/** Realistic Carved Stone & Iron Cage Checkpoint Brazier Shrine */
export function buildCheckpointShrine3D(): { root: THREE.Group; flame: THREE.Mesh } {
  const root = new THREE.Group();
  const rockPbr = createRockPbr(1, 2);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    bumpMap: rockPbr.bumpMap,
    bumpScale: 0.34,
    color: '#64748b',
    roughness: 0.82,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.78, roughness: 0.35 });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.86, 0.38, 8), stoneMat);
  plinth.position.y = 0.19;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 2.75, 8), stoneMat);
  col.position.y = 1.48;
  col.castShadow = true;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.38, 0.42, 8), ironMat);
  bowl.position.y = 2.95;

  const flame = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.45, 0),
    new THREE.MeshBasicMaterial({ color: '#64748b' })
  );
  flame.position.y = 3.58;
  flame.userData.skipOutline = true;
  root.add(plinth, col, bowl, flame);
  return { root, flame };
}

/** Towering Textured Stone & Rune Portal Gate */
export function buildPortalGate3D(): { root: THREE.Group; vortex: THREE.Mesh; ring: THREE.Mesh } {
  const root = new THREE.Group();
  const rockPbr = createRockPbr(2, 2);
  const archMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    bumpMap: rockPbr.bumpMap,
    bumpScale: 0.35,
    color: '#334155',
    roughness: 0.6,
    metalness: 0.45,
  });
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.42, 12, 32),
    new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#ef4444',
      emissiveIntensity: 0.75,
      metalness: 0.7,
      roughness: 0.22,
    })
  );
  ring.position.y = 3.0;
  ring.castShadow = true;
  const vortex = new THREE.Mesh(
    new THREE.CircleGeometry(2.25, 28),
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    })
  );
  vortex.position.y = 3.0;
  vortex.userData.skipOutline = true;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.65, 2.4), archMat);
  plinth.position.y = 0.22;
  plinth.receiveShadow = true;
  root.add(plinth, ring, vortex);
  return { root, vortex, ring };
}

/** Caged Hylian Prisoner Assembly with Animated Waving Villager, Iron Bars, Glowing Padlock & SOS Beacon */
export function buildPrisonerCage3D(): {
  root: THREE.Group;
  bars: THREE.Group;
  prisoner: THREE.Group;
  lock: THREE.Mesh;
  halo: THREE.Mesh;
  lArm: THREE.Object3D;
  rArm: THREE.Object3D;
} {
  const root = new THREE.Group();
  const woodPbr = createWoodPbr(2, 1);
  const plinthMat = new THREE.MeshStandardMaterial({
    map: woodPbr.map,
    bumpMap: woodPbr.bumpMap,
    bumpScale: 0.22,
    roughness: 0.8,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.88, roughness: 0.28 });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.72, 0.28, 12), plinthMat);
  plinth.position.y = 0.14;
  plinth.receiveShadow = true;
  root.add(plinth);

  const bars = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.65, 6), ironMat);
    bar.position.set(Math.cos(a) * 1.35, 1.48, Math.sin(a) * 1.35);
    bar.castShadow = true;
    bars.add(bar);
  }
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.1, 8, 20), ironMat);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = 2.75;
  const roofCap = new THREE.Mesh(new THREE.ConeGeometry(1.42, 0.65, 8), ironMat);
  roofCap.position.y = 3.08;
  bars.add(topRing, roofCap);

  const lock = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshBasicMaterial({ color: '#facc15' })
  );
  lock.position.set(0, 1.35, 1.42);
  lock.userData.skipOutline = true;
  bars.add(lock);
  root.add(bars);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.9, 0.065, 6, 22),
    new THREE.MeshBasicMaterial({ color: '#a3e635' })
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 3.75;
  halo.userData.skipOutline = true;
  root.add(halo);

  // Captive Villager inside
  const prisoner = new THREE.Group();
  prisoner.position.y = 0.28;
  const tunicMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f6c49d', roughness: 0.52 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.02, 10), tunicMat);
  body.position.y = 0.62;
  body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), skinMat);
  head.position.y = 1.36;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.position.y = 1.4;
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), new THREE.MeshBasicMaterial({ color: '#0f172a' }));
    eye.position.set(side * 0.09, 1.38, 0.23);
    prisoner.add(eye);
  }

  const lArm = new THREE.Group();
  lArm.position.set(-0.36, 1.04, 0);
  const lMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.42, 4, 8), skinMat);
  lMesh.position.y = 0.18;
  lArm.add(lMesh);

  const rArm = new THREE.Group();
  rArm.position.set(0.36, 1.04, 0);
  const rMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.42, 4, 8), skinMat);
  rMesh.position.y = 0.18;
  rArm.add(rMesh);

  prisoner.add(body, head, hair, lArm, rArm);
  root.add(prisoner);

  return { root, bars, prisoner, lock, halo, lArm, rArm };
}

/** Cracked Glowing Ancient Puzzle Boulder Shattered by Sheikah Bombs (B) or Heavy Spin Attacks (K) */
export function buildCrackedBoulderPuzzle3D(): { root: THREE.Group; core: THREE.Mesh } {
  const root = new THREE.Group();
  const rockPbr = createRockPbr(2, 2);
  const rockMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    bumpMap: rockPbr.bumpMap,
    bumpScale: 0.45,
    color: '#64748b',
    roughness: 0.88,
  });
  const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 1), rockMat);
  boulder.scale.set(1.15, 0.92, 1.1);
  boulder.position.y = 1.05;
  boulder.castShadow = true;
  boulder.receiveShadow = true;

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.22, 0),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', wireframe: true })
  );
  core.position.y = 1.08;
  core.userData.skipOutline = true;

  const seam = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.075, 6, 16),
    new THREE.MeshBasicMaterial({ color: '#f97316' })
  );
  seam.position.y = 1.05;
  seam.rotation.x = 0.55;
  seam.rotation.y = 0.35;
  seam.userData.skipOutline = true;

  root.add(boulder, core, seam);
  return { root, core };
}

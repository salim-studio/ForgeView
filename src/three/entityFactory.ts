import * as THREE from 'three';
import {
  CameraEntity,
  CharacterEntity,
  LightEntity,
  MaterialAsset,
  PropEntity,
  SceneEntity,
} from '../types/forge';

export interface CharacterRig {
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  torso: THREE.Object3D;
  head: THREE.Object3D;
  colliderWireframe: THREE.LineSegments;
}

export interface EntityHandle {
  id: string;
  kind: SceneEntity['kind'];
  root: THREE.Group;
  primaryMeshes: THREE.Mesh[];
  lightObj?: THREE.DirectionalLight | THREE.PointLight | THREE.SpotLight;
  helperMesh?: THREE.Object3D;
  rig?: CharacterRig;
  dispose: () => void;
}

import { getUnityAlbedoTexture, getUnityNormalTexture } from './proceduralTextures';

export function syncThreeMaterialFromAsset(
  mat: THREE.MeshPhysicalMaterial,
  asset: MaterialAsset,
  forceWireframe = false
): void {
  const mode = asset.renderingMode ?? (asset.opacity < 0.99 ? 'Transparent' : 'Opaque');
  const tiling = asset.tiling ?? [1, 1];
  const offset = asset.offset ?? [0, 0];

  mat.color.set(asset.baseColor);
  if (asset.shader === 'Unlit') {
    mat.emissive.set(asset.baseColor);
    mat.emissiveIntensity = 0.85;
  } else {
    mat.emissive.set(asset.emissive);
    mat.emissiveIntensity = asset.emissiveIntensity;
  }

  mat.roughness = asset.roughness;
  mat.metalness = asset.shader === 'StandardSpecular' ? 0.05 : asset.metalness;
  if (asset.shader === 'StandardSpecular' && asset.specularColor) {
    mat.specularColor.set(asset.specularColor);
    mat.specularIntensity = 1.0;
  } else {
    mat.specularColor.set('#ffffff');
    mat.specularIntensity = asset.specularHighlights === false ? 0 : 1;
  }

  mat.clearcoat = asset.clearcoat;
  mat.envMapIntensity = asset.glossyReflections === false ? 0.1 : 1.0;
  mat.side = asset.doubleSidedGI || mode === 'Cutout' ? THREE.DoubleSide : THREE.FrontSide;
  mat.wireframe = forceWireframe || asset.wireframe;

  if (mode === 'Cutout') {
    mat.transparent = false;
    mat.opacity = 1;
    mat.alphaTest = asset.alphaCutoff ?? 0.5;
    mat.depthWrite = true;
  } else if (mode === 'Fade' || mode === 'Transparent') {
    mat.transparent = true;
    mat.opacity = Math.min(0.95, asset.opacity < 0.99 ? asset.opacity : 0.65);
    mat.alphaTest = 0;
    mat.depthWrite = false;
  } else {
    mat.transparent = asset.opacity < 0.99;
    mat.opacity = asset.opacity;
    mat.alphaTest = 0;
    mat.depthWrite = asset.opacity >= 0.99;
  }

  // Albedo Map + Tiling & Offset
  if (asset.albedoMap && asset.albedoMap !== 'none') {
    if (mat.map) mat.map.dispose();
    mat.map = getUnityAlbedoTexture(asset.albedoMap, tiling, offset);
  } else {
    if (mat.map) mat.map.dispose();
    mat.map = null;
  }

  // Normal Map + Scale + Tiling & Offset
  if (asset.normalMap && asset.normalMap !== 'none') {
    if (mat.normalMap) mat.normalMap.dispose();
    mat.normalMap = getUnityNormalTexture(asset.normalMap, tiling, offset);
    const ns = asset.normalScale ?? 1.0;
    mat.normalScale.set(ns, ns);
  } else {
    if (mat.normalMap) mat.normalMap.dispose();
    mat.normalMap = null;
  }

  mat.needsUpdate = true;
}

export function createThreeMaterial(asset: MaterialAsset): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial();
  syncThreeMaterialFromAsset(mat, asset, false);
  return mat;
}

function buildCharacter(
  entity: CharacterEntity,
  primaryMat: THREE.Material
): { root: THREE.Group; primaryMeshes: THREE.Mesh[]; rig: CharacterRig } {
  const root = new THREE.Group();
  const primaryMeshes: THREE.Mesh[] = [];

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(entity.accentColor),
    roughness: 0.62,
    metalness: 0.35,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: entity.archetype === 'robot' ? 0xdbe2ec : 0xf1ccb0,
    roughness: entity.archetype === 'robot' ? 0.3 : 0.78,
    metalness: entity.archetype === 'robot' ? 0.7 : 0.02,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: entity.archetype === 'robot' ? 0x38bdf8 : 0x000000,
    emissiveIntensity: entity.archetype === 'robot' ? 1.4 : 0,
    roughness: 0.15,
    metalness: 0.85,
  });

  const add = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = root,
    trackPrimary = false
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    if (trackPrimary) primaryMeshes.push(m);
    return m;
  };

  // Legs (pivot at hip y = 0.88 so feet rest flush at y = 0)
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.2, 0.88, 0);
    add(new THREE.BoxGeometry(0.24, 0.72, 0.26), accentMat, 0, -0.36, 0, pivot);
    add(new THREE.BoxGeometry(0.26, 0.18, 0.38), primaryMat, 0, -0.79, 0.06, pivot, true);
    root.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Torso group
  const torso = new THREE.Group();
  torso.position.set(0, 0.88, 0);
  root.add(torso);

  const head = new THREE.Group();
  head.position.set(0, 0.88, 0);
  torso.add(head);

  if (entity.archetype === 'robot') {
    add(new THREE.BoxGeometry(0.76, 0.82, 0.5), primaryMat, 0, 0.44, 0, torso, true);
    add(new THREE.BoxGeometry(0.46, 0.28, 0.08), visorMat, 0, 0.52, 0.26, torso);
    // Head box + antenna pivoted at neck
    add(new THREE.BoxGeometry(0.56, 0.46, 0.48), skinMat, 0, 0.24, 0, head);
    add(new THREE.BoxGeometry(0.46, 0.16, 0.08), visorMat, 0, 0.24, 0.25, head);
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 8), accentMat, 0, 0.6, 0, head);
    add(new THREE.SphereGeometry(0.065, 12, 12), primaryMat, 0, 0.75, 0, head, true);
  } else {
    add(new THREE.BoxGeometry(0.68, 0.78, 0.4), primaryMat, 0, 0.42, 0, torso, true);
    add(new THREE.BoxGeometry(0.7, 0.14, 0.43), accentMat, 0, 0.08, 0, torso); // belt
    if (entity.archetype === 'knight') {
      // Shoulder pauldrons + chest plate + helmet plume
      add(new THREE.SphereGeometry(0.22, 14, 12), accentMat, -0.44, 0.72, 0, torso);
      add(new THREE.SphereGeometry(0.22, 14, 12), accentMat, 0.44, 0.72, 0, torso);
      add(new THREE.BoxGeometry(0.52, 0.52, 0.52), accentMat, 0, 0.2, 0, head);
      add(new THREE.BoxGeometry(0.44, 0.14, 0.1), visorMat, 0, 0.2, 0.25, head);
      add(new THREE.BoxGeometry(0.14, 0.3, 0.42), primaryMat, 0, 0.56, -0.02, head, true);
    } else {
      // Explorer backpack + head + visor
      add(new THREE.BoxGeometry(0.48, 0.52, 0.22), accentMat, 0, 0.46, -0.3, torso);
      add(new THREE.BoxGeometry(0.48, 0.48, 0.46), skinMat, 0, 0.18, 0, head);
      add(new THREE.BoxGeometry(0.52, 0.18, 0.52), primaryMat, 0, 0.44, 0, head, true);
      add(new THREE.BoxGeometry(0.1, 0.09, 0.06), visorMat, -0.1, 0.18, 0.23, head);
      add(new THREE.BoxGeometry(0.1, 0.09, 0.06), visorMat, 0.1, 0.18, 0.23, head);
    }
  }

  // Arms (pivot at shoulder)
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.46, 0.74, 0);
    add(new THREE.BoxGeometry(0.22, 0.62, 0.24), primaryMat, 0, -0.26, 0, pivot, true);
    add(new THREE.BoxGeometry(0.2, 0.16, 0.2), skinMat, 0, -0.62, 0, pivot);
    torso.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Capsule / ColliderHeight wireframe gizmo (driven by Mecanim ColliderHeight curve)
  const colEdges = new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.48, 0.48, 1.0, 12));
  const colliderWireframe = new THREE.LineSegments(
    colEdges,
    new THREE.LineBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.7 })
  );
  colliderWireframe.scale.set(1, 2.2, 1);
  colliderWireframe.position.set(0, 1.1, 0);
  colliderWireframe.visible = false;
  root.add(colliderWireframe);

  return {
    root,
    primaryMeshes,
    rig: { leftArm, rightArm, leftLeg, rightLeg, torso, head, colliderWireframe },
  };
}

function buildProp(
  entity: PropEntity,
  primaryMat: THREE.Material
): { root: THREE.Group; primaryMeshes: THREE.Mesh[] } {
  const root = new THREE.Group();
  const primaryMeshes: THREE.Mesh[] = [];
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2a313b, roughness: 0.36, metalness: 0.82 });
  const timber = new THREE.MeshStandardMaterial({ color: 0x7c5c3e, roughness: 0.85 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xcbe3ff,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.46,
    clearcoat: 1,
    depthWrite: false,
  });

  const add = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    trackPrimary = true
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    root.add(m);
    if (trackPrimary) primaryMeshes.push(m);
    return m;
  };

  switch (entity.propKind) {
    case 'crate':
      add(new THREE.BoxGeometry(1.2, 1.2, 1.2), primaryMat, 0, 0.6, 0);
      add(new THREE.BoxGeometry(1.26, 0.12, 1.26), darkMetal, 0, 1.14, 0, false);
      add(new THREE.BoxGeometry(1.26, 0.12, 1.26), darkMetal, 0, 0.06, 0, false);
      break;
    case 'platform':
      add(new THREE.BoxGeometry(3.2, 0.36, 3.2), primaryMat, 0, -0.18, 0);
      add(new THREE.BoxGeometry(3.28, 0.08, 3.28), darkMetal, 0, -0.02, 0, false);
      break;
    case 'wall':
      add(new THREE.BoxGeometry(4.2, 2.6, 0.42), primaryMat, 0, 1.3, 0);
      add(new THREE.BoxGeometry(4.28, 0.14, 0.5), darkMetal, 0, 2.65, 0, false);
      break;
    case 'pillar':
      add(new THREE.BoxGeometry(0.95, 0.28, 0.95), darkMetal, 0, 0.14, 0, false);
      add(new THREE.CylinderGeometry(0.34, 0.38, 3.2, 20), primaryMat, 0, 1.88, 0);
      add(new THREE.BoxGeometry(0.95, 0.24, 0.95), darkMetal, 0, 3.6, 0, false);
      break;
    case 'arch':
      add(new THREE.BoxGeometry(0.9, 3.4, 0.9), primaryMat, -1.9, 1.7, 0);
      add(new THREE.BoxGeometry(0.9, 3.4, 0.9), primaryMat, 1.9, 1.7, 0);
      add(new THREE.BoxGeometry(4.9, 0.72, 1.05), primaryMat, 0, 3.72, 0);
      add(new THREE.BoxGeometry(5.05, 0.14, 1.15), darkMetal, 0, 4.14, 0, false);
      break;
    case 'tree':
      add(new THREE.CylinderGeometry(0.18, 0.28, 1.6, 10), timber, 0, 0.8, 0, false);
      add(new THREE.DodecahedronGeometry(1.15, 1), primaryMat, 0, 2.35, 0);
      add(new THREE.DodecahedronGeometry(0.82, 1), primaryMat, 0.52, 2.8, 0.28);
      add(new THREE.DodecahedronGeometry(0.75, 1), primaryMat, -0.45, 2.65, -0.2);
      break;
    case 'rock':
      add(new THREE.DodecahedronGeometry(0.95, 0), primaryMat, 0, 0.65, 0);
      add(new THREE.DodecahedronGeometry(0.55, 0), primaryMat, 0.7, 0.4, 0.25);
      break;
    case 'coin': {
      const coin = add(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 24), primaryMat, 0, 0, 0);
      coin.rotation.x = Math.PI / 2;
      break;
    }
    case 'pavilion':
      add(new THREE.BoxGeometry(9.0, 0.28, 6.8), primaryMat, 0, 0.14, 0);
      add(new THREE.BoxGeometry(6.6, 2.7, 0.36), primaryMat, 0, 1.63, -2.55);
      add(new THREE.BoxGeometry(0.36, 2.7, 4.4), primaryMat, 3.12, 1.63, -0.5);
      add(new THREE.BoxGeometry(6.2, 2.6, 0.08), glass, -0.1, 1.6, 1.9, false);
      add(new THREE.BoxGeometry(9.6, 0.34, 7.2), primaryMat, 0, 3.15, -0.2);
      add(new THREE.BoxGeometry(9.7, 0.12, 7.3), darkMetal, 0, 3.38, -0.2, false);
      for (let i = 0; i < 4; i += 1) {
        add(new THREE.CylinderGeometry(0.11, 0.11, 2.7, 12), darkMetal, -3.2 + i * 2.1, 1.63, 1.9, false);
      }
      break;
    case 'vehicle': {
      const shape = new THREE.Shape();
      shape.moveTo(-2.5, 0.34);
      shape.lineTo(2.5, 0.3);
      shape.lineTo(2.6, 0.64);
      shape.quadraticCurveTo(2.45, 0.94, 1.6, 1.02);
      shape.lineTo(0.8, 1.12);
      shape.lineTo(-1.1, 1.14);
      shape.lineTo(-2.35, 1.04);
      shape.closePath();
      const bodyGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 1.95,
        bevelEnabled: true,
        bevelThickness: 0.12,
        bevelSize: 0.06,
        bevelSegments: 3,
      });
      bodyGeo.translate(0, 0, -0.975);
      add(bodyGeo, primaryMat, 0, 0, 0);
      add(new THREE.BoxGeometry(2.1, 0.56, 1.56), glass, -0.2, 1.32, 0, false);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.9 });
      const coords: [number, number][] = [
        [1.55, 1.0],
        [1.55, -1.0],
        [-1.55, 1.0],
        [-1.55, -1.0],
      ];
      for (const [wx, wz] of coords) {
        const w = add(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 22), wheelMat, wx, 0.42, wz, false);
        w.rotation.x = Math.PI / 2;
      }
      break;
    }
  }

  return { root, primaryMeshes };
}

function buildLight(entity: LightEntity): {
  root: THREE.Group;
  lightObj: THREE.DirectionalLight | THREE.PointLight | THREE.SpotLight;
  helperMesh: THREE.Group;
} {
  const root = new THREE.Group();
  const color = new THREE.Color(entity.color);
  const intensity = entity.enabled ? entity.intensity : 0;

  let lightObj: THREE.DirectionalLight | THREE.PointLight | THREE.SpotLight;
  if (entity.lightKind === 'directional') {
    const dir = new THREE.DirectionalLight(color, intensity);
    dir.castShadow = entity.castShadow;
    dir.shadow.mapSize.set(2048, 2048);
    dir.shadow.camera.left = -14;
    dir.shadow.camera.right = 14;
    dir.shadow.camera.top = 14;
    dir.shadow.camera.bottom = -14;
    dir.shadow.camera.near = 1;
    dir.shadow.camera.far = 48;
    dir.shadow.bias = -0.0005;
    dir.shadow.normalBias = 0.02;
    lightObj = dir;
  } else if (entity.lightKind === 'spot') {
    const spot = new THREE.SpotLight(color, intensity * 2.5, entity.distance, Math.PI / 4, 0.45, 2);
    spot.castShadow = entity.castShadow;
    lightObj = spot;
  } else {
    const pt = new THREE.PointLight(color, intensity, entity.distance, 1.6);
    pt.castShadow = false;
    lightObj = pt;
  }
  root.add(lightObj);

  const helperMesh = new THREE.Group();
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 12),
    new THREE.MeshBasicMaterial({ color: entity.enabled ? color : 0x6b7280, wireframe: true })
  );
  helperMesh.add(bulb);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 10),
    new THREE.MeshBasicMaterial({ color: entity.enabled ? color : 0x6b7280 })
  );
  helperMesh.add(core);
  // Clickable pick proxy
  const pick = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  helperMesh.add(pick);
  root.add(helperMesh);

  return { root, lightObj, helperMesh };
}

function buildCameraHelper(entity: CameraEntity): {
  root: THREE.Group;
  helperMesh: THREE.Group;
} {
  const root = new THREE.Group();
  const helperMesh = new THREE.Group();
  const bodyMat = new THREE.MeshBasicMaterial({ color: 0x2563eb });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x2563eb, wireframe: true });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.65), bodyMat);
  helperMesh.add(body);
  const lens = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.72, 4), wireMat);
  lens.rotation.x = Math.PI / 2;
  lens.rotation.y = Math.PI / 4;
  lens.position.z = -0.62;
  helperMesh.add(lens);
  const pick = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.75, 1.25),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  helperMesh.add(pick);

  root.add(helperMesh);
  void entity;
  return { root, helperMesh };
}

export function buildEntityHandle(
  entity: SceneEntity,
  materialsMap: Map<string, THREE.MeshPhysicalMaterial>
): EntityHandle {
  const defaultMat = new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, roughness: 0.65, metalness: 0.1 });

  let root: THREE.Group;
  let primaryMeshes: THREE.Mesh[] = [];
  let lightObj: THREE.DirectionalLight | THREE.PointLight | THREE.SpotLight | undefined;
  let helperMesh: THREE.Object3D | undefined;
  let rig: CharacterRig | undefined;

  if (entity.kind === 'character') {
    const mat = materialsMap.get(entity.materialId) ?? defaultMat;
    const built = buildCharacter(entity, mat);
    root = built.root;
    primaryMeshes = built.primaryMeshes;
    rig = built.rig;
  } else if (entity.kind === 'prop') {
    const mat = materialsMap.get(entity.materialId) ?? defaultMat;
    const built = buildProp(entity, mat);
    root = built.root;
    primaryMeshes = built.primaryMeshes;
  } else if (entity.kind === 'light') {
    const built = buildLight(entity);
    root = built.root;
    lightObj = built.lightObj;
    helperMesh = built.helperMesh;
  } else {
    const built = buildCameraHelper(entity);
    root = built.root;
    helperMesh = built.helperMesh;
  }

  root.userData.entityId = entity.id;
  root.traverse((child) => {
    child.userData.entityId = entity.id;
  });

  applyEntityTransform(root, entity);
  root.visible = entity.visible;

  return {
    id: entity.id,
    kind: entity.kind,
    root,
    primaryMeshes,
    lightObj,
    helperMesh,
    rig,
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
      defaultMat.dispose();
    },
  };
}

export function applyEntityTransform(obj: THREE.Object3D, entity: SceneEntity): void {
  obj.position.set(...entity.transform.position);
  obj.rotation.set(
    THREE.MathUtils.degToRad(entity.transform.rotation[0]),
    THREE.MathUtils.degToRad(entity.transform.rotation[1]),
    THREE.MathUtils.degToRad(entity.transform.rotation[2])
  );
  obj.scale.set(...entity.transform.scale);
}

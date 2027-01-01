import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FACTORY_GRID_SIZE } from '../data/factoryCatalog';
import {
  FactoryBlockItem,
  FactoryDirection,
  FactoryElement,
  FactoryTile,
} from '../types/factory';

interface Factory3DViewportProps {
  tiles: FactoryTile[];
  items: FactoryBlockItem[];
  elementsMap: Map<string, FactoryElement>;
  selectedCoord: { x: number; z: number } | null;
  onTileClick: (x: number, z: number) => void;
}

function dirToAngle(dir: FactoryDirection): number {
  switch (dir) {
    case 'N':
      return 0;
    case 'E':
      return -Math.PI / 2;
    case 'S':
      return Math.PI;
    case 'W':
      return Math.PI / 2;
  }
}

function buildMachineMesh(tile: FactoryTile, elementsMap: Map<string, FactoryElement>): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.55, metalness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#0284C7', emissiveIntensity: 0.45, roughness: 0.35 });

  if (tile.type === 'belt') {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.86), new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.7 }));
    bed.position.y = 0.06;
    bed.receiveShadow = true;
    g.add(bed);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 3), accentMat);
    arrow.rotation.x = -Math.PI / 2;
    arrow.position.set(0, 0.14, -0.05);
    g.add(arrow);
  } else if (tile.type === 'source') {
    const elem = elementsMap.get(tile.sourceElementId ?? 'fire');
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.42, 8), baseMat);
    ped.position.y = 0.21;
    ped.castShadow = true;
    g.add(ped);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({
        color: elem?.color ?? '#EF4444',
        emissive: elem?.emissive ?? '#DC2626',
        emissiveIntensity: 0.75,
        roughness: 0.2,
      })
    );
    crystal.position.y = 0.62;
    crystal.name = 'spin-node';
    g.add(crystal);
  } else if (tile.type === 'combiner') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.28, 0.9), baseMat);
    plinth.position.y = 0.14;
    plinth.castShadow = true;
    g.add(plinth);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.3, 0.07, 10, 24),
      new THREE.MeshStandardMaterial({ color: '#A855F7', emissive: '#7C3AED', emissiveIntensity: 0.55, metalness: 0.6, roughness: 0.25 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.44;
    ring.name = 'spin-node';
    g.add(ring);
  } else if (tile.type === 'splitter') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.34, 0.84), new THREE.MeshStandardMaterial({ color: '#0F766E', roughness: 0.45 }));
    box.position.y = 0.17;
    box.castShadow = true;
    g.add(box);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.25, 0.6), accentMat);
    fin.position.y = 0.4;
    g.add(fin);
  } else if (tile.type === 'pusher') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 0.84), baseMat);
    frame.position.y = 0.12;
    g.add(frame);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.28, 0.24), new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.35 }));
    head.position.set(0, 0.34, -0.18);
    g.add(head);
  } else if (tile.type === 'gravity_pad') {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.14, 18), new THREE.MeshStandardMaterial({ color: '#0EA5E9', emissive: '#38BDF8', emissiveIntensity: 0.85 }));
    pad.position.y = 0.07;
    g.add(pad);
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.36, 20), new THREE.MeshBasicMaterial({ color: '#E0F2FE', side: THREE.DoubleSide }));
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.16;
    g.add(halo);
  } else if (tile.type === 'collector') {
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.48, 6), new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.7, roughness: 0.28 }));
    vault.position.y = 0.24;
    vault.castShadow = true;
    g.add(vault);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 20), new THREE.MeshStandardMaterial({ color: '#F59E0B', emissive: '#D97706', emissiveIntensity: 0.6 }));
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.54;
    g.add(crown);
  } else if (tile.type === 'waka_station') {
    const matPost = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.08, 16), new THREE.MeshStandardMaterial({ color: '#FDE68A', roughness: 0.6 }));
    matPost.position.y = 0.04;
    g.add(matPost);
    // Cute Waka helper figurine
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.2, 6, 10), new THREE.MeshStandardMaterial({ color: '#FB923C', roughness: 0.4 }));
    body.position.y = 0.3;
    body.castShadow = true;
    body.name = 'bob-node';
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#111827' });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), eyeMat);
    eyeL.position.set(-0.07, 0.08, -0.16);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.07;
    body.add(eyeL, eyeR);
    g.add(body);
  }

  g.rotation.y = dirToAngle(tile.dir);
  return g;
}

export function Factory3DViewport({
  tiles,
  items,
  elementsMap,
  selectedCoord,
  onTileClick,
}: Factory3DViewportProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const tilesRef = useRef(tiles);
  tilesRef.current = tiles;
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const elemRef = useRef(elementsMap);
  elemRef.current = elementsMap;
  const selectedRef = useRef(selectedCoord);
  selectedRef.current = selectedCoord;
  const onClickRef = useRef(onTileClick);
  onClickRef.current = onTileClick;

  const machineLayerRef = useRef<THREE.Group | null>(null);
  const itemLayerRef = useRef<THREE.Group | null>(null);
  const itemMeshesRef = useRef<Map<string, THREE.Mesh>>(new Map());

  // Initialize Three.js Scene once
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth || 720, host.clientHeight || 480);
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EBF2F7');
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(
      42,
      (host.clientWidth || 720) / (host.clientHeight || 480),
      0.1,
      120
    );
    camera.position.set(10.5, 11.5, 12.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0, 0);
    controls.maxPolarAngle = Math.PI * 0.46;

    scene.add(new THREE.AmbientLight('#ffffff', 0.85));
    const sun = new THREE.DirectionalLight('#fff6e5', 1.3);
    sun.position.set(10, 16, 9);
    sun.castShadow = true;
    scene.add(sun);

    const half = (FACTORY_GRID_SIZE - 1) / 2;
    const gridGroup = new THREE.Group();
    const tileGeo = new THREE.BoxGeometry(0.94, 0.14, 0.94);
    const matA = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.8 });
    const matB = new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.8 });

    const pickMeshes: THREE.Mesh[] = [];
    for (let x = 0; x < FACTORY_GRID_SIZE; x++) {
      for (let z = 0; z < FACTORY_GRID_SIZE; z++) {
        const cell = new THREE.Mesh(tileGeo, (x + z) % 2 === 0 ? matA : matB);
        cell.position.set(x - half, -0.07, z - half);
        cell.receiveShadow = true;
        cell.userData = { gx: x, gz: z };
        gridGroup.add(cell);
        pickMeshes.push(cell);
      }
    }
    scene.add(gridGroup);

    const cursorMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.5, 4),
      new THREE.MeshBasicMaterial({ color: '#2563EB', side: THREE.DoubleSide })
    );
    cursorMesh.rotation.x = -Math.PI / 2;
    cursorMesh.rotation.z = Math.PI / 4;
    cursorMesh.position.y = 0.02;
    cursorMesh.visible = false;
    scene.add(cursorMesh);

    const machineLayer = new THREE.Group();
    const itemLayer = new THREE.Group();
    scene.add(machineLayer);
    scene.add(itemLayer);
    machineLayerRef.current = machineLayer;
    itemLayerRef.current = itemLayer;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPt = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPt = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y) > 5) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickMeshes, false);
      if (hits.length > 0) {
        const { gx, gz } = hits[0].object.userData as { gx: number; gz: number };
        onClickRef.current(gx, gz);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const t = now * 0.001;

      machineLayer.traverse((obj) => {
        if (obj.name === 'spin-node') obj.rotation.y = t * 1.8;
        if (obj.name === 'bob-node') obj.position.y = 0.3 + Math.abs(Math.sin(t * 4)) * 0.08;
      });

      // Sync moving element blocks
      const currentItems = itemsRef.current;
      const activeIds = new Set(currentItems.map((it) => it.id));
      for (const [id, mesh] of itemMeshesRef.current.entries()) {
        if (!activeIds.has(id)) {
          itemLayer.remove(mesh);
          mesh.geometry.dispose();
          (mesh.material as THREE.Material).dispose();
          itemMeshesRef.current.delete(id);
        }
      }
      for (const it of currentItems) {
        let mesh = itemMeshesRef.current.get(it.id);
        const elem = elemRef.current.get(it.elementId);
        if (!mesh) {
          const geo = elem?.legendary
            ? new THREE.OctahedronGeometry(0.24, 0)
            : new THREE.BoxGeometry(0.36, 0.36, 0.36);
          const mat = new THREE.MeshStandardMaterial({
            color: elem?.color ?? '#2563EB',
            emissive: elem?.emissive ?? '#1D4ED8',
            emissiveIntensity: elem?.legendary ? 0.9 : 0.35,
            roughness: 0.28,
            metalness: elem?.legendary ? 0.7 : 0.2,
          });
          mesh = new THREE.Mesh(geo, mat);
          mesh.castShadow = true;
          itemLayer.add(mesh);
          itemMeshesRef.current.set(it.id, mesh);
        }
        const ix = THREE.MathUtils.lerp(it.prevX, it.x, Math.min(1, it.progress)) - half;
        const iz = THREE.MathUtils.lerp(it.prevZ, it.z, Math.min(1, it.progress)) - half;
        const jumpDist = Math.hypot(it.x - it.prevX, it.z - it.prevZ);
        const arc = jumpDist > 1.3 ? Math.sin(Math.min(1, it.progress) * Math.PI) * 0.95 : 0;
        mesh.position.set(ix, 0.32 + arc, iz);
        mesh.rotation.y = t * (elem?.legendary ? 2.4 : 0.9);
      }

      const sel = selectedRef.current;
      if (sel) {
        cursorMesh.visible = true;
        cursorMesh.position.set(sel.x - half, 0.03, sel.z - half);
      } else {
        cursorMesh.visible = false;
      }

      controls.update();
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || 720;
      const h = host.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      tileGeo.dispose();
      matA.dispose();
      matB.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, []);

  // Rebuild placed machines whenever tiles array updates
  useEffect(() => {
    const layer = machineLayerRef.current;
    if (!layer) return;
    while (layer.children.length > 0) {
      const child = layer.children[0];
      layer.remove(child);
    }
    const half = (FACTORY_GRID_SIZE - 1) / 2;
    for (const tile of tiles) {
      const mesh = buildMachineMesh(tile, elementsMap);
      mesh.position.set(tile.x - half, 0, tile.z - half);
      layer.add(mesh);
    }
  }, [tiles, elementsMap]);

  return (
    <div
      ref={hostRef}
      className="w-full h-full min-h-[430px] rounded-xl overflow-hidden border border-[#E2E5EA] bg-[#EBF2F7]"
    />
  );
}

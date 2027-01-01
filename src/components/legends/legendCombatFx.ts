import * as THREE from 'three';

export interface FloatingPopup3D {
  sprite: THREE.Sprite;
  age: number;
  maxAge: number;
  vy: number;
}

export interface EnemyHealthBar3D {
  group: THREE.Group;
  fill: THREE.Mesh;
  maxWidth: number;
  update: (hp: number, maxHp: number, camPos: THREE.Vector3) => void;
}

const popupTexCache = new Map<string, THREE.CanvasTexture>();

function getPopupTexture(text: string, colorHex: string): THREE.CanvasTexture {
  const key = `${text}|${colorHex}`;
  const cached = popupTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.font = '900 54px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.92)';
  ctx.strokeText(text, 128, 48);
  ctx.fillStyle = colorHex;
  ctx.fillText(text, 128, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (popupTexCache.size > 160) {
    const firstKey = popupTexCache.keys().next().value;
    if (firstKey) {
      popupTexCache.get(firstKey)?.dispose();
      popupTexCache.delete(firstKey);
    }
  }
  popupTexCache.set(key, tex);
  return tex;
}

/**
 * Lightweight shared combat FX helpers:
 * - Cached burst materials (prevents GPU material leaks during long sessions)
 * - Floating 3D damage / reward / parry popups
 * - Clean diegetic world-space enemy HP bars
 */
export class FloatingPopupPool {
  private popups: FloatingPopup3D[] = [];
  private burstMats = new Map<string, THREE.MeshBasicMaterial>();

  constructor(private scene: THREE.Scene) {}

  getBurstMaterial(colorHex: string): THREE.MeshBasicMaterial {
    let mat = this.burstMats.get(colorHex);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: colorHex });
      this.burstMats.set(colorHex, mat);
    }
    return mat;
  }

  spawnPopup(x: number, y: number, z: number, text: string, colorHex = '#fef08a', scale = 2.1): void {
    const tex = getPopupTexture(text, colorHex);
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(x + (Math.random() - 0.5) * 0.6, y, z + (Math.random() - 0.5) * 0.6);
    sprite.scale.set(scale * 2.2, scale * 0.85, 1);
    sprite.renderOrder = 20;
    sprite.userData.skipOutline = true;
    this.scene.add(sprite);
    this.popups.push({ sprite, age: 0, maxAge: 0.88, vy: 3.8 });
  }

  update(dt: number): void {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.age += dt;
      const t = p.age / p.maxAge;
      p.sprite.position.y += p.vy * dt;
      p.vy *= Math.pow(0.18, dt);
      const mat = p.sprite.material as THREE.SpriteMaterial;
      mat.opacity = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 0.8);
      if (p.age >= p.maxAge) {
        this.scene.remove(p.sprite);
        mat.dispose();
        this.popups.splice(i, 1);
      }
    }
  }

  dispose(): void {
    for (const p of this.popups) {
      this.scene.remove(p.sprite);
      (p.sprite.material as THREE.SpriteMaterial).dispose();
    }
    this.popups = [];
    this.burstMats.forEach((m) => m.dispose());
    this.burstMats.clear();
  }
}

const hpBgGeo = new THREE.PlaneGeometry(1, 0.22);
const hpFillGeo = new THREE.PlaneGeometry(1, 0.14);

export function createEnemyHealthBar3D(width = 1.9, yOffset = 2.8): EnemyHealthBar3D {
  const group = new THREE.Group();
  group.position.y = yOffset;
  group.visible = false;
  group.userData.skipOutline = true;

  const bgMat = new THREE.MeshBasicMaterial({
    color: '#020617',
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthTest: false,
  });
  const bg = new THREE.Mesh(hpBgGeo, bgMat);
  bg.scale.set(width + 0.12, 1, 1);
  bg.renderOrder = 10;
  bg.userData.skipOutline = true;

  const fillMat = new THREE.MeshBasicMaterial({
    color: '#ef4444',
    side: THREE.DoubleSide,
    depthTest: false,
  });
  const fill = new THREE.Mesh(hpFillGeo, fillMat);
  fill.position.z = 0.01;
  fill.renderOrder = 11;
  fill.userData.skipOutline = true;

  group.add(bg, fill);

  return {
    group,
    fill,
    maxWidth: width,
    update(hp: number, maxHp: number, camPos: THREE.Vector3) {
      const ratio = Math.max(0.001, Math.min(1, hp / Math.max(1, maxHp)));
      const show = hp > 0 && hp < maxHp;
      group.visible = show;
      if (!show) return;
      fill.scale.set(width * ratio, 1, 1);
      fill.position.x = -width * (1 - ratio) * 0.5;
      (fill.material as THREE.MeshBasicMaterial).color.set(
        ratio > 0.5 ? '#22c55e' : ratio > 0.25 ? '#facc15' : '#ef4444'
      );
      group.lookAt(camPos);
    },
  };
}

/** Spinning golden targeting chevron hovering above the Z-Locked monster or boss. */
export function buildZLockReticle3D(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide });
  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mat);
  diamond.position.y = 0.85;
  diamond.userData.skipOutline = true;

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.08, 6, 20), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
  ring.rotation.x = Math.PI / 2;
  ring.userData.skipOutline = true;

  g.add(diamond, ring);
  g.visible = false;
  g.userData.skipOutline = true;
  return g;
}

export interface WetnessController {
  setWetness: (amount: number) => void;
}

/**
 * Tracks a hero's original PBR colors/roughness/metalness so entering water darkens
 * clothing/skin and adds glossy specular wet highlights that fade smoothly as they dry.
 */
export function createWetnessController(root: THREE.Object3D): WetnessController {
  interface Entry {
    mat: THREE.MeshStandardMaterial;
    baseColor: THREE.Color;
    baseRough: number;
    baseMetal: number;
  }
  const seen = new Set<THREE.Material>();
  const entries: Entry[] = [];
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const orig = (obj.userData?.origMaterial as THREE.Material | undefined) ?? (obj.material as THREE.Material);
    if (orig instanceof THREE.MeshStandardMaterial && !seen.has(orig)) {
      seen.add(orig);
      entries.push({
        mat: orig,
        baseColor: orig.color.clone(),
        baseRough: orig.roughness,
        baseMetal: orig.metalness,
      });
    }
  });
  let lastWet = -1;
  return {
    setWetness(rawAmount: number) {
      const wet = Math.max(0, Math.min(1, rawAmount));
      if (Math.abs(wet - lastWet) < 0.015) return;
      lastWet = wet;
      for (const e of entries) {
        // Darken soaked cloth/skin & drop roughness sharply for wet glistening sheen
        e.mat.color.copy(e.baseColor).multiplyScalar(1 - wet * 0.28);
        e.mat.roughness = Math.max(0.12, e.baseRough * (1 - wet * 0.72));
        e.mat.metalness = Math.min(1, e.baseMetal + wet * 0.14);
      }
    },
  };
}

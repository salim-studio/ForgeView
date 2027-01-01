import * as THREE from 'three';

export type LegendArtStyle = 'anime' | 'manga' | 'ue5' | 'cyber' | 'watercolor' | 'retro';

export interface ArtStyleMeta {
  id: LegendArtStyle;
  label: string;
  labelAr: string;
  tag: string;
  accent: string;
  bgTint: string;
  exposure: number;
  fogTint?: string;
  ambientBoost: number;
  outlineWidth: number;
  outlineColor: string;
}

export const LEGEND_ART_STYLES: ArtStyleMeta[] = [
  {
    id: 'anime',
    label: 'Anime Cel',
    labelAr: 'أنيمي سيل-شيد',
    tag: 'CEL',
    accent: '#38BDF8',
    bgTint: '#0EA5E9',
    exposure: 0.94,
    ambientBoost: 0.9,
    outlineWidth: 0.042,
    outlineColor: '#09090b',
  },
  {
    id: 'manga',
    label: 'Manga Ink',
    labelAr: 'مانغا حبر وورق',
    tag: 'INK',
    accent: '#EF4444',
    bgTint: '#F5EFE0',
    exposure: 0.96,
    fogTint: '#efe8d6',
    ambientBoost: 0.92,
    outlineWidth: 0.062,
    outlineColor: '#0a0a0c',
  },
  {
    id: 'ue5',
    label: 'Ultra PBR',
    labelAr: 'واقعي 3D PBR',
    tag: 'PBR',
    accent: '#FACC15',
    bgTint: '#111827',
    exposure: 0.96,
    ambientBoost: 0.94,
    outlineWidth: 0,
    outlineColor: '#000000',
  },
  {
    id: 'cyber',
    label: 'Cyber Neon',
    labelAr: 'سايبر نيون',
    tag: 'NEO',
    accent: '#EC4899',
    bgTint: '#1E1B4B',
    exposure: 1.0,
    fogTint: '#2e1065',
    ambientBoost: 0.86,
    outlineWidth: 0.036,
    outlineColor: '#22d3ee',
  },
  {
    id: 'watercolor',
    label: 'Ghibli Paint',
    labelAr: 'ألوان مائية جيبلي',
    tag: 'ART',
    accent: '#34D399',
    bgTint: '#FEF3C7',
    exposure: 0.94,
    fogTint: '#fdecc8',
    ambientBoost: 0.9,
    outlineWidth: 0.025,
    outlineColor: '#453528',
  },
  {
    id: 'retro',
    label: '90s Arcade',
    labelAr: 'أركيد التسعينات',
    tag: 'CRT',
    accent: '#FB923C',
    bgTint: '#1C1917',
    exposure: 0.96,
    ambientBoost: 0.9,
    outlineWidth: 0.02,
    outlineColor: '#111827',
  },
];

let cachedToonRamp3: THREE.DataTexture | null = null;
let cachedToonRamp4: THREE.DataTexture | null = null;

function getToonGradient(bands: 3 | 4): THREE.DataTexture {
  if (bands === 3 && cachedToonRamp3) return cachedToonRamp3;
  if (bands === 4 && cachedToonRamp4) return cachedToonRamp4;
  const data =
    bands === 3
      ? new Uint8Array([
          62, 62, 62, 255,
          148, 148, 148, 255,
          228, 228, 228, 255,
        ])
      : new Uint8Array([
          44, 44, 44, 255,
          112, 112, 112, 255,
          176, 176, 176, 255,
          232, 232, 232, 255,
        ]);
  const tex = new THREE.DataTexture(data, bands, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  if (bands === 3) cachedToonRamp3 = tex;
  else cachedToonRamp4 = tex;
  return tex;
}

function toMangaGray(color: THREE.Color): THREE.Color {
  const lum = color.r * 0.299 + color.g * 0.587 + color.b * 0.114;
  // Crisp manga contrast curve with warm cream paper highlights
  const stepped = lum > 0.62 ? 0.96 : lum > 0.34 ? 0.58 : 0.14;
  // Preserve vivid crimson accents slightly for manga focal drama
  if (color.r > 0.72 && color.g < 0.35 && color.b < 0.45) {
    return new THREE.Color('#dc2626');
  }
  return new THREE.Color(stepped * 0.98, stepped * 0.95, stepped * 0.89);
}

function boostSaturation(color: THREE.Color, mult = 1.16): THREE.Color {
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  const out = new THREE.Color();
  out.setHSL(hsl.h, Math.min(1, hsl.s * mult), Math.min(0.84, Math.max(0.08, hsl.l * 0.96)));
  return out;
}

function cyberTint(color: THREE.Color): THREE.Color {
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  // Shift hues toward cyan/electric violet/magenta spectrum
  const targetH = hsl.h > 0.2 && hsl.h < 0.58 ? 0.52 : 0.86;
  const out = new THREE.Color();
  out.setHSL(hsl.h * 0.45 + targetH * 0.55, Math.min(1, Math.max(0.45, hsl.s * 1.25)), Math.min(0.82, hsl.l));
  return out;
}

function pastelGhibli(color: THREE.Color): THREE.Color {
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  const out = new THREE.Color();
  out.setHSL(hsl.h, Math.min(0.75, hsl.s * 0.9), Math.min(0.84, hsl.l * 0.98 + 0.03));
  return out;
}

/**
 * Applies live Anime Cel / Manga Ink / Cyber Neon / Watercolor / Retro / UE5 PBR
 * shader styling + inverted-hull ink outlines directly across a Three.js scene.
 */
export function applyArtStyleToScene(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  style: LegendArtStyle,
  sun: THREE.DirectionalLight,
  hemi: THREE.HemisphereLight,
  _baseFogColor?: THREE.Color
): void {
  const meta = LEGEND_ART_STYLES.find((s) => s.id === style) ?? LEGEND_ART_STYLES[0];
  renderer.toneMappingExposure = meta.exposure;
  sun.intensity = sun.userData.baseIntensity
    ? (sun.userData.baseIntensity as number) * meta.ambientBoost
    : sun.intensity;
  hemi.intensity = (hemi.userData.baseIntensity ? (hemi.userData.baseIntensity as number) : 0.85) * meta.ambientBoost;

  scene.fog = null;

  // Clear previously attached dynamic outlines and dispose stale outline material
  const staleOutlines: THREE.Object3D[] = [];
  const staleOutlineMats = new Set<THREE.Material>();
  scene.traverse((obj) => {
    if (obj.userData?.isStyleOutline) {
      staleOutlines.push(obj);
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.Material) {
        staleOutlineMats.add(obj.material);
      }
    }
  });
  staleOutlines.forEach((o) => o.parent?.remove(o));
  staleOutlineMats.forEach((m) => m.dispose());

  const outlineMat =
    meta.outlineWidth > 0
      ? new THREE.MeshBasicMaterial({
          color: meta.outlineColor,
          side: THREE.BackSide,
        })
      : null;

  const gradientMap = getToonGradient(style === 'manga' ? 3 : 4);

  const meshes: THREE.Mesh[] = [];
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh && !obj.userData?.isStyleOutline) {
      meshes.push(obj);
    }
  });

  for (const mesh of meshes) {
    // Skip sky dome & custom shader meshes
    if (mesh.material instanceof THREE.ShaderMaterial || mesh.userData?.isSkyDome) {
      mesh.visible = style !== 'manga' || !mesh.userData?.isSkyDome;
      continue;
    }
    const baseMat = (mesh.userData.origMaterial as THREE.Material | undefined) ?? (mesh.material as THREE.Material);
    if (!mesh.userData.origMaterial) {
      mesh.userData.origMaterial = baseMat;
    }

    // Preserve animated water / light-shaft / wind-sway shader materials across style toggles
    if (mesh.userData?.preserveShader || baseMat.userData?.preserveShader) {
      mesh.material = baseMat;
      continue;
    }

    // Dispose previously cloned style material before replacing (never dispose origMaterial)
    if (mesh.material instanceof THREE.Material && mesh.material !== baseMat && mesh.userData?.isClonedStyleMat) {
      mesh.material.dispose();
      mesh.userData.isClonedStyleMat = false;
    }

    if (style === 'ue5') {
      mesh.material = baseMat;
      continue;
    }

    if (baseMat instanceof THREE.MeshBasicMaterial) {
      const cloned = baseMat.clone();
      if (style === 'manga') cloned.color.copy(toMangaGray(baseMat.color));
      else if (style === 'cyber') cloned.color.copy(cyberTint(baseMat.color));
      else if (style === 'anime') cloned.color.copy(boostSaturation(baseMat.color, 1.18));
      mesh.material = cloned;
      mesh.userData.isClonedStyleMat = true;
      continue;
    }

    if (baseMat instanceof THREE.MeshStandardMaterial || baseMat instanceof THREE.MeshPhysicalMaterial) {
      if (style === 'anime' || style === 'manga' || style === 'watercolor') {
        const toon = new THREE.MeshToonMaterial({
          color: baseMat.vertexColors
            ? style === 'manga'
              ? new THREE.Color('#d8d4c8')
              : baseMat.color.clone()
            : style === 'manga'
              ? toMangaGray(baseMat.color)
              : style === 'anime'
                ? boostSaturation(baseMat.color, 1.24)
                : pastelGhibli(baseMat.color),
          vertexColors: baseMat.vertexColors,
          map: style === 'manga' ? null : baseMat.map ?? null,
          bumpMap: baseMat.bumpMap ?? null,
          bumpScale: baseMat.bumpScale ?? 0.08,
          alphaMap: baseMat.alphaMap ?? null,
          alphaTest: baseMat.alphaTest ?? 0,
          gradientMap,
          transparent: baseMat.transparent,
          opacity: baseMat.opacity,
          side: baseMat.side,
          emissive:
            style === 'manga'
              ? new THREE.Color('#000000')
              : baseMat.emissive
                ? baseMat.emissive.clone()
                : new THREE.Color('#000000'),
          emissiveIntensity: style === 'manga' ? 0 : Math.min(1.1, (baseMat.emissiveIntensity || 0) * 1.1),
        });
        mesh.material = toon;
        mesh.userData.isClonedStyleMat = true;
      } else {
        const stylized = baseMat.clone();
        if (style === 'cyber') {
          stylized.color.copy(cyberTint(baseMat.color));
          stylized.emissive.copy(cyberTint(baseMat.color));
          stylized.emissiveIntensity = Math.max(0.28, baseMat.emissiveIntensity * 1.25);
          stylized.metalness = Math.min(1, baseMat.metalness + 0.3);
          stylized.roughness = Math.max(0.15, baseMat.roughness * 0.65);
        } else if (style === 'retro') {
          stylized.color.copy(boostSaturation(baseMat.color, 1.18));
        }
        mesh.material = stylized;
        mesh.userData.isClonedStyleMat = true;
      }

      // Attach crisp inverted-hull ink outline to character/prop meshes (skip instanced scenery, huge floors, and FX)
      if (
        outlineMat &&
        !(mesh instanceof THREE.InstancedMesh) &&
        !mesh.userData?.skipOutline &&
        mesh.geometry
      ) {
        mesh.geometry.computeBoundingSphere();
        const radius = mesh.geometry.boundingSphere?.radius ?? 1;
        if (radius > 0.12 && radius < 4.8) {
          const outline = new THREE.Mesh(mesh.geometry, outlineMat);
          outline.scale.setScalar(1 + meta.outlineWidth);
          outline.userData.isStyleOutline = true;
          mesh.add(outline);
        }
      }
    }
  }

  // Set paper background cleanly for Manga Ink mode
  if (style === 'manga') {
    scene.background = new THREE.Color('#f5efe0');
  } else if (style === 'cyber') {
    scene.background = new THREE.Color('#090418');
  } else {
    scene.background = null;
  }
}

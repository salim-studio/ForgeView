import { SF_MK_BANNER_IMAGE } from '../data/streetFighterRoster';
import {
  CupheadEventWeaponSkin,
  CupheadEventWorldTheme,
  CupheadHeroStyle,
} from '../types/cuphead';
import { ArenaStageSpec, FighterDefinition, ProjectileStyle } from '../types/streetFighter';
import { CLASSIC_CUP_HEROES, drawIconicCharacterHero } from './CupheadHeroSprites';
import {
  drawFighterStyleBackFX,
  drawFighterStyleFX,
  getFighterStyleMorph,
  getStylizedSpriteCanvas,
  SfArtStyleId,
} from '../data/sfArtStyles';
import { drawStyledFullFighter } from '../data/sfStyleCharacters';
import arenaSunsetDojoUrl from '../assets/images/arena_sunset_dojo_1798543489772.jpg';
import arenaVolcanicLairUrl from '../assets/images/arena_volcanic_lair_1798543490195.jpg';
import arenaIceTempleUrl from '../assets/images/arena_ice_temple_1798543491686.jpg';

export type FighterPose =
  | 'idle'
  | 'walk'
  | 'jump'
  | 'crouch'
  | 'block'
  | 'punch'
  | 'kick'
  | 'special'
  | 'projectile'
  | 'super'
  | 'hit'
  | 'knockdown'
  | 'ko'
  | 'victory';

export interface FighterRenderState {
  x: number;
  y: number;
  facing: 1 | -1;
  vx?: number;
  vy?: number;
  pose: FighterPose;
  poseTimer: number;
  poseDuration?: number;
  animTime: number;
  flashHit: boolean;
  frozenTimer: number;
  burnTimer: number;
  superActive: boolean;
  landTimer?: number;
  floorY?: number;
  scale?: number;
  stage?: ArenaStageSpec;
  artStyle?: SfArtStyleId;
}

export interface ProjectileRenderObj {
  x: number;
  y: number;
  vx: number;
  vy: number;
  style: ProjectileStyle;
  weaponSkin?: CupheadEventWeaponSkin;
  color: string;
  secondaryColor: string;
  owner: 1 | 2;
  age: number;
  isSuper?: boolean;
  originX: number;
}

export interface HitSparkObj {
  x: number;
  y: number;
  color: string;
  age: number;
  maxAge: number;
  heavy: boolean;
  text?: string;
}

export interface DustPuffObj {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  maxAge: number;
  color?: string;
}

interface TransparentSpriteEntry {
  status: 'loading' | 'ready' | 'error';
  canvas: HTMLCanvasElement | null;
  flashCanvas: HTMLCanvasElement | null;
  w: number;
  h: number;
}

interface PortraitCardEntry {
  status: 'loading' | 'ready' | 'error';
  img: HTMLImageElement;
}

const transparentSpriteCache = new Map<string, TransparentSpriteEntry>();
const portraitImgCache = new Map<string, PortraitCardEntry>();

let cachedArenaBanner: HTMLImageElement | null = null;
let cachedBannerLoaded = false;

function getArenaBannerImage(): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (!cachedArenaBanner) {
    cachedArenaBanner = new Image();
    cachedArenaBanner.onload = () => {
      cachedBannerLoaded = true;
    };
    cachedArenaBanner.onerror = () => {
      cachedBannerLoaded = false;
    };
    cachedArenaBanner.src = SF_MK_BANNER_IMAGE;
  }
  return cachedBannerLoaded && cachedArenaBanner.naturalWidth > 0 ? cachedArenaBanner : null;
}

const stageBackdropCache = new Map<string, { status: 'loading' | 'ready' | 'error'; img: HTMLImageElement }>();

function getStageBackdropImage(stageId: string): { img: HTMLImageElement; tint: number } | null {
  if (typeof Image === 'undefined') return null;
  let url = arenaSunsetDojoUrl;
  let tint = 0.08;
  if (
    stageId === 'netherrealm_lair' ||
    stageId === 'shao_coliseum' ||
    stageId === 'shadaloo_citadel'
  ) {
    url = arenaVolcanicLairUrl;
    tint = stageId === 'shadaloo_citadel' ? 0.34 : 0.06;
  } else if (stageId === 'lin_kuei_temple' || stageId === 'the_pit_bridge') {
    url = arenaIceTempleUrl;
    tint = stageId === 'the_pit_bridge' ? 0.24 : 0.04;
  } else if (stageId === 'eclipse_shrine') {
    url = arenaSunsetDojoUrl;
    tint = 0.32;
  } else if (stageId === 'airbase_tarmac' || stageId === 'harbor_docks') {
    url = arenaSunsetDojoUrl;
    tint = 0.28;
  }

  const existing = stageBackdropCache.get(url);
  if (existing) {
    return existing.status === 'ready' && existing.img.naturalWidth > 0
      ? { img: existing.img, tint }
      : null;
  }
  const img = new Image();
  const entry = { status: 'loading' as 'loading' | 'ready' | 'error', img };
  stageBackdropCache.set(url, entry);
  img.onload = () => {
    entry.status = 'ready';
  };
  img.onerror = () => {
    entry.status = 'error';
  };
  img.src = url;
  return null;
}

/**
 * Edge-seeded BFS flood-fill removes ONLY exterior white/near-white studio backdrop
 * around a full-body PNG render while preserving all interior whites (e.g. Ryu's gi,
 * Chun-Li's qipao, eyes, teeth), then tightly crops to the fighter's bounds.
 */
function buildTransparentSpriteFromImage(img: HTMLImageElement): TransparentSpriteEntry {
  if (typeof document === 'undefined' || img.naturalWidth === 0 || img.naturalHeight === 0) {
    return {
      status: 'error',
      canvas: null,
      flashCanvas: null,
      w: 0,
      h: 0,
    };
  }

  const maxDim = 640;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(16, Math.round(img.naturalWidth * scale));
  const h = Math.max(16, Math.round(img.naturalHeight * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d');
  if (!wctx) {
    return {
      status: 'error',
      canvas: null,
      flashCanvas: null,
      w: 0,
      h: 0,
    };
  }

  wctx.drawImage(img, 0, 0, w, h);
  const imgData = wctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const isBgPixel = (idx: number) => {
    const a = data[idx + 3];
    if (a < 24) return true;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const min = Math.min(r, g, b);
    const max = Math.max(r, g, b);
    return min >= 224 && max - min <= 32;
  };

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const enqueue = (px: number, py: number) => {
    if (px < 0 || px >= w || py < 0 || py >= h) return;
    const p = py * w + px;
    if (visited[p]) return;
    if (isBgPixel(p * 4)) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const px = p % w;
    const py = (p - px) / w;
    data[p * 4 + 3] = 0;

    if (px > 0) enqueue(px - 1, py);
    if (px + 1 < w) enqueue(px + 1, py);
    if (py > 0) enqueue(px, py - 1);
    if (py + 1 < h) enqueue(px, py + 1);
  }

  // Soften 1px bright anti-aliased fringe adjacent to removed background
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (visited[p]) continue;
      const touchesBg = visited[p - 1] || visited[p + 1] || visited[p - w] || visited[p + w];
      if (touchesBg) {
        const idx = p * 4;
        const lum = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        if (lum > 205) {
          data[idx + 3] = Math.round(data[idx + 3] * 0.45);
        }
      }
    }
  }

  wctx.putImageData(imgData, 0, 0);

  // Compute tight bounding box of non-transparent pixels
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = data[(y * w + x) * 4 + 3];
      if (a > 18) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return { status: 'ready', canvas: work, flashCanvas: null, w, h };
  }

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  const cctx = cropped.getContext('2d');
  if (cctx) {
    cctx.drawImage(work, minX, minY, cw, ch, 0, 0, cw, ch);
  }

  // Create white silhouette hit-flash mask
  const flashCanvas = document.createElement('canvas');
  flashCanvas.width = cw;
  flashCanvas.height = ch;
  const fctx = flashCanvas.getContext('2d');
  if (fctx) {
    fctx.drawImage(cropped, 0, 0);
    fctx.globalCompositeOperation = 'source-in';
    fctx.fillStyle = '#FFFFFF';
    fctx.fillRect(0, 0, cw, ch);
  }

  return {
    status: 'ready',
    canvas: cropped,
    flashCanvas,
    w: cw,
    h: ch,
  };
}

function getTransparentSpriteByUrl(src?: string): TransparentSpriteEntry | null {
  const isValidSrc =
    Boolean(src) &&
    (src!.startsWith('/assets/aistudio/') ||
      src!.startsWith('data:image/') ||
      src!.startsWith('/assets/'));
  if (typeof Image === 'undefined' || !src || !isValidSrc) {
    return null;
  }

  const existing = transparentSpriteCache.get(src);
  if (existing) {
    return existing.status === 'ready' ? existing : null;
  }

  const entry: TransparentSpriteEntry = {
    status: 'loading',
    canvas: null,
    flashCanvas: null,
    w: 0,
    h: 0,
  };
  transparentSpriteCache.set(src, entry);

  const img = new Image();
  img.onload = () => {
    const built = buildTransparentSpriteFromImage(img);
    transparentSpriteCache.set(src, built);
  };
  img.onerror = () => {
    transparentSpriteCache.set(src, {
      status: 'error',
      canvas: null,
      flashCanvas: null,
      w: 0,
      h: 0,
    });
  };
  img.src = src;
  return null;
}

function getTransparentSprite(fighter: FighterDefinition): TransparentSpriteEntry | null {
  return getTransparentSpriteByUrl(fighter.portraitUrl);
}

function getPortraitImage(src?: string): HTMLImageElement | null {
  if (!src || typeof Image === 'undefined') return null;
  const existing = portraitImgCache.get(src);
  if (existing) {
    return existing.status === 'ready' ? existing.img : null;
  }
  const img = new Image();
  const entry: PortraitCardEntry = { status: 'loading', img };
  portraitImgCache.set(src, entry);
  img.onload = () => {
    entry.status = 'ready';
  };
  img.onerror = () => {
    entry.status = 'error';
  };
  img.src = src;
  return null;
}


export function drawFightingStage(
  ctx: CanvasRenderingContext2D,
  stage: ArenaStageSpec,
  W: number,
  H: number,
  t: number
): void {
  const floorY = H - 96;

  // Painterly Ghibli / Anime Sky Gradient with Horizon Warmth
  const sky = ctx.createLinearGradient(0, 0, 0, floorY);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(0.65, stage.skyBottom);
  sky.addColorStop(1, mixHex(stage.skyBottom, stage.accentColor, 0.22));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, floorY);

  // High-resolution painted fighting game stage backdrop (when no custom topic world is active)
  const paintedStage = !stage.topicWorldTheme ? getStageBackdropImage(stage.id) : null;
  if (paintedStage) {
    const { img, tint } = paintedStage;
    const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = (W - dw) * 0.5;
    const dy = (H - dh) * 0.5;
    ctx.drawImage(img, dx, dy, dw, dh);

    if (tint > 0) {
      ctx.save();
      ctx.fillStyle = stage.skyTop;
      ctx.globalAlpha = tint;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // Soft atmospheric bottom contrast strip so fighters pop razor-sharp against the stone floor
    const floorContrast = ctx.createLinearGradient(0, floorY - 36, 0, H);
    floorContrast.addColorStop(0, 'rgba(9,13,22,0)');
    floorContrast.addColorStop(0.32, 'rgba(9,13,22,0.22)');
    floorContrast.addColorStop(1, 'rgba(9,13,22,0.52)');
    ctx.fillStyle = floorContrast;
    ctx.fillRect(0, floorY - 36, W, H - (floorY - 36));

    // Gentle animated volumetric rays & drifting particles over the painted arena
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const bx = W * (0.2 + i * 0.28) + Math.sin(t * 0.35 + i) * 18;
      const beam = ctx.createLinearGradient(bx, 0, bx + 95, floorY);
      beam.addColorStop(0, toRgba(stage.accentColor, 0.12));
      beam.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(bx - 36, 0);
      ctx.lineTo(bx + 36, 0);
      ctx.lineTo(bx + 150, floorY);
      ctx.lineTo(bx + 20, floorY);
      ctx.closePath();
      ctx.fill();
    }

    const isSnowStage = stage.id === 'lin_kuei_temple' || stage.id === 'the_pit_bridge';
    const isBlossomStage = stage.id === 'suzaku_rooftop' || stage.id === 'china_market' || stage.id === 'eclipse_shrine';
    ctx.fillStyle = isSnowStage ? 'rgba(224,242,254,0.88)' : isBlossomStage ? '#FBCFE8' : stage.accentColor;
    for (let i = 0; i < 36; i++) {
      const seed = i * 67.3;
      const px = ((seed + t * (isSnowStage ? 22 : isBlossomStage ? 38 : 30)) % (W + 40)) - 20;
      const py = isSnowStage || isBlossomStage
        ? (seed * 2.1 + t * (isBlossomStage ? 34 : 52)) % floorY
        : floorY - ((seed * 1.9 + t * 72) % floorY);
      ctx.globalAlpha = 0.55 + Math.sin(t * 3 + i) * 0.25;
      ctx.beginPath();
      if (isBlossomStage) {
        ctx.ellipse(px, py, 4.4, 2.2, t * 2.4 + i, 0, Math.PI * 2);
      } else {
        ctx.arc(px, py, isSnowStage ? 2.6 : 2.2, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Signature crossover arena backdrop layer (soft atmospheric blend)
  const isSignatureBackdrop =
    stage.id === 'suzaku_rooftop' ||
    stage.id === 'netherrealm_lair' ||
    stage.id === 'eclipse_shrine' ||
    stage.id === 'shao_coliseum';
  const bannerImg = isSignatureBackdrop ? getArenaBannerImage() : null;
  if (bannerImg) {
    ctx.save();
    ctx.globalAlpha = 0.2;
    const scale = Math.max(W / bannerImg.naturalWidth, floorY / bannerImg.naturalHeight);
    const dw = bannerImg.naturalWidth * scale;
    const dh = bannerImg.naturalHeight * scale;
    ctx.drawImage(bannerImg, (W - dw) * 0.5, (floorY - dh) * 0.5, dw, dh);
    ctx.restore();
  }

  // Hand-Painted Ghibli Cumulus Cloud Banks drifting gently across sky
  const cloudWarm = mixHex('#FFFBF2', stage.accentColor, 0.16);
  const cloudShade = mixHex(stage.skyBottom, '#3B4A73', 0.48);
  ctx.save();
  for (let c = 0; c < 5; c++) {
    const cx = ((c * 245 + t * (6 + (c % 2) * 3)) % (W + 280)) - 140;
    const cy = 62 + (c % 3) * 34;
    const cw = 92 + (c % 3) * 26;
    ctx.fillStyle = toRgba(cloudShade, 0.42);
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, cw * 0.72, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - cw * 0.36, cy + 16, cw * 0.42, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.38, cy + 15, cw * 0.45, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = toRgba(cloudWarm, 0.78);
    ctx.beginPath();
    ctx.ellipse(cx - 4, cy + 2, cw * 0.56, 24, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - cw * 0.34, cy + 9, cw * 0.36, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.3, cy + 7, cw * 0.38, 19, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 8, cy - 10, cw * 0.28, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Sun / Moon / Eclipse Celestial Body with Anime Halo
  if (stage.id === 'suzaku_rooftop' || stage.id === 'airbase_tarmac') {
    const sunGrad = ctx.createRadialGradient(W * 0.5, floorY - 128, 12, W * 0.5, floorY - 128, 190);
    sunGrad.addColorStop(0, '#FFFBEB');
    sunGrad.addColorStop(0.28, '#FEF08A');
    sunGrad.addColorStop(0.55, toRgba(stage.accentColor, 0.55));
    sunGrad.addColorStop(1, 'rgba(249,115,22,0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(W * 0.5, floorY - 128, 190, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage.id === 'the_pit_bridge' || stage.id === 'eclipse_shrine') {
    const isEclipse = stage.id === 'eclipse_shrine';
    const moonGlow = ctx.createRadialGradient(W * 0.5, 96, 20, W * 0.5, 96, 145);
    moonGlow.addColorStop(0, isEclipse ? 'rgba(239,68,68,0.88)' : 'rgba(241,245,249,0.72)');
    moonGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(W * 0.5, 96, 145, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isEclipse ? '#EF4444' : '#F8FAFC';
    ctx.beginPath();
    ctx.arc(W * 0.5, 96, 46, 0, Math.PI * 2);
    ctx.fill();
    if (isEclipse) {
      ctx.fillStyle = '#09090B';
      ctx.beginPath();
      ctx.arc(W * 0.5, 96, 39, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Diagonal Ghibli Sunbeams / Komorebi Rays
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const bx = W * (0.2 + i * 0.29) + Math.sin(t * 0.4 + i) * 16;
    const beam = ctx.createLinearGradient(bx, 0, bx + 95, floorY);
    beam.addColorStop(0, 'rgba(255,250,235,0.13)');
    beam.addColorStop(1, 'rgba(255,250,235,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(bx - 40, 0);
    ctx.lineTo(bx + 36, 0);
    ctx.lineTo(bx + 150, floorY);
    ctx.lineTo(bx + 20, floorY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Distant Mountain Range Parallax with Atmospheric Aerial Mist
  const farMtn = mixHex(stage.skyBottom, '#1E293B', 0.45);
  ctx.fillStyle = toRgba(farMtn, 0.72);
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  for (let i = 0; i <= 12; i++) {
    const px = (W / 12) * i;
    const py = floorY - 88 - Math.sin(i * 1.3 + stage.levelNumber) * 50 - (i % 2) * 26;
    ctx.lineTo(px, py);
  }
  ctx.lineTo(W, floorY);
  ctx.closePath();
  ctx.fill();

  const valleyMist = ctx.createLinearGradient(0, floorY - 95, 0, floorY);
  valleyMist.addColorStop(0, 'rgba(255,255,255,0)');
  valleyMist.addColorStop(1, toRgba(mixHex(stage.skyBottom, '#FFFFFF', 0.35), 0.32));
  ctx.fillStyle = valleyMist;
  ctx.fillRect(0, floorY - 95, W, 95);

  const nearMtn = mixHex(stage.skyTop, '#0F172A', 0.68);
  ctx.fillStyle = toRgba(nearMtn, 0.82);
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  for (let i = 0; i <= 10; i++) {
    const px = (W / 10) * i;
    const py = floorY - 46 - Math.cos(i * 1.1 + stage.levelNumber) * 24;
    ctx.lineTo(px, py);
  }
  ctx.lineTo(W, floorY);
  ctx.closePath();
  ctx.fill();

  // Signature Midground Landmarks: Topic World Theme OR Classic SF×MK Arena Landmarks
  if (stage.topicWorldTheme) {
    drawTopicWorldLandmark(ctx, stage.topicWorldTheme, W, floorY, t, stage.accentColor);
  } else if (stage.id === 'suzaku_rooftop' || stage.id === 'lin_kuei_temple' || stage.id === 'eclipse_shrine') {
    const pagodas = [W * 0.16, W * 0.84];
    for (const px of pagodas) {
      ctx.fillStyle = '#1E1B2E';
      ctx.fillRect(px - 44, floorY - 160, 88, 160);
      ctx.fillStyle = stage.id === 'lin_kuei_temple' ? 'rgba(125,211,252,0.58)' : 'rgba(253,224,71,0.54)';
      ctx.fillRect(px - 22, floorY - 110, 16, 22);
      ctx.fillRect(px + 6, floorY - 110, 16, 22);

      for (let tier = 0; tier < 3; tier++) {
        const ty = floorY - 78 - tier * 42;
        const tw = 74 - tier * 11;
        const roofBase = stage.id === 'lin_kuei_temple' ? '#0284C7' : '#B91C1C';
        const roofGrad = ctx.createLinearGradient(px - tw, ty - 18, px + tw, ty);
        roofGrad.addColorStop(0, mixHex(roofBase, '#FFF7ED', 0.22));
        roofGrad.addColorStop(0.55, roofBase);
        roofGrad.addColorStop(1, mixHex(roofBase, '#1E1B2E', 0.55));
        ctx.fillStyle = roofGrad;
        ctx.strokeStyle = '#1E1B2E';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px - tw, ty);
        ctx.quadraticCurveTo(px, ty + 4, px + tw, ty);
        ctx.lineTo(px + tw - 16, ty - 18);
        ctx.lineTo(px - tw + 16, ty - 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      const sway = Math.sin(t * 2.5 + px) * 5;
      ctx.fillStyle = stage.accentColor;
      ctx.fillRect(px - 52 + sway * 0.4, floorY - 132, 12, 54);
      ctx.fillRect(px + 40 - sway * 0.4, floorY - 132, 12, 54);
    }
  } else if (stage.id === 'airbase_tarmac') {
    const jx = W * 0.5;
    const jy = floorY - 58;
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(jx - 205, jy + 26);
    ctx.lineTo(jx - 165, jy - 26);
    ctx.lineTo(jx - 115, jy + 6);
    ctx.lineTo(jx - 60, jy - 10);
    ctx.lineTo(jx + 135, jy + 6);
    ctx.lineTo(jx + 205, jy + 28);
    ctx.lineTo(jx - 205, jy + 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7DD3FC';
    ctx.beginPath();
    ctx.ellipse(jx + 45, jy + 4, 34, 9, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(W * 0.12, floorY - 190, 26, 190);
    ctx.fillRect(W * 0.12 - 14, floorY - 210, 54, 24);
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(W * 0.12 + 13, floorY - 214, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage.id === 'netherrealm_lair' || stage.id === 'shao_coliseum') {
    for (const px of [115, 305, W - 305, W - 115]) {
      ctx.fillStyle = '#292524';
      ctx.fillRect(px - 19, 36, 38, floorY - 36);
      ctx.fillStyle = '#44403C';
      ctx.fillRect(px - 26, floorY - 52, 52, 52);
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px - 19, 36, 38, floorY - 36);
      const halo = ctx.createRadialGradient(px, floorY - 68, 4, px, floorY - 68, 56);
      halo.addColorStop(0, 'rgba(251,146,60,0.52)');
      halo.addColorStop(1, 'rgba(251,146,60,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(px, floorY - 68, 56, 0, Math.PI * 2);
      ctx.fill();
      const flick = Math.sin(t * 14 + px) * 6;
      ctx.fillStyle = stage.accentColor;
      ctx.beginPath();
      ctx.moveTo(px - 15, floorY - 52);
      ctx.quadraticCurveTo(px + flick, floorY - 102, px + 15, floorY - 52);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(px - 7, floorY - 52);
      ctx.quadraticCurveTo(px + flick * 0.5, floorY - 78, px + 7, floorY - 52);
      ctx.fill();
    }
    if (stage.id === 'netherrealm_lair') {
      const lavaGrad = ctx.createLinearGradient(0, floorY - 24, 0, floorY);
      lavaGrad.addColorStop(0, '#EA580C');
      lavaGrad.addColorStop(0.5, '#F97316');
      lavaGrad.addColorStop(1, '#FEF08A');
      ctx.fillStyle = lavaGrad;
      ctx.fillRect(0, floorY - 18, W, 18);
    }
  } else if (stage.id === 'shadaloo_citadel') {
    const pulse = 38 + Math.sin(t * 5) * 7;
    const core = ctx.createRadialGradient(W * 0.5, floorY - 134, 8, W * 0.5, floorY - 134, pulse * 2.8);
    core.addColorStop(0, '#F5D0FE');
    core.addColorStop(0.35, '#A855F7');
    core.addColorStop(1, 'rgba(126,34,206,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(W * 0.5, floorY - 134, pulse * 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E879F9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(W * 0.5, floorY - 134, pulse, 0, Math.PI * 2);
    ctx.stroke();
  } else if (stage.id === 'china_market' || stage.id === 'harbor_docks') {
    for (let i = 0; i < 8; i++) {
      const lx = 80 + i * ((W - 160) / 7);
      const ly = 54 + Math.sin(i * 1.1) * 16 + Math.sin(t * 3 + i) * 3;
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      const lGlow = ctx.createRadialGradient(lx, ly + 12, 2, lx, ly + 12, 32);
      lGlow.addColorStop(0, i % 2 === 0 ? 'rgba(239,68,68,0.72)' : 'rgba(250,204,21,0.65)');
      lGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lGlow;
      ctx.beginPath();
      ctx.arc(lx, ly + 12, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? '#EF4444' : stage.accentColor;
      ctx.beginPath();
      ctx.ellipse(lx, ly + 12, 11, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Ghibli Lush Layered Forest Canopy
    for (let i = 0; i < 6; i++) {
      const tx = 65 + i * ((W - 130) / 5);
      ctx.fillStyle = '#3F2E21';
      ctx.fillRect(tx - 14, 42, 28, floorY - 42);
      ctx.fillStyle = '#166534';
      ctx.beginPath();
      ctx.arc(tx, 68, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22C55E';
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(tx - 12, 52, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // Cheering Crowd Silhouettes along rear barrier
  ctx.fillStyle = toRgba(mixHex(stage.skyTop, '#090D16', 0.72), 0.76);
  for (let i = 0; i < 20; i++) {
    const cx = 32 + i * ((W - 64) / 19);
    const bounce = Math.abs(Math.sin(t * 4.5 + i * 0.9)) * 7;
    ctx.beginPath();
    ctx.arc(cx, floorY - 26 - bounce, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 9.5, floorY - 18 - bounce, 19, 18 + bounce);
  }

  // Painted Anime Arena Floor with Warm Horizon Bounce & Clean Linework
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, H);
  floorGrad.addColorStop(0, stage.floorTop);
  floorGrad.addColorStop(1, stage.floorBottom);
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, W, H - floorY);

  const rimGrad = ctx.createLinearGradient(0, floorY, 0, floorY + 28);
  rimGrad.addColorStop(0, toRgba(mixHex('#FFFBEB', stage.accentColor, 0.35), 0.26));
  rimGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, floorY, W, 28);

  ctx.strokeStyle = toRgba('#FFF7ED', 0.32);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(W, floorY);
  ctx.stroke();

  const cxMid = W * 0.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.11)';
  ctx.lineWidth = 1.4;
  for (let i = -9; i <= 9; i++) {
    ctx.beginPath();
    ctx.moveTo(cxMid + i * 54, floorY);
    ctx.lineTo(cxMid + i * 98, H);
    ctx.stroke();
  }

  // Delicate Ghibli Wind Lines & Drifting Sakura Petals / Konoha Leaves / Snow / Embers
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.1;
  for (let w = 0; w < 3; w++) {
    const wy = 95 + w * 85;
    const wx = ((t * 95 + w * 320) % (W + 240)) - 120;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 48, wy - 9, wx + 96, wy + 2);
    ctx.stroke();
  }
  ctx.restore();

  const isSnow = stage.id === 'lin_kuei_temple' || stage.id === 'the_pit_bridge';
  const isBlossom = stage.id === 'suzaku_rooftop' || stage.id === 'china_market';
  ctx.fillStyle = isSnow ? 'rgba(224,242,254,0.8)' : isBlossom ? '#FDA4AF' : stage.accentColor;
  for (let i = 0; i < 30; i++) {
    const seed = i * 73.1;
    const px = ((seed + t * (isSnow ? 24 : isBlossom ? 34 : 38)) % (W + 40)) - 20;
    const py = isSnow || isBlossom
      ? (seed * 2.1 + t * (isBlossom ? 36 : 54)) % floorY
      : floorY - ((seed * 1.7 + t * 68) % floorY);
    ctx.globalAlpha = 0.62;
    ctx.beginPath();
    if (isBlossom) {
      ctx.ellipse(px, py, 4.2, 2.1, t * 2.2 + i, 0, Math.PI * 2);
    } else {
      ctx.arc(px, py, isSnow ? 2.6 : 2.1, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTopicWorldLandmark(
  ctx: CanvasRenderingContext2D,
  worldTheme: CupheadEventWorldTheme,
  W: number,
  floorY: number,
  t: number,
  accent: string
): void {
  ctx.save();
  if (worldTheme === 'stadium_arena' || worldTheme === 'olympic_track') {
    // Stadium Floodlights & Glowing Goal Arch
    for (const fx of [W * 0.14, W * 0.86]) {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(fx - 7, 36, 14, floorY - 36);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(fx - 34, 24, 68, 22);
      const beam = ctx.createRadialGradient(fx, 44, 6, fx, 44, 240);
      beam.addColorStop(0, 'rgba(255,255,240,0.45)');
      beam.addColorStop(1, 'rgba(255,255,240,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.arc(fx, 44, 240, 0, Math.PI * 2);
      ctx.fill();
    }
    // Center goal post & net grid
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 4;
    ctx.strokeRect(W * 0.5 - 120, floorY - 120, 240, 120);
    ctx.strokeStyle = 'rgba(248,250,252,0.22)';
    ctx.lineWidth = 1.2;
    for (let x = W * 0.5 - 105; x < W * 0.5 + 115; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, floorY - 120);
      ctx.lineTo(x, floorY);
      ctx.stroke();
    }
    for (let y = floorY - 100; y < floorY; y += 22) {
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - 120, y);
      ctx.lineTo(W * 0.5 + 120, y);
      ctx.stroke();
    }
  } else if (worldTheme === 'basketball_court') {
    // Arena Scoreboard & Twin Backboards
    ctx.fillStyle = '#1E1B4B';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.fillRect(W * 0.5 - 92, 42, 184, 52);
    ctx.strokeRect(W * 0.5 - 92, 42, 184, 52);
    ctx.fillStyle = '#F97316';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('24 : 23', W * 0.5, 75);
    for (const bx of [W * 0.16, W * 0.84]) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(bx - 6, floorY - 165, 12, 165);
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = 3;
      ctx.fillRect(bx - 32, floorY - 185, 64, 42);
      ctx.strokeRect(bx - 32, floorY - 185, 64, 42);
    }
  } else if (worldTheme === 'usa_china_split') {
    // Glowing Neon Tech Circuit Towers (USA Blue <-> China Red/Cyan)
    ctx.strokeStyle = 'rgba(56,189,248,0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const rx = W * 0.08 + i * 54;
      const rh = 90 + (i % 3) * 42;
      ctx.fillStyle = 'rgba(15, 35, 66, 0.78)';
      ctx.fillRect(rx, floorY - rh, 36, rh);
      ctx.strokeRect(rx, floorY - rh, 36, rh);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(rx + 8, floorY - rh + 14, 20, 4);
    }
    for (let i = 0; i < 6; i++) {
      const rx = W * 0.58 + i * 54;
      const rh = 96 + ((i + 1) % 3) * 38;
      ctx.fillStyle = 'rgba(69, 10, 26, 0.8)';
      ctx.fillRect(rx, floorY - rh, 36, rh);
      ctx.strokeStyle = 'rgba(251,113,133,0.45)';
      ctx.strokeRect(rx, floorY - rh, 36, rh);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(rx + 8, floorY - rh + 14, 20, 4);
    }
    // Central Microchip Core
    const pulse = 36 + Math.sin(t * 5) * 6;
    ctx.fillStyle = '#082F49';
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 3;
    ctx.fillRect(W * 0.5 - pulse, floorY - 140 - pulse, pulse * 2, pulse * 2);
    ctx.strokeRect(W * 0.5 - pulse, floorY - 140 - pulse, pulse * 2, pulse * 2);
  } else if (worldTheme === 'concert_stage') {
    // Sweeping Spotlights & Audio Equalizer Bars
    for (let i = 0; i < 16; i++) {
      const bx = 90 + i * ((W - 180) / 15);
      const bh = 38 + Math.abs(Math.sin(t * 6.5 + i * 0.7)) * 105;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(244,114,182,0.52)' : 'rgba(250,204,21,0.48)';
      ctx.fillRect(bx - 12, floorY - bh, 24, bh);
    }
    for (const sx of [W * 0.25, W * 0.75]) {
      const ang = Math.sin(t * 2 + sx) * 0.25;
      ctx.save();
      ctx.translate(sx, 0);
      ctx.rotate(ang);
      const grad = ctx.createLinearGradient(0, 0, 0, floorY);
      grad.addColorStop(0, 'rgba(244,114,182,0.34)');
      grad.addColorStop(1, 'rgba(244,114,182,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(18, 0);
      ctx.lineTo(95, floorY);
      ctx.lineTo(-95, floorY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (worldTheme === 'science_lab') {
    // Twin Tesla Coils & Arcing Lightning
    for (const tx of [W * 0.2, W * 0.8]) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(tx - 18, floorY - 145, 36, 145);
      ctx.fillStyle = '#22D3EE';
      ctx.beginPath();
      ctx.arc(tx, floorY - 154, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(tx, floorY - 154);
      ctx.lineTo(W * 0.5 + Math.sin(t * 25) * 40, floorY - 190 + Math.cos(t * 19) * 18);
      ctx.stroke();
    }
  } else if (worldTheme === 'space_cosmos') {
    // Starfield, Ringed Planet & Drifting Meteors
    ctx.fillStyle = '#F8FAFC';
    for (let i = 0; i < 36; i++) {
      const sx = (i * 137) % W;
      const sy = 20 + ((i * 89) % (floorY - 60));
      ctx.globalAlpha = 0.4 + Math.abs(Math.sin(t * 3 + i)) * 0.6;
      ctx.fillRect(sx, sy, 2.5, 2.5);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#7C3AED';
    ctx.beginPath();
    ctx.arc(W * 0.72, 108, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E879F9';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(W * 0.72, 108, 86, 18, -0.24, 0, Math.PI * 2);
    ctx.stroke();
  } else if (worldTheme === 'gotham_night') {
    // Full Moon + Bat Spotlight + Dark Skyscrapers
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(W * 0.5, 92, 46, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      const bx = 30 + i * 105;
      const bh = 85 + ((i * 47) % 110);
      ctx.fillStyle = '#111827';
      ctx.fillRect(bx, floorY - bh, 78, bh);
      ctx.fillStyle = 'rgba(250,204,21,0.45)';
      ctx.fillRect(bx + 14, floorY - bh + 18, 12, 12);
      ctx.fillRect(bx + 46, floorY - bh + 40, 12, 12);
    }
  } else if (worldTheme === 'banana_boulevard' || worldTheme === 'comedy_street') {
    // Playful Neon Signboards & Cartoon Arches
    for (const ax of [W * 0.2, W * 0.8]) {
      ctx.fillStyle = '#78350F';
      ctx.fillRect(ax - 10, floorY - 140, 20, 140);
      ctx.fillStyle = accent;
      ctx.strokeStyle = '#14110F';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(ax - 55, floorY - 172, 110, 42, 10);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Island Harbor Lighthouse & Radar Sweep
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(W * 0.14 - 18, floorY - 175, 36, 175);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(W * 0.14 - 18, floorY - 135, 36, 26);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(W * 0.14, floorY - 182, 18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

type MaterialFinish = 'skin' | 'cotton' | 'leather' | 'metal' | 'silk' | 'energy';

interface StageLightRig {
  keyColor: string;
  ambientShadow: string;
  bounceColor: string;
  aoStroke: string;
  skinInk: string;
  fabricInk: string;
  rimStrength: number;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16) || 128;
    const g = parseInt(clean[1] + clean[1], 16) || 128;
    const b = parseInt(clean[2] + clean[2], 16) || 128;
    return [r, g, b];
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return [r, g, b];
    }
  }
  return [148, 163, 184];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = parseHexRgb(a);
  const [r2, g2, b2] = parseHexRgb(b);
  const k = Math.max(0, Math.min(1, t));
  return rgbToHex(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k);
}

function toRgba(hex: string, alpha: number): string {
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function buildStageLightRig(stage?: ArenaStageSpec): StageLightRig {
  const accent = stage?.accentColor || '#F59E0B';
  const sky = stage?.skyTop || '#0F172A';
  const floor = stage?.floorTop || '#334155';
  const darkInkBase = mixHex('#1B1626', sky, 0.3);
  return {
    keyColor: mixHex('#FFF9EB', accent, 0.32),
    ambientShadow: mixHex('#232042', sky, 0.42),
    bounceColor: mixHex('#64748B', floor, 0.56),
    aoStroke: toRgba(darkInkBase, 0.78),
    skinInk: toRgba(mixHex('#522921', darkInkBase, 0.25), 0.84),
    fabricInk: toRgba(darkInkBase, 0.82),
    rimStrength: stage ? 0.38 : 0.28,
  };
}

// Studio Ghibli / Naruto Shippuden Stepped Anime Cel-Shading with Colored Shadow Terminators
function makeMaterialGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  baseHex: string,
  finish: MaterialFinish,
  light: StageLightRig
): CanvasGradient | string {
  if (baseHex === '#FFFFFF' || baseHex === '#7DD3FC') return baseHex;
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  if (finish === 'metal') {
    const bright = mixHex(baseHex, '#FFFFFF', 0.74);
    const keyTint = mixHex(baseHex, light.keyColor, 0.4);
    const deep = mixHex(baseHex, light.ambientShadow, 0.62);
    const bounce = mixHex(baseHex, light.bounceColor, 0.48);
    g.addColorStop(0, keyTint);
    g.addColorStop(0.22, bright);
    g.addColorStop(0.32, baseHex);
    g.addColorStop(0.56, baseHex);
    g.addColorStop(0.62, deep);
    g.addColorStop(0.88, deep);
    g.addColorStop(1, bounce);
    return g;
  }
  if (finish === 'leather' || finish === 'silk') {
    const spec = mixHex(baseHex, light.keyColor, finish === 'silk' ? 0.48 : 0.38);
    const shadow = mixHex(baseHex, light.ambientShadow, 0.54);
    const bounce = mixHex(baseHex, light.bounceColor, 0.3);
    g.addColorStop(0, spec);
    g.addColorStop(0.2, mixHex(baseHex, '#FFFFFF', finish === 'silk' ? 0.28 : 0.16));
    g.addColorStop(0.54, baseHex);
    g.addColorStop(0.6, shadow);
    g.addColorStop(0.88, shadow);
    g.addColorStop(1, bounce);
    return g;
  }
  if (finish === 'skin') {
    // Ghibli sunlit warm tone -> crisp anime terminator -> saturated peach subsurface edge -> cool indigo cel shadow
    const highlight = mixHex(baseHex, light.keyColor, 0.28);
    const subSurface = mixHex(mixHex(baseHex, '#C8523B', 0.24), light.keyColor, 0.08);
    const shadow = mixHex(baseHex, light.ambientShadow, 0.44);
    const rimBounce = mixHex(baseHex, light.bounceColor, 0.22);
    g.addColorStop(0, highlight);
    g.addColorStop(0.46, baseHex);
    g.addColorStop(0.55, subSurface);
    g.addColorStop(0.63, shadow);
    g.addColorStop(0.89, shadow);
    g.addColorStop(1, rimBounce);
    return g;
  }
  // Matte anime cotton / ninja cloth with crisp 2-tone cel break
  const keyLit = mixHex(baseHex, light.keyColor, 0.22);
  const darkFold = mixHex(baseHex, light.ambientShadow, 0.5);
  const floorRim = mixHex(baseHex, light.bounceColor, 0.24);
  g.addColorStop(0, keyLit);
  g.addColorStop(0.52, baseHex);
  g.addColorStop(0.6, darkFold);
  g.addColorStop(0.88, darkFold);
  g.addColorStop(1, floorRim);
  return g;
}

function drawLimbSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  w1: number,
  x2: number,
  y2: number,
  w2: number,
  fill: string,
  light: StageLightRig,
  finish: MaterialFinish = 'skin',
  bulgeFront = 0.16,
  bulgeBack = 0.09
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const r1 = w1 * 0.5;
  const r2 = w2 * 0.5;

  const mx1 = x1 + dx * 0.36 + nx * (r1 * (1 + bulgeFront));
  const my1 = y1 + dy * 0.36 + ny * (r1 * (1 + bulgeFront));
  const mx2 = x1 + dx * 0.44 - nx * (r1 * (1 + bulgeBack));
  const my2 = y1 + dy * 0.44 - ny * (r1 * (1 + bulgeBack));

  const midX = x1 + dx * 0.5;
  const midY = y1 + dy * 0.5;
  const spanR = Math.max(r1, r2) * (1 + Math.max(bulgeFront, bulgeBack));
  const brush = makeMaterialGradient(
    ctx,
    midX + nx * spanR,
    midY + ny * spanR,
    midX - nx * spanR,
    midY - ny * spanR,
    fill,
    finish,
    light
  );

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
  ctx.quadraticCurveTo(mx1, my1, x2 + nx * r2, y2 + ny * r2);
  ctx.arc(x2, y2, r2, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
  ctx.quadraticCurveTo(mx2, my2, x1 - nx * r1, y1 - ny * r1);
  ctx.arc(x1, y1, r1, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
  ctx.closePath();

  ctx.fillStyle = brush;
  ctx.fill();

  const inkColor =
    finish === 'skin' ? light.skinInk : toRgba(mixHex(fill, light.ambientShadow, 0.72), 0.86);

  // Anime Cloth Folds + Tendon Contours + Rim Highlight
  if (fill !== '#FFFFFF') {
    ctx.save();
    ctx.clip();
    if (finish === 'cotton' || finish === 'silk') {
      // Crisp Naruto/Ghibli V-shaped cloth crease line
      ctx.strokeStyle = toRgba(mixHex(fill, light.ambientShadow, 0.72), 0.42);
      ctx.lineWidth = 0.95;
      for (let f = 0.28; f <= 0.72; f += 0.28) {
        const fx = x1 + dx * f;
        const fy = y1 + dy * f;
        ctx.beginPath();
        ctx.moveTo(fx + nx * spanR * 0.45, fy + ny * spanR * 0.45);
        ctx.lineTo(fx + ux * 2.2, fy + uy * 2.2);
        ctx.lineTo(fx - nx * spanR * 0.65, fy - ny * spanR * 0.65);
        ctx.stroke();
      }
    } else if (finish === 'skin') {
      // Subtle anime tendon / muscle contour pen mark (colored burnt umber, never harsh black)
      ctx.strokeStyle = toRgba(mixHex(fill, '#5C2C24', 0.65), 0.34);
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(x1 + dx * 0.2 + nx * r1 * 0.25, y1 + dy * 0.2 + ny * r1 * 0.25);
      ctx.quadraticCurveTo(
        x1 + dx * 0.5 + nx * r1 * 0.34,
        y1 + dy * 0.5 + ny * r1 * 0.34,
        x2 - dx * 0.16 + nx * r2 * 0.15,
        y2 - dy * 0.16 + ny * r2 * 0.15
      );
      ctx.stroke();
    }

    // Crisp Anime Rim Edge Highlight
    ctx.strokeStyle = toRgba(light.keyColor, finish === 'metal' ? 0.68 : finish === 'leather' ? 0.42 : 0.34);
    ctx.lineWidth = finish === 'metal' ? 1.8 : 1.3;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * r1 * 0.88, y1 + ny * r1 * 0.88);
    ctx.quadraticCurveTo(mx1 * 0.98, my1 * 0.98, x2 + nx * r2 * 0.88, y2 + ny * r2 * 0.88);
    ctx.stroke();
    ctx.restore();
  }

  // Colored Anime Ink Line Contour (Iro-tore)
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.restore();
}

export function drawDustPuff(ctx: CanvasRenderingContext2D, d: DustPuffObj): void {
  const prog = Math.min(1, d.age / d.maxAge);
  const alpha = (1 - prog) * 0.55;
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = d.color || '#CBD5E1';
  const r = d.radius * (0.75 + prog * 0.9);
  ctx.beginPath();
  ctx.ellipse(d.x, d.y, r * 1.25, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSuperCutInOnCanvas(
  ctx: CanvasRenderingContext2D,
  fighter: FighterDefinition,
  moveName: string,
  W: number,
  H: number,
  t: number
): void {
  const src = fighter.portraitUrl || fighter.stripCrop?.src;
  const img = getPortraitImage(src);

  ctx.save();
  // Angled dramatic arcade cut-in slash band across upper-middle arena
  ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.24);
  ctx.lineTo(W, H * 0.17);
  ctx.lineTo(W, H * 0.45);
  ctx.lineTo(0, H * 0.52);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = fighter.glowColor;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Horizontal speed lines
  ctx.strokeStyle = fighter.glowColor;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const ly = H * (0.22 + i * 0.032);
    const offset = ((t * 900 + i * 110) % W);
    ctx.beginPath();
    ctx.moveTo(offset - 160, ly);
    ctx.lineTo(offset + 120, ly - 10);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // High-res character portrait inside angled frame on left side
  if (img) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(28, H * 0.22);
    ctx.lineTo(245, H * 0.19);
    ctx.lineTo(215, H * 0.49);
    ctx.lineTo(12, H * 0.51);
    ctx.closePath();
    ctx.clip();

    const trans = getTransparentSprite(fighter);
    if (trans?.canvas) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(10, H * 0.18, 240, H * 0.36);
      const aspect = trans.w / trans.h;
      const dh = 230;
      const dw = dh * aspect;
      ctx.drawImage(trans.canvas, 130 - dw * 0.5, H * 0.19, dw, dh);
    } else if (fighter.stripCrop) {
      const { col, totalCols } = fighter.stripCrop;
      const sw = img.naturalWidth / totalCols;
      const sh = img.naturalHeight * 0.8;
      ctx.drawImage(img, col * sw, 0, sw, sh, 12, H * 0.19, 232, 185);
    } else {
      ctx.drawImage(img, 12, H * 0.19, 232, 185);
    }
    ctx.restore();
  }

  // Super Move Title
  ctx.fillStyle = '#FDE047';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(fighter.name.toUpperCase(), 268, H * 0.30);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 30px sans-serif';
  ctx.fillText(moveName.toUpperCase(), 268, H * 0.38);
  ctx.restore();
}

function getNormalizedPhase(poseTimer: number, poseDuration?: number, fallback = 0.35): number {
  const dur = Math.max(0.08, poseDuration || fallback);
  return Math.max(0, Math.min(1, 1 - poseTimer / dur));
}

function snapCurve(t: number): number {
  // Fast snap windup (0..0.22), peak strike (0.22..0.58), smooth recovery (0.58..1)
  if (t < 0.22) return -(t / 0.22) * 0.28;
  if (t < 0.55) return Math.sin(((t - 0.22) / 0.33) * (Math.PI * 0.5));
  return Math.cos(((t - 0.55) / 0.45) * (Math.PI * 0.5));
}

type BodyArchetype = 'slender' | 'athletic' | 'titan';

function getFighterArchetype(fighter: FighterDefinition): BodyArchetype {
  const slenderIds = new Set([
    'cammy',
    'sakura',
    'ibuki',
    'c_viper',
    'aki',
    'elena',
    'mai',
    'lily',
    'yasmine',
    'ingrid',
    'kitana',
    'mileena',
    'sonya_blade',
    'jade',
    'chun_li',
    'juri',
    'kimberly',
    'manon',
    'tifa',
  ]);
  if (slenderIds.has(fighter.id)) return 'slender';

  const titanIds = new Set([
    'zangief',
    'marisa',
    'sagat',
    'shao_kahn',
    'jax',
    'goro',
    't_hawk',
    'alex',
    'balrog',
    'e_honda',
    'arjun',
    'akuma',
    'blanka',
  ]);
  if (titanIds.has(fighter.id) || fighter.bodyStyle === 'beast') return 'titan';
  return 'athletic';
}

export function drawFighterSprite(
  ctx: CanvasRenderingContext2D,
  fighter: FighterDefinition,
  state: FighterRenderState
): void {
  const {
    x,
    y,
    facing,
    vx = 0,
    vy = 0,
    pose,
    poseTimer,
    poseDuration,
    animTime,
    flashHit,
    frozenTimer,
    burnTimer,
    superActive,
    landTimer = 0,
    floorY = 446,
    scale = 1,
    stage,
    artStyle = 'street_fighter',
  } = state;
  const styleMorph = getFighterStyleMorph(artStyle);

  const light = buildStageLightRig(stage);
  const archetype = getFighterArchetype(fighter);
  const isFemale = archetype === 'slender' || fighter.id === 'marisa';
  // Natural 7.8-head realistic adult fighting proportions (~170px–188px on 540px stage)
  const archScale = archetype === 'titan' ? 1.24 : archetype === 'slender' ? 1.14 : 1.19;
  const effScale = scale * archScale;

  // Natural human musculature ratios (clavicle breadth, taper waist, slender wrists/ankles)
  const shoulderHalf = archetype === 'titan' ? 19.6 : archetype === 'slender' ? 12.2 : 16.0;
  const chestHalf = archetype === 'titan' ? 17.8 : archetype === 'slender' ? 11.4 : 14.5;
  const waistHalf = archetype === 'titan' ? 13.0 : archetype === 'slender' ? 7.6 : 10.2;
  const hipHalf = archetype === 'titan' ? 14.2 : archetype === 'slender' ? 11.6 : 12.0;
  const thighW = archetype === 'titan' ? 14.8 : archetype === 'slender' ? 10.6 : 12.6;
  const shinW = archetype === 'titan' ? 11.2 : archetype === 'slender' ? 8.2 : 9.6;
  const upperArmW = archetype === 'titan' ? 12.0 : archetype === 'slender' ? 7.4 : 9.5;
  const foreArmW = archetype === 'titan' ? 10.2 : archetype === 'slender' ? 6.4 : 8.1;

  // Ground shadow + subtle stage rim ground bounce
  ctx.save();
  const shadowScale = Math.max(0.38, 1 - Math.max(0, floorY - y) / 260);
  const fallStretch = pose === 'ko' || pose === 'knockdown' ? 1.55 : 1;
  const groundGrad = ctx.createRadialGradient(x, floorY + 5, 6, x, floorY + 5, 44 * fallStretch * shadowScale * effScale);
  groundGrad.addColorStop(0, 'rgba(0, 0, 0, 0.56)');
  groundGrad.addColorStop(0.7, 'rgba(0, 0, 0, 0.24)');
  groundGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = groundGrad;
  ctx.beginPath();
  ctx.ellipse(x, floorY + 5, 44 * fallStretch * shadowScale * effScale, 11 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  if (superActive || pose === 'special' || pose === 'punch' || pose === 'kick') {
    ctx.strokeStyle = toRgba(fighter.glowColor, 0.45);
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(x, floorY + 5, 48 * shadowScale * effScale, 13 * shadowScale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Normalized animation phases
  const walkPhase = animTime * 14.5;
  const idlePulse = Math.sin(animTime * 8.4);
  const punchP = pose === 'punch' ? snapCurve(getNormalizedPhase(poseTimer, poseDuration, 0.24)) : 0;
  const kickP = pose === 'kick' ? snapCurve(getNormalizedPhase(poseTimer, poseDuration, 0.34)) : 0;
  const projP = pose === 'projectile' ? snapCurve(getNormalizedPhase(poseTimer, poseDuration, 0.36)) : 0;
  const specP = pose === 'special' || pose === 'super' ? getNormalizedPhase(poseTimer, poseDuration, 0.5) : 0;
  const hitP = pose === 'hit' ? Math.sin(getNormalizedPhase(poseTimer, poseDuration, 0.24) * Math.PI) : 0;
  const fallP = pose === 'knockdown' ? getNormalizedPhase(poseTimer, poseDuration, 0.88) : 0;
  const koP = pose === 'ko' ? Math.min(1, getNormalizedPhase(poseTimer, poseDuration, 2.0) * 2.8) : 0;
  const landBounce = landTimer > 0 ? Math.sin((landTimer / 0.18) * Math.PI) : 0;

  const isShoryuken = pose === 'special' && fighter.specialRush === 'shoryuken';
  const isSpinSpecial =
    pose === 'special' &&
    (fighter.specialRush === 'flash_kick' ||
      fighter.specialRush === 'spinning_lariat' ||
      fighter.specialRush === 'spiral_arrow' ||
      fighter.specialRush === 'psycho_crusher');

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * effScale, effScale);

  // Super / Special / Fusion Energy Aura
  if (
    superActive ||
    pose === 'special' ||
    pose === 'projectile' ||
    fighter.franchise === 'fusion' ||
    fighter.id === 'raiden' ||
    fighter.id === 'blanka' ||
    fighter.id === 'ingrid'
  ) {
    const pulse = 1 + Math.sin(animTime * 16) * 0.08;
    const aura = ctx.createRadialGradient(0, -78, 8, 0, -78, 76 * pulse);
    aura.addColorStop(0, fighter.glowColor);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.globalAlpha = superActive ? 0.5 : pose === 'special' ? 0.36 : 0.2;
    ctx.beginPath();
    ctx.ellipse(0, -78, 46 * pulse, 84 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (fighter.id === 'raiden' || fighter.id === 'blanka' || superActive) {
      ctx.strokeStyle = fighter.glowColor;
      ctx.lineWidth = 2.0;
      for (let arc = 0; arc < 3; arc++) {
        const ang = animTime * 9 + arc * 2.1;
        const ax = Math.cos(ang) * 26;
        const ay = -78 + Math.sin(ang * 1.3) * 48;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax + Math.sin(animTime * 30 + arc) * 14, ay - 12);
        ctx.lineTo(ax - 6, ay - 24);
        ctx.stroke();
      }
    }
  }

  // Whole-body spin, somersault, lean & falling kinematics around natural Center-of-Mass (-78)
  const isJumpFlip = pose === 'jump' && Math.abs(vx) > 95;
  let bodyRot = 0;
  let bodyDx = 0;
  let bodyDy = 0;
  let bodySquashY = 1;
  let bodySquashX = 1;

  if (pose === 'ko') {
    const bounce = koP > 0.55 && koP < 0.85 ? Math.sin(((koP - 0.55) / 0.3) * Math.PI) * -14 : 0;
    bodyRot = -Math.min(1, koP * 1.15) * (Math.PI * 0.51);
    bodyDx = -24 * koP;
    bodyDy = 10 * koP + bounce;
  } else if (pose === 'knockdown') {
    if (fallP < 0.62) {
      const k = fallP / 0.62;
      bodyRot = -k * (Math.PI * 0.54);
      bodyDx = -20 * k;
      bodyDy = -8 * Math.sin(k * Math.PI);
    } else if (fallP < 0.82) {
      bodyRot = -Math.PI * 0.52;
      bodyDx = -20;
      bodyDy = Math.sin(((fallP - 0.62) / 0.2) * Math.PI) * -10;
    } else {
      const recover = (fallP - 0.82) / 0.18;
      bodyRot = -Math.PI * 0.52 * (1 - recover);
      bodyDx = -20 * (1 - recover);
    }
  } else if (pose === 'hit') {
    bodyRot = -0.28 * hitP;
    bodyDx = -12 * hitP;
  } else if (isJumpFlip) {
    const dirSign = vx * facing >= 0 ? 1 : -1;
    bodyRot = dirSign * ((animTime * 11) % (Math.PI * 2));
  } else if (isSpinSpecial) {
    bodyRot = (fighter.specialRush === 'flash_kick' ? -1 : 1) * (specP * Math.PI * 4);
    bodyDy = -16;
  } else if (isShoryuken) {
    bodyRot = 0.08;
    bodyDy = -18 * Math.sin(specP * Math.PI);
  } else if (pose === 'special' && fighter.specialRush === 'ice_slide') {
    bodyRot = -0.92;
    bodyDy = 26;
  } else if (pose === 'crouch' || pose === 'block') {
    bodySquashY = 0.86;
    bodySquashX = 1.06;
  } else if (landBounce > 0) {
    bodySquashY = 1 - landBounce * 0.14;
    bodySquashX = 1 + landBounce * 0.08;
  }

  ctx.translate(bodyDx, bodyDy);
  ctx.translate(0, -78);
  ctx.rotate(bodyRot);
  ctx.scale(bodySquashX, bodySquashY);
  ctx.translate(0, 78);

  // TRUE FULL-BODY STYLE TRANSFORMATION (not a filter!):
  // When any non-default style is active (LEGO, Naruto, Pixar, Cartoon Network,
  // Disney, Marvel, DC, Manga, Cuphead 1930s, Cyberpunk), render that style's
  // completely rebuilt character rig wearing the fighter's exact colors & gear.
  if (artStyle !== 'street_fighter') {
    drawStyledFullFighter(ctx, fighter, artStyle, {
      pose,
      animTime,
      punchP,
      kickP,
      projP,
      specP,
      hitP,
      walkPhase,
      idlePulse,
    });

    // Combat strike arcs, guard shield & hit/freeze/burn feedback on top of the styled rig
    if (pose === 'punch' && punchP > 0.12) {
      ctx.strokeStyle = artStyle === 'manga' ? '#09090B' : fighter.glowColor;
      ctx.lineWidth = 3.2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(26, -86 + i * 11);
        ctx.lineTo(54 + 34 * punchP, -86 + i * 8);
        ctx.stroke();
      }
    } else if (pose === 'kick' && kickP > 0.12) {
      ctx.strokeStyle = artStyle === 'manga' ? '#09090B' : fighter.glowColor;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(24, -60, 48, -0.95 * kickP, 0.85 * kickP);
      ctx.stroke();
    } else if (pose === 'block') {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(26, -74, 42, -1.15, 1.15);
      ctx.stroke();
    }

    if (flashHit) {
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.beginPath();
      ctx.ellipse(0, -76, 36, 76, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (frozenTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.36)';
      ctx.beginPath();
      ctx.roundRect(-34, -152, 68, 152, 10);
      ctx.fill();
    } else if (burnTimer > 0) {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.38)';
      ctx.beginPath();
      ctx.arc(0, -74 + Math.sin(animTime * 20) * 6, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // Authentic Cuphead Character Hero rendering when added via Cuphead-Style Search / Event Builder
  if (!fighter.portraitUrl && fighter.cupheadHeroStyle) {
    const heroStyle = fighter.cupheadHeroStyle;
    const isMovingPose = pose === 'walk' || pose === 'special' || pose === 'super';
    const lungeDx =
      pose === 'punch'
        ? 22 * punchP
        : pose === 'kick'
          ? 14 * kickP
          : pose === 'projectile'
            ? 12 * projP
            : pose === 'special' || pose === 'super'
              ? 18 * Math.sin(specP * Math.PI)
              : 0;
    const cupSquashY = pose === 'crouch' || pose === 'block' ? 0.8 : 1;

    ctx.save();
    ctx.translate(lungeDx, 0);
    drawFighterStyleBackFX(ctx, artStyle, fighter.glowColor, 145, animTime);
    ctx.scale(2.55 * styleMorph.overallScaleX, 2.55 * cupSquashY * styleMorph.overallScaleY);
    if (CLASSIC_CUP_HEROES.has(heroStyle)) {
      drawClassicCupheadFighter(ctx, heroStyle, animTime, isMovingPose, pose === 'crouch');
    } else {
      drawIconicCharacterHero(
        ctx,
        heroStyle,
        animTime,
        isMovingPose,
        pose === 'crouch',
        pose === 'special' && isShoryuken
      );
    }
    ctx.restore();
    drawFighterStyleFX(ctx, artStyle, fighter.glowColor, fighter.skinTone, 145, animTime);

    // Fighting strike trails, guard shield & freeze/burn overlays
    if (pose === 'punch' && punchP > 0.12) {
      ctx.strokeStyle = fighter.glowColor;
      ctx.lineWidth = 3.2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(26, -78 + i * 11);
        ctx.lineTo(54 + 34 * punchP, -78 + i * 8);
        ctx.stroke();
      }
    } else if (pose === 'kick' && kickP > 0.12) {
      ctx.strokeStyle = fighter.glowColor;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(24, -60, 48, -0.95 * kickP, 0.85 * kickP);
      ctx.stroke();
    } else if (pose === 'block') {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(24, -68, 40, -1.15, 1.15);
      ctx.stroke();
    }

    if (flashHit) {
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.beginPath();
      ctx.ellipse(0, -76, 36, 76, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (frozenTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.36)';
      ctx.beginPath();
      ctx.roundRect(-34, -152, 68, 152, 10);
      ctx.fill();
    } else if (burnTimer > 0) {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.38)';
      ctx.beginPath();
      ctx.arc(0, -74 + Math.sin(animTime * 20) * 6, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // Full-body character image with articulated multi-band body movement & motion trails
  const transparentEntry = getTransparentSprite(fighter);
  if (transparentEntry?.canvas) {
    const spriteCanvas = getStylizedSpriteCanvas(
      transparentEntry.canvas,
      fighter.id || fighter.portraitUrl || 'fighter',
      artStyle
    );
    const targetH = (archetype === 'titan' ? 174 : archetype === 'slender' ? 164 : 170) * styleMorph.overallScaleY;
    const aspect = transparentEntry.w / Math.max(1, transparentEntry.h);
    const drawW = targetH * aspect * styleMorph.overallScaleX;
    const drawH = targetH;
    const motionAmp = (fighter.motionScale ?? 1.0) * styleMorph.bounceAmp;

    let poseDx = 0;
    let poseDy = 0;
    let poseRot = 0;
    let poseScaleX = 1;
    let poseScaleY = 1;

    if (pose === 'idle') {
      poseDy = Math.abs(idlePulse) * 2.0 * motionAmp;
      poseScaleY = 1 + idlePulse * 0.024 * motionAmp;
      poseScaleX = 1 - idlePulse * 0.015 * motionAmp;
    } else if (pose === 'walk') {
      poseDy = -Math.abs(Math.sin(walkPhase)) * 7.5 * motionAmp;
      poseRot = (0.1 + Math.sin(walkPhase * 2) * 0.04) * motionAmp;
    } else if (pose === 'crouch') {
      poseScaleY = 0.76;
      poseScaleX = 1.11;
    } else if (pose === 'block') {
      poseScaleY = 0.85;
      poseScaleX = 1.06;
      poseDx = -5;
      poseRot = -0.07;
    } else if (pose === 'punch') {
      poseDx = 22 * punchP * motionAmp;
      poseRot = 0.17 * punchP * motionAmp;
      poseScaleX = 1 + 0.09 * Math.max(0, punchP) * motionAmp;
    } else if (pose === 'kick') {
      poseDx = 15 * kickP * motionAmp;
      poseDy = -11 * Math.max(0, kickP) * motionAmp;
      poseRot = -0.24 * kickP * motionAmp;
      poseScaleX = 1 + 0.1 * Math.max(0, kickP) * motionAmp;
    } else if (pose === 'projectile') {
      poseDx = 13 * projP * motionAmp;
      poseRot = 0.12 * projP * motionAmp;
      poseScaleX = 1 + 0.06 * Math.max(0, projP) * motionAmp;
    } else if (pose === 'special' || pose === 'super') {
      if (!isSpinSpecial && !isShoryuken) {
        poseDx = 17 * Math.sin(specP * Math.PI) * motionAmp;
        poseRot = 0.14 * Math.sin(specP * Math.PI) * motionAmp;
      }
    } else if (pose === 'jump' && !isJumpFlip) {
      poseRot = vy < 0 ? -0.12 : 0.1;
    } else if (pose === 'victory') {
      poseDy = -Math.abs(Math.sin(animTime * 7.5)) * 12 * motionAmp;
    }

    const imgFlip = fighter.naturalFacing === 'left' ? -1 : 1;

    // Articulated 16-strip curved spine/torso/leg puppet deformation (seamless, zero hard cuts!)
    const drawArticulatedBodyMesh = (
      source: HTMLCanvasElement,
      extraDx = 0,
      extraDy = 0,
      alpha = 1
    ) => {
      const strips = 16;
      const srcW = source.width;
      const srcH = source.height;
      const srcSliceH = srcH / strips;
      const destSliceH = drawH / strips;
      const overlap = 1.35;

      const strideSin = pose === 'walk' ? Math.sin(walkPhase) : 0;
      const swaySin = Math.sin(animTime * 4.4);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(poseDx + extraDx, poseDy + extraDy);
      ctx.scale(poseScaleX, poseScaleY);
      ctx.translate(0, -drawH * 0.5);
      ctx.rotate(poseRot);
      ctx.translate(0, drawH * 0.5);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      for (let i = 0; i < strips; i++) {
        // t: 0 = crown of head, 0.42 = chest/shoulders, 0.65 = hips, 1.0 = feet
        const t = (i + 0.5) / strips;
        const upperWeight = Math.max(0, 1 - t * 1.18);
        const torsoBell = Math.exp(-Math.pow((t - 0.36) / 0.2, 2));
        const lowerWeight = Math.max(0, (t - 0.48) / 0.52);

        let segDx = 0;
        let segDy = 0;
        let segScaleX = 1;

        if (pose === 'idle') {
          segDx = (swaySin * 3.2 * upperWeight + idlePulse * 1.8 * torsoBell) * motionAmp;
          segDy = idlePulse * 2.4 * upperWeight * motionAmp;
          segScaleX = 1 + idlePulse * 0.032 * torsoBell * motionAmp;
        } else if (pose === 'walk') {
          segDx =
            (strideSin * 8.5 * lowerWeight + Math.cos(walkPhase) * 2.4 * upperWeight) * motionAmp;
          segDy = -Math.abs(strideSin) * 4.5 * lowerWeight * motionAmp;
          segScaleX = 1 + Math.abs(strideSin) * 0.04 * torsoBell * motionAmp;
        } else if (pose === 'punch' || pose === 'projectile') {
          const act = pose === 'punch' ? punchP : projP;
          segDx = (act * 20 * torsoBell + act * 9 * upperWeight - act * 5 * lowerWeight) * motionAmp;
          segScaleX = 1 + act * 0.14 * torsoBell * motionAmp;
        } else if (pose === 'kick') {
          segDx = (-12 * kickP * upperWeight + 22 * kickP * lowerWeight) * motionAmp;
          segDy = (-14 * Math.max(0, kickP) * lowerWeight) * motionAmp;
          segScaleX = 1 + 0.08 * Math.max(0, kickP) * lowerWeight * motionAmp;
        } else if (pose === 'hit') {
          segDx = (-18 * hitP * upperWeight - 6 * hitP * torsoBell) * motionAmp;
          segDy = 4 * hitP * torsoBell * motionAmp;
        } else if (pose === 'crouch' || pose === 'block') {
          segDx = 7 * torsoBell * motionAmp;
          segScaleX = 1 + 0.06 * torsoBell;
        } else if (pose === 'special' || pose === 'super') {
          const surge = Math.sin(specP * Math.PI);
          segDx = (18 * surge * torsoBell + Math.sin(animTime * 28 + i * 0.6) * 2.5) * motionAmp;
          segScaleX = 1 + 0.11 * surge * torsoBell * motionAmp;
        } else if (pose === 'victory') {
          segDx = Math.sin(animTime * 7 + i * 0.25) * 3.5 * upperWeight * motionAmp;
        }

        const sy = i * srcSliceH;
        const dyTop = -drawH + i * destSliceH + segDy;
        // Per-style anatomical silhouette morph (e.g. big toon head, square LEGO shoulders, heroic Marvel V-taper)
        const regionScaleX =
          t < 0.28
            ? styleMorph.headScaleX
            : t < 0.56
              ? styleMorph.chestScaleX
              : styleMorph.lowerScaleX;
        const sliceW = drawW * segScaleX * regionScaleX;

        ctx.save();
        ctx.translate(segDx, 0);
        ctx.scale(imgFlip, 1);
        ctx.drawImage(
          source,
          0,
          sy,
          srcW,
          Math.min(srcH - sy, srcSliceH + 1),
          -sliceW * 0.5,
          dyTop,
          sliceW,
          destSliceH + overlap
        );
        ctx.restore();
      }
      ctx.restore();
    };

    // Behind-character style silhouette FX (DC billowing cape, Naruto chakra shroud, Marvel speed lines)
    drawFighterStyleBackFX(ctx, artStyle, fighter.glowColor, drawH, animTime);

    // Motion blur afterimages on dashes & fast attacks
    const isFastAttack =
      (pose === 'punch' && punchP > 0.2) ||
      (pose === 'kick' && kickP > 0.2) ||
      pose === 'special' ||
      pose === 'super' ||
      Math.abs(vx) > 155;
    if (isFastAttack && !flashHit) {
      const trailDir = vx * facing < -40 ? 1 : -1;
      drawArticulatedBodyMesh(spriteCanvas, trailDir * 18, 2, 0.22);
      drawArticulatedBodyMesh(spriteCanvas, trailDir * 9, 1, 0.34);
    }

    ctx.save();
    ctx.shadowColor = superActive || pose === 'special' || pose === 'super' ? fighter.glowColor : 'rgba(0,0,0,0.68)';
    ctx.shadowBlur = superActive ? 22 : pose === 'special' ? 16 : 12;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = superActive ? 0 : 4;
    drawArticulatedBodyMesh(spriteCanvas, 0, 0, 1);
    ctx.restore();

    // Foreground style character accessories (LEGO head stud, Naruto headband tail, Disney sparkles, Cyberpunk rings)
    drawFighterStyleFX(ctx, artStyle, fighter.glowColor, fighter.skinTone, drawH, animTime);

    if (flashHit && transparentEntry.flashCanvas) {
      drawArticulatedBodyMesh(transparentEntry.flashCanvas, 0, 0, 0.85);
    }

    // Kinetic attack speed lines, rising flame spiral & guard energy arc
    if (pose === 'punch' && punchP > 0.12) {
      ctx.strokeStyle = fighter.glowColor;
      ctx.lineWidth = 3.0;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(20, -92 + i * 11);
        ctx.lineTo(44 + 34 * punchP * (fighter.id === 'dhalsim' ? 2.2 : 1), -92 + i * 8);
        ctx.stroke();
      }
    } else if (pose === 'kick' && kickP > 0.12) {
      ctx.strokeStyle = fighter.glowColor;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(22, -74, 48, -0.95 * kickP, 0.85 * kickP);
      ctx.stroke();
    } else if (isShoryuken) {
      ctx.strokeStyle = fighter.glowColor;
      ctx.lineWidth = 4.0;
      ctx.beginPath();
      ctx.moveTo(14, -36);
      ctx.quadraticCurveTo(32, -96, 16, -168);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(14, -46);
      ctx.quadraticCurveTo(26, -96, 15, -160);
      ctx.stroke();
    } else if (pose === 'block') {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(22, -76, 38, -1.15, 1.15);
      ctx.stroke();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
      ctx.beginPath();
      ctx.arc(22, -76, 38, -1.15, 1.15);
      ctx.fill();
    }

    if (frozenTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.36)';
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.roundRect(-drawW * 0.36, -drawH, drawW * 0.72, drawH, 10);
      ctx.fill();
      ctx.stroke();
    } else if (burnTimer > 0) {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.38)';
      ctx.beginPath();
      ctx.arc(0, -drawH * 0.55 + Math.sin(animTime * 20) * 6, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  const skin = flashHit ? '#FFFFFF' : frozenTimer > 0 ? '#7DD3FC' : fighter.skinTone;
  const primary = flashHit ? '#FFFFFF' : fighter.primaryColor;
  const secondary = flashHit ? '#F8FAFC' : fighter.secondaryColor;
  const accent = flashHit ? '#F8FAFC' : fighter.accentColor;

  // Blanka hunch & street fighter crouch/lean
  const isBlankaCrouch = fighter.id === 'blanka' && (pose === 'idle' || pose === 'walk');
  const torsoTilt =
    pose === 'walk'
      ? 0.13 + Math.sin(walkPhase * 2) * 0.035 + (isBlankaCrouch ? 0.18 : 0)
      : pose === 'punch'
        ? 0.24 * punchP
        : pose === 'kick'
          ? -0.32 * Math.max(0, kickP)
          : pose === 'projectile'
            ? 0.18 * projP
            : pose === 'crouch' || pose === 'block'
              ? 0.18
              : pose === 'jump' && !isJumpFlip
                ? vy < 0
                  ? -0.14
                  : 0.12
                : isBlankaCrouch
                  ? 0.26
                  : 0.07;

  const stanceSquat =
    pose === 'crouch' || pose === 'block'
      ? 14
      : isBlankaCrouch
        ? 7
        : pose === 'idle'
          ? 4 + idlePulse * 2.2
          : pose === 'walk'
            ? 2 - Math.abs(Math.sin(walkPhase)) * 4.5
            : pose === 'victory'
              ? -Math.abs(Math.sin(animTime * 7)) * 6
              : 0;

  // Clothing taxonomy for authentic Capcom silhouettes
  const hasBaggyGiPants =
    fighter.id === 'ryu' ||
    fighter.id === 'ken' ||
    fighter.id === 'akuma' ||
    fighter.id === 'manon' ||
    fighter.id === 'sakura' ||
    fighter.id === 'jamie' ||
    fighter.id === 'fei_long' ||
    fighter.id === 'guile' ||
    fighter.id === 'terry' ||
    fighter.id === 'arjun' ||
    fighter.id === 'luke' ||
    fighter.id === 'dee_jay' ||
    fighter.id === 't_hawk';

  const bareLegFighter =
    fighter.id === 'cammy' ||
    fighter.id === 'elena' ||
    fighter.id === 'mai' ||
    fighter.id === 'sagat' ||
    fighter.id === 'zangief' ||
    fighter.id === 'dhalsim' ||
    fighter.id === 'juri' ||
    fighter.id === 'tifa' ||
    fighter.id === 'blanka' ||
    fighter.id === 'e_honda';

  const legFill =
    fighter.id === 'chun_li'
      ? '#475569'
      : fighter.id === 'tifa'
        ? skin
        : fighter.id === 'arjun'
          ? '#E2E8F0'
          : fighter.id === 'luke' || fighter.id === 'dee_jay' || fighter.id === 'jamie' || fighter.id === 'terry'
            ? '#1E293B'
            : bareLegFighter
              ? skin
              : primary;

  const barefootFighter =
    fighter.id === 'ryu' ||
    fighter.id === 'ken' ||
    fighter.id === 'akuma' ||
    fighter.id === 'sagat' ||
    fighter.id === 'dhalsim' ||
    fighter.id === 'elena' ||
    fighter.id === 'blanka' ||
    fighter.id === 'e_honda' ||
    fighter.id === 'arjun' ||
    fighter.id === 'juri';

  // Street Fighter Deep Coiled Martial Stance Leg Kinematics (feet cleanly grounded on y = 0!)
  const strideSin = pose === 'walk' ? Math.sin(walkPhase) : 0;
  let backHipAng = 0.42;
  let backKneeBend = -0.22;
  let frontHipAng = -0.46;
  let frontKneeBend = 0.5;

  if (pose === 'idle') {
    backHipAng = 0.42 + idlePulse * 0.04;
    backKneeBend = -0.22 - idlePulse * 0.04;
    frontHipAng = -0.46 - idlePulse * 0.04;
    frontKneeBend = 0.5 + idlePulse * 0.05;
  } else if (pose === 'walk') {
    backHipAng = strideSin * 0.58 + 0.14;
    backKneeBend = Math.max(-0.18, -strideSin * 0.52);
    frontHipAng = -strideSin * 0.58 - 0.14;
    frontKneeBend = Math.max(0.08, strideSin * 0.56 + 0.2);
  } else if (pose === 'jump') {
    if (vy < 0 || isJumpFlip) {
      backHipAng = 0.58;
      backKneeBend = 1.05;
      frontHipAng = -0.78;
      frontKneeBend = 1.18;
    } else {
      backHipAng = 0.36;
      backKneeBend = 0.34;
      frontHipAng = -0.28;
      frontKneeBend = 0.34;
    }
  } else if (pose === 'crouch' || pose === 'block') {
    backHipAng = 0.68;
    backKneeBend = 0.92;
    frontHipAng = -0.68;
    frontKneeBend = 1.02;
  } else if (pose === 'punch' || pose === 'projectile') {
    const p = pose === 'punch' ? punchP : projP;
    backHipAng = 0.48 + p * 0.16;
    backKneeBend = -0.22;
    frontHipAng = -0.52 - p * 0.24;
    frontKneeBend = 0.62 + p * 0.18;
  } else if (pose === 'kick') {
    // Classic high Yoko-Geri / Roundhouse kick
    backHipAng = 0.24;
    backKneeBend = 0.12;
    frontHipAng = -1.56 * kickP;
    frontKneeBend = kickP < 0.2 ? 1.05 : 0.05;
  } else if (isShoryuken) {
    // Iconic Shoryuken knee tuck
    backHipAng = 0.22;
    backKneeBend = 0.18;
    frontHipAng = -1.08;
    frontKneeBend = 1.52;
  } else if (pose === 'special' && (fighter.specialRush === 'lightning_legs' || fighter.specialRush === 'bicycle_kick')) {
    const alt = Math.sin(animTime * 46);
    frontHipAng = -1.28 + alt * 0.42;
    frontKneeBend = 0.18 + Math.max(0, -alt) * 0.55;
    backHipAng = -0.92 - alt * 0.42;
    backKneeBend = 0.22 + Math.max(0, alt) * 0.55;
  } else if (pose === 'hit' || pose === 'knockdown' || pose === 'ko') {
    const flail = pose === 'ko' && koP > 0.72 ? 0 : Math.sin(animTime * 22) * 0.22;
    backHipAng = 0.34 + flail;
    backKneeBend = 0.38;
    frontHipAng = -0.26 - flail;
    frontKneeBend = 0.36;
  }

  const drawAnatomicalFoot = (shinLen: number, isBare: boolean) => {
    const footFill =
      fighter.id === 'chun_li'
        ? '#F8FAFC'
        : fighter.id === 'tifa'
          ? '#B91C1C'
          : fighter.id === 'kimberly'
            ? '#14B8A6'
            : isBare
              ? skin
              : secondary;

    ctx.save();
    ctx.translate(0, shinLen - 1.5);
    const finish: MaterialFinish = isBare ? 'skin' : fighter.bodyStyle === 'cyber' ? 'metal' : 'leather';
    ctx.fillStyle = makeMaterialGradient(ctx, 0, -3, 0, 7, footFill, finish, light);
    ctx.strokeStyle = isBare ? light.skinInk : light.fabricInk;
    ctx.lineWidth = 1.1;
    // Realistic anatomical arch, heel & fore-foot proportion (~15px total length)
    ctx.beginPath();
    ctx.moveTo(-4.0, -2.5);
    ctx.quadraticCurveTo(3.5, -1.2, 12.2, 2.2);
    ctx.quadraticCurveTo(14.5, 4.4, 12.2, 5.6);
    ctx.lineTo(-4.8, 5.6);
    ctx.quadraticCurveTo(-5.8, 2.4, -4.0, -2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (isBare) {
      ctx.fillStyle = makeMaterialGradient(
        ctx,
        -4,
        -5,
        4,
        0,
        fighter.id === 'juri' ? '#EC4899' : fighter.id === 'blanka' ? '#FACC15' : secondary,
        'cotton',
        light
      );
      ctx.fillRect(-4.2, -5.2, 8.2, 4.0);
      ctx.strokeRect(-4.2, -5.2, 8.2, 4.0);
    } else {
      ctx.fillStyle = mixHex('#1E293B', light.ambientShadow, 0.5);
      ctx.fillRect(-4.8, 3.8, 17.0, 2.0);
    }
    ctx.restore();
  };

  const drawJointedLeg = (
    hipX: number,
    hipY: number,
    hipAng: number,
    kneeBend: number,
    isKicking = false
  ) => {
    const stretchLeg = fighter.id === 'dhalsim' && pose === 'kick' && isKicking ? 1 + 0.85 * Math.max(0, kickP) : 1;
    // Realistic long legs (35px thigh + 35px shin = ~70px leg span on ~150px base stature)
    const thighLen = (archetype === 'slender' ? 35 : 34) * (0.5 + 0.5 * stretchLeg);
    const shinLen = (archetype === 'slender' ? 35 : 34) * stretchLeg;

    const legThighW = hasBaggyGiPants ? thighW * 1.2 : thighW;
    const legShinW = hasBaggyGiPants ? shinW * 1.24 : shinW;

    const shinColor =
      fighter.id === 'chun_li'
        ? '#F8FAFC'
        : fighter.id === 'tifa'
          ? '#B91C1C'
          : fighter.id === 'juri' || fighter.id === 'elena' || fighter.id === 'cammy' || fighter.id === 'mai'
            ? skin
            : legFill;

    const thighFinish: MaterialFinish =
      legFill === skin ? 'skin' : fighter.bodyStyle === 'cyber' ? 'metal' : 'cotton';
    const shinFinish: MaterialFinish =
      shinColor === skin ? 'skin' : fighter.bodyStyle === 'cyber' ? 'metal' : hasBaggyGiPants ? 'cotton' : 'leather';

    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(hipAng);
    drawLimbSegment(
      ctx,
      0,
      0,
      legThighW,
      0,
      thighLen,
      legThighW * 0.72,
      legFill,
      light,
      thighFinish,
      hasBaggyGiPants ? 0.14 : 0.24,
      0.14
    );
    ctx.translate(0, thighLen);
    ctx.rotate(kneeBend);
    drawLimbSegment(
      ctx,
      0,
      0,
      legShinW,
      0,
      shinLen,
      hasBaggyGiPants ? legShinW * 0.8 : legShinW * 0.48,
      shinColor,
      light,
      shinFinish,
      hasBaggyGiPants ? 0.1 : 0.06,
      hasBaggyGiPants ? 0.16 : 0.36
    );

    if (
      !barefootFighter &&
      (fighter.bodyStyle === 'military' ||
        fighter.bodyStyle === 'ninja' ||
        fighter.id === 'chun_li' ||
        fighter.id === 'tifa' ||
        fighter.id === 'terry')
    ) {
      const cuffColor =
        fighter.id === 'chun_li' ? '#F8FAFC' : fighter.id === 'tifa' ? '#991B1B' : secondary;
      ctx.fillStyle = makeMaterialGradient(ctx, -legShinW * 0.4, 8, legShinW * 0.4, 8, cuffColor, 'leather', light);
      ctx.strokeStyle = light.fabricInk;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(-legShinW * 0.38, 12, legShinW * 0.76, shinLen - 12, 2.5);
      ctx.fill();
      ctx.stroke();
    }

    drawAnatomicalFoot(shinLen, barefootFighter);

    if (isKicking && kickP > 0.2) {
      ctx.strokeStyle = fighter.glowColor;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.arc(4, shinLen, 28, -0.9, 1.0);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Articulated 2-bone arm poses
  const getArmPose = (isFront: boolean): { shAng: number; elBend: number; extendBoost: number } => {
    if (pose === 'punch') {
      const yogaMult = fighter.id === 'dhalsim' ? 2.5 : 1;
      if (isFront) {
        return {
          shAng: -0.05 * Math.max(0, punchP) - 0.58 * (1 - Math.max(0, punchP)),
          elBend: 0.1 + (1 - Math.max(0, punchP)) * 0.95,
          extendBoost: Math.max(0, punchP) * 16 * yogaMult,
        };
      }
      return { shAng: 0.68, elBend: -1.35, extendBoost: 0 };
    }
    if (pose === 'projectile') {
      return isFront
        ? { shAng: -0.06, elBend: 0.1, extendBoost: 12 * Math.max(0, projP) }
        : { shAng: 0.04, elBend: -0.18, extendBoost: 10 * Math.max(0, projP) };
    }
    if (pose === 'kick') {
      return isFront
        ? { shAng: -0.82, elBend: -1.18, extendBoost: 0 }
        : { shAng: 0.88, elBend: -0.68, extendBoost: 0 };
    }
    if (pose === 'block') {
      return isFront
        ? { shAng: -1.15, elBend: -1.32, extendBoost: 0 }
        : { shAng: -0.82, elBend: -1.4, extendBoost: 0 };
    }
    if (isShoryuken) {
      return isFront
        ? { shAng: -1.62, elBend: -0.06, extendBoost: 14 }
        : { shAng: 0.6, elBend: -1.15, extendBoost: 0 };
    }
    if (pose === 'special' || pose === 'super') {
      if (fighter.specialRush === 'spinning_lariat') {
        return { shAng: 0, elBend: 0, extendBoost: 14 };
      }
      if (fighter.specialRush === 'hundred_slap') {
        const slap = Math.sin(animTime * 54 + (isFront ? 0 : Math.PI));
        return { shAng: slap * 0.35 - 0.15, elBend: -0.25, extendBoost: 14 + slap * 8 };
      }
      return isFront
        ? { shAng: -1.25, elBend: -0.18, extendBoost: 12 }
        : { shAng: 0.58, elBend: -0.92, extendBoost: 0 };
    }
    if (pose === 'victory') {
      return isFront
        ? { shAng: -2.2 + Math.sin(animTime * 7) * 0.12, elBend: -0.2, extendBoost: 5 }
        : { shAng: 0.48, elBend: -0.95, extendBoost: 0 };
    }
    if (pose === 'hit' || pose === 'knockdown' || pose === 'ko') {
      const flail = pose === 'ko' && koP > 0.72 ? 0 : Math.sin(animTime * 20) * 0.35;
      return isFront
        ? { shAng: -0.9 + flail, elBend: -0.3, extendBoost: 0 }
        : { shAng: 0.9 - flail, elBend: -0.35, extendBoost: 0 };
    }
    if (pose === 'walk') {
      const armSw = Math.sin(walkPhase) * (isFront ? 0.5 : -0.5);
      return isFront
        ? { shAng: -0.62 + armSw * 0.5, elBend: -1.16, extendBoost: 0 }
        : { shAng: -0.28 - armSw * 0.5, elBend: -1.55, extendBoost: 0 };
    }
    if (pose === 'crouch') {
      return isFront
        ? { shAng: -0.45, elBend: -1.22, extendBoost: 0 }
        : { shAng: -0.18, elBend: -1.5, extendBoost: 0 };
    }
    const guardBounce = idlePulse * 0.09;
    return isFront
      ? { shAng: -0.68 + guardBounce, elBend: -1.12, extendBoost: 0 }
      : { shAng: -0.34 - guardBounce, elBend: -1.62, extendBoost: 0 };
  };

  const drawJointedArm = (shX: number, shY: number, isFront: boolean) => {
    const { shAng, elBend, extendBoost } = getArmPose(isFront);
    const sleeved =
      fighter.bodyStyle === 'sorcerer' ||
      fighter.id === 'c_viper' ||
      fighter.id === 'm_bison' ||
      fighter.id === 'jp' ||
      fighter.id === 'ed' ||
      fighter.id === 'cammy' ||
      fighter.id === 'ingrid' ||
      fighter.id === 'manon' ||
      fighter.id === 'jamie' ||
      fighter.id === 'kimberly';
    const armFill =
      fighter.bodyStyle === 'cyber'
        ? '#CBD5E1'
        : fighter.id === 'jamie'
          ? '#EAB308'
          : sleeved
            ? primary
            : skin;
    const foreArmFill =
      fighter.bodyStyle === 'cyber'
        ? '#CBD5E1'
        : fighter.id === 'c_viper' || fighter.id === 'm_bison' || fighter.id === 'jp'
          ? primary
          : skin;

    const armFinish: MaterialFinish = armFill === skin ? 'skin' : fighter.bodyStyle === 'cyber' ? 'metal' : 'cotton';
    const foreFinish: MaterialFinish = foreArmFill === skin ? 'skin' : fighter.bodyStyle === 'cyber' ? 'metal' : 'cotton';

    const upperLen = (archetype === 'slender' ? 22.0 : 23.5) + extendBoost * 0.42;
    const foreLen = (archetype === 'slender' ? 21.0 : 22.5) + extendBoost * 0.58;

    ctx.save();
    ctx.translate(shX, shY);
    ctx.rotate(shAng);
    drawLimbSegment(
      ctx,
      0,
      0,
      upperArmW,
      upperLen,
      0,
      upperArmW * 0.72,
      armFill,
      light,
      armFinish,
      0.22,
      0.14
    );

    if (fighter.id === 'ryu' || fighter.id === 'ken' || fighter.id === 'akuma' || fighter.id === 'manon') {
      ctx.fillStyle = makeMaterialGradient(ctx, 0, -5, 0, 5, primary, 'cotton', light);
      ctx.strokeStyle = light.fabricInk;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-2, -upperArmW * 0.55);
      ctx.lineTo(6.5, -upperArmW * 0.62);
      ctx.lineTo(3.5, upperArmW * 0.62);
      ctx.lineTo(-2, upperArmW * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.translate(upperLen, 0);
    ctx.rotate(elBend);
    drawLimbSegment(
      ctx,
      0,
      0,
      foreArmW * 1.04,
      foreLen,
      0,
      foreArmW * 0.56,
      foreArmFill,
      light,
      foreFinish,
      0.2,
      0.1
    );

    if (fighter.id === 'chun_li') {
      ctx.fillStyle = makeMaterialGradient(ctx, foreLen - 9, -6, foreLen - 9, 6, '#334155', 'leather', light);
      ctx.strokeStyle = light.fabricInk;
      ctx.lineWidth = 1.0;
      ctx.fillRect(foreLen - 10, -5.5, 8, 11);
      ctx.strokeRect(foreLen - 10, -5.5, 8, 11);
      ctx.fillStyle = makeMaterialGradient(ctx, foreLen - 8, -10, foreLen - 4, -5, '#E2E8F0', 'metal', light);
      ctx.beginPath();
      ctx.moveTo(foreLen - 8, -5.5);
      ctx.lineTo(foreLen - 6, -10);
      ctx.lineTo(foreLen - 4, -5.5);
      ctx.fill();
      ctx.stroke();
    } else if (
      fighter.id === 'ed' ||
      fighter.id === 'yasmine' ||
      fighter.id === 'sagat' ||
      fighter.id === 'luke' ||
      fighter.id === 'tifa'
    ) {
      ctx.fillStyle = makeMaterialGradient(
        ctx,
        foreLen - 8,
        -4,
        foreLen - 8,
        4,
        fighter.id === 'tifa' ? '#1E293B' : '#E2E8F0',
        'cotton',
        light
      );
      ctx.strokeStyle = light.fabricInk;
      ctx.lineWidth = 1.0;
      ctx.fillRect(foreLen - 8.5, -foreArmW * 0.36, 8.5, foreArmW * 0.72);
      ctx.strokeRect(foreLen - 8.5, -foreArmW * 0.36, 8.5, foreArmW * 0.72);
    } else if (fighter.id === 'elena') {
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(foreLen - 6, -3.5);
      ctx.lineTo(foreLen - 6, 3.5);
      ctx.moveTo(foreLen - 9.5, -3.5);
      ctx.lineTo(foreLen - 9.5, 3.5);
      ctx.stroke();
    }

    // Proportional Natural Human Hand / Clenched Fist (~9-12px, NOT oversized cartoon ball)
    const fistR =
      fighter.id === 'balrog' ? 8.2 : archetype === 'titan' ? 6.0 : archetype === 'slender' ? 4.4 : 5.1;
    const gloveColor =
      fighter.id === 'balrog' || fighter.id === 'ryu'
        ? '#DC2626'
        : fighter.id === 'ed' || fighter.id === 'yasmine'
          ? '#F8FAFC'
          : fighter.id === 'chun_li' || fighter.id === 'juri'
            ? skin
            : fighter.id === 'tifa' || fighter.id === 'ken'
              ? '#1E293B'
              : secondary;

    const handFinish: MaterialFinish = gloveColor === skin ? 'skin' : 'leather';
    ctx.fillStyle = makeMaterialGradient(ctx, foreLen, -fistR, foreLen, fistR, gloveColor, handFinish, light);
    ctx.strokeStyle = handFinish === 'skin' ? light.skinInk : light.fabricInk;
    ctx.lineWidth = 1.1;
    if (pose === 'projectile') {
      ctx.beginPath();
      ctx.roundRect(foreLen - 1.5, -fistR * 0.9, fistR * 1.45, fistR * 1.8, 2.5);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.roundRect(foreLen - 1.5, -fistR * 0.78, fistR * 1.9, fistR * 1.56, fistR * 0.45);
      ctx.fill();
      ctx.stroke();
      // Subtle finger-curl crease
      ctx.strokeStyle = toRgba(light.ambientShadow, 0.35);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(foreLen + fistR * 0.52, -fistR * 0.5);
      ctx.lineTo(foreLen + fistR * 0.52, fistR * 0.5);
      ctx.stroke();
    }

    if (isFront) {
      if (fighter.id === 'vega') {
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2.0;
        for (let c = -1; c <= 1; c++) {
          ctx.beginPath();
          ctx.moveTo(foreLen + 6, c * 2.8);
          ctx.lineTo(foreLen + 28, c * 3.8);
          ctx.stroke();
        }
      } else if (fighter.id === 'baraka') {
        ctx.fillStyle = makeMaterialGradient(ctx, foreLen, -3, foreLen + 30, 3, '#E2E8F0', 'metal', light);
        ctx.strokeStyle = light.aoStroke;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(foreLen, -3.2);
        ctx.lineTo(foreLen + 31, -0.8);
        ctx.lineTo(foreLen, 3.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (fighter.id === 'mai' || fighter.id === 'kitana') {
        ctx.fillStyle = makeMaterialGradient(
          ctx,
          foreLen,
          -14,
          foreLen + 14,
          4,
          fighter.id === 'mai' ? '#F8FAFC' : '#60A5FA',
          'metal',
          light
        );
        ctx.strokeStyle = light.aoStroke;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(foreLen + 3, 0);
        ctx.arc(foreLen + 3, 0, 15, -0.95, 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (fighter.id === 'lily') {
        ctx.fillStyle = makeMaterialGradient(ctx, foreLen, -20, foreLen + 6, 4, '#A16207', 'cotton', light);
        ctx.strokeStyle = light.aoStroke;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.roundRect(foreLen + 1, -22, 6, 26, 2.5);
        ctx.fill();
        ctx.stroke();
      } else if (fighter.id === 'kenshi') {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(foreLen + 2, 0);
        ctx.lineTo(foreLen + 36, -24);
        ctx.stroke();
      } else if (fighter.id === 'shao_kahn' && (pose === 'special' || pose === 'super' || pose === 'victory' || pose === 'punch')) {
        ctx.fillStyle = '#78350F';
        ctx.fillRect(foreLen, -32, 5, 46);
        ctx.fillStyle = makeMaterialGradient(ctx, foreLen - 10, -44, foreLen + 14, -26, '#94A3B8', 'metal', light);
        ctx.strokeStyle = light.aoStroke;
        ctx.fillRect(foreLen - 10, -44, 24, 17);
        ctx.strokeRect(foreLen - 10, -44, 24, 17);
      }
    }

    if ((pose === 'punch' && isFront && punchP > 0.15) || pose === 'projectile' || pose === 'special' || pose === 'super') {
      const palmGlow = ctx.createRadialGradient(foreLen + 7, 0, 1, foreLen + 7, 0, pose === 'punch' ? 12 : 16);
      palmGlow.addColorStop(0, '#FFFFFF');
      palmGlow.addColorStop(0.45, fighter.glowColor);
      palmGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = palmGlow;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(foreLen + 7, 0, pose === 'punch' ? 12 : 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  };

  // Back Cape, Katana & Martial Belt Tails
  const windX = Math.max(-14, Math.min(14, -vx * facing * 0.03));
  // Ground-locked 7.8-head hip height (-71 + squat puts soles cleanly on floor y = 0!)
  const hipOffsetY = -71 + stanceSquat;

  if (fighter.id === 'scorpion') {
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(-10, hipOffsetY - 48);
    ctx.lineTo(-22, hipOffsetY - 64);
    ctx.stroke();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-19, hipOffsetY - 60);
    ctx.lineTo(-24, hipOffsetY - 67);
    ctx.stroke();
  }

  if (fighter.bodyStyle === 'warlord' || fighter.id === 'm_bison' || fighter.id === 'ingrid') {
    const capeWave = Math.sin(animTime * 9) * 8 + windX;
    const capeBase =
      fighter.id === 'shao_kahn' || fighter.id === 'm_bison'
        ? '#991B1B'
        : fighter.id === 'ingrid'
          ? '#E2E8F0'
          : '#991B1B';
    ctx.fillStyle = makeMaterialGradient(ctx, -30, -50, 0, -10, capeBase, 'silk', light);
    ctx.strokeStyle = light.fabricInk;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7, hipOffsetY - 44);
    ctx.quadraticCurveTo(-26 - capeWave * 0.35, -38, -32 - capeWave * 0.45, -10);
    ctx.lineTo(-8 - capeWave * 0.25, -8);
    ctx.lineTo(4, hipOffsetY - 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (fighter.bodyStyle === 'martial_gi' || fighter.bodyStyle === 'monk' || fighter.id === 'arjun') {
    const beltColor = fighter.id === 'ryu' || fighter.id === 'ken' ? '#1E293B' : secondary;
    const beltWave = Math.sin(animTime * 10) * 6 + windX * 0.6;
    ctx.fillStyle = makeMaterialGradient(ctx, -20, hipOffsetY, 0, hipOffsetY + 24, beltColor, 'cotton', light);
    ctx.strokeStyle = light.fabricInk;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-8, hipOffsetY - 3);
    ctx.quadraticCurveTo(-18, hipOffsetY + 12, -25 + beltWave * 0.4, hipOffsetY + 24 + beltWave);
    ctx.lineTo(-17 + beltWave * 0.4, hipOffsetY + 27 + beltWave);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Draw Grounded Back & Front Legs
  drawJointedLeg(-9 - strideSin * 4, hipOffsetY, backHipAng, backKneeBend, false);
  const kickSpecialBlur =
    pose === 'special' && (fighter.specialRush === 'lightning_legs' || fighter.specialRush === 'bicycle_kick');
  if (kickSpecialBlur) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    drawJointedLeg(8.5, hipOffsetY, frontHipAng - 0.25, frontKneeBend, true);
    drawJointedLeg(8.5, hipOffsetY, frontHipAng + 0.22, frontKneeBend + 0.2, true);
    ctx.restore();
  }
  drawJointedLeg(8.5 + strideSin * 4, hipOffsetY, frontHipAng, frontKneeBend, pose === 'kick' || kickSpecialBlur);

  // Pelvis / Belt / Martial Shorts
  ctx.save();
  ctx.translate(0, hipOffsetY);
  const pelvisFill =
    fighter.id === 'elena'
      ? secondary
      : fighter.id === 'arjun'
        ? '#E2E8F0'
        : fighter.id === 'tifa'
          ? '#111827'
          : primary;
  ctx.fillStyle = makeMaterialGradient(ctx, hipHalf, 0, -hipHalf, 12, pelvisFill, 'cotton', light);
  ctx.strokeStyle = light.fabricInk;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-waistHalf, -3);
  ctx.lineTo(waistHalf, -3);
  ctx.quadraticCurveTo(hipHalf * 1.06, 4, hipHalf * 0.88, 12);
  ctx.lineTo(0, 14);
  ctx.lineTo(-hipHalf * 0.88, 12);
  ctx.quadraticCurveTo(-hipHalf * 1.06, 4, -waistHalf, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (fighter.id === 'e_honda') {
    ctx.fillStyle = makeMaterialGradient(ctx, waistHalf * 0.5, 0, -waistHalf * 0.5, 14, '#DC2626', 'cotton', light);
    ctx.fillRect(-waistHalf * 0.48, -2, waistHalf * 0.96, 15);
    ctx.strokeRect(-waistHalf * 0.48, -2, waistHalf * 0.96, 15);
  }
  ctx.restore();

  // Articulated Upper Body (~50px shoulder-to-hip), Neck, Back Arm, Head & Front Arm
  ctx.save();
  ctx.translate(0, hipOffsetY);
  ctx.rotate(torsoTilt);
  ctx.translate(0, -50);

  // Back Arm behind torso
  drawJointedArm(-shoulderHalf + 1.5, 11, false);

  const bareChest =
    fighter.id === 'zangief' ||
    fighter.id === 'sagat' ||
    fighter.id === 'dhalsim' ||
    fighter.id === 'balrog' ||
    fighter.id === 'goro' ||
    fighter.id === 'baraka' ||
    fighter.id === 'arjun' ||
    fighter.id === 't_hawk' ||
    fighter.id === 'e_honda' ||
    fighter.id === 'blanka' ||
    fighter.id === 'alex' ||
    fighter.id === 'rashid' ||
    fighter.id === 'ed' ||
    fighter.id === 'jamie' ||
    fighter.id === 'dee_jay';

  // Continuous Natural Cylindrical Neck & Trapezius Slope
  const neckW = archetype === 'titan' ? 10.6 : archetype === 'slender' ? 7.2 : 8.6;
  ctx.fillStyle = makeMaterialGradient(ctx, neckW, -6, -neckW, 4, skin, 'skin', light);
  ctx.strokeStyle = light.skinInk;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(-neckW * 0.52, -11);
  ctx.lineTo(neckW * 0.52, -11);
  ctx.quadraticCurveTo(neckW * 0.82, -1, shoulderHalf * 0.62, 5);
  ctx.lineTo(-shoulderHalf * 0.62, 5);
  ctx.quadraticCurveTo(-neckW * 0.82, -1, -neckW * 0.52, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Natural Sculpted Torso with Mapped Street Fighter Texture & Stage Lighting
  const torsoTopFill = bareChest ? skin : fighter.id === 'scorpion' || fighter.id === 'sub_zero' ? '#1E293B' : primary;
  const torsoFinish: MaterialFinish = bareChest
    ? 'skin'
    : fighter.bodyStyle === 'cyber'
      ? 'metal'
      : fighter.bodyStyle === 'qipao'
        ? 'silk'
        : 'cotton';

  ctx.beginPath();
  ctx.moveTo(-shoulderHalf * 0.62, 2);
  ctx.quadraticCurveTo(0, -1, shoulderHalf * 0.62, 2);
  ctx.quadraticCurveTo(shoulderHalf * 1.05, 7, chestHalf, 20);
  ctx.quadraticCurveTo(chestHalf * 0.9, 34, waistHalf, 50);
  ctx.lineTo(-waistHalf, 50);
  ctx.quadraticCurveTo(-chestHalf * 0.9, 34, -chestHalf, 20);
  ctx.quadraticCurveTo(-shoulderHalf * 1.05, 7, -shoulderHalf * 0.62, 2);
  ctx.closePath();
  ctx.fillStyle = makeMaterialGradient(ctx, chestHalf, 6, -chestHalf, 44, torsoTopFill, torsoFinish, light);
  ctx.fill();

  // Soft Volumetric Pectoral & Abdominal Rim Shading
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = toRgba(light.keyColor, 0.24);
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(shoulderHalf * 0.58, 5);
  ctx.quadraticCurveTo(chestHalf * 0.88, 19, waistHalf * 0.82, 46);
  ctx.stroke();

  // Subtle shadowed under-pec & clavicle depth
  const pecShadow = ctx.createLinearGradient(0, 14, 0, 24);
  pecShadow.addColorStop(0, toRgba(light.ambientShadow, 0));
  pecShadow.addColorStop(1, toRgba(light.ambientShadow, bareChest ? 0.24 : 0.16));
  ctx.fillStyle = pecShadow;
  ctx.beginPath();
  ctx.moveTo(-chestHalf * 0.65, 16);
  ctx.quadraticCurveTo(-chestHalf * 0.15, isFemale ? 24 : 21, 1.5, 17);
  ctx.quadraticCurveTo(chestHalf * 0.4, isFemale ? 24 : 21, chestHalf * 0.72, 16);
  ctx.lineTo(chestHalf * 0.7, 23);
  ctx.lineTo(-chestHalf * 0.65, 23);
  ctx.closePath();
  ctx.fill();

  if (!isFemale && (bareChest || fighter.bodyStyle === 'military')) {
    ctx.strokeStyle = toRgba(mixHex(torsoTopFill, light.ambientShadow, 0.55), 0.28);
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(1, 18);
    ctx.lineTo(1, 41);
    ctx.moveTo(-4, 28);
    ctx.lineTo(6, 28);
    ctx.moveTo(-3.5, 35);
    ctx.lineTo(5.5, 35);
    ctx.stroke();
  }
  if (!bareChest) {
    // Anime manga V-fold tension lines along waist & ribs
    ctx.strokeStyle = toRgba(light.fabricInk, 0.46);
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-waistHalf * 0.72, 42);
    ctx.lineTo(-waistHalf * 0.15, 37);
    ctx.moveTo(waistHalf * 0.68, 41);
    ctx.lineTo(waistHalf * 0.18, 35);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = bareChest ? light.skinInk : light.fabricInk;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Stage-Lit Material-Mapped Outfits & Armor Trim
  if (fighter.id === 'ryu' || fighter.id === 'ken' || fighter.id === 'akuma' || fighter.id === 'manon') {
      ctx.fillStyle = makeMaterialGradient(ctx, 8, 3, -6, 22, skin, 'skin', light);
      ctx.strokeStyle = light.fabricInk;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-6, 3);
      ctx.lineTo(2, 23);
      ctx.lineTo(9, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2, 23);
      ctx.lineTo(-2, 44);
      ctx.stroke();
    } else if (fighter.id === 'guile') {
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-5, 3);
    ctx.lineTo(1, 16);
    ctx.lineTo(6, 3);
    ctx.stroke();
    ctx.fillStyle = makeMaterialGradient(ctx, 0, 15, 4, 21, '#E2E8F0', 'metal', light);
    ctx.fillRect(0, 15, 4, 6);
  } else if (fighter.id === 'luke') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(2, 17, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = secondary;
    ctx.fillRect(-0.8, 14.8, 5.6, 4.5);
  } else if (fighter.id === 'tifa') {
    ctx.fillStyle = makeMaterialGradient(ctx, waistHalf, 31, -waistHalf, 45, skin, 'skin', light);
    ctx.fillRect(-waistHalf * 0.9, 32, waistHalf * 1.8, 13);
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-6.5, 3);
    ctx.lineTo(-4.5, 45);
    ctx.moveTo(6.5, 3);
    ctx.lineTo(6.5, 45);
    ctx.stroke();
  } else if (fighter.id === 'juri') {
    ctx.fillStyle = makeMaterialGradient(ctx, chestHalf, 4, -chestHalf, 42, '#111827', 'leather', light);
    ctx.fillRect(-chestHalf * 0.88, 4, chestHalf * 1.76, 38);
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-6.5, 5);
    ctx.lineTo(2, 22);
    ctx.lineTo(8.5, 5);
    ctx.moveTo(2, 22);
    ctx.lineTo(2, 43);
    ctx.stroke();
  } else if (fighter.id === 'dhalsim') {
    ctx.fillStyle = makeMaterialGradient(ctx, 0, 8, 0, 16, '#F8FAFC', 'cotton', light);
    ctx.strokeStyle = light.aoStroke;
    ctx.lineWidth = 0.85;
    for (let s = -2; s <= 2; s++) {
      ctx.beginPath();
      ctx.arc(s * 4.8, 12 - Math.abs(s) * 1.3, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (fighter.id === 'chun_li') {
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-6.5, 4);
    ctx.lineTo(1, 20);
    ctx.lineTo(7.5, 4);
    ctx.stroke();
  } else if (
    fighter.id === 'ed' ||
    fighter.id === 'rashid' ||
    fighter.id === 'terry' ||
    fighter.id === 'yasmine' ||
    fighter.id === 'jamie' ||
    fighter.id === 'dee_jay'
  ) {
    const coatFinish: MaterialFinish = fighter.id === 'terry' ? 'leather' : 'cotton';
    ctx.fillStyle = makeMaterialGradient(ctx, shoulderHalf, 4, -shoulderHalf, 46, primary, coatFinish, light);
    ctx.strokeStyle = light.aoStroke;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-shoulderHalf * 0.88, 3);
    ctx.lineTo(-2.5, 4);
    ctx.lineTo(-4, fighter.id === 'yasmine' ? 30 : 47);
    ctx.lineTo(-waistHalf, fighter.id === 'yasmine' ? 30 : 47);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(shoulderHalf * 0.88, 3);
    ctx.lineTo(4.5, 4);
    ctx.lineTo(5.5, fighter.id === 'yasmine' ? 30 : 47);
    ctx.lineTo(waistHalf, fighter.id === 'yasmine' ? 30 : 47);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (fighter.id === 'elena') {
    ctx.fillStyle = makeMaterialGradient(ctx, chestHalf, 13, -chestHalf, 22, primary, 'cotton', light);
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 1.3;
    ctx.fillRect(-chestHalf * 0.85, 13, chestHalf * 1.7, 9);
    ctx.strokeRect(-chestHalf * 0.85, 13, chestHalf * 1.7, 9);
  } else if (fighter.id === 'sagat') {
    ctx.strokeStyle = '#991B1B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-11, 7);
    ctx.lineTo(12, 33);
    ctx.stroke();
    ctx.fillStyle = makeMaterialGradient(ctx, shoulderHalf, 0, -shoulderHalf, 10, '#475569', 'cotton', light);
    ctx.strokeStyle = light.aoStroke;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 4, shoulderHalf * 0.92, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (fighter.id === 'arjun') {
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([4, 2]);
    ctx.beginPath();
    ctx.moveTo(-shoulderHalf * 0.7, 5);
    ctx.lineTo(waistHalf * 0.8, 41);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (fighter.bodyStyle === 'ninja' && fighter.id !== 'juri') {
    const tabardBase = fighter.franchise === 'mk' ? primary : secondary;
    ctx.fillStyle = makeMaterialGradient(ctx, shoulderHalf, 4, -shoulderHalf, 42, tabardBase, 'leather', light);
    ctx.strokeStyle = light.fabricInk;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-shoulderHalf * 0.78, 3);
    ctx.lineTo(-2, 27);
    ctx.lineTo(-7.5, 45);
    ctx.lineTo(-chestHalf * 0.88, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(shoulderHalf * 0.78, 3);
    ctx.lineTo(4, 27);
    ctx.lineTo(8.5, 45);
    ctx.lineTo(chestHalf * 0.88, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (
    fighter.bodyStyle === 'qipao' ||
    fighter.id === 'mai' ||
    fighter.id === 'lily' ||
    fighter.id === 'ingrid' ||
    fighter.id === 'tifa'
  ) {
    const skirtBase = fighter.id === 'tifa' ? '#111827' : primary;
    ctx.fillStyle = makeMaterialGradient(ctx, hipHalf, 44, -hipHalf, 68, skirtBase, 'silk', light);
    ctx.strokeStyle = fighter.id === 'tifa' ? '#1E293B' : secondary;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-waistHalf, 45);
    ctx.lineTo(waistHalf, 45);
    ctx.quadraticCurveTo(hipHalf * 1.15, 58, hipHalf * 1.22, 68);
    ctx.lineTo(-hipHalf * 1.22, 68);
    ctx.quadraticCurveTo(-hipHalf * 1.15, 58, -waistHalf, 45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Sculpted Martial Waist Belt / Sash
  const beltTone =
    fighter.id === 'ryu' || fighter.id === 'ken' || fighter.id === 'manon'
      ? '#1E293B'
      : fighter.id === 'arjun'
        ? '#DC2626'
        : secondary;
  ctx.fillStyle = makeMaterialGradient(ctx, waistHalf, 43, -waistHalf, 49, beltTone, 'cotton', light);
  ctx.strokeStyle = light.fabricInk;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.roundRect(-waistHalf * 1.04, 42.5, waistHalf * 2.08, 7.2, 2.5);
  ctx.fill();
  ctx.stroke();

  if (fighter.id === 'akuma') {
    ctx.fillStyle = makeMaterialGradient(ctx, 0, 2, 0, 11, '#991B1B', 'leather', light);
    ctx.strokeStyle = light.aoStroke;
    ctx.lineWidth = 0.85;
    for (let b = -3; b <= 3; b++) {
      ctx.beginPath();
      ctx.arc(b * 4.5, 7 - Math.abs(b) * 0.8, 4.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  if (fighter.id === 'goro') {
    ctx.save();
    ctx.translate(-11, 24);
    ctx.rotate(0.45 + Math.sin(animTime * 8) * 0.14);
    drawLimbSegment(ctx, 0, 0, 10.5, 22, 6, 8.2, skin, light, 'skin', 0.2, 0.12);
    ctx.fillStyle = makeMaterialGradient(ctx, 20, 2, 26, 10, secondary, 'leather', light);
    ctx.strokeStyle = light.aoStroke;
    ctx.beginPath();
    ctx.arc(23, 6, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (fighter.bodyStyle === 'warlord' || fighter.id === 'marisa' || fighter.id === 'm_bison') {
    const pCol = fighter.id === 'm_bison' ? '#94A3B8' : secondary;
    ctx.fillStyle = makeMaterialGradient(ctx, 0, 0, 0, 12, pCol, 'metal', light);
    ctx.strokeStyle = light.aoStroke;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.ellipse(-shoulderHalf * 0.85, 6, 8.2, 5.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(shoulderHalf * 0.85, 6, 8.2, 5.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Natural 7.8-Head Adult Skull & Expressive Ghibli/Naruto Anime Facial Features
  ctx.save();
  ctx.translate(1.5, -18.5);
  ctx.rotate(pose === 'hit' ? -0.25 * hitP : pose === 'punch' ? 0.08 * punchP : 0);

  const headRx = archetype === 'slender' ? 7.3 : archetype === 'titan' ? 8.5 : 7.9;
  const headRy = archetype === 'slender' ? 9.4 : archetype === 'titan' ? 10.5 : 9.9;

  if (fighter.headgear === 'ninja_mask' || fighter.headgear === 'veil' || fighter.id === 'm_bison' || fighter.id === 'ingrid') {
    ctx.fillStyle = makeMaterialGradient(
      ctx,
      headRx,
      -headRy,
      -headRx,
      headRy,
      fighter.id === 'm_bison' ? '#1E1B2E' : secondary,
      'cotton',
      light
    );
    ctx.strokeStyle = light.fabricInk;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-0.8, -0.8, headRx + 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Sculpted Cranium + Cheekbone + Anime Nose Bridge + Crisp Chin
  ctx.beginPath();
  ctx.moveTo(-headRx * 0.9, -headRy * 0.22);
  ctx.bezierCurveTo(-headRx * 1.02, -headRy * 1.02, headRx * 0.92, -headRy * 1.04, headRx * 0.92, -headRy * 0.26);
  ctx.lineTo(headRx * 1.09, 0.3);
  ctx.lineTo(headRx * 0.88, 2.5);
  ctx.quadraticCurveTo(headRx * 0.72, headRy * 0.88, 1.8, headRy * 0.98);
  ctx.quadraticCurveTo(-headRx * 0.65, headRy * 0.82, -headRx * 0.9, 1.6);
  ctx.closePath();
  ctx.fillStyle = makeMaterialGradient(ctx, headRx, -headRy * 0.5, -headRx, headRy * 0.6, skin, 'skin', light);
  ctx.fill();

  // Crisp Ghibli/Naruto cel-shadow under jaw & rear cheek
  ctx.fillStyle = toRgba(light.ambientShadow, 0.28);
  ctx.beginPath();
  ctx.moveTo(-headRx * 0.86, -headRy * 0.16);
  ctx.quadraticCurveTo(-headRx * 0.1, -headRy * 0.08, -headRx * 0.16, headRy * 0.9);
  ctx.quadraticCurveTo(-headRx * 0.7, headRy * 0.66, -headRx * 0.86, 1.6);
  ctx.closePath();
  ctx.fill();

  // Warm colored burnt-umber ink line on skin
  ctx.strokeStyle = light.skinInk;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  if (fighter.id === 'e_honda') {
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0.8, -3);
    ctx.quadraticCurveTo(3.8, -5.2, 7.2, -3);
    ctx.moveTo(0, 0.8);
    ctx.lineTo(4.2, 2.2);
    ctx.stroke();
  } else if (fighter.id === 'dhalsim') {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(0, -7.2, 6.5, 1.8);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(4.5, -4.4, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive Ghibli / Naruto Anime Eyes (proportional human socket + sharp upper lash + glistening iris)
  if (fighter.headgear === 'shades' || fighter.id === 'dee_jay') {
    ctx.fillStyle = makeMaterialGradient(ctx, 0, -4.5, headRx, 0, '#0F172A', 'metal', light);
    ctx.beginPath();
    ctx.roundRect(0, -4.2, headRx + 0.6, 3.8, 1.2);
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 0.95;
    ctx.stroke();
  } else if (fighter.headgear === 'visor') {
    ctx.fillStyle = fighter.glowColor;
    ctx.beginPath();
    ctx.roundRect(-0.5, -4.4, headRx + 0.8, 3.6, 1.2);
    ctx.fill();
    ctx.strokeStyle = light.fabricInk;
    ctx.stroke();
  } else if (fighter.headgear === 'blindfold') {
    ctx.fillStyle = makeMaterialGradient(ctx, headRx, -4, -headRx, 0, secondary, 'cotton', light);
    ctx.fillRect(-headRx, -4.5, headRx * 2, 4.2);
    ctx.strokeStyle = light.fabricInk;
    ctx.strokeRect(-headRx, -4.5, headRx * 2, 4.2);
  } else if (fighter.headgear === 'cyber_eye') {
    ctx.fillStyle = makeMaterialGradient(ctx, 2, -5, 6, 1, '#94A3B8', 'metal', light);
    ctx.beginPath();
    ctx.arc(3.8, -1.8, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(4.8, -1.8, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Soft anime eyelid socket shadow
    ctx.fillStyle = toRgba(light.ambientShadow, 0.22);
    ctx.beginPath();
    ctx.ellipse(4.1, -2.0, 2.5, 1.2, -0.05, 0, Math.PI * 2);
    ctx.fill();

    const glowEyes =
      fighter.id === 'raiden' ||
      fighter.id === 'akuma' ||
      fighter.id === 'm_bison' ||
      fighter.id === 'juri' ||
      fighter.id === 'scorpion' ||
      fighter.id === 'sub_zero' ||
      fighter.id === 'noob_saibot' ||
      fighter.id === 'ermac' ||
      fighter.franchise === 'fusion';
    ctx.fillStyle = glowEyes ? fighter.glowColor : '#FFFDF9';
    ctx.beginPath();
    ctx.ellipse(4.2, -1.9, 2.05, 0.92, -0.05, 0, Math.PI * 2);
    ctx.fill();
    if (!glowEyes) {
      // Vivid colored anime iris + pupil + dual Ghibli catchlights
      const irisColor =
        fighter.id === 'naruto' || fighter.id === 'ken' || fighter.id === 'cammy' || fighter.id === 'luke'
          ? '#0284C7'
          : fighter.id === 'mai' || fighter.id === 'chun_li' || fighter.id === 'tifa'
            ? '#7C2D12'
            : mixHex(fighter.accentColor, '#1E293B', 0.45);
      ctx.fillStyle = irisColor;
      ctx.beginPath();
      ctx.arc(4.65, -1.9, 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(4.65, -1.9, 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(4.3, -2.25, 0.34, 0, Math.PI * 2);
      ctx.arc(4.95, -1.55, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crisp Naruto upper eyelash sweep & resolute eyebrow
    ctx.strokeStyle = light.skinInk;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(2.1, -2.3);
    ctx.quadraticCurveTo(4.2, -2.95, 6.2, -2.05);
    ctx.stroke();

    ctx.strokeStyle = fighter.hairColor === '#F8FAFC' || fighter.hairColor === '#E2E8F0' ? '#475569' : fighter.hairColor;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(1.4, -3.7);
    ctx.quadraticCurveTo(4.0, -3.55, 6.7, -2.85);
    ctx.stroke();

    if (fighter.headgear === 'eyepatch') {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(1.8, -3.8, 4.8, 3.6, 1.0);
      ctx.fill();
    }
  }

  // Mask / Beard / Sculpted Mouth Shadow
  if (fighter.headgear === 'ninja_mask' || fighter.headgear === 'veil') {
    ctx.fillStyle = makeMaterialGradient(ctx, headRx, 1, -headRx, headRy, primary, 'cotton', light);
    ctx.strokeStyle = light.fabricInk;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-headRx * 0.78, 1.0);
    ctx.lineTo(headRx * 0.96, 1.0);
    ctx.lineTo(headRx * 0.65, headRy * 0.92);
    ctx.lineTo(-headRx * 0.58, headRy * 0.84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (fighter.id === 'baraka') {
    ctx.fillStyle = '#F8FAFC';
    for (let f = -1; f <= 3; f++) {
      ctx.beginPath();
      ctx.moveTo(f * 2.1, 3.2);
      ctx.lineTo(f * 2.1 + 0.9, 7.2);
      ctx.lineTo(f * 2.1 + 1.8, 3.2);
      ctx.fill();
    }
  } else if (fighter.id === 'zangief' || fighter.id === 'jp' || fighter.id === 'rashid' || fighter.id === 'arjun') {
    ctx.fillStyle = makeMaterialGradient(ctx, 4, 2, -2, 12, fighter.hairColor, 'cotton', light);
    ctx.strokeStyle = light.aoStroke;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-2.8, 2.8);
    ctx.quadraticCurveTo(2.2, 4.0, 6.8, 2.8);
    ctx.quadraticCurveTo(5.4, fighter.id === 'jp' || fighter.id === 'arjun' ? 13.5 : 10.5, 1.5, fighter.id === 'jp' || fighter.id === 'arjun' ? 14.5 : 10);
    ctx.quadraticCurveTo(-2.8, 8.8, -2.8, 2.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.strokeStyle = toRgba(light.ambientShadow, 0.48);
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(2.2, 4.4);
    ctx.quadraticCurveTo(4.4, 4.6, 5.8, 4.0);
    ctx.stroke();
  }

  // Natural Proportional Hairstyles & Headgear mapped to headRx/headRy
  const hairShade = makeMaterialGradient(ctx, headRx, -headRy, -headRx, 2, fighter.hairColor, 'silk', light);
  ctx.strokeStyle = light.fabricInk;
  ctx.lineWidth = 1.0;

  if (fighter.id === 'ken' || fighter.id === 'ryu' || fighter.id === 'luke') {
    ctx.fillStyle = hairShade;
    ctx.beginPath();
    ctx.moveTo(-headRx * 1.12, -2);
    ctx.lineTo(-headRx * 1.32, fighter.id === 'ken' ? 8.5 : -10);
    ctx.lineTo(-6, -12.8);
    ctx.lineTo(0, fighter.id === 'luke' ? -16.5 : -13.8);
    ctx.lineTo(9.2, fighter.id === 'luke' ? -14 : -11);
    ctx.lineTo(headRx * 1.05, -3.5);
    ctx.quadraticCurveTo(0, -7, -headRx * 1.12, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (fighter.headgear === 'headband') {
      ctx.fillStyle = makeMaterialGradient(ctx, headRx, -8, -headRx, -4, secondary, 'cotton', light);
      ctx.fillRect(-headRx - 0.5, -7.8, headRx * 2 + 1, 3.0);
      ctx.strokeRect(-headRx - 0.5, -7.8, headRx * 2 + 1, 3.0);
      const flutter = Math.sin(animTime * 12) * 4 + windX * 0.4;
      ctx.beginPath();
      ctx.moveTo(-headRx, -6.2);
      ctx.lineTo(-24, -2.5 + flutter);
      ctx.lineTo(-19, 2.5 + flutter);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (fighter.id === 'chun_li' || fighter.id === 'juri') {
    ctx.fillStyle = hairShade;
    ctx.beginPath();
    ctx.arc(0, -4.8, headRx + 0.6, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    if (fighter.id === 'chun_li') {
      ctx.fillStyle = makeMaterialGradient(ctx, 0, -13, 0, -4, '#F8FAFC', 'silk', light);
      ctx.beginPath();
      ctx.arc(-8.5, -8.5, 4.4, 0, Math.PI * 2);
      ctx.arc(7.8, -8.5, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-10.5, -5.8);
      ctx.lineTo(-15.5, 4);
      ctx.lineTo(-10.2, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = makeMaterialGradient(ctx, 0, -16, 0, -7, '#EC4899', 'cotton', light);
      ctx.beginPath();
      ctx.moveTo(-7.2, -7.8);
      ctx.lineTo(-12.5, -16);
      ctx.lineTo(-3.8, -9.8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(5.2, -7.8);
      ctx.lineTo(11, -16);
      ctx.lineTo(8, -7);
      ctx.fill();
      ctx.stroke();
    }
  } else if (fighter.id === 'kimberly') {
    ctx.fillStyle = hairShade;
    ctx.beginPath();
    ctx.arc(-0.8, -4.8, headRx + 0.8, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-9.8, -8.6, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#14B8A6';
    ctx.fillRect(-headRx, -7.2, headRx * 2, 2.8);
  } else if (fighter.id === 'tifa' || fighter.id === 'arjun') {
    ctx.fillStyle = hairShade;
    ctx.beginPath();
    ctx.arc(-0.8, -4.5, headRx + 1.0, Math.PI, 0);
    ctx.lineTo(-9, 13);
    ctx.lineTo(-15 - windX * 0.25, 16);
    ctx.lineTo(-10.5, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (fighter.id === 'e_honda') {
    ctx.fillStyle = hairShade;
    ctx.beginPath();
    ctx.arc(0, -5.5, headRx, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-2.5, -15.5, 8.2, 5.2, 2.2);
    ctx.fill();
    ctx.stroke();
  } else if (fighter.id === 'dee_jay') {
    ctx.fillStyle = hairShade;
    for (let d = 0; d < 4; d++) {
      ctx.beginPath();
      ctx.roundRect(-13 - d * 1.5, -9.5 + d * 2.8, 11, 3.2, 1.5);
      ctx.fill();
      ctx.stroke();
    }
  } else if (fighter.id === 'manon') {
    ctx.fillStyle = hairShade;
    ctx.beginPath();
    ctx.arc(-0.8, -4.2, headRx + 1.4, Math.PI, 0);
    ctx.lineTo(9.5, 2);
    ctx.lineTo(-10.2, 3.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (fighter.id === 'aki') {
    ctx.fillStyle = hairShade;
    ctx.beginPath();
    ctx.moveTo(-13.5, -3.5);
    ctx.quadraticCurveTo(-11.5, -17, 0, -17);
    ctx.quadraticCurveTo(12, -16.5, 12, -3.5);
    ctx.quadraticCurveTo(0, -5.5, -13.5, -3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (fighter.id === 'marisa') {
    ctx.fillStyle = makeMaterialGradient(ctx, 8, -10, -8, 6, '#B91C1C', 'cotton', light);
    ctx.beginPath();
    ctx.arc(0, -2.2, headRx + 1.8, Math.PI * 0.92, Math.PI * 2.08);
    ctx.lineTo(headRx + 1.4, 5);
    ctx.lineTo(3.5, 1.5);
    ctx.lineTo(-headRx - 2, 7.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (fighter.id === 'rashid') {
    ctx.fillStyle = makeMaterialGradient(ctx, 8, -12, -10, 12, '#F8FAFC', 'cotton', light);
    ctx.beginPath();
    ctx.moveTo(-headRx - 2, -2.8);
    ctx.quadraticCurveTo(0, -headRy - 4.2, headRx + 2, -4.2);
    ctx.lineTo(headRx - 1.5, -1.5);
    ctx.lineTo(-headRx + 0.8, 0.8);
    ctx.quadraticCurveTo(-13, 7, -15.5 - windX * 0.35, 16);
    ctx.lineTo(-6.5 - windX * 0.25, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-headRx - 0.8, -7.6, headRx * 2 + 0.8, 2.5);
  } else if (fighter.id === 'c_viper') {
    ctx.fillStyle = hairShade;
    ctx.beginPath();
    ctx.moveTo(-8.5, -3.5);
    ctx.quadraticCurveTo(-10, -16, 1.5, -16.5);
    ctx.quadraticCurveTo(11.5, -17, 10.8, -6.5);
    ctx.quadraticCurveTo(3, -7.2, -8.5, -3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (fighter.id === 'ed' || fighter.id === 'cammy') {
    ctx.fillStyle = hairShade;
    ctx.beginPath();
    ctx.arc(-0.8, -3.6, headRx + 1.0, Math.PI, 0);
    ctx.lineTo(9.4, 2);
    ctx.quadraticCurveTo(3.6, -2.8, -2.2, 0.8);
    ctx.lineTo(-10.2, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (fighter.id === 'cammy') {
      ctx.fillStyle = makeMaterialGradient(ctx, 4, -12, -8, -6, secondary, 'cotton', light);
      ctx.beginPath();
      ctx.ellipse(-1.4, -9.4, 10.8, 3.8, -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (fighter.id === 'alex') {
    ctx.fillStyle = hairShade;
    ctx.beginPath();
    ctx.moveTo(-8.5, -1.5);
    ctx.quadraticCurveTo(-14.5, 5.5, -12.5, 13.5);
    ctx.lineTo(-6.5, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = makeMaterialGradient(ctx, 4, -11, -6, -4, '#334155', 'cotton', light);
    ctx.beginPath();
    ctx.arc(0, -5.6, 9.6, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  } else if (fighter.id === 'terry') {
    ctx.fillStyle = hairShade;
    ctx.beginPath();
    ctx.moveTo(-8, -2.2);
    ctx.quadraticCurveTo(-15.5, 3.5, -14.2, 12);
    ctx.lineTo(-8, 5.8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = makeMaterialGradient(ctx, 4, -11, -6, -4, '#DC2626', 'cotton', light);
    ctx.beginPath();
    ctx.arc(0, -5.6, 9.6, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-2.2, -10.6, 7.6, 4.2);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(1.5, -6.4, 12, 2.5);
  } else if (fighter.id === 'mai' || fighter.id === 'yasmine' || fighter.id === 'jamie') {
    const ponyWave = Math.sin(animTime * 9) * 3 + windX * 0.35;
    ctx.fillStyle = hairShade;
    ctx.beginPath();
    ctx.arc(-0.8, -3.5, headRx + 0.8, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6.5, -7.8);
    ctx.quadraticCurveTo(-18.5, -11 + ponyWave, -20 - windX * 0.25, 6 + ponyWave);
    ctx.quadraticCurveTo(-13, -0.8, -6.5, -3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (fighter.headgear === 'conical_hat') {
    ctx.fillStyle = makeMaterialGradient(
      ctx,
      6,
      -17,
      -12,
      -4,
      fighter.id === 'kung_lao' ? '#1E293B' : '#E5C07B',
      fighter.id === 'kung_lao' ? 'cotton' : 'leather',
      light
    );
    ctx.beginPath();
    ctx.moveTo(-19, -4.4);
    ctx.lineTo(0, -17.5);
    ctx.lineTo(19, -4.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (fighter.id === 'kung_lao') {
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-19, -4.4);
      ctx.lineTo(19, -4.4);
      ctx.stroke();
    }
  } else if (fighter.headgear === 'war_helm') {
    ctx.fillStyle = makeMaterialGradient(ctx, 8, -14, -8, -2, secondary, 'metal', light);
    ctx.beginPath();
    ctx.moveTo(-10, -2.8);
    ctx.lineTo(-6.5, -14.5);
    ctx.lineTo(6.5, -14.5);
    ctx.lineTo(10, -2.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = makeMaterialGradient(ctx, 0, -20, 0, -10, '#E2E8F0', 'metal', light);
    ctx.beginPath();
    ctx.moveTo(-6.5, -10);
    ctx.lineTo(-16, -21);
    ctx.lineTo(-3, -13);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6.5, -10);
    ctx.lineTo(16, -21);
    ctx.lineTo(3, -13);
    ctx.fill();
  } else if (fighter.headgear === 'flattop') {
    ctx.fillStyle = hairShade;
    ctx.beginPath();
    ctx.moveTo(-9.5, -4.4);
    ctx.lineTo(-13.8, -19.2);
    ctx.lineTo(14.4, -19.2);
    ctx.lineTo(9.5, -4.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (fighter.headgear === 'ox_buns' || fighter.id === 'lily') {
    ctx.fillStyle = hairShade;
    ctx.beginPath();
    ctx.arc(0, -5, headRx + 0.6, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-8, -7.8, 3.8, 0, Math.PI * 2);
    ctx.arc(7.4, -7.8, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (fighter.id === 'lily') {
      ctx.fillStyle = secondary;
      ctx.fillRect(-headRx, -7.4, headRx * 2, 2.8);
      ctx.strokeRect(-headRx, -7.4, headRx * 2, 2.8);
    }
  } else if (fighter.headgear === 'demon_mane') {
    ctx.fillStyle = makeMaterialGradient(
      ctx,
      6,
      -18,
      -10,
      0,
      fighter.id === 'akuma' ? '#DC2626' : fighter.hairColor,
      'silk',
      light
    );
    ctx.beginPath();
    ctx.moveTo(-12.5, -1.5);
    ctx.lineTo(-16, -13.5);
    ctx.lineTo(-5.8, -10);
    ctx.lineTo(-0.8, -20);
    ctx.lineTo(5.8, -10);
    ctx.lineTo(13, -15);
    ctx.lineTo(9.4, -2.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (fighter.headgear === 'shadaloo_cap') {
    ctx.fillStyle = makeMaterialGradient(
      ctx,
      4,
      -12,
      -6,
      -4,
      fighter.id === 'm_bison' ? '#991B1B' : primary,
      'cotton',
      light
    );
    ctx.beginPath();
    ctx.arc(-0.8, -4.4, headRx + 1.6, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    if (fighter.id === 'm_bison') {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-1.5, -6.5, 12.2, 2.6);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(2.2, -9.2, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fighter.headgear === 'beret') {
    ctx.fillStyle = makeMaterialGradient(ctx, 4, -12, -8, -6, secondary, 'cotton', light);
    ctx.beginPath();
    ctx.ellipse(-1.4, -9.4, 10.8, 3.8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    if (fighter.id !== 'dhalsim' && fighter.id !== 'sagat' && fighter.id !== 'baraka') {
      ctx.fillStyle = hairShade;
      ctx.beginPath();
      ctx.arc(-0.8, -4.4, headRx + 0.6, Math.PI, 0);
      if (fighter.id === 'elena') {
        ctx.lineTo(8.5, -2.2);
        ctx.lineTo(-7.2, -2.2);
      }
      ctx.fill();
      ctx.stroke();
    }
    if (fighter.headgear === 'headband' || fighter.headgear === 'blindfold') {
      ctx.fillStyle = makeMaterialGradient(ctx, headRx, -8, -headRx, -4, secondary, 'cotton', light);
      ctx.fillRect(-headRx - 0.4, -7.5, headRx * 2 + 0.8, 3.0);
      ctx.strokeRect(-headRx - 0.4, -7.5, headRx * 2 + 0.8, 3.0);
      const flutter = Math.sin(animTime * 11) * 4 + windX * 0.35;
      ctx.beginPath();
      ctx.moveTo(-headRx, -6.2);
      ctx.lineTo(-22, -2.8 + flutter);
      ctx.lineTo(-18, 1.5 + flutter);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  // Anime / Ghibli Hair Shine Crescent (*Tenshi no Wa*) when character has hair
  if (fighter.id !== 'dhalsim' && fighter.id !== 'sagat' && fighter.id !== 'baraka' && fighter.headgear !== 'conical_hat' && fighter.headgear !== 'war_helm') {
    ctx.strokeStyle = toRgba(light.keyColor, 0.44);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-0.5, -5.2, headRx * 0.72, Math.PI * 1.18, Math.PI * 1.72);
    ctx.stroke();
  }
  ctx.restore();

  // Front Arm
  if (pose === 'special' && fighter.specialRush === 'hundred_slap') {
    ctx.save();
    ctx.globalAlpha = 0.35;
    drawJointedArm(shoulderHalf - 1.5, 4, true);
    drawJointedArm(shoulderHalf - 1.5, 18, true);
    ctx.restore();
  }
  drawJointedArm(shoulderHalf - 2.2, 11, true);

  ctx.restore();

  // Kinetic attack speed lines, rising flame spiral & guard energy arc
  if (pose === 'punch' && punchP > 0.12) {
    ctx.strokeStyle = fighter.glowColor;
    ctx.lineWidth = 3.0;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(20, -92 + i * 11);
      ctx.lineTo(44 + 34 * punchP * (fighter.id === 'dhalsim' ? 2.2 : 1), -92 + i * 8);
      ctx.stroke();
    }
  } else if (pose === 'kick' && kickP > 0.12) {
    ctx.strokeStyle = fighter.glowColor;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(22, -74, 48, -0.95 * kickP, 0.85 * kickP);
    ctx.stroke();
  } else if (isShoryuken) {
    ctx.strokeStyle = fighter.glowColor;
    ctx.lineWidth = 4.0;
    ctx.beginPath();
    ctx.moveTo(14, -36);
    ctx.quadraticCurveTo(32, -96, 16, -168);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(14, -46);
    ctx.quadraticCurveTo(26, -96, 15, -160);
    ctx.stroke();
  } else if (pose === 'block') {
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(22, -76, 38, -1.15, 1.15);
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
    ctx.beginPath();
    ctx.arc(22, -76, 38, -1.15, 1.15);
    ctx.fill();
  }

  if (frozenTimer > 0) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.36)';
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.roundRect(-24, -152, 48, 152, 10);
    ctx.fill();
    ctx.stroke();
  } else if (burnTimer > 0) {
    ctx.fillStyle = 'rgba(249, 115, 22, 0.38)';
    ctx.beginPath();
    ctx.arc(0, -82 + Math.sin(animTime * 20) * 6, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawFighterProjectile(ctx: CanvasRenderingContext2D, p: ProjectileRenderObj): void {
  ctx.save();
  const dir = p.vx >= 0 ? 1 : -1;
  const r = p.isSuper ? 27 : 17;

  if (p.weaponSkin) {
    drawTopicWeaponProjectile(ctx, p, dir, r);
    ctx.restore();
    return;
  }

  if (p.style === 'kunai_spear') {
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 3.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(p.originX, p.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.translate(p.x, p.y);
    ctx.scale(dir, 1);
    const spearGlow = ctx.createRadialGradient(4, 0, 2, 4, 0, 26);
    spearGlow.addColorStop(0, p.color);
    spearGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spearGlow;
    ctx.beginPath();
    ctx.arc(4, 0, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(-9, -10);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-9, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (p.style === 'sonic_boom' || p.style === 'steel_fan' || p.style === 'razor_hat' || p.style === 'sai_blade') {
    ctx.translate(p.x, p.y);
    ctx.rotate(p.age * 18 * dir);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    if (p.style === 'sonic_boom') {
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, -1.15, 1.15);
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#FEF08A';
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, r + 6, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Rasengan / Chakra Anime Spiral Core & Dynamic Speed Streaks
    const aura = ctx.createRadialGradient(p.x, p.y, 3, p.x, p.y, r * 2.3);
    aura.addColorStop(0, '#FFFFFF');
    aura.addColorStop(0.42, p.color);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Swirling chakra orbital rings
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    for (let ring = 0; ring < 2; ring++) {
      ctx.beginPath();
      ctx.ellipse(p.x + dir * 2, p.y, r * 0.72, r * 0.34, p.age * 16 + ring * 1.4, 0, Math.PI * 1.65);
      ctx.stroke();
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(p.x + dir * 3, p.y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = p.secondaryColor;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(p.x - dir * r, p.y - 7);
    ctx.lineTo(p.x - dir * (r + 26), p.y - 11);
    ctx.moveTo(p.x - dir * r, p.y + 7);
    ctx.lineTo(p.x - dir * (r + 26), p.y + 11);
    ctx.stroke();
  }
  ctx.restore();
}

function drawClassicCupheadFighter(
  ctx: CanvasRenderingContext2D,
  heroStyle: CupheadHeroStyle,
  time: number,
  isMoving: boolean,
  isDucking: boolean
): void {
  const color =
    heroStyle === 'mug_blue'
      ? '#2563EB'
      : heroStyle === 'chalice_gold'
        ? '#D97706'
        : heroStyle === 'ink_knight'
          ? '#475569'
          : heroStyle === 'cyber_cup'
            ? '#06B6D4'
            : heroStyle === 'shadow_cup'
              ? '#7C3AED'
              : '#DC2626';
  const bob = isMoving ? Math.abs(Math.sin(time * 16)) * 3.5 : Math.sin(time * 6) * 1.5;
  const legSwing = isMoving ? Math.sin(time * 18) * 8 : 0;

  ctx.save();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#14110F';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Legs + Boots
  ctx.beginPath();
  ctx.moveTo(-6, -12);
  ctx.lineTo(-8 + legSwing, 0);
  ctx.moveTo(6, -12);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();
  ctx.fillStyle = '#78350F';
  ctx.beginPath();
  ctx.ellipse(-9 + legSwing, -1, 7, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(9 - legSwing, -1, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Shorts + Torso
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-10, -24 + bob * 0.3, 20, 13, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.roundRect(-10, -34 + bob * 0.4, 20, 12, 4);
  ctx.fill();
  ctx.stroke();

  // Porcelain Cup Head & Striped Straw
  ctx.save();
  ctx.translate(0, -45 + bob);
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.moveTo(-14, -10);
  ctx.lineTo(14, -10);
  ctx.quadraticCurveTo(15, 11, 0, 12);
  ctx.quadraticCurveTo(-15, 11, -14, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Handle + Straw
  ctx.beginPath();
  ctx.arc(-15, 0, 5.5, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.save();
  ctx.translate(-5, -12);
  ctx.rotate(-0.25);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-3, -12, 6, 13);
  ctx.strokeRect(-3, -12, 6, 13);
  ctx.fillStyle = color;
  ctx.fillRect(-3, -8, 6, 4);
  ctx.restore();

  // Cartoon Eyes & Nose
  ctx.fillStyle = '#14110F';
  ctx.beginPath();
  ctx.ellipse(2, -1, 3.2, 4.4, 0, 0, Math.PI * 2);
  ctx.ellipse(9, -1, 2.8, 4.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(8, 4.5, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Gloved Fighting Hand
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.roundRect(10, -32 + bob * 0.4, 12, 8, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  void isDucking;
}

function drawTopicWeaponProjectile(
  ctx: CanvasRenderingContext2D,
  p: ProjectileRenderObj,
  dir: 1 | -1,
  r: number
): void {
  const glow = ctx.createRadialGradient(p.x, p.y, 3, p.x, p.y, r * 2.1);
  glow.addColorStop(0, '#FFFFFF');
  glow.addColorStop(0.45, p.color);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(p.x, p.y);
  const spin = p.age * 14 * dir;

  switch (p.weaponSkin) {
    case 'soccer_ball': {
      ctx.rotate(spin);
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.arc(r * 0.52, 0, r * 0.2, 0, Math.PI * 2);
      ctx.arc(-r * 0.52, 0, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'basketball': {
      ctx.rotate(spin);
      ctx.fillStyle = '#EA580C';
      ctx.strokeStyle = '#14110F';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.92, 0);
      ctx.lineTo(r * 0.92, 0);
      ctx.moveTo(0, -r * 0.92);
      ctx.lineTo(0, r * 0.92);
      ctx.stroke();
      break;
    }
    case 'ai_chip':
    case 'precision_beacon': {
      ctx.rotate(spin * 0.35);
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 2.6;
      const s = r * 0.85;
      ctx.fillRect(-s, -s, s * 2, s * 2);
      ctx.strokeRect(-s, -s, s * 2, s * 2);
      ctx.fillStyle = '#22D3EE';
      ctx.fillRect(-s * 0.45, -s * 0.45, s * 0.9, s * 0.9);
      break;
    }
    case 'music_note': {
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(-4, 5, 7.5, 5.5, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(1, -13, 3.5, 18);
      ctx.beginPath();
      ctx.moveTo(2, -13);
      ctx.quadraticCurveTo(14, -10, 11, -3);
      ctx.lineTo(2, -7);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'batarang': {
      ctx.rotate(spin * 1.4);
      ctx.fillStyle = '#09090B';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-r * 1.15, -4);
      ctx.quadraticCurveTo(0, -14, r * 1.15, -4);
      ctx.lineTo(0, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'banana_zap': {
      ctx.rotate(spin);
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#422006';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, 0.25, Math.PI * 1.15);
      ctx.quadraticCurveTo(0, 4, r * 0.85, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'lightning_bolt': {
      ctx.scale(dir, 1);
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, -9);
      ctx.lineTo(3, -9);
      ctx.lineTo(-1, -1);
      ctx.lineTo(18, -1);
      ctx.lineTo(-3, 11);
      ctx.lineTo(1, 2);
      ctx.lineTo(-14, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'heat_vision': {
      ctx.scale(dir, 1);
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.roundRect(-24, -6, 48, 12, 6);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.roundRect(-18, -2.5, 36, 5, 2.5);
      ctx.fill();
      break;
    }
    case 'law_scroll':
    case 'tariff_stamp': {
      ctx.rotate(Math.sin(p.age * 10) * 0.16);
      ctx.fillStyle = p.weaponSkin === 'tariff_stamp' ? '#DC2626' : '#FEF3C7';
      ctx.strokeStyle = '#14110F';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-15, -10, 30, 20, 4);
      ctx.fill();
      ctx.stroke();
      break;
    }
    default: {
      // Golden Star / Radium Orb / Formula / Teddy orb
      ctx.rotate(spin);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (Math.PI * 2 * i) / 10;
        const rad = i % 2 === 0 ? r * 0.95 : r * 0.44;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
  }
}

export function drawHitSpark(ctx: CanvasRenderingContext2D, s: HitSparkObj): void {
  const prog = Math.min(1, s.age / s.maxAge);
  const alpha = 1 - prog;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(s.x, s.y);

  // Naruto / Manga Sumi-e Ink & Chakra Starburst Impact Flash
  const rays = s.heavy ? 12 : 8;
  const maxR = (s.heavy ? 58 : 34) * (0.55 + prog * 0.75);

  // Luminous additive glow halo behind impact burst
  const glowR = maxR * 1.15;
  const gGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR);
  gGrad.addColorStop(0, '#FFFFFF');
  gGrad.addColorStop(0.35, s.color);
  gGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gGrad;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Ink-black directional manga slash needles underneath bright burst
  ctx.strokeStyle = '#1E1B2E';
  ctx.lineWidth = s.heavy ? 5.2 : 3.0;
  for (let i = 0; i < rays; i++) {
    const ang = (Math.PI * 2 * i) / rays + prog * 0.42;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 7, Math.sin(ang) * 7);
    ctx.lineTo(Math.cos(ang) * (maxR + 8), Math.sin(ang) * (maxR + 8));
    ctx.stroke();
  }

  ctx.strokeStyle = s.color;
  ctx.lineWidth = s.heavy ? 3.8 : 2.2;
  for (let i = 0; i < rays; i++) {
    const ang = (Math.PI * 2 * i) / rays + prog * 0.42;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 6, Math.sin(ang) * 6);
    ctx.lineTo(Math.cos(ang) * maxR, Math.sin(ang) * maxR);
    ctx.stroke();
  }

  // Manga impact ring
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = s.heavy ? 2.8 : 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, maxR * 0.52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, maxR * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

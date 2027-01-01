import { ChannelId, MirrorSlash, ResolvedArtStyle } from '../types/relicShift';
import { isPresentInRealm, isTileWalkable, RelicChamberState, tileKey } from './relicShiftEngine';

export interface ArtStylePalette {
  skyTopA: string;
  skyBotA: string;
  skyTopB: string;
  skyBotB: string;
  floorTopA: string;
  floorAltA: string;
  floorSideA: string;
  floorTopB: string;
  floorAltB: string;
  floorSideB: string;
  wallTopA: string;
  wallFrontA: string;
  wallTopB: string;
  wallFrontB: string;
  waterA: string;
  waterB: string;
  pitA: string;
  pitB: string;
  beamColor: string;
  strokeColor: string;
  accent: string;
}

const STYLE_PALETTES: Record<ResolvedArtStyle, ArtStylePalette> = {
  impasto_gold: {
    skyTopA: '#1D4ED8',
    skyBotA: '#F59E0B',
    skyTopB: '#0B1026',
    skyBotB: '#1E3A8A',
    floorTopA: '#D9A75A',
    floorAltA: '#C79246',
    floorSideA: '#8B5E24',
    floorTopB: '#25325E',
    floorAltB: '#1E284D',
    floorSideB: '#111731',
    wallTopA: '#EAB308',
    wallFrontA: '#784E1B',
    wallTopB: '#3B5294',
    wallFrontB: '#172247',
    waterA: '#0284C7',
    waterB: '#1D4ED8',
    pitA: '#1E140B',
    pitB: '#060917',
    beamColor: '#FDE047',
    strokeColor: '#1E1B18',
    accent: '#FACC15',
  },
  monet_mist: {
    skyTopA: '#7DD3FC',
    skyBotA: '#FDE68A',
    skyTopB: '#1E1B4B',
    skyBotB: '#4338CA',
    floorTopA: '#86B89A',
    floorAltA: '#71A687',
    floorSideA: '#446E57',
    floorTopB: '#2F466E',
    floorAltB: '#24375A',
    floorSideB: '#142038',
    wallTopA: '#CBD5E1',
    wallFrontA: '#64748B',
    wallTopB: '#6366F1',
    wallFrontB: '#312E81',
    waterA: '#0EA5E9',
    waterB: '#3730A3',
    pitA: '#182B26',
    pitB: '#090D24',
    beamColor: '#BAE6FD',
    strokeColor: '#1E293B',
    accent: '#38BDF8',
  },
  ukiyo_ink: {
    skyTopA: '#E7D8BE',
    skyBotA: '#F3E8D2',
    skyTopB: '#111827',
    skyBotB: '#334155',
    floorTopA: '#D6C3A5',
    floorAltA: '#C7B293',
    floorSideA: '#78664E',
    floorTopB: '#334155',
    floorAltB: '#273446',
    floorSideB: '#111827',
    wallTopA: '#B91C1C',
    wallFrontA: '#451A14',
    wallTopB: '#C83E2B',
    wallFrontB: '#1F2937',
    waterA: '#1D4ED8',
    waterB: '#0F172A',
    pitA: '#1C1917',
    pitB: '#05070B',
    beamColor: '#FDBA74',
    strokeColor: '#141821',
    accent: '#C83E2B',
  },
  kurzgesagt_prism: {
    skyTopA: '#3B0764',
    skyBotA: '#DB2777',
    skyTopB: '#090D16',
    skyBotB: '#0E7490',
    floorTopA: '#475569',
    floorAltA: '#3B485C',
    floorSideA: '#1E293B',
    floorTopB: '#164E63',
    floorAltB: '#134254',
    floorSideB: '#08202B',
    wallTopA: '#A855F7',
    wallFrontA: '#4C1D95',
    wallTopB: '#22D3EE',
    wallFrontB: '#0E7490',
    waterA: '#06B6D4',
    waterB: '#2563EB',
    pitA: '#0F0720',
    pitB: '#020617',
    beamColor: '#F472B6',
    strokeColor: '#090D16',
    accent: '#A855F7',
  },
  dunhuang_fresco: {
    skyTopA: '#1D4E5F',
    skyBotA: '#E5A952',
    skyTopB: '#1E1B3A',
    skyBotB: '#0F5257',
    floorTopA: '#D1A068',
    floorAltA: '#BE8C54',
    floorSideA: '#7B532B',
    floorTopB: '#1E5B53',
    floorAltB: '#174842',
    floorSideB: '#0B2925',
    wallTopA: '#2C8C7C',
    wallFrontA: '#175248',
    wallTopB: '#E2A83B',
    wallFrontB: '#7C5118',
    waterA: '#0284C7',
    waterB: '#0D9488',
    pitA: '#23170D',
    pitB: '#071216',
    beamColor: '#FDE047',
    strokeColor: '#231810',
    accent: '#2C8C7C',
  },
};

export function channelColor(ch?: ChannelId): string {
  if (ch === 'jade') return '#10B981';
  if (ch === 'ruby') return '#F43F5E';
  return '#FACC15';
}

export interface RenderMetrics {
  originX: number;
  originY: number;
  tileW: number;
  tileH: number;
}

export function getGridMetrics(cols: number, rows: number, viewW: number, viewH: number): RenderMetrics {
  const skyBand = 96;
  const padX = 64;
  const padBot = 36;
  const tileW = Math.min(76, Math.floor((viewW - padX * 2) / cols));
  const tileH = Math.min(56, Math.floor((viewH - skyBand - padBot) / rows));
  const totalW = cols * tileW;
  const totalH = rows * tileH;
  return {
    originX: Math.round((viewW - totalW) * 0.5),
    originY: Math.round(skyBand + (viewH - skyBand - totalH) * 0.45),
    tileW,
    tileH,
  };
}

export interface RelicRenderFx {
  animTime: number;
  playerVisX: number;
  playerVisY: number;
  playerArcZ: number;
  movableVis: Record<string, { x: number; y: number }>;
  mirrorAngles: Record<string, number>;
  shiftWave: { active: boolean; progress: number; cx: number; cy: number };
  grappleLine: { fromX: number; fromY: number; toX: number; toY: number; age: number; maxAge: number } | null;
  particles: { x: number; y: number; r: number; color: string; alpha: number }[];
  shakeX: number;
  shakeY: number;
}

function drawBrushBackdrop(
  ctx: CanvasRenderingContext2D,
  style: ResolvedArtStyle,
  pal: ArtStylePalette,
  realm: 'A' | 'B',
  viewW: number,
  viewH: number,
  t: number
) {
  const skyG = ctx.createLinearGradient(0, 0, 0, viewH);
  skyG.addColorStop(0, realm === 'A' ? pal.skyTopA : pal.skyTopB);
  skyG.addColorStop(0.28, realm === 'A' ? pal.skyBotA : pal.skyBotB);
  skyG.addColorStop(1, realm === 'A' ? '#1E1B16' : '#060913');
  ctx.fillStyle = skyG;
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  if (style === 'impasto_gold') {
    // Van Gogh swirling celestial brushstroke eddies
    for (let i = 0; i < 6; i++) {
      const cx = (i * 195 + t * 14) % (viewW + 180) - 90;
      const cy = 36 + (i % 3) * 20 + Math.sin(t * 1.4 + i) * 6;
      for (let ring = 1; ring <= 3; ring++) {
        ctx.strokeStyle = realm === 'A'
          ? ring % 2 === 0 ? 'rgba(254,240,138,0.34)' : 'rgba(255,255,255,0.22)'
          : ring % 2 === 0 ? 'rgba(250,204,21,0.42)' : 'rgba(96,165,250,0.28)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.arc(cx, cy, ring * 13, t * (i % 2 === 0 ? 0.8 : -0.8), t * (i % 2 === 0 ? 0.8 : -0.8) + Math.PI * 1.5);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    // Sun / Starry Moon Orb
    ctx.fillStyle = realm === 'A' ? '#FEF08A' : '#FACC15';
    ctx.shadowColor = '#FACC15';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(viewW - 110, 48, 22 + Math.sin(t * 3) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (style === 'monet_mist') {
    // Impressionist dappled cloud & soft sunlight wisps
    for (let i = 0; i < 18; i++) {
      const x = ((i * 74 + t * 18) % (viewW + 140)) - 70;
      const y = 20 + (i % 5) * 14 + Math.sin(t + i) * 4;
      ctx.fillStyle = realm === 'A' ? 'rgba(255,255,255,0.24)' : 'rgba(165,180,252,0.22)';
      ctx.beginPath();
      ctx.ellipse(x, y, 36, 9, -0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'ukiyo_ink') {
    // Calligraphic rising mountain silhouettes + vermilion sun/moon disc
    ctx.fillStyle = realm === 'A' ? '#C83E2B' : '#F59E0B';
    ctx.beginPath();
    ctx.arc(140, 56, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = realm === 'A' ? 'rgba(41,37,36,0.22)' : 'rgba(15,23,42,0.65)';
    ctx.beginPath();
    ctx.moveTo(0, 120);
    for (let x = 0; x <= viewW; x += 64) {
      ctx.lineTo(x, 76 + Math.sin(x * 0.012 + t * 0.35) * 16 + Math.cos(x * 0.025) * 8);
    }
    ctx.lineTo(viewW, 130);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'kurzgesagt_prism') {
    // Rotating geometric orbital rings & twinkling prism stars
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(viewW * 0.5, 42, 260, 42, Math.sin(t * 0.4) * 0.06, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 24; i++) {
      const sx = (i * 49 + 30) % viewW;
      const sy = 14 + (i * 23) % 72;
      ctx.fillStyle = i % 3 === 0 ? '#FDE047' : '#FFFFFF';
      ctx.globalAlpha = 0.35 + Math.sin(t * 3 + i) * 0.35;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.8 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else {
    // Dunhuang swirling mineral ribbons & celestial lotus aura
    ctx.strokeStyle = realm === 'A' ? 'rgba(253,224,71,0.35)' : 'rgba(45,212,191,0.35)';
    ctx.lineWidth = 5;
    for (let r = 0; r < 2; r++) {
      ctx.beginPath();
      for (let x = 0; x <= viewW; x += 24) {
        const y = 34 + r * 26 + Math.sin(x * 0.014 - t * 1.8 + r) * 12;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  // Diagonal volumetric sun shafts across top
  ctx.fillStyle = realm === 'A' ? 'rgba(254,240,138,0.06)' : 'rgba(56,189,248,0.06)';
  for (let i = 0; i < 3; i++) {
    const bx = ((i * 380 + t * 15) % (viewW + 300)) - 150;
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx + 110, 0);
    ctx.lineTo(bx - 120, viewH);
    ctx.lineTo(bx - 230, viewH);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawStoneTextureDabs(
  ctx: CanvasRenderingContext2D,
  style: ResolvedArtStyle,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  realm: 'A' | 'B'
) {
  if (style === 'impasto_gold') {
    ctx.fillStyle = realm === 'A' ? 'rgba(255,244,214,0.18)' : 'rgba(147,197,253,0.14)';
    ctx.fillRect(x + 6 + (seed % 3) * 6, y + 6, 16, 4);
    ctx.fillRect(x + w - 26, y + h - 12, 14, 4);
  } else if (style === 'monet_mist') {
    ctx.fillStyle = realm === 'A' ? 'rgba(255,255,255,0.16)' : 'rgba(196,181,253,0.15)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.35, y + h * 0.45, 9, 4, 0.2, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.68, y + h * 0.62, 7, 3, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'ukiyo_ink') {
    ctx.strokeStyle = 'rgba(20,24,33,0.22)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  } else if (style === 'dunhuang_fresco') {
    ctx.strokeStyle = realm === 'A' ? 'rgba(250,204,21,0.22)' : 'rgba(45,212,191,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + h * 0.5, 9, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawMirrorBlade(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  angleRad: number,
  lit: boolean
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.fillStyle = lit ? '#FEF08A' : '#38BDF8';
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 3;
  ctx.shadowColor = lit ? '#FDE047' : '#38BDF8';
  ctx.shadowBlur = lit ? 18 : 6;
  ctx.beginPath();
  ctx.roundRect(-24, -5, 48, 10, 3);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-18, -2, 36, 3);
  ctx.restore();
}

export function drawRelicShiftScene(
  ctx: CanvasRenderingContext2D,
  state: RelicChamberState,
  style: ResolvedArtStyle,
  fx: RelicRenderFx,
  viewW: number,
  viewH: number
): void {
  const pal = STYLE_PALETTES[style];
  const m = getGridMetrics(state.world.cols, state.world.rows, viewW, viewH);
  const t = fx.animTime;
  const wallLift = 24;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;

  ctx.save();
  ctx.translate(fx.shakeX, fx.shakeY);

  // 1. Painterly animated horizon backdrop
  drawBrushBackdrop(ctx, style, pal, state.realm, viewW, viewH, t);

  // Board outer pedestal drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.roundRect(
    m.originX - 10,
    m.originY - 6,
    state.world.cols * m.tileW + 20,
    state.world.rows * m.tileH + 34,
    14
  );
  ctx.fill();

  const floorTop = state.realm === 'A' ? pal.floorTopA : pal.floorTopB;
  const floorAlt = state.realm === 'A' ? pal.floorAltA : pal.floorAltB;
  const floorSide = state.realm === 'A' ? pal.floorSideA : pal.floorSideB;
  const wallTop = state.realm === 'A' ? pal.wallTopA : pal.wallTopB;
  const wallFront = state.realm === 'A' ? pal.wallFrontA : pal.wallFrontB;
  const waterCol = state.realm === 'A' ? pal.waterA : pal.waterB;
  const pitCol = state.realm === 'A' ? pal.pitA : pal.pitB;

  const isHit = (x: number, y: number) =>
    state.bouncePoints.some((bp) => bp.x === x && bp.y === y);

  // 2. Render row-by-row for true 2.5D occlusion
  for (let row = 0; row < state.world.rows; row++) {
    // Pass A: Floor / Water / Pit / Bridge / Plate / Portal bases
    for (let col = 0; col < state.world.cols; col++) {
      const tile = state.world.tiles.find((tt) => tt.x === col && tt.y === row);
      if (!tile || tile.kind === 'void') continue;
      const sx = m.originX + col * m.tileW;
      const sy = m.originY + row * m.tileH;
      const present = isPresentInRealm(tile.presence, state.realm);
      const isFilled = state.filledPits.includes(tileKey(col, row));

      if (isFilled) {
        ctx.fillStyle = floorSide;
        ctx.fillRect(sx, sy + m.tileH - 6, m.tileW, 12);
        ctx.fillStyle = '#94A3B8';
        ctx.strokeStyle = pal.strokeColor;
        ctx.lineWidth = 2;
        ctx.fillRect(sx + 1, sy + 1, m.tileW - 2, m.tileH - 2);
        ctx.strokeRect(sx + 1, sy + 1, m.tileW - 2, m.tileH - 2);
        drawStoneTextureDabs(ctx, style, sx, sy, m.tileW, m.tileH, col + row, state.realm);
        continue;
      }

      if (tile.kind === 'pit' || (!present && tile.kind === 'floor')) {
        // Sunken 2.5D abyss with visible stone rim & swirling mist
        ctx.fillStyle = pitCol;
        ctx.fillRect(sx, sy, m.tileW, m.tileH);
        ctx.fillStyle = floorSide;
        ctx.fillRect(sx, sy, m.tileW, 10);
        // Mist wisps
        ctx.fillStyle = state.realm === 'A' ? 'rgba(255,255,255,0.06)' : 'rgba(96,165,250,0.12)';
        const mw = Math.sin(t * 1.8 + col + row) * 8;
        ctx.beginPath();
        ctx.ellipse(sx + m.tileW * 0.5 + mw, sy + m.tileH * 0.62, m.tileW * 0.34, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        if (!present && tile.kind === 'floor') {
          // Ghostly astral blueprint of bridge in alternate realm!
          ctx.strokeStyle = 'rgba(56,189,248,0.45)';
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 2;
          ctx.strokeRect(sx + 5, sy + 5, m.tileW - 10, m.tileH - 10);
          ctx.setLineDash([]);
        }
        continue;
      }

      if (tile.kind === 'water') {
        ctx.fillStyle = waterCol;
        ctx.fillRect(sx, sy, m.tileW, m.tileH);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(sx, sy, m.tileW, 8);
        // Monet-style animated caustic shimmer ripples
        const rip = Math.sin(t * 3 + col * 1.3 + row) * 4;
        ctx.strokeStyle = 'rgba(255,255,255,0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(sx + m.tileW * 0.5, sy + m.tileH * 0.52, 16 + rip, 7, 0, 0, Math.PI * 2);
        ctx.stroke();
        continue;
      }

      if (tile.kind === 'bridge') {
        const up = Boolean(tile.channel && state.activeChannels.includes(tile.channel));
        const chCol = channelColor(tile.channel);
        if (!up) {
          ctx.fillStyle = pitCol;
          ctx.fillRect(sx, sy, m.tileW, m.tileH);
          ctx.strokeStyle = chCol;
          ctx.globalAlpha = 0.5;
          ctx.setLineDash([6, 5]);
          ctx.strokeRect(sx + 6, sy + 6, m.tileW - 12, m.tileH - 12);
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = floorSide;
          ctx.fillRect(sx + 2, sy + m.tileH - 5, m.tileW - 4, 10);
          ctx.fillStyle = floorTop;
          ctx.strokeStyle = chCol;
          ctx.lineWidth = 3;
          ctx.fillRect(sx + 2, sy + 2, m.tileW - 4, m.tileH - 4);
          ctx.strokeRect(sx + 2, sy + 2, m.tileW - 4, m.tileH - 4);
        }
        continue;
      }

      // Standard floor base (including underneath walls/objects/gates)
      const isRealmSpecial = tile.presence !== 'both' && tile.kind === 'floor';
      ctx.fillStyle = (col + row) % 2 === 0 ? floorTop : floorAlt;
      ctx.fillRect(sx, sy, m.tileW, m.tileH);
      ctx.strokeStyle = 'rgba(0,0,0,0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx, sy, m.tileW, m.tileH);
      drawStoneTextureDabs(ctx, style, sx, sy, m.tileW, m.tileH, col * 7 + row * 13, state.realm);

      if (isRealmSpecial) {
        ctx.strokeStyle = state.realm === 'A' ? '#FACC15' : '#38BDF8';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(sx + 4, sy + 4, m.tileW - 8, m.tileH - 8);
      }

      // Ghost outline of non-present phase wall!
      if (tile.kind === 'wall' && !present) {
        ctx.strokeStyle = tile.presence === 'realmA' ? 'rgba(250,204,21,0.5)' : 'rgba(56,189,248,0.5)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 6, sy + 6, m.tileW - 12, m.tileH - 12);
        ctx.setLineDash([]);
      }

      // Front lip on bottom edges of walkable ledges
      const southWalkable = isTileWalkable(state.world, col, row + 1, state.realm, state.activeChannels, state.filledPits);
      const southTile = state.world.tiles.find((tt) => tt.x === col && tt.y === row + 1);
      if (!southWalkable && southTile && (southTile.kind === 'pit' || southTile.kind === 'water')) {
        ctx.fillStyle = floorSide;
        ctx.fillRect(sx, sy + m.tileH - 6, m.tileW, 8);
      }

      // Pressure Plate
      if (tile.kind === 'plate') {
        const active = Boolean(tile.channel && state.activeChannels.includes(tile.channel));
        const chCol = channelColor(tile.channel);
        ctx.fillStyle = '#1E293B';
        ctx.strokeStyle = chCol;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(sx + 12, sy + 10, m.tileW - 24, m.tileH - 20, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = active ? chCol : 'rgba(255,255,255,0.2)';
        ctx.beginPath();
        ctx.roundRect(sx + 18, sy + (active ? 16 : 13), m.tileW - 36, m.tileH - 30, 4);
        ctx.fill();
      }
    }

    // Pass B: Raised 2.5D Walls, Gates, Pillars, Mirrors, Relics, Movables & Explorer in this row!
    for (let col = 0; col < state.world.cols; col++) {
      const tile = state.world.tiles.find((tt) => tt.x === col && tt.y === row);
      if (!tile) continue;
      const sx = m.originX + col * m.tileW;
      const sy = m.originY + row * m.tileH;
      const cx = sx + m.tileW * 0.5;
      const cy = sy + m.tileH * 0.5;
      const present = isPresentInRealm(tile.presence, state.realm);

      if (tile.kind === 'wall' && present) {
        const isPhase = tile.presence !== 'both';
        // Drop shadow
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.fillRect(sx + 4, sy + m.tileH, m.tileW - 4, 8);
        // Front 2.5D masonry face
        ctx.fillStyle = isPhase ? (tile.presence === 'realmA' ? '#92400E' : '#1E3A8A') : wallFront;
        ctx.fillRect(sx + 1, sy + m.tileH - wallLift, m.tileW - 2, wallLift + 4);
        // Top sculpted stone cap
        ctx.fillStyle = isPhase ? (tile.presence === 'realmA' ? '#F59E0B' : '#38BDF8') : wallTop;
        ctx.strokeStyle = pal.strokeColor;
        ctx.lineWidth = 2;
        ctx.fillRect(sx + 1, sy - wallLift + 4, m.tileW - 2, m.tileH - 4);
        ctx.strokeRect(sx + 1, sy - wallLift + 4, m.tileW - 2, m.tileH - 4);
        if (isPhase) {
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.beginPath();
          ctx.arc(cx, cy - wallLift + 6, 10, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (tile.kind === 'gate' && present) {
        const open = Boolean(tile.channel && state.activeChannels.includes(tile.channel));
        const chCol = channelColor(tile.channel);
        if (open) {
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(sx + 8, sy + 6, m.tileW - 16, m.tileH - 12);
          ctx.strokeStyle = chCol;
          ctx.lineWidth = 2;
          ctx.strokeRect(sx + 8, sy + 6, m.tileW - 16, m.tileH - 12);
        } else {
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(sx + 4, sy - 16, m.tileW - 8, m.tileH + 14);
          ctx.strokeStyle = chCol;
          ctx.lineWidth = 3;
          ctx.strokeRect(sx + 4, sy - 16, m.tileW - 8, m.tileH + 14);
          // Glowing seal rune
          ctx.fillStyle = chCol;
          ctx.beginPath();
          ctx.arc(cx, sy + m.tileH * 0.35 - 6, 9, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile.kind === 'anchor' && present) {
        ctx.fillStyle = '#78350F';
        ctx.fillRect(cx - 10, cy - 26, 20, 32);
        ctx.strokeStyle = '#FACC15';
        ctx.fillStyle = '#F59E0B';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(cx, cy - 28, 10 + Math.sin(t * 5) * 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (tile.kind === 'lever' && present) {
        const on = Boolean(state.leverStates[tileKey(col, row)]);
        const chCol = channelColor(tile.channel);
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(cx - 14, cy - 6, 28, 16, 4);
        ctx.fill();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + (on ? 14 : -14), cy - 24);
        ctx.stroke();
        ctx.fillStyle = on ? chCol : '#F8FAFC';
        ctx.beginPath();
        ctx.arc(cx + (on ? 14 : -14), cy - 24, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (tile.kind === 'emitter' && present) {
        ctx.fillStyle = '#78350F';
        ctx.fillRect(sx + 10, sy - 14, m.tileW - 20, m.tileH + 10);
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy - 10, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (tile.kind === 'receptor' && present) {
        const lit = Boolean(tile.channel && state.activeChannels.includes(tile.channel));
        const chCol = channelColor(tile.channel);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(sx + 12, sy - 12, m.tileW - 24, m.tileH + 8);
        ctx.fillStyle = lit ? chCol : '#475569';
        ctx.shadowColor = chCol;
        ctx.shadowBlur = lit ? 22 : 0;
        ctx.beginPath();
        ctx.arc(cx, cy - 10, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (tile.kind === 'mirror' && present) {
        const k = tileKey(col, row);
        const dir: MirrorSlash = state.fixedMirrors[k] ?? tile.mirrorDir ?? 'slash';
        const ang = fx.mirrorAngles[k] ?? (dir === 'slash' ? -Math.PI / 4 : Math.PI / 4);
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.roundRect(cx - 18, cy - 10, 36, 22, 6);
        ctx.fill();
        drawMirrorBlade(ctx, cx, cy - 12, ang, isHit(col, row));
      }

      // World Stargate Portal
      if (col === state.world.portal.x && row === state.world.portal.y) {
        const awake = state.relicCollected;
        ctx.save();
        ctx.translate(cx, cy - 6);
        const glow = ctx.createRadialGradient(0, -14, 4, 0, -14, 34);
        glow.addColorStop(0, awake ? '#FFFFFF' : '#475569');
        glow.addColorStop(0.5, awake ? '#38BDF8' : 'rgba(100,116,139,0.2)');
        glow.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -14, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = awake ? '#FACC15' : '#64748B';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, -14, 22, 26, Math.sin(t * 2) * 0.08, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Sacred Relic & Optional Golden Scarab
      if (!state.relicCollected && col === state.world.relic.x && row === state.world.relic.y) {
        const fy = cy - 16 + Math.sin(t * 4) * 5;
        ctx.fillStyle = 'rgba(250,204,21,0.3)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 6, 18, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, fy - 18);
        ctx.lineTo(cx + 14, fy);
        ctx.lineTo(cx, fy + 16);
        ctx.lineTo(cx - 14, fy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      if (!state.scarabCollected && col === state.world.scarab.x && row === state.world.scarab.y) {
        const fy = cy - 12 + Math.cos(t * 5) * 4;
        ctx.fillStyle = '#FB923C';
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, fy, 11, 14, Math.sin(t * 3) * 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Pass C: Movable Stones & Pushable Mirrors interpolated near this row
    for (const mov of state.movables) {
      if (mov.consumed || !isPresentInRealm(mov.presence, state.realm)) continue;
      const mv = fx.movableVis[mov.id] ?? { x: mov.x, y: mov.y };
      if (Math.round(mv.y) !== row) continue;
      const mx = m.originX + (mv.x + 0.5) * m.tileW;
      const my = m.originY + (mv.y + 0.5) * m.tileH;

      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(mx, my + 14, 24, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      if (mov.kind === 'box') {
        ctx.fillStyle = '#475569';
        ctx.fillRect(mx - 22, my - 12, 44, 28);
        ctx.fillStyle = '#94A3B8';
        ctx.strokeStyle = pal.strokeColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(mx - 22, my - 26, 44, 30, 5);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(mx - 12, my - 19, 24, 16);
      } else {
        const ang = fx.mirrorAngles[mov.id] ?? (mov.mirrorDir === 'slash' ? -Math.PI / 4 : Math.PI / 4);
        ctx.fillStyle = '#1E293B';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(mx - 20, my - 12, 40, 24, 6);
        ctx.fill();
        ctx.stroke();
        drawMirrorBlade(ctx, mx, my - 14, ang, isHit(mov.x, mov.y));
      }
    }

    // Pass D: Explorer Hero (Lara-inspired Aria Vance) interpolated cleanly in this row
    if (Math.round(fx.playerVisY) === row) {
      const px = m.originX + (fx.playerVisX + 0.5) * m.tileW;
      const py = m.originY + (fx.playerVisY + 0.5) * m.tileH - fx.playerArcZ;
      const flip = state.player.facing === 'W' ? -1 : 1;
      const bob = Math.sin(t * 7) * 2;

      // Ground shadow (shrinks while grappling over chasms)
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(
        px,
        m.originY + (fx.playerVisY + 0.5) * m.tileH + 14,
        Math.max(8, 17 - fx.playerArcZ * 0.2),
        Math.max(4, 7 - fx.playerArcZ * 0.08),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.save();
      ctx.translate(px, py);
      ctx.scale(flip, 1);

      // Fluttering Tomb Raider Scarf (continuous art-motion secondary motion!)
      ctx.strokeStyle = state.realm === 'A' ? '#DC2626' : '#38BDF8';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, -22 + bob);
      ctx.quadraticCurveTo(-18, -26 + Math.sin(t * 10) * 5, -26, -15 + Math.cos(t * 9) * 5);
      ctx.stroke();

      // Boots & Legs
      ctx.fillStyle = '#451A03';
      ctx.fillRect(-7, -2, 6, 15);
      ctx.fillRect(2, -2, 6, 15);

      // Explorer Tunic & Leather Satchel
      ctx.fillStyle = '#0D9488';
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-10, -24 + bob, 20, 24, 5);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-8, -22 + bob);
      ctx.lineTo(8, -4 + bob);
      ctx.stroke();

      // Head & Braided Hair
      ctx.fillStyle = '#FDBA74';
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -33 + bob, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#451A03';
      ctx.beginPath();
      ctx.arc(-2, -36 + bob, 9.5, Math.PI * 0.9, Math.PI * 2.05);
      ctx.fill();
      // Ponytail braid
      ctx.fillRect(-12, -34 + bob, 5, 13);

      // Explorer Lantern in Astral Era
      if (state.realm === 'B') {
        ctx.fillStyle = '#FACC15';
        ctx.shadowColor = '#FACC15';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(12, -14 + bob, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      ctx.restore();
    }
  }

  // 3. Continuous Solar Laser Beams with traveling energy pulses!
  for (const chain of state.beams) {
    for (const seg of chain) {
      const x1 = m.originX + (seg.x1 + 0.5) * m.tileW;
      const y1 = m.originY + (seg.y1 + 0.5) * m.tileH - 12;
      const x2 = m.originX + (seg.x2 + 0.5) * m.tileW;
      const y2 = m.originY + (seg.y2 + 0.5) * m.tileH - 12;

      ctx.save();
      ctx.strokeStyle = pal.beamColor;
      ctx.shadowColor = pal.beamColor;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 8 + Math.sin(t * 20) * 1.5;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.62;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Animated light pulses traveling along beam
      const p = (t * 2.2) % 1;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x1 + (x2 - x1) * p, y1 + (y2 - y1) * p, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 4. Braided Grapple Rope Arc during [Space] swing!
  if (fx.grappleLine) {
    const gx1 = m.originX + (fx.playerVisX + 0.5) * m.tileW;
    const gy1 = m.originY + (fx.playerVisY + 0.5) * m.tileH - fx.playerArcZ - 18;
    const gx2 = m.originX + (fx.grappleLine.toX + 0.5) * m.tileW;
    const gy2 = m.originY + (fx.grappleLine.toY + 0.5) * m.tileH - 28;
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gx1, gy1);
    ctx.lineTo(gx2, gy2);
    ctx.stroke();
  }

  // 5. Continuous atmospheric dust / painterly particles
  for (const pt of fx.particles) {
    ctx.save();
    ctx.globalAlpha = pt.alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 6. Huashu-Art-Motion Dimensional Shift Ripple Wave!
  if (fx.shiftWave.active) {
    const rad = fx.shiftWave.progress * Math.hypot(viewW, viewH);
    ctx.save();
    ctx.strokeStyle = state.realm === 'B' ? '#38BDF8' : '#FACC15';
    ctx.lineWidth = Math.max(2, 22 * (1 - fx.shiftWave.progress));
    ctx.globalAlpha = Math.max(0, 1 - fx.shiftWave.progress);
    ctx.beginPath();
    ctx.arc(fx.shiftWave.cx, fx.shiftWave.cy, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

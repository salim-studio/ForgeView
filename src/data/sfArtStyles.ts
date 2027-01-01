export type SfArtStyleId =
  | 'street_fighter'
  | 'naruto'
  | 'pixar'
  | 'cartoon_network'
  | 'disney'
  | 'lego'
  | 'marvel'
  | 'dc'
  | 'manga'
  | 'cuphead'
  | 'cyberpunk';

export interface SfArtStyleSpec {
  id: SfArtStyleId;
  name: string;
  nameAr: string;
  shortDesc: string;
  shortDescAr: string;
  accentColor: string;
  previewBg: string;
  stageFilter: string;
  fighterFilter: string;
  fighterOutline?: string;
  fighterOutlineWidth?: number;
  floorGridColor?: string;
}

export const SF_ART_STYLE_KEY = 'sf-mk-art-style-v1';

export const SF_ART_STYLES: SfArtStyleSpec[] = [
  {
    id: 'street_fighter',
    name: 'Street Fighter',
    nameAr: 'ستريت فايتر',
    shortDesc: 'Crisp arcade lighting & bold contrast',
    shortDescAr: 'إضاءة آركيد حادة وتباين قوي',
    accentColor: '#E11D48',
    previewBg: 'linear-gradient(135deg, #0F172A 0%, #881337 55%, #F59E0B 100%)',
    stageFilter: 'contrast(1.08) saturate(1.16)',
    fighterFilter: 'contrast(1.1) saturate(1.18)',
  },
  {
    id: 'naruto',
    name: 'Naruto Anime',
    nameAr: 'ناروتو أنمي',
    shortDesc: 'Warm sunlit cel-shading & chakra glow',
    shortDescAr: 'تظليل أنمي دافئ وهالة تشاكرا',
    accentColor: '#F97316',
    previewBg: 'linear-gradient(135deg, #0C4A6E 0%, #EA580C 60%, #FDE047 100%)',
    stageFilter: 'saturate(1.32) contrast(1.06) brightness(1.06)',
    fighterFilter: 'saturate(1.38) contrast(1.14) brightness(1.04)',
    fighterOutline: '#0F172A',
    fighterOutlineWidth: 2,
  },
  {
    id: 'pixar',
    name: 'Pixar 3D',
    nameAr: 'بيكسار 3D',
    shortDesc: 'Soft cinematic bloom & bokeh glow',
    shortDescAr: 'إضاءة سينمائية ناعمة وبوكيه دافئ',
    accentColor: '#38BDF8',
    previewBg: 'linear-gradient(135deg, #1E3A8A 0%, #0EA5E9 55%, #FDE68A 100%)',
    stageFilter: 'saturate(1.26) brightness(1.1) contrast(0.96)',
    fighterFilter: 'saturate(1.22) brightness(1.12) contrast(0.97)',
  },
  {
    id: 'cartoon_network',
    name: 'Cartoon / Nick',
    nameAr: 'كارتون نتورك / نيكلوديون',
    shortDesc: 'Vibrant pop colors & thick outlines',
    shortDescAr: 'ألوان فاقعة وحدود كرتونية عريضة',
    accentColor: '#FACC15',
    previewBg: 'linear-gradient(135deg, #7C3AED 0%, #EC4899 50%, #FACC15 100%)',
    stageFilter: 'saturate(1.55) contrast(1.2) brightness(1.06)',
    fighterFilter: 'saturate(1.62) contrast(1.28) brightness(1.08)',
    fighterOutline: '#09090B',
    fighterOutlineWidth: 3,
  },
  {
    id: 'disney',
    name: 'Disney',
    nameAr: 'ديزني',
    shortDesc: 'Magical golden glow & pixie stardust',
    shortDescAr: 'توهج سحري ذهبي وغبار النجوم',
    accentColor: '#A78BFA',
    previewBg: 'linear-gradient(135deg, #1E1B4B 0%, #4F46E5 55%, #FCD34D 100%)',
    stageFilter: 'saturate(1.22) brightness(1.08) sepia(0.12)',
    fighterFilter: 'saturate(1.25) brightness(1.1) contrast(1.03)',
  },
  {
    id: 'lego',
    name: 'LEGO',
    nameAr: 'ليغو (LEGO)',
    shortDesc: 'Glossy toy bricks & floor stud pattern',
    shortDescAr: 'ملمس مكعبات لامعة وأرضية ليغو',
    accentColor: '#EF4444',
    previewBg: 'linear-gradient(135deg, #DC2626 0%, #FACC15 52%, #2563EB 100%)',
    stageFilter: 'saturate(1.5) contrast(1.18) brightness(1.08)',
    fighterFilter: 'saturate(1.58) contrast(1.22) brightness(1.1)',
    fighterOutline: '#FFFFFF',
    fighterOutlineWidth: 1.5,
  },
  {
    id: 'marvel',
    name: 'Marvel Comics',
    nameAr: 'مارفل (Marvel)',
    shortDesc: 'Halftone comic dots & heroic split rim',
    shortDescAr: 'نقاط كوميكس وإضاءة أبطال مزدوجة',
    accentColor: '#DC2626',
    previewBg: 'linear-gradient(135deg, #991B1B 0%, #1D4ED8 55%, #06B6D4 100%)',
    stageFilter: 'contrast(1.24) saturate(1.32)',
    fighterFilter: 'contrast(1.28) saturate(1.36)',
    fighterOutline: '#EF4444',
    fighterOutlineWidth: 1.8,
  },
  {
    id: 'dc',
    name: 'DC Noir',
    nameAr: 'دي سي (DC)',
    shortDesc: 'Moody Gotham rain & chiaroscuro slate',
    shortDescAr: 'أجواء ليلية مظلمة ومطر غوثام',
    accentColor: '#F59E0B',
    previewBg: 'linear-gradient(135deg, #020617 0%, #1E293B 60%, #D97706 100%)',
    stageFilter: 'contrast(1.3) saturate(0.62) brightness(0.86) hue-rotate(-6deg)',
    fighterFilter: 'contrast(1.32) saturate(0.76) brightness(0.95)',
    fighterOutline: '#FACC15',
    fighterOutlineWidth: 1.4,
  },
  {
    id: 'manga',
    name: 'Manga Ink',
    nameAr: 'مانغا أبيض وأسود',
    shortDesc: 'B&W Japanese ink, screentones & speed lines',
    shortDescAr: 'حبر ياباني أبيض وأسود وخطوط سرعة',
    accentColor: '#F8FAFC',
    previewBg: 'linear-gradient(135deg, #09090B 0%, #52525B 52%, #F4F4F5 100%)',
    stageFilter: 'grayscale(1) contrast(1.48) brightness(1.06)',
    fighterFilter: 'grayscale(1) contrast(1.56) brightness(1.08)',
  },
  {
    id: 'cuphead',
    name: 'Cuphead 1930s',
    nameAr: 'كاب هيد (كلاسيك 1930)',
    shortDesc: 'Vintage sepia reel, grain & vignette',
    shortDescAr: 'طابع فيلم كلاسيكي قديم وحبيبات سيبيا',
    accentColor: '#D97706',
    previewBg: 'linear-gradient(135deg, #451A03 0%, #B45309 55%, #FEF3C7 100%)',
    stageFilter: 'sepia(0.55) contrast(1.18) saturate(0.88)',
    fighterFilter: 'sepia(0.45) contrast(1.2) saturate(0.92)',
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon',
    nameAr: 'سايبربانك نيون',
    shortDesc: 'Electric magenta/cyan grid & scanlines',
    shortDescAr: 'شبكة نيون وردي وسماوي مع خطوط CRT',
    accentColor: '#06B6D4',
    previewBg: 'linear-gradient(135deg, #1E1B4B 0%, #C026D3 52%, #22D3EE 100%)',
    stageFilter: 'saturate(1.45) contrast(1.22) hue-rotate(8deg)',
    fighterFilter: 'saturate(1.42) contrast(1.2)',
    fighterOutline: '#22D3EE',
    fighterOutlineWidth: 1.8,
  },
];

export function getArtStyleSpec(id: SfArtStyleId): SfArtStyleSpec {
  return SF_ART_STYLES.find((s) => s.id === id) ?? SF_ART_STYLES[0];
}

export function loadSfArtStyle(): SfArtStyleId {
  if (typeof window === 'undefined') return 'street_fighter';
  try {
    const raw = window.localStorage.getItem(SF_ART_STYLE_KEY) as SfArtStyleId | null;
    if (raw && SF_ART_STYLES.some((s) => s.id === raw)) return raw;
  } catch {
    // ignore
  }
  return 'street_fighter';
}

export function saveSfArtStyle(id: SfArtStyleId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SF_ART_STYLE_KEY, id);
  } catch {
    // ignore
  }
}

/**
 * Draws dramatic per-style post-processing layers directly over the fighting canvas
 * so switching styles visibly transforms both the environment and the fighters.
 */
export function applyArtStylePostFX(
  ctx: CanvasRenderingContext2D,
  styleId: SfArtStyleId,
  W: number,
  H: number,
  t: number,
  floorY: number
): void {
  if (styleId === 'street_fighter') {
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.45, W * 0.28, W * 0.5, H * 0.5, W * 0.68);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(9,13,22,0.28)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
    return;
  }

  ctx.save();

  if (styleId === 'naruto') {
    // Warm sunlit golden wash + swirling chakra embers + anime frame
    const sun = ctx.createRadialGradient(W * 0.5, floorY * 0.4, 20, W * 0.5, floorY * 0.4, W * 0.62);
    sun.addColorStop(0, 'rgba(253,224,71,0.14)');
    sun.addColorStop(0.55, 'rgba(249,115,22,0.06)');
    sun.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, W, H);

    // Floating orange/green leaves & chakra sparks
    for (let i = 0; i < 16; i++) {
      const px = ((i * 83 + t * (48 + (i % 3) * 14)) % (W + 40)) - 20;
      const py = floorY - ((i * 59 + t * 52) % (floorY - 20));
      ctx.fillStyle = i % 2 === 0 ? 'rgba(249,115,22,0.68)' : 'rgba(74,222,128,0.58)';
      ctx.beginPath();
      ctx.ellipse(px, py, 6, 2.5, t * 3 + i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(15,23,42,0.45)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, W - 6, H - 6);
  } else if (styleId === 'pixar') {
    // Soft dreamy warm subsurface bloom + floating bokeh circles
    const bloom = ctx.createRadialGradient(W * 0.5, H * 0.25, 40, W * 0.5, H * 0.45, W * 0.65);
    bloom.addColorStop(0, 'rgba(255,248,220,0.16)');
    bloom.addColorStop(0.6, 'rgba(56,189,248,0.06)');
    bloom.addColorStop(1, 'rgba(15,23,42,0.18)');
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 12; i++) {
      const bx = ((i * 119 + Math.sin(t * 0.4 + i) * 35) % W + W) % W;
      const by = 48 + ((i * 73) % (floorY - 60)) + Math.cos(t * 0.7 + i) * 14;
      const br = 12 + (i % 4) * 10;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,251,235,0.14)' : 'rgba(125,211,252,0.14)';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (styleId === 'cartoon_network') {
    // Punchy Saturday-morning pop-art comic panel border + bouncy starburst specks
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.strokeRect(11, 11, W - 22, H - 22);

    for (let i = 0; i < 10; i++) {
      const sx = 60 + ((i * 97 + Math.sin(t * 1.4 + i) * 16) % (W - 120));
      const sy = 40 + ((i * 61) % (floorY - 120));
      const sr = 5 + Math.abs(Math.sin(t * 4 + i)) * 5;
      ctx.fillStyle = i % 3 === 0 ? '#FACC15' : i % 3 === 1 ? '#38BDF8' : '#F472B6';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sx, sy, sr * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (styleId === 'disney') {
    // Enchanted fairy-tale warm stardust & golden-indigo rim glow
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.35, 30, W * 0.5, H * 0.45, W * 0.65);
    glow.addColorStop(0, 'rgba(253,230,138,0.16)');
    glow.addColorStop(0.55, 'rgba(139,92,246,0.08)');
    glow.addColorStop(1, 'rgba(30,27,75,0.28)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 4-point pixie sparkles
    for (let i = 0; i < 20; i++) {
      const sx = (i * 107 + Math.sin(t * 0.8 + i) * 28) % W;
      const sy = 24 + ((i * 71 + t * 14) % (floorY - 30));
      const pulse = 3 + Math.abs(Math.sin(t * 3.8 + i * 1.3)) * 7;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(254,240,138,0.88)' : 'rgba(255,255,255,0.78)';
      ctx.beginPath();
      ctx.moveTo(sx, sy - pulse);
      ctx.lineTo(sx + pulse * 0.28, sy - pulse * 0.28);
      ctx.lineTo(sx + pulse, sy);
      ctx.lineTo(sx + pulse * 0.28, sy + pulse * 0.28);
      ctx.lineTo(sx, sy + pulse);
      ctx.lineTo(sx - pulse * 0.28, sy + pulse * 0.28);
      ctx.lineTo(sx - pulse, sy);
      ctx.lineTo(sx - pulse * 0.28, sy - pulse * 0.28);
      ctx.closePath();
      ctx.fill();
    }
  } else if (styleId === 'lego') {
    // Raised LEGO brick stud pattern across arena floor + glossy plastic highlight band
    for (let row = 0; row < 4; row++) {
      const sy = floorY + 12 + row * 22;
      const spacing = 36 + row * 6;
      const studRx = 8 + row * 1.4;
      const studRy = 3.2 + row * 0.45;
      for (let x = 24; x < W - 12; x += spacing) {
        const offsetX = row % 2 === 0 ? x : x + spacing * 0.5;
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath();
        ctx.ellipse(offsetX, sy + 2.5, studRx, studRy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(offsetX, sy, studRx, studRy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    // Glossy ABS specular sheen stripe across top
    const sheen = ctx.createLinearGradient(0, 0, W, H * 0.4);
    sheen.addColorStop(0, 'rgba(255,255,255,0.14)');
    sheen.addColorStop(0.25, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.55, 'rgba(255,255,255,0.08)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(239,68,68,0.55)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, W - 6, H - 6);
  } else if (styleId === 'marvel') {
    // Comic book Ben-Day halftone corner dots + heroic red/blue split edge glow
    const redGlow = ctx.createLinearGradient(0, 0, W * 0.35, 0);
    redGlow.addColorStop(0, 'rgba(220,38,38,0.16)');
    redGlow.addColorStop(1, 'rgba(220,38,38,0)');
    ctx.fillStyle = redGlow;
    ctx.fillRect(0, 0, W * 0.35, H);

    const blueGlow = ctx.createLinearGradient(W, 0, W * 0.65, 0);
    blueGlow.addColorStop(0, 'rgba(37,99,235,0.16)');
    blueGlow.addColorStop(1, 'rgba(37,99,235,0)');
    ctx.fillStyle = blueGlow;
    ctx.fillRect(W * 0.65, 0, W * 0.35, H);

    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    for (let y = 12; y < 140; y += 16) {
      for (let x = 12; x < W; x += 16) {
        if (x > 220 && x < W - 220) continue;
        const r = Math.max(1.2, 4.2 - y / 42);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, W - 8, H - 8);
  } else if (styleId === 'dc') {
    // Dark Gotham rain streaks + midnight slate chiaroscuro vignette
    const noir = ctx.createRadialGradient(W * 0.5, H * 0.38, W * 0.16, W * 0.5, H * 0.5, W * 0.62);
    noir.addColorStop(0, 'rgba(250,204,21,0.04)');
    noir.addColorStop(0.65, 'rgba(2,6,23,0.32)');
    noir.addColorStop(1, 'rgba(2,6,23,0.68)');
    ctx.fillStyle = noir;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(203,213,225,0.28)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 42; i++) {
      const rx = ((i * 53 + t * 180) % (W + 120)) - 60;
      const ry = ((i * 97 + t * 520) % (H + 80)) - 40;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 12, ry + 34);
      ctx.stroke();
    }
  } else if (styleId === 'manga') {
    // Authentic Japanese manga screentone dots + converging action speed lines + bold ink panel border
    ctx.fillStyle = 'rgba(9,9,11,0.16)';
    for (let y = 10; y < H; y += 14) {
      for (let x = 10; x < W; x += 14) {
        const edgeDist = Math.min(x, W - x, y, H - y);
        if (edgeDist < 120) {
          ctx.beginPath();
          ctx.arc(x, y, Math.max(0.9, 2.8 - edgeDist / 50), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // Radiating dynamic manga speed lines
    ctx.strokeStyle = 'rgba(9,9,11,0.34)';
    ctx.lineWidth = 1.8;
    const cx = W * 0.5;
    const cy = H * 0.52;
    for (let i = 0; i < 28; i++) {
      const ang = (Math.PI * 2 * i) / 28 + Math.sin(t * 2 + i) * 0.015;
      const rIn = 340 + (i % 3) * 35;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
      ctx.lineTo(cx + Math.cos(ang) * (W * 0.72), cy + Math.sin(ang) * (W * 0.72));
      ctx.stroke();
    }
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, W - 12, H - 12);
  } else if (styleId === 'cuphead') {
    // 1930s Vintage film grain, gentle flicker & sepia rounded projector vignette
    const flicker = 0.04 + Math.abs(Math.sin(t * 22)) * 0.03;
    ctx.fillStyle = `rgba(254,243,199,${flicker})`;
    ctx.fillRect(0, 0, W, H);

    // Subtle vertical projector dust lines
    ctx.fillStyle = 'rgba(20,17,15,0.2)';
    for (let i = 0; i < 2; i++) {
      const lx = ((t * 140 + i * 470) % W);
      if (Math.sin(t * 9 + i * 2) > 0.45) {
        ctx.fillRect(lx, 0, 1.3, H);
      }
    }
    // Dust specks
    for (let i = 0; i < 22; i++) {
      const gx = ((i * 193 + Math.floor(t * 16) * 71) % W);
      const gy = ((i * 131 + Math.floor(t * 16) * 37) % H);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(20,17,15,0.28)' : 'rgba(255,250,235,0.28)';
      ctx.fillRect(gx, gy, 2, 2);
    }
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.25, W * 0.5, H * 0.5, W * 0.62);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(28,16,8,0.58)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  } else if (styleId === 'cyberpunk') {
    // Glowing synthwave floor grid + magenta/cyan duotone + CRT scanlines
    ctx.strokeStyle = 'rgba(34,211,238,0.42)';
    ctx.lineWidth = 1.4;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(W * 0.5 + i * 46, floorY);
      ctx.lineTo(W * 0.5 + i * 110, H);
      ctx.stroke();
    }
    for (let r = 0; r < 5; r++) {
      const gy = floorY + ((r * 22 + t * 38) % (H - floorY));
      ctx.strokeStyle = 'rgba(232,121,249,0.42)';
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }
    // Subtle CRT horizontal scanlines
    ctx.fillStyle = 'rgba(9,13,22,0.12)';
    for (let y = 0; y < H; y += 4) {
      ctx.fillRect(0, y, W, 1.5);
    }
  }

  ctx.restore();
}

/**
 * CSS filter & visual overlay spec so FighterAvatar cards across the roster,
 * VS card, and battle HUD immediately transform to match the chosen art style.
 */
export function getAvatarStyleCSS(styleId: SfArtStyleId): {
  filter: string;
  outlineColor?: string;
  borderRadius?: string;
  overlayBg?: string;
  badgeText?: string;
} {
  switch (styleId) {
    case 'naruto':
      return {
        filter: 'saturate(1.55) contrast(1.22) brightness(1.06)',
        outlineColor: '#F97316',
        overlayBg: 'linear-gradient(135deg, rgba(249,115,22,0.18), rgba(253,224,71,0.08))',
      };
    case 'pixar':
      return {
        filter: 'saturate(1.32) brightness(1.12) contrast(0.95)',
        outlineColor: '#38BDF8',
        borderRadius: '18px',
        overlayBg: 'radial-gradient(circle at 30% 25%, rgba(255,255,255,0.28), transparent 55%)',
      };
    case 'cartoon_network':
      return {
        filter: 'saturate(1.85) contrast(1.42) brightness(1.08)',
        outlineColor: '#09090B',
        borderRadius: '14px',
        overlayBg: 'linear-gradient(180deg, rgba(250,204,21,0.14), rgba(236,72,153,0.1))',
      };
    case 'disney':
      return {
        filter: 'saturate(1.3) brightness(1.12) sepia(0.14)',
        outlineColor: '#FCD34D',
        borderRadius: '20px',
        overlayBg: 'radial-gradient(circle at 75% 20%, rgba(254,240,138,0.32), transparent 55%)',
      };
    case 'lego':
      return {
        filter: 'saturate(1.65) contrast(1.26) brightness(1.08)',
        outlineColor: '#EF4444',
        borderRadius: '6px',
        overlayBg:
          'repeating-linear-gradient(90deg, rgba(255,255,255,0.08) 0 4px, transparent 4px 10px), linear-gradient(180deg, rgba(255,255,255,0.22), transparent 40%)',
      };
    case 'marvel':
      return {
        filter: 'contrast(1.4) saturate(1.48)',
        outlineColor: '#DC2626',
        borderRadius: '4px',
        overlayBg:
          'radial-gradient(rgba(15,23,42,0.22) 1.2px, transparent 1.4px) 0 0 / 6px 6px, linear-gradient(110deg, rgba(220,38,38,0.18), transparent 45%, rgba(37,99,235,0.18))',
      };
    case 'dc':
      return {
        filter: 'contrast(1.48) saturate(0.55) brightness(0.84)',
        outlineColor: '#FACC15',
        borderRadius: '4px',
        overlayBg: 'radial-gradient(circle at 50% 25%, rgba(250,204,21,0.14), rgba(2,6,23,0.48) 78%)',
      };
    case 'manga':
      return {
        filter: 'grayscale(1) contrast(1.9) brightness(1.12)',
        outlineColor: '#F8FAFC',
        borderRadius: '2px',
        overlayBg:
          'radial-gradient(rgba(0,0,0,0.2) 1px, transparent 1.2px) 0 0 / 5px 5px',
      };
    case 'cuphead':
      return {
        filter: 'sepia(0.75) contrast(1.32) saturate(0.85) brightness(1.04)',
        outlineColor: '#D97706',
        borderRadius: '18px',
        overlayBg: 'radial-gradient(circle, transparent 48%, rgba(28,16,8,0.52) 100%)',
      };
    case 'cyberpunk':
      return {
        filter: 'saturate(1.65) contrast(1.32) hue-rotate(12deg)',
        outlineColor: '#22D3EE',
        borderRadius: '4px',
        overlayBg:
          'repeating-linear-gradient(0deg, rgba(9,13,22,0.22) 0 1px, transparent 1px 3px), linear-gradient(135deg, rgba(232,121,249,0.22), rgba(34,211,238,0.18))',
      };
    default:
      return { filter: 'none' };
  }
}

export interface FighterStyleMorph {
  /** Multiplier for the head/crown strips (t < 0.25) */
  headScaleX: number;
  headScaleY: number;
  /** Multiplier for chest/shoulders strips (0.25 <= t <= 0.55) */
  chestScaleX: number;
  /** Multiplier for legs/hips (t > 0.55) */
  lowerScaleX: number;
  /** Overall body height/width scale */
  overallScaleX: number;
  overallScaleY: number;
  /** Extra comic/cartoon squash-and-stretch factor */
  bounceAmp: number;
}

export function getFighterStyleMorph(styleId: SfArtStyleId): FighterStyleMorph {
  switch (styleId) {
    case 'lego':
      return { headScaleX: 1.18, headScaleY: 0.96, chestScaleX: 1.24, lowerScaleX: 1.14, overallScaleX: 1.06, overallScaleY: 0.9, bounceAmp: 0.8 };
    case 'cartoon_network':
      return { headScaleX: 1.32, headScaleY: 1.04, chestScaleX: 0.94, lowerScaleX: 0.86, overallScaleX: 1.02, overallScaleY: 0.97, bounceAmp: 1.45 };
    case 'pixar':
      return { headScaleX: 1.22, headScaleY: 1.02, chestScaleX: 1.06, lowerScaleX: 0.98, overallScaleX: 1.03, overallScaleY: 0.98, bounceAmp: 1.15 };
    case 'disney':
      return { headScaleX: 1.14, headScaleY: 1.02, chestScaleX: 0.98, lowerScaleX: 0.96, overallScaleX: 1.0, overallScaleY: 1.04, bounceAmp: 1.2 };
    case 'naruto':
      return { headScaleX: 1.12, headScaleY: 1.0, chestScaleX: 0.96, lowerScaleX: 0.94, overallScaleX: 0.98, overallScaleY: 1.05, bounceAmp: 1.3 };
    case 'marvel':
      return { headScaleX: 0.96, headScaleY: 0.98, chestScaleX: 1.2, lowerScaleX: 1.04, overallScaleX: 1.06, overallScaleY: 1.04, bounceAmp: 1.0 };
    case 'dc':
      return { headScaleX: 0.98, headScaleY: 1.0, chestScaleX: 1.16, lowerScaleX: 1.02, overallScaleX: 1.03, overallScaleY: 1.07, bounceAmp: 0.85 };
    case 'manga':
      return { headScaleX: 1.08, headScaleY: 1.02, chestScaleX: 1.02, lowerScaleX: 0.96, overallScaleX: 1.0, overallScaleY: 1.04, bounceAmp: 1.15 };
    case 'cuphead':
      return { headScaleX: 1.28, headScaleY: 1.0, chestScaleX: 0.9, lowerScaleX: 0.88, overallScaleX: 1.0, overallScaleY: 0.95, bounceAmp: 1.65 };
    case 'cyberpunk':
      return { headScaleX: 1.02, headScaleY: 1.0, chestScaleX: 1.1, lowerScaleX: 0.98, overallScaleX: 1.02, overallScaleY: 1.03, bounceAmp: 1.1 };
    default:
      return { headScaleX: 1.0, headScaleY: 1.0, chestScaleX: 1.0, lowerScaleX: 1.0, overallScaleX: 1.0, overallScaleY: 1.0, bounceAmp: 1.0 };
  }
}

const stylizedSpriteCache = new Map<string, HTMLCanvasElement>();

function quantizeChannel(val: number, steps: number): number {
  const s = Math.max(2, steps);
  return Math.round((val / 255) * (s - 1)) * (255 / (s - 1));
}

/**
 * Generates a genuinely restyled offscreen sprite canvas for a fighter
 * (cel quantization, comic/manga halftone dots, thick ink contour outlines,
 * LEGO beveled plastic bricks, noir shadows, neon rims, or vintage 1930s sepia).
 * Cached in memory per (sourceKey, styleId) for zero-cost 60fps rendering.
 */
export function getStylizedSpriteCanvas(
  source: HTMLCanvasElement,
  cacheKey: string,
  styleId: SfArtStyleId
): HTMLCanvasElement {
  if (styleId === 'street_fighter') return source;
  const fullKey = `${cacheKey}::${styleId}`;
  const cached = stylizedSpriteCache.get(fullKey);
  if (cached) return cached;

  const w = source.width;
  const h = source.height;
  if (w < 4 || h < 4) return source;

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return source;

  // For LEGO mode, draw crisp chunky brick mosaic first
  if (styleId === 'lego') {
    const block = Math.max(4, Math.round(Math.min(w, h) / 28));
    const sw = Math.max(8, Math.floor(w / block));
    const sh = Math.max(8, Math.floor(h / block));
    const tiny = document.createElement('canvas');
    tiny.width = sw;
    tiny.height = sh;
    const tctx = tiny.getContext('2d');
    if (tctx) {
      tctx.imageSmoothingEnabled = true;
      tctx.drawImage(source, 0, 0, sw, sh);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tiny, 0, 0, w, h);
    } else {
      ctx.drawImage(source, 0, 0);
    }
  } else {
    ctx.drawImage(source, 0, 0);
  }

  let imgData: ImageData;
  try {
    imgData = ctx.getImageData(0, 0, w, h);
  } catch {
    return source;
  }
  const d = imgData.data;
  const alphaCopy = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    alphaCopy[i] = d[i * 4 + 3];
  }

  // Pixel-level artistic shader transformation
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const a = d[idx + 3];
      if (a < 24) continue;

      let r = d[idx];
      let g = d[idx + 1];
      let b = d[idx + 2];
      const lum = r * 0.299 + g * 0.587 + b * 0.114;

      if (styleId === 'manga') {
        // Pure crisp Japanese B&W ink + screentone dots in midtones
        const dotPattern = (x % 4 === 0 && y % 4 === 0) || ((x + 2) % 4 === 0 && (y + 2) % 4 === 0);
        if (lum < 78) {
          r = g = b = 12;
        } else if (lum < 142) {
          const v = dotPattern ? 20 : 212;
          r = g = b = v;
        } else if (lum < 185) {
          const v = x % 4 === 0 && y % 4 === 0 ? 48 : 242;
          r = g = b = v;
        } else {
          r = g = b = 250;
        }
      } else if (styleId === 'cartoon_network') {
        // Flat bold Saturday-morning cel bands with vibrant pop saturation
        r = quantizeChannel(r, 4);
        g = quantizeChannel(g, 4);
        b = quantizeChannel(b, 4);
        const avg = (r + g + b) / 3;
        r = Math.min(255, Math.max(0, avg + (r - avg) * 1.48));
        g = Math.min(255, Math.max(0, avg + (g - avg) * 1.48));
        b = Math.min(255, Math.max(0, avg + (b - avg) * 1.48));
      } else if (styleId === 'naruto') {
        // Warm sunlit anime cel-shading (5 steps + golden highlights)
        r = quantizeChannel(r, 5);
        g = quantizeChannel(g, 5);
        b = quantizeChannel(b, 5);
        if (lum > 180) {
          r = Math.min(255, r + 24);
          g = Math.min(255, g + 14);
        } else if (lum < 85) {
          r = Math.max(0, r * 0.85);
          b = Math.min(255, b + 20);
        }
      } else if (styleId === 'pixar') {
        // Soft glossy 3D subsurface warm lift
        const softR = r * 0.88 + 28;
        const softG = g * 0.9 + 24;
        const softB = b * 0.92 + 26;
        r = Math.min(255, softR + (lum > 175 ? 18 : 0));
        g = Math.min(255, softG + (lum > 175 ? 16 : 0));
        b = Math.min(255, softB + (lum < 95 ? 18 : 0));
      } else if (styleId === 'disney') {
        // Storybook fairytale warm pastel gold glow
        r = Math.min(255, r * 0.95 + 26);
        g = Math.min(255, g * 0.92 + 20);
        b = Math.min(255, b * 0.96 + 24);
        if (lum > 190) {
          r = Math.min(255, r + 22);
          g = Math.min(255, g + 18);
        }
      } else if (styleId === 'lego') {
        // Glossy ABS plastic primary palette snap + subtle bevel grid
        r = quantizeChannel(r, 4);
        g = quantizeChannel(g, 4);
        b = quantizeChannel(b, 4);
        const avg = (r + g + b) / 3;
        r = Math.min(255, Math.max(0, avg + (r - avg) * 1.42));
        g = Math.min(255, Math.max(0, avg + (g - avg) * 1.42));
        b = Math.min(255, Math.max(0, avg + (b - avg) * 1.42));
        const block = Math.max(4, Math.round(Math.min(w, h) / 28));
        if (x % block === 0 || y % block === 0) {
          r = Math.max(0, r - 24);
          g = Math.max(0, g - 24);
          b = Math.max(0, b - 24);
        } else if (y % block === 1 || x % block === 1) {
          r = Math.min(255, r + 26);
          g = Math.min(255, g + 26);
          b = Math.min(255, b + 26);
        }
      } else if (styleId === 'marvel') {
        // Bold American comic book shading + Ben-Day halftone dots in shadow zones
        r = quantizeChannel(r, 4);
        g = quantizeChannel(g, 4);
        b = quantizeChannel(b, 4);
        const dot = x % 4 === 0 && y % 4 === 0;
        if (lum < 95 && dot) {
          r = Math.max(0, r - 65);
          g = Math.max(0, g - 65);
          b = Math.max(0, b - 55);
        }
        // Subtle red/blue heroic rim tint
        if (x < w * 0.25) r = Math.min(255, r + 35);
        if (x > w * 0.75) b = Math.min(255, b + 40);
      } else if (styleId === 'dc') {
        // High-contrast Gotham noir slate shadows + crisp bright highlights
        const sat = 0.42;
        r = lum + (r - lum) * sat;
        g = lum + (g - lum) * sat;
        b = lum + (b - lum) * sat + 10;
        if (lum < 96) {
          r *= 0.46;
          g *= 0.5;
          b *= 0.62;
        } else if (lum > 180) {
          r = Math.min(255, r * 1.15 + 16);
          g = Math.min(255, g * 1.12 + 12);
        }
      } else if (styleId === 'cuphead') {
        // 1930s rubber-hose warm ink sepia & cream highlights
        const sr = r * 0.393 + g * 0.769 + b * 0.189;
        const sg = r * 0.349 + g * 0.686 + b * 0.168;
        const sb = r * 0.272 + g * 0.534 + b * 0.131;
        r = quantizeChannel(Math.min(255, sr), 5);
        g = quantizeChannel(Math.min(255, sg), 5);
        b = quantizeChannel(Math.min(255, sb), 5);
        if (lum < 68) {
          r = 26;
          g = 18;
          b = 12;
        }
      } else if (styleId === 'cyberpunk') {
        // Synthwave magenta/cyan duotone shift
        if (lum > 130) {
          r = Math.min(255, r * 0.65 + 34);
          g = Math.min(255, g * 1.05 + 52);
          b = Math.min(255, b * 1.15 + 75);
        } else {
          r = Math.min(255, r * 1.15 + 48);
          g = Math.max(0, g * 0.42);
          b = Math.min(255, b * 1.2 + 54);
        }
      }

      d[idx] = Math.min(255, Math.max(0, r));
      d[idx + 1] = Math.min(255, Math.max(0, g));
      d[idx + 2] = Math.min(255, Math.max(0, b));
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Draw crisp contour ink / neon rim around actual character silhouette
  const outlineCfg: Partial<Record<SfArtStyleId, { color: string; radius: number }>> = {
    naruto: { color: '#0F172A', radius: 2 },
    cartoon_network: { color: '#09090B', radius: 3 },
    lego: { color: '#0F172A', radius: 2 },
    marvel: { color: '#09090B', radius: 3 },
    dc: { color: '#FACC15', radius: 2 },
    manga: { color: '#09090B', radius: 3 },
    cuphead: { color: '#1C1008', radius: 3 },
    cyberpunk: { color: '#22D3EE', radius: 2 },
    disney: { color: '#FDE68A', radius: 1.5 },
  };
  const oc = outlineCfg[styleId];
  if (oc) {
    const edgeData = ctx.getImageData(0, 0, w, h);
    const ed = edgeData.data;
    const rad = Math.max(1, Math.round(oc.radius));
    const rgb = oc.color;
    const cr = parseInt(rgb.slice(1, 3), 16);
    const cg = parseInt(rgb.slice(3, 5), 16);
    const cb = parseInt(rgb.slice(5, 7), 16);

    for (let y = rad; y < h - rad; y++) {
      for (let x = rad; x < w - rad; x++) {
        const idx = y * w + x;
        if (alphaCopy[idx] > 40) continue;
        // If any neighbor within radius is opaque, paint crisp contour
        let hit = false;
        for (let oy = -rad; oy <= rad && !hit; oy++) {
          for (let ox = -rad; ox <= rad; ox++) {
            if (alphaCopy[(y + oy) * w + (x + ox)] > 140) {
              hit = true;
              break;
            }
          }
        }
        if (hit) {
          const p = idx * 4;
          ed[p] = cr;
          ed[p + 1] = cg;
          ed[p + 2] = cb;
          ed[p + 3] = 255;
        }
      }
    }
    ctx.putImageData(edgeData, 0, 0);
  }

  // Prevent unbounded memory growth
  if (stylizedSpriteCache.size > 160) {
    const firstKey = stylizedSpriteCache.keys().next().value;
    if (firstKey) stylizedSpriteCache.delete(firstKey);
  }
  stylizedSpriteCache.set(fullKey, out);
  return out;
}

/**
 * Draws iconic style-specific character accessories & silhouette flourishes
 * right on top of each fighter (e.g. LEGO head stud, Naruto chakra flames &
 * headband tail, Disney crown/sparkles, DC dark cape shadow, Cuphead steam/ink halo).
 */
export function drawFighterStyleFX(
  ctx: CanvasRenderingContext2D,
  styleId: SfArtStyleId,
  fighterColor: string,
  skinColor: string,
  drawH: number,
  t: number
): void {
  if (styleId === 'street_fighter') return;
  ctx.save();

  if (styleId === 'lego') {
    // Iconic raised LEGO minifigure stud right on top of the fighter's head!
    ctx.fillStyle = skinColor || '#FACC15';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-13, -drawH - 11, 26, 13, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(-9, -drawH - 9, 8, 9);
  } else if (styleId === 'naruto') {
    // Swirling anime chakra aura flames + fluttering Konoha headband streamer
    for (let i = 0; i < 6; i++) {
      const ang = t * 5 + (i * Math.PI * 2) / 6;
      const fx = Math.cos(ang) * 34;
      const fy = -drawH * 0.52 + Math.sin(ang * 1.4) * 44;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(249,115,22,0.55)' : 'rgba(253,224,71,0.5)';
      ctx.beginPath();
      ctx.ellipse(fx, fy, 6, 12, Math.sin(t * 8 + i) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Flowing anime headband tail behind head
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -drawH + 22);
    ctx.quadraticCurveTo(
      -38,
      -drawH + 14 + Math.sin(t * 14) * 8,
      -62,
      -drawH + 28 + Math.cos(t * 12) * 10
    );
    ctx.stroke();
  } else if (styleId === 'disney') {
    // Enchanted floating golden tiara/halo sparkle & pixie trail around shoulders
    for (let i = 0; i < 5; i++) {
      const sx = Math.cos(t * 2.5 + i * 1.25) * 42;
      const sy = -drawH * 0.55 + Math.sin(t * 3 + i * 1.5) * 56;
      const s = 4 + Math.abs(Math.sin(t * 5 + i)) * 5;
      ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(sx, sy - s);
      ctx.lineTo(sx + s * 0.3, sy - s * 0.3);
      ctx.lineTo(sx + s, sy);
      ctx.lineTo(sx + s * 0.3, sy + s * 0.3);
      ctx.lineTo(sx, sy + s);
      ctx.lineTo(sx - s * 0.3, sy + s * 0.3);
      ctx.lineTo(sx - s, sy);
      ctx.lineTo(sx - s * 0.3, sy - s * 0.3);
      ctx.closePath();
      ctx.fill();
    }
  } else if (styleId === 'marvel') {
    // Heroic comic-book diagonal action burst ring behind shoulders
    ctx.strokeStyle = 'rgba(239,68,68,0.65)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -drawH * 0.55, 52 + Math.sin(t * 10) * 3, 0, Math.PI * 2);
    ctx.stroke();
  } else if (styleId === 'cartoon_network') {
    // Bouncy pop comic outline dots floating by shoulders
    const colors = ['#FACC15', '#38BDF8', '#F472B6'];
    for (let i = 0; i < 3; i++) {
      const px = (i === 1 ? -1 : 1) * (36 + i * 6);
      const py = -drawH * 0.78 + Math.sin(t * 7 + i * 2) * 8;
      ctx.fillStyle = colors[i];
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (styleId === 'cyberpunk') {
    // Glowing holographic neon wireframe ring orbiting torso
    ctx.strokeStyle = 'rgba(34,211,238,0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -drawH * 0.48 + Math.sin(t * 6) * 6, 44, 10, 0.14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232,121,249,0.65)';
    ctx.beginPath();
    ctx.ellipse(0, -drawH * 0.62 - Math.sin(t * 6) * 6, 38, 8, -0.14, 0, Math.PI * 2);
    ctx.stroke();
  } else if (styleId === 'cuphead') {
    // Classic 1930s rubber-hose cartoon halo & ink sparkle
    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -drawH - 6, 22, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = fighterColor || '#D97706';
    ctx.beginPath();
    ctx.arc(28, -drawH + 14 + Math.sin(t * 10) * 4, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws style-specific silhouette layers BEHIND the fighter body
 * (e.g. billowing DC Gotham cape, Naruto Nine-Tails chakra shroud, Marvel speed burst).
 */
export function drawFighterStyleBackFX(
  ctx: CanvasRenderingContext2D,
  styleId: SfArtStyleId,
  fighterColor: string,
  drawH: number,
  t: number
): void {
  if (styleId === 'dc') {
    ctx.save();
    ctx.fillStyle = 'rgba(15,23,42,0.88)';
    ctx.strokeStyle = 'rgba(250,204,21,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -drawH * 0.78);
    ctx.quadraticCurveTo(-54, -drawH * 0.42, -68 - Math.sin(t * 6) * 8, -4);
    ctx.lineTo(-42, -16);
    ctx.lineTo(-26, -6);
    ctx.lineTo(14, -10);
    ctx.lineTo(8, -drawH * 0.76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (styleId === 'naruto') {
    ctx.save();
    const grad = ctx.createRadialGradient(0, -drawH * 0.5, 10, 0, -drawH * 0.5, 74);
    grad.addColorStop(0, 'rgba(253,224,71,0.45)');
    grad.addColorStop(0.55, 'rgba(249,115,22,0.34)');
    grad.addColorStop(1, 'rgba(249,115,22,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, -drawH * 0.52, 56 + Math.sin(t * 14) * 6, drawH * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (styleId === 'marvel') {
    ctx.save();
    ctx.strokeStyle = fighterColor || '#EF4444';
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + t * 0.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 28, -drawH * 0.5 + Math.sin(a) * 28);
      ctx.lineTo(Math.cos(a) * 68, -drawH * 0.5 + Math.sin(a) * 68);
      ctx.stroke();
    }
    ctx.restore();
  }
}

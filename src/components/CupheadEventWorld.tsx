import { getHeroRivalryData, HeroRivalryPropKind } from '../data/cupheadCatalog';
import {
  CupheadBossMood,
  CupheadEventBossTheme,
  CupheadEventWorldTheme,
  CupheadHeroStyle,
  CupheadPalette,
} from '../types/cuphead';

export function getEventWorldPalette(theme: CupheadEventWorldTheme): CupheadPalette {
  switch (theme) {
    case 'usa_china_split':
      return {
        skyTop: '#0F172A',
        skyBottom: '#3B1D36',
        hillColor: '#1E293B',
        floorTop: '#1E3A5F',
        floorBottom: '#0F172A',
        bossPrimary: '#DC2626',
        bossSecondary: '#F59E0B',
        bossAccent: '#22D3EE',
        inkColor: '#0F172A',
      };
    case 'island_harbor_clash':
      return {
        skyTop: '#0C4A6E',
        skyBottom: '#EA580C',
        hillColor: '#134E4A',
        floorTop: '#334155',
        floorBottom: '#0F172A',
        bossPrimary: '#B91C1C',
        bossSecondary: '#F59E0B',
        bossAccent: '#38BDF8',
        inkColor: '#0F172A',
      };
    case 'stadium_arena':
      return {
        skyTop: '#0C4A6E',
        skyBottom: '#38BDF8',
        hillColor: '#14532D',
        floorTop: '#16A34A',
        floorBottom: '#14532D',
        bossPrimary: '#1E293B',
        bossSecondary: '#FACC15',
        bossAccent: '#22C55E',
        inkColor: '#0F172A',
      };
    case 'basketball_court':
      return {
        skyTop: '#1C1917',
        skyBottom: '#7C2D12',
        hillColor: '#431407',
        floorTop: '#D97706',
        floorBottom: '#78350F',
        bossPrimary: '#EA580C',
        bossSecondary: '#FEF08A',
        bossAccent: '#DC2626',
        inkColor: '#14110F',
      };
    case 'concert_stage':
      return {
        skyTop: '#1E1B4B',
        skyBottom: '#7E22CE',
        hillColor: '#312E81',
        floorTop: '#18181B',
        floorBottom: '#09090B',
        bossPrimary: '#9333EA',
        bossSecondary: '#FACC15',
        bossAccent: '#EC4899',
        inkColor: '#09090B',
      };
    case 'banana_boulevard':
      return {
        skyTop: '#0284C7',
        skyBottom: '#FEF08A',
        hillColor: '#A16207',
        floorTop: '#CA8A04',
        floorBottom: '#713F12',
        bossPrimary: '#FACC15',
        bossSecondary: '#7C3AED',
        bossAccent: '#DC2626',
        inkColor: '#14110F',
      };
    case 'science_lab':
      return {
        skyTop: '#064E3B',
        skyBottom: '#0F766E',
        hillColor: '#134E4A',
        floorTop: '#334155',
        floorBottom: '#0F172A',
        bossPrimary: '#10B981',
        bossSecondary: '#38BDF8',
        bossAccent: '#FDE047',
        inkColor: '#0F172A',
      };
    case 'space_cosmos':
      return {
        skyTop: '#020617',
        skyBottom: '#311B4F',
        hillColor: '#1E1B4B',
        floorTop: '#475569',
        floorBottom: '#1E293B',
        bossPrimary: '#7C2D12',
        bossSecondary: '#F97316',
        bossAccent: '#FEF08A',
        inkColor: '#020617',
      };
    case 'gotham_night':
      return {
        skyTop: '#020617',
        skyBottom: '#1E293B',
        hillColor: '#0F172A',
        floorTop: '#334155',
        floorBottom: '#0F172A',
        bossPrimary: '#334155',
        bossSecondary: '#FACC15',
        bossAccent: '#38BDF8',
        inkColor: '#020617',
      };
    case 'olympic_track':
      return {
        skyTop: '#0369A1',
        skyBottom: '#BAE6FD',
        hillColor: '#1D4ED8',
        floorTop: '#C2410C',
        floorBottom: '#7C2D12',
        bossPrimary: '#2563EB',
        bossSecondary: '#FACC15',
        bossAccent: '#EF4444',
        inkColor: '#0F172A',
      };
    default:
      // comedy_street
      return {
        skyTop: '#0EA5E9',
        skyBottom: '#FED7AA',
        hillColor: '#7C2D12',
        floorTop: '#475569',
        floorBottom: '#1E293B',
        bossPrimary: '#F97316',
        bossSecondary: '#FACC15',
        bossAccent: '#FFFFFF',
        inkColor: '#14110F',
      };
  }
}

export function drawEventWorldBackdrop(
  ctx: CanvasRenderingContext2D,
  theme: CupheadEventWorldTheme,
  camX: number,
  time: number,
  floorY: number
) {
  const W = 960;
  ctx.save();

  if (theme === 'usa_china_split') {
    // Split atmospheric glow: Left USA Blue, Right China Crimson-Gold
    const leftGlow = ctx.createLinearGradient(0, 0, W * 0.52, 0);
    leftGlow.addColorStop(0, 'rgba(37, 99, 235, 0.34)');
    leftGlow.addColorStop(1, 'rgba(37, 99, 235, 0)');
    ctx.fillStyle = leftGlow;
    ctx.fillRect(0, 0, W * 0.55, floorY);

    const rightGlow = ctx.createLinearGradient(W, 0, W * 0.48, 0);
    rightGlow.addColorStop(0, 'rgba(220, 38, 38, 0.38)');
    rightGlow.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = rightGlow;
    ctx.fillRect(W * 0.45, 0, W * 0.55, floorY);

    // Subtle floating glowing AI circuit lines across the sky
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.22)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const y = 70 + i * 52;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
      const px = ((i * 190 + time * 55) % (W + 40)) - 20;
      ctx.fillStyle = '#22D3EE';
      ctx.fillRect(px, y - 3, 14, 6);
    }

    // LEFT HALF: USA Manhattan + Capitol Dome silhouette
    ctx.fillStyle = '#1E3A8A';
    const usScroll = (camX * 0.14) % 240;
    // Capitol Dome
    ctx.beginPath();
    ctx.arc(170 - usScroll * 0.25, floorY - 95, 42, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(122 - usScroll * 0.25, floorY - 95, 96, 95);
    ctx.fillRect(166 - usScroll * 0.25, floorY - 155, 8, 22);
    // Manhattan towers
    const towers = [
      [30, 175, 42],
      [78, 130, 36],
      [235, 195, 44],
      [286, 145, 38],
      [332, 165, 48],
    ];
    for (const [tx, th, tw] of towers) {
      const x = tx - usScroll * 0.2;
      ctx.fillStyle = '#172554';
      ctx.fillRect(x, floorY - th, tw, th);
      ctx.fillStyle = '#93C5FD';
      for (let wy = floorY - th + 14; wy < floorY - 18; wy += 20) {
        ctx.fillRect(x + 6, wy, 7, 8);
        ctx.fillRect(x + tw - 14, wy, 7, 8);
      }
    }

    // RIGHT HALF: China Great Wall + Tiered Pagoda + Glowing Lanterns
    const cnScroll = (camX * 0.14) % 240;
    // Great Wall ridge
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.moveTo(W * 0.48, floorY);
    ctx.lineTo(W * 0.56, floorY - 58);
    ctx.lineTo(W * 0.72, floorY - 82);
    ctx.lineTo(W * 0.88, floorY - 62);
    ctx.lineTo(W, floorY - 92);
    ctx.lineTo(W, floorY);
    ctx.closePath();
    ctx.fill();
    // Watchtowers & Pagodas
    const pagodas = [W * 0.58 - cnScroll * 0.2, W * 0.76 - cnScroll * 0.15, W * 0.9 - cnScroll * 0.1];
    pagodas.forEach((px, idx) => {
      const tiers = idx === 1 ? 3 : 2;
      ctx.fillStyle = '#991B1B';
      for (let t = 0; t < tiers; t++) {
        const y = floorY - 72 - t * 38;
        const w = 68 - t * 14;
        ctx.fillRect(px - w * 0.35, y, w * 0.7, 36);
        // Swept roof
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.moveTo(px - w * 0.65, y + 4);
        ctx.quadraticCurveTo(px, y - 16, px + w * 0.65, y + 4);
        ctx.lineTo(px + w * 0.5, y + 12);
        ctx.lineTo(px - w * 0.5, y + 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#991B1B';
      }
      // Swaying red lanterns
      const sway = Math.sin(time * 2.5 + idx) * 4;
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.ellipse(px + sway, floorY - 122 - (tiers - 2) * 38, 8, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(px + sway - 3, floorY - 113 - (tiers - 2) * 38, 6, 3);
    });

    // Center dividing labels & drifting AI chips
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W * 0.5, 42);
    ctx.lineTo(W * 0.5, floorY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#93C5FD';
    ctx.textAlign = 'left';
    ctx.fillText('USA · CAPITOL', 24, 52);
    ctx.fillStyle = '#FCA5A5';
    ctx.textAlign = 'right';
    ctx.fillText('CHINA · AI TECH', W - 24, 52);

    // Floating holographic AI microchips
    for (let c = 0; c < 4; c++) {
      const cx = ((c * 240 - camX * 0.2 + time * 18) % (W + 80) + (W + 80)) % (W + 80) - 40;
      const cy = 96 + (c % 2) * 58 + Math.sin(time * 2 + c) * 10;
      ctx.fillStyle = 'rgba(6, 182, 212, 0.22)';
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 1.6;
      ctx.fillRect(cx - 14, cy - 14, 28, 28);
      ctx.strokeRect(cx - 14, cy - 14, 28, 28);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(cx - 6, cy - 6, 12, 12);
    }
  } else if (theme === 'island_harbor_clash') {
    // Sweeping coastal searchlight beams across sunset ocean sky
    for (let s = 0; s < 3; s++) {
      const baseX = 160 + s * 320;
      const sway = Math.sin(time * 1.4 + s * 1.7) * 140;
      ctx.fillStyle = s % 2 === 0 ? 'rgba(56, 189, 248, 0.16)' : 'rgba(253, 224, 71, 0.16)';
      ctx.beginPath();
      ctx.moveTo(baseX - 18, floorY);
      ctx.lineTo(baseX + 18, floorY);
      ctx.lineTo(baseX + sway + 85, 0);
      ctx.lineTo(baseX + sway - 85, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Ocean horizon shimmer band
    ctx.fillStyle = '#0369A1';
    ctx.fillRect(0, floorY - 46, W, 46);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
    ctx.lineWidth = 2;
    for (let w = 0; w < 10; w++) {
      const wx = ((w * 110 - camX * 0.18 + time * 24) % (W + 80) + (W + 80)) % (W + 80) - 40;
      ctx.beginPath();
      ctx.moveTo(wx, floorY - 26 + (w % 2) * 10);
      ctx.lineTo(wx + 42, floorY - 26 + (w % 2) * 10);
      ctx.stroke();
    }

    // LEFT: Coastal Command Tower / Carrier deck silhouette
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(30, floorY - 125, 48, 82);
    ctx.fillRect(92, floorY - 175, 22, 132);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(38, floorY - 110, 32, 14);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(103, floorY - 180, 7 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.fill();

    // RIGHT: Vintage Harbor Arches, Lighthouse & Swaying Palms
    const archStart = W * 0.56;
    ctx.fillStyle = '#9A3412';
    ctx.fillRect(archStart, floorY - 96, 360, 52);
    ctx.fillStyle = '#FDE68A';
    for (let a = 0; a < 5; a++) {
      ctx.beginPath();
      ctx.arc(archStart + 42 + a * 68, floorY - 44, 18, Math.PI, 0);
      ctx.fill();
    }
    // Classic lighthouse tower
    const lhX = W * 0.84;
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(lhX - 22, floorY - 44);
    ctx.lineTo(lhX - 13, floorY - 182);
    ctx.lineTo(lhX + 13, floorY - 182);
    ctx.lineTo(lhX + 22, floorY - 44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(lhX - 17, floorY - 138, 34, 24);
    ctx.fillRect(lhX - 20, floorY - 88, 40, 22);
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(lhX, floorY - 190, 12, 0, Math.PI * 2);
    ctx.fill();

    // Swaying coastal palm silhouettes
    [W * 0.48, W * 0.62, W * 0.74].forEach((px, i) => {
      const sway = Math.sin(time * 2.2 + i) * 6;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(px, floorY - 42);
      ctx.quadraticCurveTo(px + sway * 0.5, floorY - 88, px + sway, floorY - 122);
      ctx.stroke();
      ctx.fillStyle = '#14532D';
      for (let f = -2; f <= 2; f++) {
        ctx.beginPath();
        ctx.ellipse(px + sway + f * 12, floorY - 122 + Math.abs(f) * 5, 16, 5, f * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Subtle radar sweep circles in upper sky
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.lineWidth = 1.5;
    const pulseR = 24 + ((time * 42) % 58);
    ctx.beginPath();
    ctx.arc(W * 0.5, 96, pulseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W * 0.5, 96, 10, 0, Math.PI * 2);
    ctx.stroke();
  } else if (theme === 'stadium_arena' || theme === 'basketball_court') {
    // Floodlights & cheering stand rows
    for (let s = 0; s < 4; s++) {
      const sx = ((s * 260 - camX * 0.12) % (W + 260) + (W + 260)) % (W + 260) - 60;
      ctx.fillStyle = theme === 'stadium_arena' ? 'rgba(255,255,255,0.12)' : 'rgba(253,224,71,0.14)';
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + 60, 0);
      ctx.lineTo(sx + 180, floorY);
      ctx.lineTo(sx - 60, floorY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = theme === 'stadium_arena' ? '#1E293B' : '#292524';
    ctx.fillRect(0, floorY - 88, W, 88);
    // Crowd dots
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 42; i++) {
        const dx = ((i * 26 - camX * 0.22) % W + W) % W;
        const dy = floorY - 76 + r * 20 + Math.sin(time * 6 + i) * 2;
        ctx.fillStyle = (i + r) % 3 === 0 ? '#FACC15' : (i + r) % 2 === 0 ? '#EF4444' : '#38BDF8';
        ctx.beginPath();
        ctx.arc(dx, dy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (theme === 'concert_stage') {
    // Equalizer bars & sweeping neon beams
    for (let b = 0; b < 24; b++) {
      const bx = b * 40;
      const bh = 55 + Math.abs(Math.sin(time * 5 + b * 0.7)) * 135;
      ctx.fillStyle = b % 2 === 0 ? 'rgba(236, 72, 153, 0.28)' : 'rgba(250, 204, 21, 0.25)';
      ctx.fillRect(bx + 4, floorY - bh, 32, bh);
    }
    for (let l = 0; l < 3; l++) {
      const sx = 180 + l * 300;
      ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + Math.sin(time * 1.8 + l) * 180 - 70, floorY);
      ctx.lineTo(sx + Math.sin(time * 1.8 + l) * 180 + 70, floorY);
      ctx.closePath();
      ctx.fill();
    }
  } else if (theme === 'space_cosmos') {
    // Stars & ringed planet
    for (let i = 0; i < 45; i++) {
      const sx = ((i * 89 - camX * 0.08) % W + W) % W;
      const sy = (i * 53) % (floorY - 40);
      const a = 0.4 + 0.55 * Math.abs(Math.sin(time * 2.4 + i));
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3) * 0.8 + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(740, 118, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(740, 118, 86, 18, -0.22, 0, Math.PI * 2);
    ctx.stroke();
  } else if (theme === 'science_lab') {
    // Blueprint grid & glowing arcs
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.18)';
    ctx.lineWidth = 1;
    const off = (camX * 0.18) % 40;
    for (let gx = -off; gx < W; gx += 40) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, floorY);
      ctx.stroke();
    }
    for (let gy = 0; gy < floorY; gy += 40) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(253, 224, 71, 0.18)';
    ctx.font = 'bold 28px serif';
    ['E=mc²', 'π', '∑', 'Ω', 'λ'].forEach((sym, i) => {
      const sx = ((i * 195 - camX * 0.15 + time * 10) % W + W) % W;
      const sy = 100 + (i % 3) * 78 + Math.sin(time * 2 + i) * 12;
      ctx.fillText(sym, sx, sy);
    });
  } else {
    // City / boulevard / track silhouettes
    const scroll = (camX * 0.16) % 160;
    ctx.fillStyle =
      theme === 'banana_boulevard'
        ? '#B45309'
        : theme === 'gotham_night'
          ? '#0F172A'
          : theme === 'olympic_track'
            ? '#1E40AF'
            : '#9A3412';
    for (let i = -1; i < 8; i++) {
      const bx = i * 160 - scroll;
      const bh = 95 + ((i * 57 + 180) % 120);
      ctx.fillRect(bx, floorY - bh, 128, bh);
      if (theme === 'banana_boulevard') {
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(bx + 64, floorY - bh - 12, 22, 0.3, Math.PI * 1.6);
        ctx.fill();
        ctx.fillStyle = '#B45309';
      } else if (theme === 'gotham_night') {
        ctx.fillStyle = '#FDE047';
        for (let wy = floorY - bh + 18; wy < floorY - 22; wy += 24) {
          ctx.fillRect(bx + 18, wy, 10, 10);
          ctx.fillRect(bx + 54, wy, 10, 10);
        }
        ctx.fillStyle = '#0F172A';
      }
    }
    if (theme === 'gotham_night') {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.beginPath();
      ctx.arc(790, 92, 34, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawEventHeroRivalryBadge(
  ctx: CanvasRenderingContext2D,
  prop: HeroRivalryPropKind,
  accent: string,
  time: number,
  phase: 1 | 2 | 3
) {
  ctx.save();
  const orbitY = -18 + Math.sin(time * 4.5) * 9;
  const orbitX = -114 + Math.cos(time * 2.5) * 6;
  ctx.translate(orbitX, orbitY);
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 3;

  // Connecting dark energy tether
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineWidth = phase >= 2 ? 3.5 : 2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(54, -orbitY * 0.4);
  ctx.stroke();
  ctx.restore();

  if (prop === 'kryptonite_shard') {
    const g = ctx.createLinearGradient(-12, -26, 12, 26);
    g.addColorStop(0, '#A7F3D0');
    g.addColorStop(0.5, '#10B981');
    g.addColorStop(1, '#064E3B');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(15, -6);
    ctx.lineTo(10, 24);
    ctx.lineTo(-12, 20);
    ctx.lineTo(-15, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'soccer_trap') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.lineTo(14, 14);
    ctx.moveTo(14, -14);
    ctx.lineTo(-14, 14);
    ctx.stroke();
  } else if (prop === 'hoop_cage') {
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, -4, 22, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-18, -2);
    ctx.lineTo(-11, 22);
    ctx.moveTo(18, -2);
    ctx.lineTo(11, 22);
    ctx.moveTo(0, -2);
    ctx.lineTo(0, 22);
    ctx.stroke();
  } else if (prop === 'vinyl_shatter') {
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0.3, Math.PI * 2 - 0.35);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop === 'veto_stamp') {
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.roundRect(-22, -14, 44, 28, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VETO', 0, 4);
  } else if (prop === 'atom_breaker') {
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 9, Math.PI / 4, 0, Math.PI * 2);
    ctx.ellipse(0, 0, 22, 9, -Math.PI / 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-16, -16);
    ctx.lineTo(16, 16);
    ctx.stroke();
  } else if (prop === 'bat_jammer') {
    ctx.fillStyle = '#1E1B4B';
    ctx.beginPath();
    ctx.roundRect(-18, -14, 36, 28, 8);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -18, 9, Math.PI * 1.15, Math.PI * 1.85);
    ctx.arc(0, -18, 16, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (prop === 'teddy_snare') {
    ctx.fillStyle = '#92400E';
    ctx.beginPath();
    ctx.arc(-11, -12, 7, 0, Math.PI * 2);
    ctx.arc(11, -12, 7, 0, Math.PI * 2);
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 3;
    ctx.strokeRect(-18, -16, 36, 34);
  } else {
    // cup_crusher
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(-16, -14, 32, 24, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(-10, -8, 20, 8);
  }
  ctx.restore();
}

export function drawEventBossSprite(
  ctx: CanvasRenderingContext2D,
  theme: CupheadEventBossTheme,
  x: number,
  y: number,
  scale: number,
  phase: 1 | 2 | 3,
  time: number,
  hitFlash: number,
  mood: CupheadBossMood,
  language: 'en' | 'ar',
  heroStyle: CupheadHeroStyle = 'cup_red',
  topicTitle?: string
) {
  ctx.save();
  const s = scale * 0.72;
  const bob = Math.sin(time * (mood === 'rage' ? 7.5 : 4.2)) * (mood === 'laugh' ? 12 : 6);
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  const flash = hitFlash > 0;
  const rivalry = getHeroRivalryData(heroStyle, topicTitle);

  // Overdrive backdrop corona & articulated armor pylons on every final boss
  ctx.save();
  const auraR = phase === 3 ? 148 : phase === 2 ? 132 : 114;
  const auraG = ctx.createRadialGradient(0, -34, 18, 0, -34, auraR);
  auraG.addColorStop(0, phase >= 2 ? 'rgba(239, 68, 68, 0.42)' : 'rgba(250, 204, 21, 0.24)');
  auraG.addColorStop(0.6, `${rivalry.accentColor}38`);
  auraG.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = auraG;
  ctx.beginPath();
  ctx.arc(0, -34, auraR, 0, Math.PI * 2);
  ctx.fill();

  if (phase >= 2) {
    // Rotating armor spikes / turbines behind the boss in Phase 2 & 3
    ctx.rotate(time * (phase === 3 ? 1.8 : 0.95));
    const spokes = phase === 3 ? 8 : 6;
    for (let i = 0; i < spokes; i++) {
      const a = (i * Math.PI * 2) / spokes;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#EF4444' : rivalry.accentColor;
      ctx.beginPath();
      ctx.moveTo(92, -8);
      ctx.lineTo(126, 0);
      ctx.lineTo(92, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();

  if (theme === 'china_chip_titan') {
    ctx.save();
    ctx.rotate(time * 0.9);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const hx = Math.cos(a) * 116;
      const hy = Math.sin(a) * 116 - 30;
      ctx.fillStyle = i % 2 === 0 ? '#06B6D4' : '#F59E0B';
      ctx.fillRect(hx - 14, hy - 14, 28, 28);
      ctx.strokeRect(hx - 14, hy - 14, 28, 28);
    }
    ctx.restore();

    const robeGrad = ctx.createLinearGradient(0, -45, 0, 75);
    robeGrad.addColorStop(0, '#EF4444');
    robeGrad.addColorStop(0.55, '#B91C1C');
    robeGrad.addColorStop(1, '#450A0A');
    ctx.fillStyle = flash ? '#FFFFFF' : robeGrad;
    ctx.beginPath();
    ctx.roundRect(-72, -45, 144, 118, 26);
    ctx.fill();
    ctx.stroke();

    // Specular gold pauldrons
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.ellipse(-66, -32, 24, 14, -0.3, 0, Math.PI * 2);
    ctx.ellipse(66, -32, 24, 14, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Central glowing AI Chip chest core
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-34, -14, 68, 56);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.strokeRect(-34, -14, 68, 56);
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(-20, 0, 40, 28);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('AI', 0, 19);

    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4;
    const headGrad = ctx.createRadialGradient(-14, -104, 8, 0, -88, 54);
    headGrad.addColorStop(0, '#F87171');
    headGrad.addColorStop(1, '#991B1B');
    ctx.fillStyle = flash ? '#FFFFFF' : headGrad;
    ctx.beginPath();
    ctx.arc(0, -88, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Golden dragon horns & microchip crown
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(-40, -118);
    ctx.lineTo(-68, -162);
    ctx.lineTo(-18, -132);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(40, -118);
    ctx.lineTo(68, -162);
    ctx.lineTo(18, -132);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#06B6D4';
    ctx.fillRect(-16, -152, 32, 24);
    ctx.strokeRect(-16, -152, 32, 24);

    // Animated Left Shield & Right Decree Scroll
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(-96, -4 + Math.sin(time * 5) * 8, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.arc(-96, -4 + Math.sin(time * 5) * 8, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(74, -30 - Math.sin(time * 5) * 8, 34, 58);
    ctx.strokeRect(74, -30 - Math.sin(time * 5) * 8, 34, 58);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(80, -18 - Math.sin(time * 5) * 8, 22, 12);
  } else if (theme === 'banana_king_boss') {
    const capeG = ctx.createLinearGradient(0, -45, 0, 75);
    capeG.addColorStop(0, '#8B5CF6');
    capeG.addColorStop(1, '#4C1D95');
    ctx.fillStyle = flash ? '#FFFFFF' : capeG;
    ctx.beginPath();
    ctx.moveTo(-82, -45);
    ctx.lineTo(82, -45);
    ctx.lineTo(104, 78);
    ctx.lineTo(-104, 78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const bodyG = ctx.createRadialGradient(-18, -56, 12, 0, -32, 102);
    bodyG.addColorStop(0, '#FEF08A');
    bodyG.addColorStop(0.55, '#FACC15');
    bodyG.addColorStop(1, '#CA8A04');
    ctx.fillStyle = flash ? '#FFFFFF' : bodyG;
    ctx.beginPath();
    ctx.ellipse(0, -32, 64, 104, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Jeweled Golden Crown
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(-42, -120);
    ctx.lineTo(-42, -162);
    ctx.lineTo(-14, -140);
    ctx.lineTo(0, -174);
    ctx.lineTo(14, -140);
    ctx.lineTo(42, -162);
    ctx.lineTo(42, -120);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(0, -144, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === 'goalkeeper_titan') {
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillRect(-90, -64, 180, 134);
    ctx.strokeRect(-90, -64, 180, 134);
    // Net diamond mesh
    ctx.save();
    ctx.strokeStyle = 'rgba(15,23,42,0.28)';
    ctx.lineWidth = 2;
    for (let gx = -76; gx <= 76; gx += 22) {
      ctx.beginPath();
      ctx.moveTo(gx, -64);
      ctx.lineTo(gx, 70);
      ctx.stroke();
    }
    ctx.restore();

    const jerseyG = ctx.createLinearGradient(0, -52, 0, 66);
    jerseyG.addColorStop(0, '#334155');
    jerseyG.addColorStop(1, '#0F172A');
    ctx.fillStyle = flash ? '#FFFFFF' : jerseyG;
    ctx.beginPath();
    ctx.roundRect(-62, -52, 124, 118, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(-38, -24, 76, 42);
    ctx.strokeRect(-38, -24, 76, 42);
    ctx.fillStyle = flash ? '#FFFFFF' : '#FACC15';
    ctx.beginPath();
    ctx.arc(0, -96, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(-96, Math.sin(time * 5) * 9, 30, 0, Math.PI * 2);
    ctx.arc(96, -Math.sin(time * 5) * 9, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (theme === 'hoop_titan_boss') {
    const boardG = ctx.createLinearGradient(0, -110, 0, -24);
    boardG.addColorStop(0, '#FFFFFF');
    boardG.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = flash ? '#FFFFFF' : boardG;
    ctx.fillRect(-74, -110, 148, 86);
    ctx.strokeRect(-74, -110, 148, 86);
    ctx.strokeStyle = '#DC2626';
    ctx.strokeRect(-34, -82, 68, 42);
    ctx.strokeStyle = '#0F172A';
    const ballG = ctx.createRadialGradient(-18, -14, 10, 0, 6, 66);
    ballG.addColorStop(0, '#FB923C');
    ballG.addColorStop(0.65, '#EA580C');
    ballG.addColorStop(1, '#7C2D12');
    ctx.fillStyle = flash ? '#FFFFFF' : ballG;
    ctx.beginPath();
    ctx.arc(0, 6, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Basketball seam arcs
    ctx.beginPath();
    ctx.arc(0, 6, 46, -0.7, 0.7);
    ctx.stroke();
  } else if (theme === 'concert_amp_boss') {
    const cabG = ctx.createLinearGradient(-72, -108, 72, 70);
    cabG.addColorStop(0, '#27272A');
    cabG.addColorStop(1, '#09090B');
    ctx.fillStyle = flash ? '#FFFFFF' : cabG;
    ctx.beginPath();
    ctx.roundRect(-74, -112, 148, 182, 16);
    ctx.fill();
    ctx.stroke();
    const beatR = 48 + Math.abs(Math.sin(time * 9)) * 7;
    const coneG = ctx.createRadialGradient(0, -18, 6, 0, -18, beatR);
    coneG.addColorStop(0, '#FEF08A');
    coneG.addColorStop(0.65, '#F59E0B');
    coneG.addColorStop(1, '#B45309');
    ctx.fillStyle = coneG;
    ctx.beginPath();
    ctx.arc(0, -18, beatR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.arc(0, -18, 18, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === 'asteroid_overlord') {
    const magmaG = ctx.createRadialGradient(0, -32, 30, 0, -32, 114);
    magmaG.addColorStop(0, 'rgba(249, 115, 22, 0.85)');
    magmaG.addColorStop(0.7, 'rgba(220, 38, 38, 0.45)');
    magmaG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = magmaG;
    ctx.beginPath();
    ctx.arc(0, -32, 114 + Math.sin(time * 10) * 6, 0, Math.PI * 2);
    ctx.fill();

    const rockG = ctx.createLinearGradient(-70, -120, 70, 68);
    rockG.addColorStop(0, '#78716C');
    rockG.addColorStop(1, '#292524');
    ctx.fillStyle = flash ? '#FFFFFF' : rockG;
    ctx.beginPath();
    ctx.moveTo(-80, -70);
    ctx.lineTo(-10, -135);
    ctx.lineTo(75, -90);
    ctx.lineTo(88, 18);
    ctx.lineTo(25, 72);
    ctx.lineTo(-76, 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (theme === 'quantum_sphinx_boss') {
    const sphinxG = ctx.createLinearGradient(0, -96, 0, 64);
    sphinxG.addColorStop(0, '#22C55E');
    sphinxG.addColorStop(1, '#14532D');
    ctx.fillStyle = flash ? '#FFFFFF' : sphinxG;
    ctx.beginPath();
    ctx.roundRect(-72, -96, 144, 160, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, -124, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 28px serif';
    ctx.textAlign = 'center';
    ctx.fillText('E=mc²', 0, -12);
  } else if (theme === 'iron_fortress_boss') {
    ctx.save();
    ctx.translate(0, -142);
    ctx.rotate(Math.sin(time * 3.5) * 0.45);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, 0, 42, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, -28, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const hullG = ctx.createLinearGradient(-84, -118, 84, 72);
    hullG.addColorStop(0, '#DC2626');
    hullG.addColorStop(0.6, '#991B1B');
    hullG.addColorStop(1, '#450A0A');
    ctx.fillStyle = flash ? '#FFFFFF' : hullG;
    ctx.beginPath();
    ctx.moveTo(-88, 72);
    ctx.lineTo(-68, -118);
    ctx.lineTo(68, -118);
    ctx.lineTo(88, 72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-76, -18, 152, 26);
    ctx.strokeRect(-76, -18, 152, 26);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-82, 28, 164, 18);
    ctx.strokeRect(-82, 28, 164, 18);

    const podBob = Math.sin(time * 5) * 10;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(-124, -42 + podBob, 42, 56, 12);
    ctx.roundRect(82, -42 - podBob, 42, 56, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(-103, -14 + podBob, 11, 0, Math.PI * 2);
    ctx.arc(103, -14 - podBob, 11, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const coneG = ctx.createLinearGradient(0, -132, 0, 66);
    if (theme === 'gotham_drone_boss') {
      coneG.addColorStop(0, '#475569');
      coneG.addColorStop(1, '#0F172A');
    } else {
      coneG.addColorStop(0, '#FB923C');
      coneG.addColorStop(1, '#C2410C');
    }
    ctx.fillStyle = flash ? '#FFFFFF' : coneG;
    ctx.beginPath();
    ctx.moveTo(-78, 66);
    ctx.lineTo(-32, -132);
    ctx.lineTo(32, -132);
    ctx.lineTo(78, 66);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-52, -18, 104, 24);
    ctx.strokeRect(-52, -18, 104, 24);
  }

  // Hero-rivalry counter-weapon prop hovering beside boss chassis
  drawEventHeroRivalryBadge(ctx, rivalry.rivalryProp, rivalry.accentColor, time, phase);

  // Subtle topic crest emblem near base if topicTitle is supplied
  if (topicTitle) {
    const shortTopic = topicTitle.trim().slice(0, 16);
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = rivalry.accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-64, 48, 128, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(shortTopic, 0, 63);
    ctx.restore();
  }

  // Expressive Giant Boss Eyes & Mouth driven by mood
  const eyeY =
    theme === 'china_chip_titan'
      ? -92
      : theme === 'iron_fortress_boss'
        ? -78
        : theme === 'banana_king_boss'
          ? -66
          : theme === 'goalkeeper_titan'
            ? -98
            : -64;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-20, eyeY, 13, 0, Math.PI * 2);
  ctx.arc(20, eyeY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = mood === 'rage' || phase >= 3 ? '#EF4444' : '#0F172A';
  ctx.beginPath();
  ctx.arc(-20, eyeY + 1, 6, 0, Math.PI * 2);
  ctx.arc(20, eyeY + 1, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-36, eyeY - 14);
  ctx.lineTo(-6, eyeY - 6);
  ctx.moveTo(36, eyeY - 14);
  ctx.lineTo(6, eyeY - 6);
  ctx.stroke();

  const mouthY = eyeY + 26;
  ctx.fillStyle = '#0F172A';
  if (mood === 'laugh' || mood === 'scream') {
    ctx.beginPath();
    ctx.ellipse(0, mouthY, 22, mood === 'scream' ? 18 : 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.ellipse(0, mouthY + 6, 12, 6, 0, 0, Math.PI);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, mouthY - 4, 20, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Personalized Hero-Rivalry Mood Bubble (Arabic/English)
  if (mood === 'laugh' || mood === 'scream' || mood === 'rage') {
    const idx = mood === 'laugh' ? 0 : mood === 'scream' ? 1 : 2;
    const bubbleText =
      language === 'ar'
        ? rivalry.tauntsAr[idx % rivalry.tauntsAr.length]
        : rivalry.tauntsEn[idx % rivalry.tauntsEn.length];
    const bw = Math.min(270, Math.max(150, bubbleText.length * 8 + 26));
    ctx.fillStyle = '#FEFCE8';
    ctx.strokeStyle = rivalry.accentColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -206, bw, 34, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#991B1B';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(bubbleText, 0, -184);
  }

  ctx.restore();
}


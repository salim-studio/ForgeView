import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Download,
  Film,
  Gamepad2,
  Pause,
  Play,
  RotateCcw,
  Video,
  X,
} from 'lucide-react';
import { Language } from '../types/forge';
import {
  BackdropTheme2D,
  EnemyStyle2D,
  GameMode2D,
  HeroStyle2D,
  Platformer2DState,
  Scene2DNode,
  WorldStyle2D,
} from '../types/platformer2d';

const CLIP_DURATION = 6.0;

type Camera2DMode = 'follow' | 'wide';

interface Workflow2DPreviewPlayerProps {
  state2D: Platformer2DState;
  language: Language;
  title: string;
  titleAr: string;
  summary: string;
  onClose: () => void;
  onOpen2DStudio: (autoPlay?: boolean) => void;
}

function resolveWorldStyle(st: Platformer2DState): WorldStyle2D {
  if (st.worldStyle) return st.worldStyle;
  if (st.backdropTheme === 'neon_night') return 'cyber_metropolis';
  if (st.backdropTheme === 'sunset_rooftop') return 'ancient_dungeon';
  if (st.backdropTheme === 'sky_fortress') return 'sky_citadel';
  return 'london_city';
}

function drawWorldBackdrop(
  ctx: CanvasRenderingContext2D,
  world: WorldStyle2D,
  theme: BackdropTheme2D,
  W: number,
  H: number,
  camX: number,
  camY: number,
  zoom: number,
  loopT: number
) {
  const norm = loopT / CLIP_DURATION;

  // 1. Full-screen sky background
  const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
  if (world === 'space_nebula') {
    skyGrad.addColorStop(0, '#030712');
    skyGrad.addColorStop(0.52, '#0F172A');
    skyGrad.addColorStop(1, '#1E1B4B');
  } else if (world === 'cyber_metropolis') {
    skyGrad.addColorStop(0, '#050814');
    skyGrad.addColorStop(0.55, '#121833');
    skyGrad.addColorStop(1, '#2A124C');
  } else if (world === 'ancient_dungeon') {
    skyGrad.addColorStop(0, '#1C0F13');
    skyGrad.addColorStop(0.55, '#3B1518');
    skyGrad.addColorStop(1, '#7C2D12');
  } else if (world === 'sky_citadel') {
    skyGrad.addColorStop(0, '#1E40AF');
    skyGrad.addColorStop(0.5, '#60A5FA');
    skyGrad.addColorStop(1, '#F0F9FF');
  } else if (world === 'ocean_abyss') {
    skyGrad.addColorStop(0, '#0E7490');
    skyGrad.addColorStop(0.5, '#0F4C75');
    skyGrad.addColorStop(1, '#082F49');
  } else if (world === 'desert_pyramid') {
    skyGrad.addColorStop(0, '#9A3412');
    skyGrad.addColorStop(0.5, '#EA580C');
    skyGrad.addColorStop(1, '#FDE68A');
  } else if (world === 'volcano_mech') {
    skyGrad.addColorStop(0, '#18181B');
    skyGrad.addColorStop(0.58, '#27272A');
    skyGrad.addColorStop(1, '#7F1D1D');
  } else if (theme === 'neon_night') {
    skyGrad.addColorStop(0, '#090D1A');
    skyGrad.addColorStop(0.55, '#161F3B');
    skyGrad.addColorStop(1, '#241B4B');
  } else if (theme === 'sunset_rooftop') {
    skyGrad.addColorStop(0, '#4C1D42');
    skyGrad.addColorStop(0.55, '#C2410C');
    skyGrad.addColorStop(1, '#FDBA74');
  } else {
    skyGrad.addColorStop(0, '#93BDD0');
    skyGrad.addColorStop(0.55, '#C9DFE6');
    skyGrad.addColorStop(1, '#EDF3F0');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, H);

  // World-space parallax scenery
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale((W / 720) * zoom, (H / 400) * zoom);
  ctx.translate(-camX, -camY);

  if (world === 'space_nebula') {
    const neb = ctx.createRadialGradient(110, -45, 10, 110, -45, 250);
    neb.addColorStop(0, 'rgba(168,85,247,0.42)');
    neb.addColorStop(0.55, 'rgba(2,132,199,0.2)');
    neb.addColorStop(1, 'rgba(3,7,18,0)');
    ctx.fillStyle = neb;
    ctx.fillRect(-450, -250, 900, 500);

    // Twinkling starfield
    const stars = [
      [-330, -170, 1.8], [-275, -90, 1.3], [-210, -155, 2.2], [-150, -40, 1.5],
      [-95, -175, 1.9], [-35, -110, 1.3], [28, -162, 2.4], [90, -72, 1.4],
      [148, -178, 1.9], [230, -125, 2.1], [295, -168, 1.5], [340, -60, 1.8],
      [-310, 60, 1.5], [-190, 110, 1.9], [-70, 130, 1.4], [85, 115, 2.0], [240, 88, 1.7],
    ];
    stars.forEach(([sx, sy, r], idx) => {
      const twinkle = 0.5 + 0.5 * Math.sin(loopT * 3 + idx * 1.3);
      ctx.fillStyle = `rgba(248,250,252,${0.4 + twinkle * 0.55})`;
      ctx.beginPath();
      ctx.arc(sx - camX * 0.12, sy, r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Ringed planet
    ctx.save();
    ctx.translate(175 - camX * 0.18, -72);
    ctx.fillStyle = '#312E81';
    ctx.strokeStyle = '#6366F1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.rotate(-0.24);
    ctx.strokeStyle = 'rgba(56,189,248,0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 4, 78, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Orbital space station dock floor & asteroids
    ctx.fillStyle = 'rgba(30,41,59,0.78)';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-220 - camX * 0.15, -70, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-270 - camX * 0.12, 115, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.roundRect(-125, 138, 250, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(56,189,248,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-420, 158);
    ctx.lineTo(420, 158);
    ctx.stroke();
  } else if (world === 'cyber_metropolis') {
    // Synthwave retro sun
    ctx.fillStyle = 'rgba(236,72,153,0.36)';
    ctx.beginPath();
    ctx.arc(-camX * 0.1, -68, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#121833';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-64 - camX * 0.1, -50);
    ctx.lineTo(64 - camX * 0.1, -50);
    ctx.moveTo(-58 - camX * 0.1, -34);
    ctx.lineTo(58 - camX * 0.1, -34);
    ctx.stroke();

    // Neon Skyscrapers
    const buildings = [
      { x: -345, y: -62, w: 62, h: 220, glow: '#22D3EE' },
      { x: -272, y: -98, w: 74, h: 256, glow: '#F472B6' },
      { x: -188, y: -38, w: 58, h: 196, glow: '#38BDF8' },
      { x: -116, y: -118, w: 66, h: 276, glow: '#A855F7' },
      { x: 64, y: -102, w: 72, h: 260, glow: '#22D3EE' },
      { x: 146, y: -44, w: 60, h: 202, glow: '#F472B6' },
      { x: 218, y: -114, w: 76, h: 272, glow: '#38BDF8' },
      { x: 304, y: -68, w: 58, h: 226, glow: '#A855F7' },
    ];
    buildings.forEach((b) => {
      const bx = b.x - camX * 0.18;
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.5;
      ctx.fillRect(bx, b.y, b.w, b.h);
      ctx.strokeRect(bx, b.y, b.w, b.h);
      ctx.fillStyle = b.glow;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(bx + 4, b.y + 4, b.w - 8, 3);
      ctx.globalAlpha = 0.6;
      ctx.fillRect(bx + 10, b.y + 18, 10, 6);
      ctx.fillRect(bx + 28, b.y + 18, 10, 6);
      ctx.fillRect(bx + 10, b.y + 38, 10, 6);
      ctx.fillRect(bx + 28, b.y + 56, 10, 6);
      ctx.globalAlpha = 1;
    });

    // Cyber grid floor
    ctx.fillStyle = 'rgba(9,13,26,0.92)';
    ctx.fillRect(-450, 110, 900, 140);
    ctx.strokeStyle = 'rgba(34,211,238,0.8)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-450, 110);
    ctx.lineTo(450, 110);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(168,85,247,0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-450, 138);
    ctx.lineTo(450, 138);
    ctx.moveTo(-450, 168);
    ctx.lineTo(450, 168);
    ctx.stroke();
  } else if (world === 'ancient_dungeon') {
    // Stone pillars + flickering torches
    [-290, -145, 0, 145, 290].forEach((px, i) => {
      const rx = px - camX * 0.16;
      ctx.fillStyle = 'rgba(41,30,36,0.85)';
      ctx.strokeStyle = '#45323B';
      ctx.lineWidth = 2;
      ctx.fillRect(rx - 22, -220, 44, 360);
      ctx.strokeRect(rx - 22, -220, 44, 360);
      const flicker = 0.8 + 0.25 * Math.sin(loopT * 11 + i);
      ctx.fillStyle = 'rgba(249,115,22,0.38)';
      ctx.beginPath();
      ctx.arc(rx, -64, 15 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(rx, -64, 6 * flicker, 0, Math.PI * 2);
      ctx.fill();
    });
    // Molten lava surface
    ctx.fillStyle = 'rgba(220,38,38,0.88)';
    ctx.fillRect(-450, 132, 900, 110);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-450, 132, 900, 9);
  } else if (world === 'sky_citadel') {
    ctx.fillStyle = 'rgba(254,240,138,0.88)';
    ctx.beginPath();
    ctx.arc(220 - camX * 0.1, -118, 48, 0, Math.PI * 2);
    ctx.fill();
    // Floating background islands & waterfalls
    [
      { x: -210, y: 12, w: 92 },
      { x: 180, y: -22, w: 108 },
      { x: -35, y: -90, w: 72 },
    ].forEach((isl) => {
      const ix = isl.x - camX * 0.18;
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.moveTo(ix - isl.w / 2, isl.y);
      ctx.lineTo(ix + isl.w / 2, isl.y);
      ctx.lineTo(ix, isl.y + 68);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.roundRect(ix - isl.w / 2 - 4, isl.y - 10, isl.w + 8, 14, 5);
      ctx.fill();
      ctx.fillStyle = 'rgba(125,211,252,0.58)';
      ctx.fillRect(ix - 8, isl.y + 2, 16, 96);
    });
    // Cloud sea bottom
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    [
      [-240, 158, 140, 42],
      [-40, 164, 165, 46],
      [180, 156, 150, 44],
    ].forEach(([cx, cy, rx, ry]) => {
      ctx.beginPath();
      ctx.ellipse(cx - camX * 0.12, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (world === 'ocean_abyss') {
    // Sunbeams & rising bubbles
    ctx.fillStyle = 'rgba(34,211,238,0.1)';
    ctx.beginPath();
    ctx.moveTo(-240, -240); ctx.lineTo(-140, -240); ctx.lineTo(-60, 200); ctx.lineTo(-210, 200);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(30, -240); ctx.lineTo(130, -240); ctx.lineTo(210, 200); ctx.lineTo(60, 200);
    ctx.fill();

    ctx.strokeStyle = 'rgba(165,243,252,0.6)';
    ctx.lineWidth = 1.6;
    [[-260, -80, 6], [-185, 20, 4], [-90, -120, 7], [40, -50, 5], [140, 10, 8], [260, -90, 5]].forEach(([bx, by, r], i) => {
      const floatY = ((by - loopT * 26 - i * 14 + 220) % 320) - 180;
      ctx.beginPath();
      ctx.arc(bx - camX * 0.15, floatY, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.fillStyle = '#0C4A6E';
    ctx.fillRect(-450, 138, 900, 100);
    ctx.fillStyle = 'rgba(236,72,153,0.48)';
    [[-290, 140], [-195, 140], [175, 140], [290, 140]].forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx - camX * 0.12, cy, 34, Math.PI, 0);
      ctx.fill();
    });
  } else if (world === 'desert_pyramid') {
    ctx.fillStyle = 'rgba(254,240,138,0.9)';
    ctx.beginPath();
    ctx.arc(-180 - camX * 0.1, -102, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(180,83,9,0.75)';
    ctx.beginPath();
    ctx.moveTo(-320 - camX * 0.16, 130); ctx.lineTo(-160 - camX * 0.16, -52); ctx.lineTo(-camX * 0.16, 130);
    ctx.fill();
    ctx.fillStyle = 'rgba(217,119,6,0.82)';
    ctx.beginPath();
    ctx.moveTo(40 - camX * 0.16, 130); ctx.lineTo(190 - camX * 0.16, -76); ctx.lineTo(340 - camX * 0.16, 130);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-450, 126, 900, 110);
  } else if (world === 'volcano_mech') {
    [-280, -100, 100, 280].forEach((gx, idx) => {
      const rx = gx - camX * 0.16;
      ctx.fillStyle = '#3F3F46';
      ctx.strokeStyle = '#52525B';
      ctx.lineWidth = 2;
      ctx.fillRect(rx - 18, -220, 36, 360);
      ctx.strokeRect(rx - 18, -220, 36, 360);
      ctx.fillStyle = `rgba(239,68,68,${0.55 + 0.35 * Math.sin(loopT * 7 + idx)})`;
      ctx.beginPath();
      ctx.arc(rx, -40, 10, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#18181B';
    ctx.fillRect(-450, 128, 900, 110);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-450, 128, 900, 9);
  } else {
    // Classic London skyline
    const cloudShift = Math.sin(norm * Math.PI * 2) * 16;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    [
      [-220 + cloudShift, -120, 105, 32],
      [45 + cloudShift * 0.7, -116, 120, 36],
      [235 + cloudShift * 0.9, -128, 100, 30],
    ].forEach(([cx, cy, rx, ry]) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(155,181,194,0.62)';
    [
      [-340, -12, 44, 170],
      [-288, 18, 52, 140],
      [-215, -32, 38, 190],
      [65, -18, 55, 176],
      [135, 12, 66, 146],
      [260, -26, 58, 184],
    ].forEach(([bx, by, bw, bh]) => {
      ctx.fillRect(bx - camX * 0.15, by, bw, bh);
    });
    // London Eye
    ctx.save();
    ctx.translate(145 - camX * 0.15, 14);
    ctx.strokeStyle = 'rgba(167,184,192,0.78)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // Thames Mist
    ctx.fillStyle = 'rgba(220,230,228,0.62)';
    ctx.fillRect(-450, 102, 900, 110);
  }

  ctx.restore();
}

function drawTower(ctx: CanvasRenderingContext2D, n: Scene2DNode) {
  ctx.save();
  ctx.translate(n.position.x, n.position.y);
  ctx.scale(n.scale.x, n.scale.y);
  const col = n.color || '#C7B89A';
  ctx.fillStyle = '#6F7D85';
  ctx.beginPath();
  ctx.moveTo(-46, -132);
  ctx.lineTo(-32, -176);
  ctx.lineTo(-18, -132);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(18, -132);
  ctx.lineTo(32, -176);
  ctx.lineTo(46, -132);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-28, -128);
  ctx.lineTo(0, -188);
  ctx.lineTo(28, -128);
  ctx.fill();

  ctx.fillStyle = col;
  ctx.strokeStyle = '#6E634F';
  ctx.lineWidth = 2;
  ctx.fillRect(-48, -128, 96, 260);
  ctx.strokeRect(-48, -128, 96, 260);
  ctx.fillRect(-56, -134, 22, 266);
  ctx.fillRect(34, -134, 22, 266);
  ctx.fillStyle = '#4E483E';
  ctx.fillRect(-24, 72, 48, 60);
  ctx.restore();
}

function drawBridge(ctx: CanvasRenderingContext2D, n: Scene2DNode) {
  const width = n.kind === 'bridge' ? 210 : 185;
  const hw = width / 2;
  const col = n.color || '#19D3E6';
  ctx.save();
  ctx.translate(n.position.x, n.position.y);
  ctx.scale(n.scale.x, n.scale.y);

  ctx.fillStyle = 'rgba(15,23,42,0.55)';
  ctx.beginPath();
  ctx.moveTo(-hw + 12, 10);
  ctx.quadraticCurveTo(0, 34, hw - 12, 10);
  ctx.closePath();
  ctx.fill();

  if (n.kind === 'bridge') {
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-hw + 16, -24);
    ctx.lineTo(hw - 16, -24);
    ctx.moveTo(-hw + 16, -24);
    ctx.lineTo(-hw + 16, 0);
    ctx.moveTo(hw - 16, -24);
    ctx.lineTo(hw - 16, 0);
    ctx.stroke();
  }

  ctx.fillStyle = col;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-hw, -6, width, 16, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(-hw + 4, -4, width - 8, 4);
  ctx.restore();
}

function drawUfoPlatform(ctx: CanvasRenderingContext2D, n: Scene2DNode, time: number, showLegs: boolean) {
  const sx = (n.position.x - -0.3432384) * 40;
  const sy = 76 - (n.position.y - -3.317951) * 40;
  const tint = n.color || '#FFFFFF';
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(n.scale.x * 0.92, n.scale.y * 0.92);

  if (showLegs) {
    ctx.fillStyle = '#4E4561';
    ctx.fillRect(-190, 22, 14, 72);
    ctx.fillRect(-118, 28, 12, 66);
    ctx.fillRect(106, 28, 12, 66);
    ctx.fillRect(176, 22, 14, 72);
  }

  const grad = ctx.createLinearGradient(0, -60, 0, 32);
  grad.addColorStop(0, '#9A8EB3');
  grad.addColorStop(0.5, '#6E6188');
  grad.addColorStop(1, '#3B334C');

  ctx.fillStyle = grad;
  ctx.strokeStyle = '#221C2C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, -4, 272, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (tint.toLowerCase() !== '#ffffff') {
    ctx.fillStyle = tint;
    ctx.globalAlpha = 0.25;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const pulse = 0.78 + Math.sin(time * 5) * 0.22;
  const portholes = [-142, -78, 0, 78, 142];
  portholes.forEach((px, idx) => {
    const rx = idx === 2 ? 24 : idx === 0 || idx === 4 ? 20 : 10;
    const ry = idx === 2 ? 17 : idx === 0 || idx === 4 ? 11 : 7;
    ctx.fillStyle = `rgba(34, 247, 214, ${pulse})`;
    ctx.strokeStyle = '#2E263D';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(px, -20, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.restore();
}

function drawCollectibleGem(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, time: number) {
  const bob = Math.sin(time * 4 + x * 0.03) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(11, 0);
  ctx.lineTo(0, 13);
  ctx.lineTo(-11, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(254,249,195,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(6, 0);
  ctx.lineTo(0, 7);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawExitPortal(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, time: number) {
  const pulse = 1 + Math.sin(time * 5) * 0.08;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.ellipse(0, 0, 4, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHazard2D(ctx: CanvasRenderingContext2D, n: Scene2DNode, time: number) {
  ctx.save();
  ctx.translate(n.position.x, n.position.y);
  ctx.scale(n.scale.x || 1, n.scale.y || 1);
  if (n.kind === 'spikes') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(-30, 8, 60, 6);
    for (let i = -24; i <= 18; i += 14) {
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(i - 6, 8);
      ctx.lineTo(i + 1, -12);
      ctx.lineTo(i + 8, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (n.kind === 'saw') {
    ctx.rotate(time * 7);
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = i % 2 === 0 ? 22 : 13;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (n.kind === 'crate') {
    ctx.fillStyle = '#B45309';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-16, -16, 32, 32, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-13, -13, 26, 5);
    ctx.strokeStyle = '#78350F';
    ctx.beginPath();
    ctx.moveTo(-13, -13);
    ctx.lineTo(13, 13);
    ctx.moveTo(13, -13);
    ctx.lineTo(-13, 13);
    ctx.stroke();
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(-10, -5, 20, 10);
  }
  ctx.restore();
}

function drawHeroSprite(
  ctx: CanvasRenderingContext2D,
  heroStyle: HeroStyle2D,
  x: number,
  y: number,
  facing: number,
  rotDeg: number,
  bodyColor: string,
  stride: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * 0.96, 0.96);
  ctx.rotate((rotDeg * Math.PI) / 180);

  if (heroStyle === 'space_ship') {
    // Thruster flame
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(-24 - Math.abs(stride) * 6, -9);
    ctx.lineTo(-8, -4);
    ctx.lineTo(-8, 4);
    ctx.lineTo(-24 - Math.abs(stride) * 6, 9);
    ctx.closePath();
    ctx.fill();
    // Delta fuselage
    ctx.fillStyle = bodyColor || '#38BDF8';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(-14, -16);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-14, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cockpit
    ctx.fillStyle = '#E0F2FE';
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(4, 0, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Twin lasers
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(6, -12, 14, 3);
    ctx.fillRect(6, 9, 14, 3);
    ctx.restore();
    return;
  }

  if (heroStyle === 'cyber_runner') {
    // Neon scarf
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.lineTo(-28 - stride * 4, -2 + stride * 2);
    ctx.lineTo(-16, 6);
    ctx.closePath();
    ctx.fill();
    // Legs
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-6 + stride * 4, 10, 6, 10);
    ctx.fillRect(4 - stride * 4, 10, 6, 10);
    // Visor body
    ctx.fillStyle = bodyColor || '#1E293B';
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-10, -14, 20, 26, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(-2, -10, 14, 6);
    // Plasma blaster
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(4, -1, 24, 7, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (heroStyle === 'knight_hero') {
    ctx.fillStyle = '#475569';
    ctx.fillRect(-8 + stride * 4, 11, 7, 9);
    ctx.fillRect(4 - stride * 4, 11, 7, 9);
    // Armor torso
    ctx.fillStyle = bodyColor || '#F59E0B';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-11, -14, 22, 26, 5);
    ctx.fill();
    ctx.stroke();
    // Helmet horns
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.moveTo(-10, -14);
    ctx.lineTo(-14, -24);
    ctx.lineTo(-4, -15);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -14);
    ctx.lineTo(14, -24);
    ctx.lineTo(4, -15);
    ctx.fill();
    // Visor slit + Fire Sword
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-5, -8, 14, 5);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(10, -8, 20, 4);
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(30, -6, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (heroStyle === 'sub_diver') {
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(-24, -7 - stride * 2);
    ctx.lineTo(-12, 0);
    ctx.lineTo(-24, 7 + stride * 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = bodyColor || '#FACC15';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#A5F3FC';
    ctx.strokeStyle = '#0E7490';
    ctx.beginPath();
    ctx.arc(8, -1, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(14, 3, 14, 5);
    ctx.restore();
    return;
  }

  if (heroStyle === 'ninja_shadow') {
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.lineTo(-30 - stride * 4, -16 + stride * 2);
    ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#09090B';
    ctx.fillRect(-6 + stride * 4, 10, 6, 10);
    ctx.fillRect(4 - stride * 4, 10, 6, 10);
    ctx.fillStyle = bodyColor || '#18181B';
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-10, -15, 20, 27, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(-2, -10, 13, 5);
    ctx.restore();
    return;
  }

  if (heroStyle === 'mech_walker') {
    ctx.fillStyle = '#3F3F46';
    ctx.fillRect(-10 + stride * 3, 10, 8, 12);
    ctx.fillRect(4 - stride * 3, 10, 8, 12);
    ctx.fillStyle = bodyColor || '#EA580C';
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-15, -18, 30, 30, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-6, -12, 18, 7);
    ctx.fillStyle = '#52525B';
    ctx.fillRect(8, -2, 22, 9);
    ctx.restore();
    return;
  }

  if (heroStyle === 'cup_red' || heroStyle === 'mug_blue' || heroStyle === 'chalice_gold') {
    const primary =
      heroStyle === 'mug_blue' ? '#2563EB' : heroStyle === 'chalice_gold' ? '#FACC15' : '#DC2626';
    const strawCol =
      heroStyle === 'mug_blue' ? '#38BDF8' : heroStyle === 'chalice_gold' ? '#FDE047' : '#EF4444';
    ctx.strokeStyle = strawCol;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-6, -22);
    ctx.lineTo(-9, -32);
    ctx.lineTo(-18, -34);
    ctx.stroke();

    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.ellipse(-6 + stride * 4, 20, 6, 3.8, 0, 0, Math.PI * 2);
    ctx.ellipse(6 - stride * 4, 20, 6, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = primary;
    ctx.strokeStyle = '#14110F';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-8, 8, 16, 9, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = heroStyle === 'chalice_gold' ? '#FEF08A' : '#FFFDF5';
    ctx.beginPath();
    ctx.moveTo(-12, -22);
    ctx.lineTo(12, -22);
    ctx.lineTo(9, -3);
    ctx.lineTo(-9, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(3, -12, 3.8, 0, Math.PI * 2);
    ctx.arc(9, -12, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14110F';
    ctx.beginPath();
    ctx.arc(4, -12, 1.5, 0, Math.PI * 2);
    ctx.arc(9.8, -12, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Classic Bean Man
  ctx.fillStyle = '#18181B';
  ctx.beginPath();
  ctx.ellipse(-6 + stride * 4, 18, 6.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(7 - stride * 4, 18, 6.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2A2320';
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-10, -6, 38, 11, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.ellipse(26, -0.5, 4.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = bodyColor || '#C79B74';
  ctx.strokeStyle = '#4A2F1B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 1, 13, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#18181B';
  ctx.fillRect(-10, -18, 16, 4);
  ctx.fillRect(-6, -25, 9, 8);

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(3, -5, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(4, -5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-4, 0, 14, 4);

  ctx.restore();
}

function drawEnemySprite(
  ctx: CanvasRenderingContext2D,
  enemyStyle: EnemyStyle2D,
  x: number,
  y: number,
  color: string,
  scale = 0.75
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * 0.85, scale * 0.85);

  if (enemyStyle === 'cyber_drone') {
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(22, 0);
    ctx.lineTo(0, 20);
    ctx.lineTo(-22, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (enemyStyle === 'meteor_turret') {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-24, -6);
    ctx.lineTo(-12, -20);
    ctx.lineTo(14, -18);
    ctx.lineTo(26, 0);
    ctx.lineTo(16, 18);
    ctx.lineTo(-10, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(-4, -3, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(8, 6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (enemyStyle === 'gargoyle_bat') {
    ctx.fillStyle = color;
    ctx.strokeStyle = '#450A0A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-28, -6);
    ctx.quadraticCurveTo(-14, -22, 0, -6);
    ctx.quadraticCurveTo(14, -22, 28, -6);
    ctx.quadraticCurveTo(16, 10, 0, 6);
    ctx.quadraticCurveTo(-16, 10, -28, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(-5, -2, 3.2, 0, Math.PI * 2);
    ctx.arc(5, -2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (enemyStyle === 'abyss_jelly') {
    ctx.fillStyle = color || '#EC4899';
    ctx.strokeStyle = '#A5F3FC';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 2, 18, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-10, 2); ctx.lineTo(-12, 18);
    ctx.moveTo(0, 2); ctx.lineTo(0, 20);
    ctx.moveTo(10, 2); ctx.lineTo(12, 18);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (enemyStyle === 'sand_scarab') {
    ctx.fillStyle = color || '#F59E0B';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.arc(0, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (enemyStyle === 'sentry_mech') {
    ctx.fillStyle = '#27272A';
    ctx.strokeStyle = color || '#EF4444';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-22, -16, 44, 30, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color || '#EF4444';
    ctx.fillRect(-12, -6, 24, 8);
    ctx.restore();
    return;
  }

  if (enemyStyle === 'obsidian_knight') {
    ctx.fillStyle = color || '#312E81';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-18, -17, 36, 34, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(-5, -3.5, 2.8, 0, Math.PI * 2);
    ctx.arc(5, -3.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (enemyStyle === 'inferno_wyrm') {
    ctx.fillStyle = color || '#EA580C';
    ctx.strokeStyle = '#450A0A';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 4, 19, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(-6, 0, 3.4, 0, Math.PI * 2);
    ctx.arc(6, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (enemyStyle === 'void_titan') {
    ctx.fillStyle = '#1E1B4B';
    ctx.strokeStyle = color || '#A855F7';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDF4FF';
    ctx.beginPath();
    ctx.arc(0, -2, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(0, -2, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Alien Pod
  ctx.fillStyle = color;
  ctx.strokeStyle = '#1A2E05';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 4, 24, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-6, -2, 5, 0, Math.PI * 2);
  ctx.arc(8, -2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(-5, -2, 2.2, 0, Math.PI * 2);
  ctx.arc(8, -2, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawProjectile(
  ctx: CanvasRenderingContext2D,
  heroStyle: HeroStyle2D,
  x: number,
  y: number,
  vx: number,
  vy: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(vy, vx));
  if (heroStyle === 'space_ship' || heroStyle === 'cyber_runner' || heroStyle === 'sub_diver') {
    ctx.fillStyle = heroStyle === 'space_ship' ? '#22D3EE' : heroStyle === 'sub_diver' ? '#A5F3FC' : '#38BDF8';
    ctx.beginPath();
    ctx.roundRect(-12, -3, 24, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-6, -1.5, 14, 3);
  } else if (heroStyle === 'ninja_shadow') {
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -8); ctx.lineTo(8, 0); ctx.lineTo(0, 8); ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (heroStyle === 'knight_hero' || heroStyle === 'mech_walker') {
    ctx.fillStyle = heroStyle === 'mech_walker' ? '#38BDF8' : '#F97316';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(1, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-10, -4, 20, 8);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(10, -4);
    ctx.lineTo(18, 0);
    ctx.lineTo(10, 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function Workflow2DPreviewPlayer({
  state2D,
  language,
  title,
  titleAr,
  summary,
  onClose,
  onOpen2DStudio,
}: Workflow2DPreviewPlayerProps) {
  const isAr = language === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [camMode, setCamMode] = useState<Camera2DMode>('follow');
  const [progressSec, setProgressSec] = useState(0);
  const [recording, setRecording] = useState(false);
  const [recordNotice, setRecordNotice] = useState('');

  const isPlayingRef = useRef(true);
  isPlayingRef.current = isPlaying;
  const camModeRef = useRef<Camera2DMode>('follow');
  camModeRef.current = camMode;
  const timeRef = useRef(0);
  const stateRef = useRef(state2D);
  stateRef.current = state2D;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastNow = performance.now();
    let uiAcc = 0;

    const renderFrame = (t: number) => {
      const st = stateRef.current;
      const loopT = ((t % CLIP_DURATION) + CLIP_DURATION) % CLIP_DURATION;
      const norm = loopT / CLIP_DURATION;
      const theme: BackdropTheme2D = st.backdropTheme ?? 'london_day';
      const world: WorldStyle2D = resolveWorldStyle(st);
      const heroStyle: HeroStyle2D = st.heroStyle ?? 'bean_man';
      const enemyStyle: EnemyStyle2D = st.enemyStyle ?? 'alien_pod';
      const gameMode: GameMode2D = st.gameMode ?? 'platformer';

      const visible = st.nodes.filter((n) => n.visible);
      const heroNode = st.nodes.find((n) => n.id === 'hero' || n.kind === 'hero');
      const startX = heroNode ? Math.max(-280, Math.min(240, heroNode.position.x)) : -210;
      const startY = heroNode ? Math.max(-140, Math.min(100, heroNode.position.y)) : -20;

      const collectibles = visible.filter((n) => n.kind === 'collectible');
      const portalNode = visible.find((n) => n.kind === 'portal');
      const enemies = visible.filter((n) => n.kind === 'enemy');
      const hazards = visible.filter((n) => n.kind === 'spikes' || n.kind === 'saw' || n.kind === 'crate');
      const platforms = visible
        .filter((n) => (n.kind === 'platform' || n.kind === 'bridge') && n.id !== 'kill-trigger')
        .sort((a, b) => (gameMode === 'parkour_climb' ? b.position.y - a.position.y : a.position.x - b.position.x));

      // Compute hero scripted trajectory driven by gameMode + real scene nodes!
      let hx = startX;
      let hy = startY;
      let facing = 1;
      const speedMult = Math.max(0.75, Math.min(1.5, st.hero.maxSpeed / 8));
      const jumpHeight = Math.min(105, Math.max(46, ((st.hero.jumpForce / 1000) * 65) / Math.max(0.55, st.hero.gravityScale)));

      if (gameMode === 'space_shooter' || gameMode === 'underwater_swim' || st.hero.gravityScale <= 0.05) {
        // Zero-G 4-way starfighter / buoyant submarine swim through collectibles toward portal
        const targetEndX = portalNode ? portalNode.position.x : 210;
        const targetEndY = portalNode ? portalNode.position.y : -18;
        hx = startX + (targetEndX - startX) * Math.min(1, norm * 1.08);
        hy =
          startY * (1 - norm) +
          targetEndY * norm +
          Math.sin(norm * Math.PI * 3.5) * (gameMode === 'underwater_swim' ? 32 : 44);
        facing = hx < targetEndX ? 1 : -1;
      } else if (gameMode === 'parkour_climb' && platforms.length > 0) {
        // Ascend from lowest platform to highest platform & summit portal
        const waypoints = [
          { x: startX, y: startY },
          ...platforms.map((p) => ({ x: p.position.x, y: p.position.y - 26 })),
          ...(portalNode ? [{ x: portalNode.position.x, y: portalNode.position.y }] : []),
        ];
        const segFloat = Math.min(waypoints.length - 1.0001, norm * (waypoints.length - 1));
        const segIdx = Math.max(0, Math.floor(segFloat));
        const segP = segFloat - segIdx;
        const a = waypoints[segIdx];
        const b = waypoints[segIdx + 1] ?? a;
        hx = a.x + (b.x - a.x) * segP;
        hy = a.y + (b.y - a.y) * segP - Math.sin(segP * Math.PI) * Math.min(68, jumpHeight * 0.72);
        facing = b.x >= a.x ? 1 : -1;
      } else {
        // Platformer / Cyber Shooter / Dungeon Crawler traversal over real collectibles & platforms
        const routeEndX = portalNode ? portalNode.position.x : 230;
        const traverseP = Math.min(1, norm * Math.min(1.15, speedMult));
        hx = startX + (routeEndX - startX) * traverseP;
        // Follow nearest platform height underneath hx or baseline
        const underPlat = platforms.find((p) => Math.abs(p.position.x - hx) < 95);
        const baseGroundY = underPlat ? underPlat.position.y - 26 : Math.max(startY, 45);
        // Add dynamic jumps onto platforms / over hazards
        const jumpWave = Math.abs(Math.sin(norm * Math.PI * 5));
        hy = baseGroundY - (jumpWave > 0.66 ? Math.sin(((jumpWave - 0.66) / 0.34) * Math.PI) * (jumpHeight * 0.78) : 0);
        facing = routeEndX >= startX ? 1 : -1;
      }

      const routeMaxX = Math.max(280, portalNode ? portalNode.position.x + 80 : 280);
      const isWideCourse = routeMaxX > 420;
      const camFollow = camModeRef.current === 'follow';
      const zoom = camFollow ? 1.15 : isWideCourse ? 0.92 : 1.0;
      const camX = camFollow
        ? Math.max(-105, Math.min(Math.max(105, routeMaxX - 240), isWideCourse ? hx + 40 : hx * 0.45))
        : isWideCourse
          ? Math.max(0, Math.min(routeMaxX - 360, hx))
          : 0;
      const camY = camFollow ? Math.max(-48, Math.min(36, hy * 0.28)) : 0;

      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      drawWorldBackdrop(ctx, world, theme, W, H, camX, camY, zoom, loopT);

      // Transform into 2D Studio -360..360 x -200..200 coordinate space
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale((W / 720) * zoom, (H / 400) * zoom);
      ctx.translate(-camX, -camY);

      const showLegs = Boolean(st.nodes.find((n) => n.id === 'env-ufo-legs')?.visible ?? true);
      for (const n of visible) {
        if (n.kind === 'tower') drawTower(ctx, n);
      }
      for (const n of visible) {
        if (n.kind === 'bridge' || n.kind === 'platform') drawBridge(ctx, n);
      }
      for (const n of visible) {
        if (n.kind === 'ufo_platform') drawUfoPlatform(ctx, n, loopT, showLegs);
      }
      for (const hz of hazards) {
        drawHazard2D(ctx, hz, loopT);
      }

      let scoreVal = 0;

      // Collectibles (check when hero passes nearby in time or space)
      collectibles.forEach((gem, idx) => {
        const collectNorm = 0.22 + (idx / Math.max(1, collectibles.length)) * 0.56;
        const picked = norm >= collectNorm;
        if (picked) {
          scoreVal += 50;
          if (norm <= collectNorm + 0.08) {
            const sp = (norm - collectNorm) / 0.08;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - sp);
            ctx.fillStyle = gem.color || '#FACC15';
            ctx.beginPath();
            ctx.arc(gem.position.x, gem.position.y, 10 + sp * 20, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        } else {
          drawCollectibleGem(ctx, gem.position.x, gem.position.y, gem.color || '#FACC15', loopT);
        }
      });

      // Exit Portal
      let stageCleared = false;
      if (portalNode) {
        drawExitPortal(ctx, portalNode.position.x, portalNode.position.y, portalNode.color || '#38BDF8', loopT);
        if (norm >= 0.88) {
          stageCleared = true;
          scoreVal += 500;
          const cp = (norm - 0.88) / 0.12;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - cp * 0.7);
          ctx.strokeStyle = portalNode.color || '#38BDF8';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(portalNode.position.x, portalNode.position.y, 24 + cp * 42, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Enemies & targeted projectile shots
      const fireSchedule = [0.8, 2.1, 3.4, 4.4];
      enemies.forEach((en, idx) => {
        const patrolX = en.position.x + Math.sin(loopT * 2.1 + idx * 1.4) * 34;
        const patrolY = en.position.y + Math.cos(loopT * 2.6 + idx) * 14;
        const fireTime = fireSchedule[idx % fireSchedule.length];
        const travelDur = 0.48;
        const hitTime = fireTime + travelDur;
        const destroyed = loopT >= hitTime && loopT < hitTime + 1.2;

        if (loopT >= hitTime) scoreVal += 100;

        if (!destroyed) {
          drawEnemySprite(ctx, enemyStyle, patrolX, patrolY, en.color || '#84CC16', en.scale.x || 0.75);
        }

        // Projectile flying from hero to this enemy
        if (loopT >= fireTime && loopT <= hitTime) {
          const rp = (loopT - fireTime) / travelDur;
          const px = hx + (patrolX - hx) * rp;
          const py = hy + (patrolY - hy) * rp;
          drawProjectile(ctx, heroStyle, px, py, patrolX - hx, patrolY - hy);
        }

        // Explosion burst
        if (loopT >= hitTime && loopT <= hitTime + 0.52) {
          const ep = (loopT - hitTime) / 0.52;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - ep);
          ctx.fillStyle = heroStyle === 'space_ship' || heroStyle === 'cyber_runner' ? '#38BDF8' : '#F97316';
          ctx.beginPath();
          ctx.arc(patrolX, patrolY, 14 + ep * 28, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(patrolX, patrolY, 7 + ep * 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });

      // Active Hero Sprite
      const bodyColor =
        st.nodes.find((n) => n.partType === 'body')?.color ||
        st.nodes.find((n) => n.kind === 'hero')?.color ||
        '#C79B74';
      const stride = Math.sin(loopT * 14);
      const tilt = gameMode === 'space_shooter' ? Math.sin(loopT * 5) * 6 : hy < -34 ? -8 : Math.sin(loopT * 10) * 4;
      drawHeroSprite(ctx, heroStyle, hx, hy, facing, tilt, bodyColor, stride);

      ctx.restore();

      // Screen-Space HUD ("Score" / "STAGE CLEAR" + Health Crate)
      ctx.save();
      ctx.font = '800 34px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#0F172A';
      ctx.fillStyle = stageCleared ? '#FDE047' : '#FFFFFF';
      const scoreLabel = stageCleared ? `STAGE CLEAR! ${scoreVal}` : `Score: ${scoreVal}`;
      ctx.strokeText(scoreLabel, W / 2, 56);
      ctx.fillText(scoreLabel, W / 2, 56);

      // Health Medkit Crate bottom-left
      ctx.fillStyle = '#6F8C58';
      ctx.strokeStyle = '#2D3B23';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(22, H - 64, 52, 40, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(28, H - 20, 40, 5);
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      if (isPlayingRef.current) {
        timeRef.current = (timeRef.current + dt) % CLIP_DURATION;
        uiAcc += dt;
        if (uiAcc >= 0.05) {
          uiAcc = 0;
          setProgressSec(timeRef.current);
        }
      }
      renderFrame(timeRef.current);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleRecordWebm = () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      setRecordNotice(
        isAr
          ? 'المتصفح الحالي لا يدعم تسجيل الفيديو المباشر (.webm).'
          : 'Live .webm recording is not supported in this browser.'
      );
      return;
    }
    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${(state2D.sceneTitle || '2D_Game').replace(/\s+/g, '_')}_preview.webm`;
        a.click();
        URL.revokeObjectURL(url);
        setRecording(false);
        setRecordNotice(isAr ? 'تم تنزيل فيديو اللعبة 2D (.webm) بنجاح!' : 'Saved 2D game video clip (.webm).');
      };
      timeRef.current = 0;
      setProgressSec(0);
      setIsPlaying(true);
      setRecording(true);
      setRecordNotice(isAr ? 'جاري تسجيل مقطع 4 ثوانٍ...' : 'Recording 4s 2D gameplay video...');
      recorder.start();
      window.setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      }, 4000);
    } catch {
      setRecording(false);
      setRecordNotice(
        isAr ? 'تعذر تسجيل الفيديو في هذا المتصفح.' : 'Could not capture video stream in this browser.'
      );
    }
  };

  const enemyCount = state2D.nodes.filter((n) => n.kind === 'enemy' && n.visible).length;
  const gemCount = state2D.nodes.filter((n) => n.kind === 'collectible' && n.visible).length;
  const platformCount = state2D.nodes.filter(
    (n) => (n.kind === 'bridge' || n.kind === 'platform' || n.kind === 'ufo_platform') && n.visible
  ).length;
  const resolvedWorld = resolveWorldStyle(state2D);

  return (
    <div className="rounded-xl bg-[#0F172A] border border-[#1E293B] overflow-hidden shadow-lg text-white">
      {/* Header Bar */}
      <div className="px-4 py-2.5 bg-[#111827] border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#2563EB]/20 border border-[#2563EB]/40 flex items-center justify-center shrink-0">
            <Film className="w-4 h-4 text-[#38BDF8]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#38BDF8]">
                {isAr ? 'معاينة فيديو نتيجة 2D' : '2D Game Result Video Preview'}
              </span>
              <span className="text-[#475569]">·</span>
              <h3 className="text-xs sm:text-sm font-semibold text-white truncate">
                {isAr ? titleAr : title}
              </h3>
            </div>
            <p className="text-[11px] text-[#94A3B8] truncate">{summary}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpen2DStudio(false)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1E293B] hover:bg-[#334155] text-[11px] font-medium text-[#E2E8F0] cursor-pointer whitespace-nowrap"
          >
            <Gamepad2 className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>{isAr ? 'فتح ستوديو 2D' : 'Open 2D Studio'}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpen2DStudio(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-[11px] font-semibold text-white cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>{isAr ? 'العب الآن في 2D' : 'Play Live 2D'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#94A3B8] hover:text-white hover:bg-[#1E293B] cursor-pointer"
            title={isAr ? 'إغلاق المعاينة' : 'Close Preview'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live 2D Gameplay Canvas */}
      <div className="relative bg-[#0B1120] aspect-[16/9] max-h-[420px] w-full flex items-center justify-center overflow-hidden">
        <canvas
          ref={canvasRef}
          width={960}
          height={540}
          className="w-full h-full object-contain block"
        />

        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 bg-[#0F172A]/85 border border-white/10 px-2.5 py-1 rounded-md text-[11px] text-[#E2E8F0]">
          <Video className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span className="font-code tabular-nums">
            {resolvedWorld} · {state2D.gameMode ?? 'platformer'} ·{' '}
            {camMode === 'follow'
              ? `CamFollow (${state2D.cameraFollowSpeed ?? 6})`
              : 'Wide Stage'}
          </span>
        </div>

        <div className="pointer-events-none absolute top-3 right-3 bg-[#0F172A]/85 border border-white/10 px-2.5 py-1 rounded-md text-[11px] font-code tabular-nums text-[#CBD5E1]">
          {platformCount} Plat · {gemCount} Gems · {enemyCount} Enemies · {progressSec.toFixed(1)}s
        </div>
      </div>

      {/* Video Player Transport Controls */}
      <div className="px-4 py-2.5 bg-[#111827] border-t border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-semibold text-white cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isPlaying ? (isAr ? 'إيقاف' : 'Pause') : isAr ? 'تشغيل' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              timeRef.current = 0;
              setProgressSec(0);
              setIsPlaying(true);
            }}
            className="p-1.5 rounded-md bg-[#1E293B] hover:bg-[#334155] text-[#CBD5E1] cursor-pointer"
            title={isAr ? 'إعادة الفيديو' : 'Replay Video'}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 min-w-[160px] flex items-center gap-2">
          <input
            type="range"
            min={0}
            max={CLIP_DURATION}
            step={0.05}
            value={progressSec}
            onChange={(e) => {
              const v = Number(e.target.value);
              timeRef.current = v;
              setProgressSec(v);
              setIsPlaying(false);
            }}
            className="w-full accent-[#38BDF8] cursor-pointer"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[#1E293B] p-0.5 rounded-md border border-[#334155]">
            {(
              [
                ['follow', isAr ? 'تتبع الكاميرا' : 'Camera Follow'],
                ['wide', isAr ? 'لقطة كاملة' : 'Wide Stage'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCamMode(id)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                  camMode === id
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <Camera className="w-3 h-3" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={recording}
            onClick={handleRecordWebm}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#1E293B] hover:bg-[#334155] border border-[#334155] text-[11px] font-medium text-[#E2E8F0] cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>
              {recording
                ? isAr
                  ? 'جاري التسجيل...'
                  : 'Recording...'
                : isAr
                  ? 'حفظ الفيديو (.webm)'
                  : 'Save Video (.webm)'}
            </span>
          </button>
        </div>
      </div>

      {recordNotice && (
        <div className="px-4 py-1.5 bg-[#0B1120] border-t border-[#1E293B] text-[11px] text-[#38BDF8]">
          {recordNotice}
        </div>
      )}
    </div>
  );
}

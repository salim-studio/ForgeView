import {
  buildDefaultHollowStory,
  HollowStoryPreset,
  synthesizeCustomHollowEdition,
} from './hollowCatalog';
import {
  HollowGameEdition,
  HollowKnightSkin,
  HollowStoryScenario,
} from '../types/hollow';
import {
  WorkflowEdgeSpec,
  WorkflowNodeKind,
  WorkflowNodeSpec,
  WorkflowTemplate,
} from '../types/workflow';

export const CUSTOM_HOLLOW_EDITIONS_KEY = 'forgeview-hollow-custom-editions-v1';
export const HOLLOW_PROGRESS_KEY = 'forgeview-hollow-progress-v1';
export const HOLLOW_STORIES_KEY = 'forgeview-hollow-stories-v1';
export const PENDING_HOLLOW_OPEN_KEY = 'forgeview-hollow-open-id-v1';
export const PENDING_HOLLOW_AUTOPLAY_KEY = 'forgeview-hollow-autoplay-v1';

export function saveGeneratedHollowGame(
  edition: HollowGameEdition,
  options?: { autoPlay?: boolean; startLevelIndex?: number }
): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(CUSTOM_HOLLOW_EDITIONS_KEY);
    const existing = raw ? (JSON.parse(raw) as HollowGameEdition[]) : [];
    const deduped = [edition, ...existing.filter((g) => g.id !== edition.id)].slice(0, 14);
    window.localStorage.setItem(CUSTOM_HOLLOW_EDITIONS_KEY, JSON.stringify(deduped));
    window.localStorage.setItem(PENDING_HOLLOW_OPEN_KEY, edition.id);
    window.localStorage.setItem(
      PENDING_HOLLOW_AUTOPLAY_KEY,
      options?.autoPlay ? String(options.startLevelIndex ?? 0) : ''
    );
  } catch {
    // ignore storage quota errors
  }
}

export function consumePendingHollowLaunch(): {
  editionId: string;
  autoPlayIndex: number | null;
} | null {
  if (typeof window === 'undefined') return null;
  try {
    const editionId = window.localStorage.getItem(PENDING_HOLLOW_OPEN_KEY);
    if (!editionId) return null;
    const rawAuto = window.localStorage.getItem(PENDING_HOLLOW_AUTOPLAY_KEY);
    window.localStorage.removeItem(PENDING_HOLLOW_OPEN_KEY);
    window.localStorage.removeItem(PENDING_HOLLOW_AUTOPLAY_KEY);
    const autoPlayIndex =
      rawAuto && rawAuto !== '' && !Number.isNaN(Number(rawAuto))
        ? Math.max(0, Math.min(19, Number(rawAuto)))
        : null;
    return { editionId, autoPlayIndex };
  } catch {
    return null;
  }
}

export function generateFullHollowEdition(opts?: {
  title?: string;
  prompt?: string;
  skin?: HollowKnightSkin;
  difficultyMult?: number;
  storyPresetId?: HollowStoryPreset['id'];
  customStory?: HollowStoryScenario;
  version?: number;
}): HollowGameEdition {
  return synthesizeCustomHollowEdition({
    title: opts?.title,
    prompt: opts?.prompt,
    skin: opts?.skin ?? 'vessel_pale',
    difficultyMult: opts?.difficultyMult ?? 1.0,
    storyPresetId: opts?.storyPresetId ?? 'hallownest_classic',
    customStory: opts?.customStory,
    version: opts?.version ?? 1,
  });
}

/** Builds a rich standalone, publishable, playable HTML5 build of a Hollow Knight 20-Realm edition */
export function buildPublishableHollowHtml(
  edition: HollowGameEdition,
  storyOverride?: HollowStoryScenario
): string {
  const story = storyOverride ?? edition.story ?? buildDefaultHollowStory(edition.title);
  const payload = JSON.stringify({
    id: edition.id,
    title: edition.title,
    version: edition.version ?? 1,
    story: {
      storyTitle: story.storyTitle,
      premise: story.premise,
      sealWarning: story.sealWarning,
      epilogue: story.epilogue,
      beats: story.beats.map((b) => ({
        n: b.levelNumber,
        speaker: b.speaker,
        dialogue: b.dialogue,
        objective: b.objective,
      })),
    },
    levels: edition.levels.map((l) => ({
      n: l.levelNumber,
      region: l.regionName,
      title: l.title,
      boss: l.bossName,
      bossTitle: l.bossTitle,
      hp: l.bossHp,
      scale: l.bossScale,
      pal: l.palette,
      len: l.courseLengthPx,
      geo: l.geoReward,
    })),
  }).replace(/<\/script>/gi, '<\\/script>');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>${edition.title.replace(/</g, '&lt;')} · v${edition.version ?? 1} · 20 Realms</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:#07090f;color:#e8ecf4;font-family:Georgia,serif;display:flex;flex-direction:column;align-items:center;min-height:100vh;padding:16px}
  header{max-width:960px;width:100%;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;padding-bottom:10px;margin-bottom:10px;border-bottom:1px solid #26314a}
  h1{font-size:20px;color:#f8fafc;letter-spacing:.02em}
  .sub{font-size:12px;color:#94a3b8;font-family:system-ui,sans-serif;margin-top:2px}
  .bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-family:system-ui,sans-serif}
  select,button{background:#151b2b;color:#f8fafc;border:1px solid #334155;padding:7px 12px;border-radius:6px;cursor:pointer;font-size:12px}
  button:hover{background:#232d45}
  button.primary{background:#e11d48;border-color:#fb7185;font-weight:600}
  .frame{position:relative;width:100%;max-width:960px;border:1px solid #334155;border-radius:10px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.65)}
  canvas{width:100%;height:auto;display:block;background:#090b12}
  .lore{max-width:960px;width:100%;margin-top:12px;background:#0e1320;border:1px solid #202a40;border-radius:8px;padding:12px 16px;font-family:system-ui,sans-serif;font-size:13px;line-height:1.55;color:#cbd5e1}
  .lore strong{color:#fde68a}
</style>
</head>
<body>
  <header>
    <div>
      <h1>${edition.title.replace(/</g, '&lt;')} · v${edition.version ?? 1}</h1>
      <div class="sub" id="meta">Realm 1/20 · Ready</div>
    </div>
    <div class="bar">
      <select id="lv"></select>
      <button id="prev">Prev</button>
      <button id="next">Next</button>
      <button class="primary" id="restart">Restart</button>
    </div>
  </header>
  <div class="frame">
    <canvas id="c" width="960" height="520"></canvas>
  </div>
  <div class="lore" id="lore"></div>
  <script>
    const DATA = ${payload};
    const cv = document.getElementById('c');
    const ctx = cv.getContext('2d');
    const meta = document.getElementById('meta');
    const sel = document.getElementById('lv');
    const lore = document.getElementById('lore');
    DATA.levels.forEach((l, i) => {
      const o = document.createElement('option');
      o.value = i;
      o.textContent = l.n + '. ' + l.title + ' — ' + l.boss;
      sel.appendChild(o);
    });

    let idx = 0, keys = {}, state = null, t = 0;
    const motes = Array.from({ length: 44 }, (_, i) => ({
      x: (i * 89) % 960,
      y: (i * 47) % 440,
      r: 1.4 + (i % 3) * 0.9,
      sp: 12 + (i % 5) * 6,
    }));

    function renderLore(lv) {
      const beat = DATA.story.beats.find(b => b.n === lv.n);
      lore.innerHTML =
        '<strong>' + DATA.story.storyTitle + '</strong> — ' + DATA.story.premise +
        (beat ? '<br/><strong>' + beat.speaker + ':</strong> “' + beat.dialogue + '”' : '') +
        '<br/><span style="color:#94a3b8">Controls: A/D Move · Space Double Jump · Z/J Nail Slash · Shift Void Dash · F Soul Spell · E Focus Heal</span>';
    }

    function load(i) {
      idx = Math.max(0, Math.min(DATA.levels.length - 1, i));
      sel.value = String(idx);
      const lv = DATA.levels[idx];
      meta.textContent = 'Realm ' + lv.n + '/20 · ' + lv.region + ' · ' + lv.title + ' · Guardian: ' + lv.boss;
      renderLore(lv);
      const arenaLeft = lv.len - 960;
      state = {
        lv, arenaLeft,
        x: 130, y: 440, vx: 0, vy: 0, f: 1, jumps: 0,
        hp: 5, maxHp: 5, soul: 45, geo: 0, inv: 0,
        slashT: 0, slashCd: 0, dashT: 0, dashCd: 0, spellCd: 0, focusT: 0,
        bossX: lv.len - 240, bossY: 360, bossHp: lv.hp, bossMax: lv.hp, bAtkT: 1.4,
        camX: 0, particles: [], spells: [], eproj: [],
        enemies: Array.from({ length: Math.max(8, Math.floor((arenaLeft - 400) / 360)) }, (_, k) => ({
          x: 440 + k * 340, y: k % 3 === 1 ? 300 : 440, baseY: k % 3 === 1 ? 300 : 440,
          fly: k % 3 === 1, hp: 42 + lv.n * 6, d: k % 2 ? 1 : -1, flash: 0
        })),
        plats: Array.from({ length: Math.max(5, Math.floor((arenaLeft - 360) / 420)) }, (_, k) => ({
          x: 340 + k * 420, y: 315 + (k % 2) * 38, w: 120
        })),
        won: false, lost: false
      };
    }

    function spark(x, y, col, n) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28, sp = 60 + Math.random() * 160;
        state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, col, life: 0.45 });
      }
    }

    addEventListener('keydown', e => {
      keys[e.code] = true;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', e => { keys[e.code] = false; });
    sel.onchange = () => load(Number(sel.value));
    document.getElementById('prev').onclick = () => load(idx - 1);
    document.getElementById('next').onclick = () => load(idx + 1);
    document.getElementById('restart').onclick = () => load(idx);

    load(0);
    let last = performance.now();
    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now; t += dt;
      const s = state, lv = s.lv, p = lv.pal;
      if (!s.won && !s.lost) {
        const mv = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
        if (mv) s.f = mv;
        if (s.dashCd > 0) s.dashCd -= dt;
        if (s.slashCd > 0) s.slashCd -= dt;
        if (s.spellCd > 0) s.spellCd -= dt;
        if (s.inv > 0) s.inv -= dt;
        if ((keys['ShiftLeft'] || keys['KeyK']) && s.dashCd <= 0) { s.dashT = 0.2; s.dashCd = 0.65; spark(s.x, s.y - 24, '#e2e8f0', 8); }
        if (s.dashT > 0) { s.dashT -= dt; s.vx = s.f * 590; s.vy = 0; }
        else { s.vx = mv * 290; s.vy += 1450 * dt; }

        if ((keys['Space'] || keys['KeyW'] || keys['ArrowUp']) && !s.jPrev && s.jumps < 2) {
          s.vy = -530; s.jumps += 1; spark(s.x, s.y, '#cbd5e1', 5);
        }
        s.jPrev = !!(keys['Space'] || keys['KeyW'] || keys['ArrowUp']);

        const prevY = s.y;
        s.x = Math.max(40, Math.min(lv.len - 60, s.x + s.vx * dt));
        s.y += s.vy * dt;
        if (s.y >= 440) { s.y = 440; s.vy = 0; s.jumps = 0; }
        for (const pl of s.plats) {
          if (s.vy >= 0 && prevY <= pl.y + 8 && s.y >= pl.y && s.x >= pl.x && s.x <= pl.x + pl.w) {
            s.y = pl.y; s.vy = 0; s.jumps = 0;
          }
        }

        // Nail Slash
        if ((keys['KeyZ'] || keys['KeyJ']) && s.slashCd <= 0) {
          s.slashT = 0.18; s.slashCd = 0.24;
          const hx = s.x + s.f * 54;
          s.enemies.forEach(e => {
            if (e.hp > 0 && Math.hypot(e.x - hx, e.y - 18 - (s.y - 24)) < 68) {
              e.hp -= 36; e.flash = 0.12; s.soul = Math.min(100, s.soul + 16); spark(e.x, e.y - 18, p.glow, 8);
              if (e.hp <= 0) s.geo += 12;
            }
          });
          if (s.bossHp > 0 && Math.hypot(s.bossX - hx, s.bossY - (s.y - 24)) < 98) {
            s.bossHp = Math.max(0, s.bossHp - 36); s.soul = Math.min(100, s.soul + 14); spark(s.bossX, s.bossY, p.bossEye, 10);
          }
        }
        if (s.slashT > 0) s.slashT -= dt;

        // Soul Spell
        if (keys['KeyF'] && s.spellCd <= 0 && s.soul >= 33) {
          s.soul -= 33; s.spellCd = 0.4;
          s.spells.push({ x: s.x + s.f * 28, y: s.y - 28, vx: s.f * 680, life: 1.2 });
          spark(s.x, s.y - 28, '#f8fafc', 12);
        }

        // Focus Heal
        if (keys['KeyE'] && s.soul >= 33 && s.hp < s.maxHp) {
          s.focusT += dt;
          if (s.focusT >= 0.75) { s.focusT = 0; s.soul -= 33; s.hp += 1; spark(s.x, s.y - 24, '#ffffff', 16); }
        } else s.focusT = 0;

        // Update spells
        s.spells = s.spells.filter(sp => {
          sp.x += sp.vx * dt; sp.life -= dt;
          s.enemies.forEach(e => { if (e.hp > 0 && Math.hypot(e.x - sp.x, e.y - 18 - sp.y) < 38) { e.hp -= 68; e.flash = 0.14; spark(e.x, e.y - 18, '#fff', 8); } });
          if (s.bossHp > 0 && Math.hypot(s.bossX - sp.x, s.bossY - sp.y) < 68) { s.bossHp = Math.max(0, s.bossHp - 68); spark(s.bossX, s.bossY, '#fff', 10); return false; }
          return sp.life > 0;
        });

        // Update enemies & boss
        s.enemies.forEach(e => {
          if (e.hp <= 0) return;
          if (e.flash > 0) e.flash -= dt;
          e.x += e.d * (70 + lv.n * 2) * dt;
          if (e.fly) e.y = e.baseY + Math.sin(t * 3 + e.x * 0.02) * 26;
          if (e.x < 240 || e.x > s.arenaLeft - 80) e.d *= -1;
          if (s.inv <= 0 && Math.hypot(s.x - e.x, s.y - 22 - (e.y - 16)) < 30) { s.hp -= 1; s.inv = 1.1; spark(s.x, s.y - 24, '#fb7185', 10); }
        });

        const inBoss = s.x >= s.arenaLeft - 40;
        if (inBoss && s.bossHp > 0) {
          s.bossX = lv.len - 260 + Math.sin(t * 1.2) * 140;
          s.bossY = 345 + Math.sin(t * 2.1) * 38;
          s.bAtkT -= dt;
          if (s.bAtkT <= 0) {
            s.bAtkT = Math.max(0.75, 1.8 - lv.n * 0.03);
            for (let k = -1; k <= 1; k++) {
              const ang = Math.PI + k * 0.25;
              s.eproj.push({ x: s.bossX - 24, y: s.bossY, vx: Math.cos(ang) * 260, vy: Math.sin(ang) * 260, life: 3 });
            }
          }
          if (s.inv <= 0 && Math.hypot(s.x - s.bossX, s.y - 24 - s.bossY) < 58) { s.hp -= 1; s.inv = 1.1; }
        }
        s.eproj = s.eproj.filter(bp => {
          bp.x += bp.vx * dt; bp.y += bp.vy * dt; bp.life -= dt;
          if (s.inv <= 0 && Math.hypot(bp.x - s.x, bp.y - (s.y - 22)) < 24) { s.hp -= 1; s.inv = 1.1; return false; }
          return bp.life > 0 && bp.y < 460;
        });

        if (s.bossHp <= 0) { s.won = true; s.geo += lv.geo; spark(s.bossX, s.bossY, '#fef08a', 40); }
        if (s.hp <= 0) s.lost = true;
      }

      s.particles = s.particles.filter(pt => { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; return pt.life > 0; });
      const targetCam = s.x >= s.arenaLeft - 40 ? s.arenaLeft : Math.max(0, Math.min(s.arenaLeft, s.x - 320));
      s.camX += (targetCam - s.camX) * Math.min(1, dt * 7);

      // Draw atmospheric cavern backdrop
      const sky = ctx.createLinearGradient(0, 0, 0, 520);
      sky.addColorStop(0, p.skyTop); sky.addColorStop(0.7, p.skyBottom); sky.addColorStop(1, p.stoneBottom);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, 960, 520);

      // Parallax gothic arches + light shafts
      const far = -(s.camX * 0.15) % 320;
      ctx.fillStyle = p.farLayer;
      for (let x = far - 320; x < 1280; x += 320) {
        ctx.fillRect(x + 24, 0, 42, 520);
        ctx.beginPath(); ctx.moveTo(x + 66, 120); ctx.quadraticCurveTo(x + 186, 18, x + 306, 120); ctx.lineTo(x + 306, 0); ctx.lineTo(x + 66, 0); ctx.fill();
        const beam = ctx.createLinearGradient(x + 150, 0, x + 220, 460);
        beam.addColorStop(0, p.glow + '24'); beam.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = beam;
        ctx.beginPath(); ctx.moveTo(x + 150, 0); ctx.lineTo(x + 210, 0); ctx.lineTo(x + 290, 460); ctx.lineTo(x + 130, 460); ctx.fill();
        ctx.fillStyle = p.farLayer;
      }

      // Drifting glowing motes
      motes.forEach(m => {
        const my = ((m.y - t * m.sp) % 440 + 440) % 440;
        const mx = ((m.x - s.camX * 0.25) % 960 + 960) % 960;
        ctx.globalAlpha = 0.35 + Math.sin(t * 2 + m.x) * 0.25;
        ctx.fillStyle = p.glow;
        ctx.beginPath(); ctx.arc(mx, my, m.r, 0, 7); ctx.fill();
      });
      ctx.globalAlpha = 1;

      ctx.save(); ctx.translate(-s.camX, 0);
      // Stone floor + highlight edge
      const fg = ctx.createLinearGradient(0, 440, 0, 520);
      fg.addColorStop(0, p.stoneTop); fg.addColorStop(1, p.stoneBottom);
      ctx.fillStyle = fg; ctx.fillRect(0, 440, lv.len, 80);
      ctx.fillStyle = p.accent; ctx.globalAlpha = 0.28; ctx.fillRect(0, 440, lv.len, 4); ctx.globalAlpha = 1;

      s.plats.forEach(pl => {
        ctx.fillStyle = p.stoneTop; ctx.strokeStyle = '#07090f'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.roundRect(pl.x, pl.y, pl.w, 16, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = p.glow; ctx.globalAlpha = 0.3; ctx.fillRect(pl.x + 6, pl.y + 2, pl.w - 12, 3); ctx.globalAlpha = 1;
      });

      s.enemies.forEach(e => {
        if (e.hp <= 0) return;
        ctx.fillStyle = e.flash > 0 ? '#ffffff' : '#1e293b';
        ctx.beginPath(); ctx.arc(e.x, e.y - 18, 17, 0, 7); ctx.fill();
        ctx.fillStyle = p.bossEye; ctx.beginPath(); ctx.arc(e.x + e.d * 5, e.y - 20, 4, 0, 7); ctx.fill();
      });

      if (s.bossHp > 0) {
        const bg = ctx.createRadialGradient(s.bossX, s.bossY, 12, s.bossX, s.bossY, 96);
        bg.addColorStop(0, p.bossEye + '44'); bg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(s.bossX, s.bossY, 96, 0, 7); ctx.fill();
        ctx.fillStyle = p.bossPrimary; ctx.strokeStyle = '#07090f'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(s.bossX, s.bossY, 44 * lv.scale * 0.72, 60 * lv.scale * 0.72, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = p.bossEye;
        ctx.beginPath(); ctx.arc(s.bossX - 13, s.bossY - 12, 6, 0, 7); ctx.arc(s.bossX + 13, s.bossY - 12, 6, 0, 7); ctx.fill();
      }

      s.spells.forEach(sp => { ctx.fillStyle = '#f8fafc'; ctx.shadowColor = '#7dd3fc'; ctx.shadowBlur = 16; ctx.beginPath(); ctx.arc(sp.x, sp.y, 18, 0, 7); ctx.fill(); ctx.shadowBlur = 0; });
      s.eproj.forEach(bp => { ctx.fillStyle = p.bossEye; ctx.shadowColor = p.bossEye; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(bp.x, bp.y, 10, 0, 7); ctx.fill(); ctx.shadowBlur = 0; });

      // Hero Knight
      ctx.globalAlpha = s.inv > 0 && Math.floor(t * 16) % 2 === 0 ? 0.45 : 1;
      ctx.fillStyle = '#272c3d'; ctx.beginPath(); ctx.roundRect(s.x - 13, s.y - 36, 26, 30, 6); ctx.fill();
      ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(s.x, s.y - 42, 12, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(s.x - 8, s.y - 50); ctx.lineTo(s.x - 12, s.y - 64); ctx.lineTo(s.x - 2, s.y - 52); ctx.fill();
      ctx.beginPath(); ctx.moveTo(s.x + 8, s.y - 50); ctx.lineTo(s.x + 12, s.y - 64); ctx.lineTo(s.x + 2, s.y - 52); ctx.fill();
      ctx.fillStyle = '#07090f'; ctx.beginPath(); ctx.arc(s.x - 4 + s.f * 2, s.y - 42, 3.2, 0, 7); ctx.arc(s.x + 4 + s.f * 2, s.y - 42, 3.2, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;

      if (s.slashT > 0) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.beginPath();
        ctx.arc(s.x + s.f * 24, s.y - 28, 48, s.f > 0 ? -0.9 : 2.2, s.f > 0 ? 0.9 : 4.1); ctx.stroke();
      }
      s.particles.forEach(pt => { ctx.globalAlpha = Math.max(0, pt.life * 2); ctx.fillStyle = pt.col; ctx.beginPath(); ctx.arc(pt.x, pt.y, 3.2, 0, 7); ctx.fill(); });
      ctx.globalAlpha = 1;
      ctx.restore();

      // Atmospheric vignette
      const vig = ctx.createRadialGradient(480, 260, 170, 480, 260, 620);
      vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(2,4,10,0.62)');
      ctx.fillStyle = vig; ctx.fillRect(0, 0, 960, 520);

      // Clean HUD
      ctx.fillStyle = '#f8fafc'; ctx.font = '600 13px system-ui';
      ctx.fillText('Masks: ' + s.hp + '/' + s.maxHp + '   Soul: ' + Math.round(s.soul) + '%   Geo: ' + s.geo, 20, 26);
      if (s.x >= s.arenaLeft - 40 && s.bossHp > 0) {
        ctx.fillStyle = 'rgba(15,23,42,.85)'; ctx.fillRect(620, 18, 310, 12);
        ctx.fillStyle = '#e11d48'; ctx.fillRect(620, 18, 310 * (s.bossHp / s.bossMax), 12);
        ctx.fillStyle = '#f8fafc'; ctx.font = '600 12px system-ui';
        ctx.fillText(lv.boss + ' (' + Math.ceil(s.bossHp) + ')', 620, 46);
      }
      if (s.won || s.lost) {
        ctx.fillStyle = 'rgba(5,7,14,.78)'; ctx.fillRect(0, 0, 960, 520);
        ctx.textAlign = 'center'; ctx.fillStyle = s.won ? '#fde047' : '#fb7185';
        ctx.font = '700 32px Georgia';
        ctx.fillText(s.won ? 'SEAL BROKEN!' : 'FADED INTO SHADE', 480, 240);
        ctx.fillStyle = '#cbd5e1'; ctx.font = '500 15px system-ui';
        ctx.fillText(s.won ? 'Press Next to enter the next realm.' : 'Press Restart to descend again.', 480, 278);
        ctx.textAlign = 'left';
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  </script>
</body>
</html>`;
}

function buildHollowDag(
  id: string,
  inTitle: string,
  inTitleAr: string,
  steps: {
    title: string;
    titleAr: string;
    kind: WorkflowNodeKind;
    subtitle: string;
    params: Record<string, string | number | boolean>;
  }[],
  outTitle: string,
  outTitleAr: string
): { nodes: WorkflowNodeSpec[]; edges: WorkflowEdgeSpec[] } {
  const nodes: WorkflowNodeSpec[] = [
    {
      id: `${id}-in`,
      title: inTitle,
      titleAr: inTitleAr,
      kind: 'input',
      subtitle: 'Story Seed & Biome Spec',
      params: { realms: 20 },
      x: 40,
      y: 120,
    },
  ];
  const edges: WorkflowEdgeSpec[] = [];
  let prev = `${id}-in`;
  steps.forEach((st, i) => {
    const nid = `${id}-s${i + 1}`;
    nodes.push({
      id: nid,
      title: st.title,
      titleAr: st.titleAr,
      kind: st.kind,
      subtitle: st.subtitle,
      params: st.params,
      x: 280 + i * 240,
      y: i % 2 === 0 ? 90 : 165,
    });
    edges.push({ id: `${id}-e${i}`, from: prev, to: nid });
    prev = nid;
  });
  nodes.push({
    id: `${id}-out`,
    title: outTitle,
    titleAr: outTitleAr,
    kind: 'output',
    subtitle: 'Publishable HTML5 + JSON',
    params: { publishReady: true },
    x: 280 + steps.length * 240,
    y: 120,
  });
  edges.push({ id: `${id}-efin`, from: prev, to: `${id}-out` });
  return { nodes, edges };
}

export const HOLLOW_WORKFLOWS: WorkflowTemplate[] = [
  {
    id: 'wf-hollow-full-20',
    category: 'hollow',
    targetDimension: 'hollow',
    title: 'Full Hollow Knight 20-Realm Production Build',
    titleAr: 'إنتاج لعبة هولو نايت 20 مستوى كاملة للنشر',
    subtitle: 'End-to-end gothic metroidvania pipeline with editable story, 20 bosses, lighting VFX, and standalone HTML5 export.',
    subtitleAr: 'خط إنتاج كامل من البداية إلى النهاية مع قصة قابلة للتعديل، 20 زعيماً، إضاءة قوطية، وتصدير HTML5 جاهز للنشر.',
    outputsLabel: '20 Realms · Story CRUD · HTML5',
    actionLabel: 'Produce Hollow Knight 20',
    actionLabelAr: 'إنتاج هولو نايت 20',
    ...buildHollowDag(
      'wf-hk-full',
      'Hallownest Lore Seed',
      'بذرة القصة والممالك',
      [
        {
          title: '20 Gothic Biomes & Lighting',
          titleAr: '20 بيئة قوطية وإضاءة',
          kind: 'light',
          subtitle: 'Arches, shafts, rain & fog',
          params: { biomes: 10, parallax: 3 },
        },
        {
          title: 'Nail, Spells & Charm Notches',
          titleAr: 'المسمار والتعاويذ والتمائم',
          kind: 'character',
          subtitle: 'Double-jump, pogo & focus',
          params: { charms: 8, spells: 3 },
        },
        {
          title: '20 Guardians & HTML5 Pack',
          titleAr: '20 زعيماً وحزمة HTML5',
          kind: 'logic',
          subtitle: 'Publishable & re-producible',
          params: { version: 1 },
        },
      ],
      'Publishable 20-Realm Game',
      'لعبة 20 مستوى جاهزة للنشر'
    ),
    run(project) {
      const edition = generateFullHollowEdition({
        title: 'Hallownest Descent Production',
        skin: 'vessel_pale',
        difficultyMult: 1.0,
        storyPresetId: 'hallownest_classic',
      });
      saveGeneratedHollowGame(edition, { autoPlay: false });
      return {
        project,
        navigateTo: 'hollow',
        hollowGame: edition,
        summary: `Produced publishable 20-Realm Hollow Knight edition "${edition.title}" with editable story & standalone HTML5 build.`,
      };
    },
  },
  {
    id: 'wf-hollow-story-director',
    category: 'hollow',
    targetDimension: 'hollow',
    title: 'Gothic Story & Lore Scenario Director',
    titleAr: 'مخرج قصة وحوارات هولو نايت القابلة للتعديل',
    subtitle: 'Generates a rich 20-chapter underground narrative ready for editing, adding, deleting, or switching presets.',
    subtitleAr: 'يولّد سيناريو قصة غنياً من 20 فصلاً مع إمكانية التعديل والإضافة والحذف والتبديل بين القوالب.',
    outputsLabel: '20 Lore Beats · 3 Story Presets',
    actionLabel: 'Build Story Edition',
    actionLabelAr: 'بناء نسخة القصة',
    ...buildHollowDag(
      'wf-hk-story',
      'Story Arc Preset',
      'اختيار قالب القصة',
      [
        {
          title: 'Chapter Speakers & Dialogues',
          titleAr: 'حوارات الشخصيات الـ 20',
          kind: 'logic',
          subtitle: 'Editable AR/EN story beats',
          params: { beats: 20, editable: true },
        },
        {
          title: 'Intro Cutscene Cards',
          titleAr: 'بطاقات دخول كل مستوى',
          kind: 'camera',
          subtitle: 'Syncs with live runner',
          params: { cutscenes: true },
        },
      ],
      'Editable Story Edition',
      'نسخة قصة قابلة للتعديل'
    ),
    run(project) {
      const edition = generateFullHollowEdition({
        title: 'Chronicles of Pale Ash',
        skin: 'pure_vessel',
        difficultyMult: 0.95,
        storyPresetId: 'hallownest_classic',
      });
      saveGeneratedHollowGame(edition, { autoPlay: false });
      return {
        project,
        navigateTo: 'hollow',
        hollowGame: edition,
        summary: `Created editable 20-chapter story edition "${edition.title}" ready inside Hollow Knight Studio.`,
      };
    },
  },
  {
    id: 'wf-hollow-crimson-silk',
    category: 'hollow',
    targetDimension: 'hollow',
    title: 'Crimson Weaver Action Edition (20 Realms)',
    titleAr: 'نسخة حارسة القرمز السريعة (20 مستوى)',
    subtitle: 'Swift silk-thread campaign with crimson twilight atmosphere and Vow of the Crimson Thread lore.',
    subtitleAr: 'حملة سريعة برداء القرمز وإضاءة شفق حمراء مع قصة عهد خيط القرمز.',
    outputsLabel: 'Crimson Lore · 115% Pace',
    actionLabel: 'Build Crimson 20',
    actionLabelAr: 'بناء نسخة القرمز',
    ...buildHollowDag(
      'wf-hk-crimson',
      'Crimson Thread Hook',
      'عهد خيط القرمز',
      [
        {
          title: 'Crimson Weaver Shell',
          titleAr: 'مظهر حارسة القرمز',
          kind: 'character',
          subtitle: 'High mobility silk loadout',
          params: { skin: 'hornet_crimson' },
        },
        {
          title: 'Twilight Atmospheric Grade',
          titleAr: 'إضاءة الشفق القوطي',
          kind: 'material',
          subtitle: 'Crimson embers & mist',
          params: { diff: 1.15 },
        },
      ],
      'Crimson Publishable Build',
      'نسخة القرمز الجاهزة للنشر'
    ),
    run(project) {
      const edition = generateFullHollowEdition({
        title: 'Crimson Thread · 20 Realms',
        skin: 'hornet_crimson',
        difficultyMult: 1.15,
        storyPresetId: 'crimson_silk',
      });
      saveGeneratedHollowGame(edition, { autoPlay: true, startLevelIndex: 0 });
      return {
        project,
        navigateTo: 'hollow',
        hollowGame: edition,
        summary: `Generated Crimson Thread 20-Realm edition and launched Stage 1!`,
      };
    },
  },
  {
    id: 'wf-hollow-steel-abyss',
    category: 'hollow',
    targetDimension: 'hollow',
    title: 'Steel Soul Abyssal Rush (Hardcore 20)',
    titleAr: 'تحدي روح الفولاذ في الهاوية (20 مستوى)',
    subtitle: 'High-stakes dark void edition tuned at 135% challenge with Echoes of the Abyss narrative.',
    subtitleAr: 'نسخة تحدٍ قصوى بصعوبة 135% وطاقة الفراغ الداكنة مع قصة أصداء الهاوية.',
    outputsLabel: '135% Challenge · Abyss Lore',
    actionLabel: 'Build Steel Soul 20',
    actionLabelAr: 'بناء روح الفولاذ',
    ...buildHollowDag(
      'wf-hk-abyss',
      'Abyssal Seal',
      'ختم الهاوية',
      [
        {
          title: 'Shade Lord Shell',
          titleAr: 'سيد الظلال',
          kind: 'character',
          subtitle: 'Pale void eyes & cloak',
          params: { skin: 'shadow_lord' },
        },
        {
          title: '135% Guardian Tuning',
          titleAr: 'معايرة الزعماء 135%',
          kind: 'physics',
          subtitle: 'Faster phase shifts',
          params: { diff: 1.35 },
        },
      ],
      'Steel Soul Build',
      'نسخة روح الفولاذ'
    ),
    run(project) {
      const edition = generateFullHollowEdition({
        title: 'Echoes of the Abyss · 20',
        skin: 'shadow_lord',
        difficultyMult: 1.35,
        storyPresetId: 'abyss_reborn',
      });
      saveGeneratedHollowGame(edition, { autoPlay: true, startLevelIndex: 0 });
      return {
        project,
        navigateTo: 'hollow',
        hollowGame: edition,
        summary: `Forged Steel Soul 135% Abyssal edition "${edition.title}"!`,
      };
    },
  },
];

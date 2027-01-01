import {
  buildDefaultStoryForGame,
  CUPHEAD_HERO_ROSTER,
  synthesizeCustomCupheadGame,
} from './cupheadCatalog';
import {
  CupheadGameTemplate,
  CupheadHeroStyle,
  CupheadStoryScenario,
} from '../types/cuphead';
import {
  WorkflowEdgeSpec,
  WorkflowNodeKind,
  WorkflowNodeSpec,
  WorkflowTemplate,
} from '../types/workflow';

export const CUSTOM_CUPHEAD_KEY = 'forgeview-cuphead-custom-v1';
export const PENDING_CUPHEAD_OPEN_KEY = 'forgeview-cuphead-open-id-v1';
export const PENDING_CUPHEAD_AUTOPLAY_KEY = 'forgeview-cuphead-autoplay-v1';

export function saveGeneratedCupheadGame(
  game: CupheadGameTemplate,
  options?: { autoPlay?: boolean; startLevelIndex?: number }
): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(CUSTOM_CUPHEAD_KEY);
    const existing = raw ? (JSON.parse(raw) as CupheadGameTemplate[]) : [];
    const deduped = [game, ...existing.filter((g) => g.id !== game.id)].slice(0, 12);
    window.localStorage.setItem(CUSTOM_CUPHEAD_KEY, JSON.stringify(deduped));
    window.localStorage.setItem(PENDING_CUPHEAD_OPEN_KEY, game.id);
    window.localStorage.setItem(
      PENDING_CUPHEAD_AUTOPLAY_KEY,
      options?.autoPlay ? String(options.startLevelIndex ?? 0) : ''
    );
  } catch {
    // ignore storage quota errors
  }
}

export function consumePendingCupheadLaunch(): {
  gameId: string;
  autoPlayIndex: number | null;
} | null {
  if (typeof window === 'undefined') return null;
  try {
    const gameId = window.localStorage.getItem(PENDING_CUPHEAD_OPEN_KEY);
    if (!gameId) return null;
    const rawAuto = window.localStorage.getItem(PENDING_CUPHEAD_AUTOPLAY_KEY);
    window.localStorage.removeItem(PENDING_CUPHEAD_OPEN_KEY);
    window.localStorage.removeItem(PENDING_CUPHEAD_AUTOPLAY_KEY);
    const autoPlayIndex =
      rawAuto && rawAuto !== '' && !Number.isNaN(Number(rawAuto))
        ? Math.max(0, Math.min(39, Number(rawAuto)))
        : null;
    return { gameId, autoPlayIndex };
  } catch {
    return null;
  }
}

export function buildPublishableCupheadHtml(game: CupheadGameTemplate): string {
  const embedded = JSON.stringify({
    id: game.id,
    title: game.title,
    titleAr: game.titleAr,
    heroStyle: game.heroStyle,
    version: game.version ?? 1,
    story: game.story ?? buildDefaultStoryForGame(game.title, game.heroStyle),
    levels: game.levels.map((l) => ({
      levelNumber: l.levelNumber,
      stageTitle: l.stageTitle,
      country: l.country,
      city: l.city,
      scenarioSummary: l.scenarioSummary,
      bossName: l.bossName,
      titleCard: l.titleCard,
      maxHp: l.maxHp,
      speed: l.speed,
      palette: l.palette,
    })),
  }).replace(/<\/script>/gi, '<\\/script>');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${game.title.replace(/</g, '&lt;')} — Playable 40-Course Inkwell Edition</title>
  <style>
    * { box-sizing: border-box; font-family: Georgia, serif; }
    body { margin: 0; background: #14110f; color: #fffdf5; display: flex; flex-direction: column; align-items: center; min-height: 100vh; padding: 16px; }
    header { max-width: 960px; width: 100%; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 12px; border-bottom: 2px solid #facc15; padding-bottom: 10px; }
    h1 { margin: 0; font-size: 20px; color: #fef08a; }
    .bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    select, button { padding: 7px 12px; border-radius: 6px; border: 1px solid #facc15; background: #292524; color: #fffdf5; font-size: 13px; cursor: pointer; }
    button.play { background: #dc2626; border-color: #ef4444; font-weight: bold; }
    canvas { width: 100%; max-width: 960px; border: 3px solid #facc15; border-radius: 10px; background: #1c1917; display: block; }
    .story { max-width: 960px; width: 100%; margin-top: 12px; background: #1c1917; border: 1px solid #44403c; border-radius: 8px; padding: 12px 16px; font-size: 13px; line-height: 1.5; }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>${game.title.replace(/</g, '&lt;')}</h1>
      <div id="hud" style="font-size:12px;color:#e7e5e4;margin-top:4px;">${game.levels.length} World Courses · Ready</div>
    </div>
    <div class="bar">
      <select id="lv"></select>
      <button class="play" id="restart">Restart Course</button>
    </div>
  </header>
  <canvas id="c" width="960" height="500"></canvas>
  <div class="story" id="storyBox"></div>
  <script>
    const GAME = ${embedded};
    const sel = document.getElementById('lv');
    GAME.levels.forEach((l, i) => {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = l.stageTitle + ' (' + (l.country || '') + ') — ' + l.bossName;
      sel.appendChild(opt);
    });
    const storyBox = document.getElementById('storyBox');
    storyBox.innerHTML = '<strong>' + GAME.story.storyTitle + '</strong>: ' + GAME.story.premise + '<br/><em>A/D Move · Space Jump & Pink Parry · Hit Puzzle Nodes 1→2→3, Collect World Relics, and Defeat Boss!</em>';

    const c = document.getElementById('c');
    const ctx = c.getContext('2d');
    const hud = document.getElementById('hud');
    const keys = {};
    addEventListener('keydown', e => keys[e.code] = true);
    addEventListener('keyup', e => keys[e.code] = false);

    function playBeep(freq, dur, type) {
      try {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type || 'triangle'; o.frequency.value = freq;
        g.gain.setValueAtTime(0.08, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
        o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
        setTimeout(() => ac.close().catch(() => {}), dur * 1000 + 80);
      } catch {}
    }

    const SHOT_STYLE = {
      peashooter: { col: '#38bdf8', rate: 0.14, dmg: 15, spd: 660, spread: 1 },
      spread: { col: '#ef4444', rate: 0.18, dmg: 9, spd: 580, spread: 3 },
      chaser: { col: '#10b981', rate: 0.16, dmg: 12, spd: 540, spread: 1 },
      lobber: { col: '#a855f7', rate: 0.24, dmg: 24, spd: 460, spread: 1 },
      roundabout: { col: '#06b6d4', rate: 0.18, dmg: 18, spd: 600, spread: 2 },
      laser_rail: { col: '#facc15', rate: 0.20, dmg: 28, spd: 860, spread: 1 },
      plasma_mortar: { col: '#f97316', rate: 0.28, dmg: 34, spd: 520, spread: 1 }
    };

    let idx = 0, px = 120, py = 420, vy = 0, onG = true, hp = 3, inv = 0, camX = 0, zone = 'course';
    let worldLen = 4000, arenaLeft = 3040, bossGate = 3140;
    let bhp = 500, bmax = 500, t = 0, bullets = [], eproj = [], sparks = [], fcd = 0, acd = 1, relicT = 0;
    let plats = [], pits = [], spikes = [], mobs = [], coins = [], puzzleNodes = [], puzzleSolved = false;
    const fxDrops = Array.from({ length: 28 }, (_, i) => ({ x: i * 37, y: (i * 53) % 410, sp: 40 + (i % 5) * 18 }));

    function load(i) {
      idx = i;
      const lv = GAME.levels[i];
      worldLen = (3600 + lv.levelNumber * 50) * 10;
      arenaLeft = worldLen - 960;
      bossGate = arenaLeft + 100;
      px = 120; py = 420; vy = 0; onG = true; hp = 3; inv = 0; camX = 0; zone = 'course';
      bhp = lv.maxHp; bmax = lv.maxHp; bullets = []; eproj = []; sparks = []; t = 0; relicT = 0;
      plats = []; pits = []; spikes = []; mobs = []; coins = []; puzzleSolved = false;
      const segs = 50;
      const spanW = (arenaLeft - 520) / segs;
      for (let s = 0; s < segs; s++) {
        const sx = Math.round(420 + s * spanW);
        pits.push({ x: sx, w: 115 });
        plats.push({ x: sx + 12, y: 342, w: 96 }, { x: sx + 220, y: 315, w: 120 });
        spikes.push({ x: sx + 250, w: 68, active: true });
        mobs.push({ x: sx + 340, minX: sx + 260, maxX: sx + 430, dir: 1, hp: 45 + lv.levelNumber * 3 });
        coins.push({ x: sx + 55, y: 300, got: false, relic: s % 8 === 2 }, { x: sx + 280, y: 270, got: false, relic: false });
      }
      puzzleNodes = [
        { n: 1, x: 1160, y: 255, lit: false },
        { n: 2, x: 1410, y: 225, lit: false },
        { n: 3, x: 1680, y: 255, lit: false }
      ];
    }
    sel.onchange = () => load(Number(sel.value));
    document.getElementById('restart').onclick = () => load(Number(sel.value));
    load(0);

    let last = performance.now();
    function loop(now) {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const lv = GAME.levels[idx];
      const st = SHOT_STYLE[lv.signatureShot || 'peashooter'] || SHOT_STYLE.peashooter;
      if (hp > 0 && bhp > 0) {
        t += dt;
        inv = Math.max(0, inv - dt);
        relicT = Math.max(0, relicT - dt);
        if (keys['KeyA'] || keys['ArrowLeft']) px -= 300 * dt;
        if (keys['KeyD'] || keys['ArrowRight']) px += 300 * dt;
        if ((keys['Space'] || keys['KeyW'] || keys['ArrowUp']) && onG) { vy = -580; onG = false; playBeep(420, 0.12, 'sine'); }
        const prevY = py;
        vy += 1420 * dt; py += vy * dt;
        let landed = false;
        if (vy >= 0) {
          for (const pl of plats) {
            if (px >= pl.x - 10 && px <= pl.x + pl.w + 10 && prevY <= pl.y + 8 && py >= pl.y) {
              py = pl.y; vy = 0; onG = true; landed = true; break;
            }
          }
        }
        const inPit = pits.find(pt => px > pt.x + 12 && px < pt.x + pt.w - 12);
        if (!landed && !inPit && py >= 420) { py = 420; vy = 0; onG = true; }
        else if (!landed && inPit && py > 465) {
          if (inv <= 0) { hp = Math.max(0, hp - 1); inv = 1.3; playBeep(140, 0.2, 'sawtooth'); }
          px = inPit.x - 40; py = 400; vy = -200;
        }
        px = Math.max(zone === 'boss' ? arenaLeft + 34 : 30, Math.min(worldLen - 220, px));
        if (zone === 'course' && px >= bossGate) { zone = 'boss'; playBeep(220, 0.45, 'sawtooth'); }
        const targetCam = zone === 'boss' ? arenaLeft : Math.max(0, Math.min(arenaLeft, px - 320));
        camX += (targetCam - camX) * Math.min(1, dt * 8);

        for (const sp of spikes) {
          if (sp.active && px > sp.x + 6 && px < sp.x + sp.w - 6 && py > 400 && inv <= 0) {
            hp = Math.max(0, hp - 1); inv = 1.2; playBeep(150, 0.2, 'square');
          }
        }
        for (const co of coins) {
          if (!co.got && Math.hypot(px - co.x, (py - 22) - co.y) < 28) {
            co.got = true;
            if (co.relic) { relicT = 10; playBeep(860, 0.16, 'triangle'); }
            else playBeep(680, 0.1, 'sine');
          }
        }
        for (const m of mobs) {
          m.x += m.dir * 85 * dt;
          if (m.x < m.minX || m.x > m.maxX) m.dir *= -1;
          if (Math.hypot(px - m.x, (py - 20) - 400) < 28 && inv <= 0) {
            hp = Math.max(0, hp - 1); inv = 1.2; playBeep(150, 0.2, 'square');
          }
        }

        fcd -= dt;
        if (fcd <= 0) {
          fcd = st.rate * (relicT > 0 ? 0.68 : 1);
          const dmg = Math.round(st.dmg * (relicT > 0 ? 1.35 : 1));
          if (st.spread === 3) {
            [-140, 0, 140].forEach(sy => bullets.push({ x: px + 22, y: py - 24, vx: st.spd, vy: sy, dmg }));
          } else if (st.spread === 2) {
            bullets.push({ x: px + 22, y: py - 24, vx: st.spd, vy: -40, dmg }, { x: px + 22, y: py - 24, vx: st.spd, vy: 40, dmg });
          } else {
            bullets.push({ x: px + 22, y: py - 24, vx: st.spd, vy: lv.signatureShot === 'lobber' ? -180 : 0, dmg, grav: lv.signatureShot === 'lobber' });
          }
        }
        if (zone === 'boss') {
          acd -= dt;
          if (acd <= 0) {
            acd = Math.max(0.65, 1.4 / lv.speed);
            eproj.push({ x: worldLen - 190, y: 260 + Math.sin(t * 2) * 90, vx: -270 * lv.speed, vy: (py - 280) * 0.4, pink: Math.random() < 0.3 });
          }
        }
        const bx = worldLen - 170, by = 290 + Math.sin(t * 2.2) * 45;
        bullets = bullets.filter(b => {
          b.x += b.vx * dt;
          if (b.grav) { b.vy += 650 * dt; b.y += b.vy * dt; if (b.y > 416) { b.y = 416; b.vy = -260; } }
          else b.y += b.vy * dt;
          for (const pn of puzzleNodes) {
            if (!pn.lit && Math.hypot(b.x - pn.x, b.y - pn.y) < 26) {
              const expected = puzzleNodes.filter(k => k.lit).length + 1;
              if (pn.n === expected) {
                pn.lit = true; playBeep(520 + pn.n * 120, 0.14, 'triangle');
                if (pn.n === 3) { puzzleSolved = true; spikes.forEach(s => s.active = false); hp = Math.min(5, hp + 1); }
              } else {
                puzzleNodes.forEach(k => k.lit = false); playBeep(190, 0.12, 'sawtooth');
              }
              sparks.push({ x: pn.x, y: pn.y, l: 0.3 }); return false;
            }
          }
          for (const m of mobs) {
            if (Math.hypot(b.x - m.x, b.y - 400) < 26) { m.hp -= b.dmg; sparks.push({ x: b.x, y: b.y, l: 0.3 }); return false; }
          }
          if (zone === 'boss' && Math.hypot(b.x - bx, b.y - by) < 55) { bhp = Math.max(0, bhp - b.dmg); return false; }
          return b.x < camX + 980;
        });
        mobs = mobs.filter(m => m.hp > 0);
        eproj = eproj.filter(p => {
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (Math.hypot(p.x - px, p.y - (py - 24)) < 24) {
            if (p.pink && !onG) { vy = -460; bhp = Math.max(0, bhp - 35); playBeep(620, 0.15, 'sine'); return false; }
            if (inv <= 0) { hp = Math.max(0, hp - 1); inv = 1.2; playBeep(140, 0.2, 'square'); }
            return false;
          }
          return p.x > camX - 40 && p.y < 460;
        });
        sparks = sparks.filter(s => (s.l -= dt) > 0);
      }
      const g = ctx.createLinearGradient(0, 0, 0, 420);
      g.addColorStop(0, lv.palette.skyTop); g.addColorStop(1, lv.palette.skyBottom || lv.palette.skyTop);
      ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 420);
      fxDrops.forEach(d => {
        const fxX = (d.x - camX * 0.25 + t * d.sp) % 960;
        const fxY = (d.y + t * d.sp * 0.6) % 415;
        ctx.fillStyle = lv.palette.bossAccent || '#fde68a';
        ctx.globalAlpha = 0.35;
        ctx.fillRect(fxX < 0 ? fxX + 960 : fxX, fxY, 4, 4);
      });
      ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(-camX, 0);
      ctx.fillStyle = lv.palette.floorTop; ctx.fillRect(0, 420, worldLen, 80);
      pits.forEach(pt => { ctx.fillStyle = '#0ea5e9'; ctx.fillRect(pt.x, 420, pt.w, 80); });
      plats.forEach(pl => { ctx.fillStyle = lv.palette.bossAccent || '#eab308'; ctx.fillRect(pl.x, pl.y, pl.w, 14); });
      spikes.forEach(sp => { ctx.fillStyle = sp.active ? '#f97316' : '#475569'; ctx.fillRect(sp.x, sp.active ? 402 : 414, sp.w, sp.active ? 18 : 6); });
      coins.forEach(co => {
        if (!co.got) {
          ctx.fillStyle = co.relic ? '#38bdf8' : '#facc15';
          ctx.beginPath(); ctx.arc(co.x, co.y, co.relic ? 13 : 10, 0, Math.PI * 2); ctx.fill();
        }
      });
      puzzleNodes.forEach(pn => {
        ctx.fillStyle = pn.lit ? '#10b981' : '#f43f5e';
        ctx.beginPath(); ctx.arc(pn.x, pn.y, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(String(pn.n), pn.x, pn.y + 4);
      });
      mobs.forEach(m => {
        ctx.fillStyle = lv.palette.bossSecondary || '#ef4444';
        ctx.beginPath(); ctx.arc(m.x, 400, 18, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = lv.palette.bossPrimary; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(worldLen - 170, 290 + Math.sin(t * 2.2) * 45, 50, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = relicT > 0 ? '#fef08a' : '#fffdf7'; ctx.beginPath(); ctx.arc(px, py - 22, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = st.col; bullets.forEach(b => { ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill(); });
      eproj.forEach(p => { ctx.fillStyle = p.pink ? '#f472b6' : '#f97316'; ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.fill(); });
      sparks.forEach(s => { ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(s.x, s.y, 14, 0, Math.PI * 2); ctx.fill(); });
      ctx.restore();
      const pct = Math.min(100, Math.round((px / bossGate) * 100));
      hud.textContent = lv.stageTitle + ' (' + (lv.country || '') + ') | Weapon: ' + (lv.signatureShot || 'peashooter') + ' | Puzzle: ' + (puzzleSolved ? 'SOLVED' : puzzleNodes.filter(k => k.lit).length + '/3') + ' | Course: ' + pct + '% | HP: ' + hp + ' | Boss HP: ' + bhp + '/' + bmax + (bhp <= 0 ? ' — KNOCKOUT!' : hp <= 0 ? ' — TRY AGAIN' : '');
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  </script>
</body>
</html>`;
}

export function generateFullCupheadEdition(opts: {
  title?: string;
  prompt?: string;
  heroStyle?: CupheadHeroStyle;
  difficultyMult?: number;
  customStory?: CupheadStoryScenario;
  version?: number;
}): CupheadGameTemplate {
  return synthesizeCustomCupheadGame(opts);
}

interface DagCupheadStep {
  title: string;
  titleAr: string;
  kind: WorkflowNodeKind;
  subtitle: string;
  params: Record<string, string | number | boolean>;
}

function buildCupheadDag(
  wfId: string,
  inputTitle: string,
  inputTitleAr: string,
  steps: [DagCupheadStep, DagCupheadStep, DagCupheadStep],
  outputTitle: string,
  outputTitleAr: string
): { nodes: WorkflowNodeSpec[]; edges: WorkflowEdgeSpec[] } {
  const [a, b, c] = steps;
  const inId = `${wfId}-in`;
  const aid = `${wfId}-n1`;
  const bid = `${wfId}-n2`;
  const cid = `${wfId}-n3`;
  const outId = `${wfId}-out`;
  return {
    nodes: [
      {
        id: inId,
        title: inputTitle,
        titleAr: inputTitleAr,
        kind: 'input',
        subtitle: '40-Level Inkwell Spec',
        params: { stages: 40, acts: 8 },
        x: 36,
        y: 120,
      },
      { id: aid, ...a, x: 256, y: 52 },
      { id: bid, ...b, x: 486, y: 120 },
      { id: cid, ...c, x: 716, y: 52 },
      {
        id: outId,
        title: outputTitle,
        titleAr: outputTitleAr,
        kind: 'output',
        subtitle: 'Publishable Cuphead Build',
        params: { target: 'cuphead', stages: 40 },
        x: 940,
        y: 120,
      },
    ],
    edges: [
      { id: `${wfId}-e1`, from: inId, to: aid },
      { id: `${wfId}-e2`, from: aid, to: bid },
      { id: `${wfId}-e3`, from: bid, to: cid },
      { id: `${wfId}-e4`, from: cid, to: outId },
    ],
  };
}

export const CUPHEAD_WORKFLOWS: WorkflowTemplate[] = [
  {
    id: 'wf-cuphead-full-production',
    category: 'cuphead',
    targetDimension: 'cuphead',
    title: 'Full Cuphead 40-Level Game (Start-to-Finish)',
    titleAr: 'بناء لعبة كاب هيد 40 مستوى كاملة (من البداية للنهاية)',
    subtitle: 'Builds all 40 bosses (20 legends + 20 classics), 8-act editable story, weapons, 1930s VFX & publishable HTML5.',
    subtitleAr: 'يبني 40 زعيماً ومستوى (20 أسطورة + 20 زعيماً كلاسيكياً)، قصة قابلة للتعديل من 8 فصول، جرافيك الثلاثينيات وإصدار جاهز للنشر.',
    outputsLabel: '40 Bosses · 8 Story Acts · Publishable Build',
    actionLabel: 'Build & Open Cuphead',
    actionLabelAr: 'بناء وتشغيل كاب هيد',
    ...buildCupheadDag(
      'wf-cup-full',
      '1930s Inkwell Brief',
      'تصميم كاب هيد',
      [
        {
          title: '40 Rubber-Hose Bosses',
          titleAr: '40 زعيماً بأسلوب 1930',
          kind: 'character',
          subtitle: '3 Phases · Unique silhouettes',
          params: { hero: 'cup_red', bosses: 40 },
        },
        {
          title: 'Editable 8-Act Story',
          titleAr: 'سيناريو قصة قابل للتعديل',
          kind: 'logic',
          subtitle: 'Pact, Beats & Epilogue',
          params: { storyActs: 8, editable: true },
        },
        {
          title: 'Jazz Audio & Film Grain',
          titleAr: 'مؤثرات جاز وتوهج فيلمي',
          kind: 'audio',
          subtitle: 'Parry, EX Super & Knockout',
          params: { filmVfx: true, sfx: true },
        },
      ],
      'Playable 40-Stage Build',
      'نسخة 40 مستوى جاهزة للنشر'
    ),
    run(project, _current2D, overrides) {
      const heroMatch = CUPHEAD_HERO_ROSTER.find((h) => h.id === overrides?.hero);
      const hero: CupheadHeroStyle = heroMatch?.id ?? 'cup_red';
      const game = generateFullCupheadEdition({
        title: 'Inkwell Grand Production (40 Bosses)',
        heroStyle: hero,
        difficultyMult: 1,
      });
      saveGeneratedCupheadGame(game, { autoPlay: false });
      return {
        project,
        navigateTo: 'cuphead',
        cupheadGame: game,
        summary: `Built publishable 40-level Cuphead-style edition "${game.title}" with 8 editable story acts & 1930s VFX.`,
      };
    },
  },
  {
    id: 'wf-cuphead-story-director',
    category: 'cuphead',
    targetDimension: 'cuphead',
    title: 'Interactive Story & Boss Cutscene Director',
    titleAr: 'مخرج القصة والسيناريو القابل للتعديل',
    subtitle: 'Generates a narrative-rich 40-boss campaign with editable chapters & title cards.',
    subtitleAr: 'يولّد حملة من 40 زعيماً مع سيناريو قصة تفاعلي قابل للتعديل والحذف والإضافة.',
    outputsLabel: '8 Story Chapters · Boss Dialogues',
    actionLabel: 'Create Story Campaign',
    actionLabelAr: 'توليد حملة القصة',
    ...buildCupheadDag(
      'wf-cup-story',
      'Velvet Casino Hook',
      'فكرة القصة والميثاق',
      [
        {
          title: 'Villain Pact Script',
          titleAr: 'صياغة ميثاق الشيطان',
          kind: 'logic',
          subtitle: '40 Soul Contracts arc',
          params: { acts: 8 },
        },
        {
          title: 'Chapter Cutscene Cards',
          titleAr: 'بطاقات سينمائية للفصول',
          kind: 'camera',
          subtitle: 'Skippable 1930s intros',
          params: { titleCards: true },
        },
        {
          title: 'Victory Epilogue',
          titleAr: 'خاتمة الانتصار الكرتونية',
          kind: 'output',
          subtitle: 'Saves editable story JSON',
          params: { editable: true },
        },
      ],
      'Editable Story Edition',
      'إصدار قصة قابل للتعديل'
    ),
    run(project) {
      const game = generateFullCupheadEdition({
        title: 'Velvet Inkwell Chronicles (40)',
        heroStyle: 'chalice_gold',
        difficultyMult: 0.95,
      });
      saveGeneratedCupheadGame(game, { autoPlay: false });
      return {
        project,
        navigateTo: 'cuphead',
        cupheadGame: game,
        summary: `Generated story-driven 40-level Cuphead edition "${game.title}" ready for chapter editing.`,
      };
    },
  },
  {
    id: 'wf-cuphead-act1-meadow',
    category: 'cuphead',
    targetDimension: 'cuphead',
    title: 'Quick Launch: Act I Meadow Showdown',
    titleAr: 'تشغيل فوري: معركة الفصل الأول',
    subtitle: 'Builds a fresh 40-level campaign and jumps directly into Stage 1 Boss.',
    subtitleAr: 'يبني نسخة جديدة من 40 مستوى ويدخل مباشرة في مواجهة الزعيم الأول.',
    outputsLabel: 'Instant Boss Fight · Stage 1/40',
    actionLabel: 'Play Stage 1 Now',
    actionLabelAr: 'العب الزعيم 1 الآن',
    ...buildCupheadDag(
      'wf-cup-act1',
      'Meadow Stage Seed',
      'بداية المرج الكرتوني',
      [
        {
          title: 'Laurel & Hardy Opening Boss',
          titleAr: 'لوريل وهاردي والزعماء',
          kind: 'character',
          subtitle: 'Sky rain & laser sweeps',
          params: { startStage: 1 },
        },
        {
          title: 'Peashooter + Spread',
          titleAr: 'سلاح البازلاء والمتشعب',
          kind: 'prop',
          subtitle: 'Pink parry charges EX',
          params: { autoFire: true },
        },
        {
          title: 'Inkwell Film Filter',
          titleAr: 'فلتر ثلاثينيات القرن الماضي',
          kind: 'light',
          subtitle: 'Vignette + sepia grain',
          params: { grain: true },
        },
      ],
      'Live Stage 1 Fight',
      'قتال الزعيم الأول مباشرة'
    ),
    run(project) {
      const game = generateFullCupheadEdition({
        title: 'Meadow Panic 40-Boss Run',
        heroStyle: 'cup_red',
        difficultyMult: 1,
      });
      saveGeneratedCupheadGame(game, { autoPlay: true, startLevelIndex: 0 });
      return {
        project,
        navigateTo: 'cuphead',
        cupheadGame: game,
        summary: 'Launched directly into Stage 1 of your fresh 40-level Cuphead campaign!',
      };
    },
  },
  {
    id: 'wf-cuphead-act4-inferno',
    category: 'cuphead',
    targetDimension: 'cuphead',
    title: 'Expert Mode: King Dice & Devil (40 Stages)',
    titleAr: 'وضع الخبير: ملك النرد والشيطان (40 مستوى)',
    subtitle: 'High-intensity 125% boss rush tuned for S-rank mastery and rapid parrying.',
    subtitleAr: 'حملة خبير بصعوبة 125% مع هجمات مكثفة لمواجهة ملك النرد والشيطان النهائي.',
    outputsLabel: 'Expert 125% · 40 Stages',
    actionLabel: 'Build Expert 40',
    actionLabelAr: 'بناء وضع الخبير',
    ...buildCupheadDag(
      'wf-cup-expert',
      'Nightmare Contract',
      'تحدي الصعوبة القصوى',
      [
        {
          title: 'Midnight Blue Loadout',
          titleAr: 'شخصية ماغمان الليلية',
          kind: 'character',
          subtitle: '125% Boss HP & speed',
          params: { hero: 'mug_blue', difficulty: 1.25 },
        },
        {
          title: 'King Dice & Devil AI',
          titleAr: 'ذكاء الزعماء النهائيين',
          kind: 'logic',
          subtitle: 'Phase 3 frenzy lasers',
          params: { expert: true },
        },
        {
          title: 'Knockout Rank System',
          titleAr: 'نظام تقييم A+ و الضربة القاضية',
          kind: 'output',
          subtitle: 'Tracks parries & clear time',
          params: { rank: 'A+' },
        },
      ],
      'Expert 40 Edition',
      'نسخة الخبير الجاهزة'
    ),
    run(project) {
      const game = generateFullCupheadEdition({
        title: 'Inferno Midnight 40 (Expert)',
        heroStyle: 'mug_blue',
        difficultyMult: 1.25,
      });
      saveGeneratedCupheadGame(game, { autoPlay: true, startLevelIndex: 38 });
      return {
        project,
        navigateTo: 'cuphead',
        cupheadGame: game,
        summary: 'Generated Expert 125% 40-Level Cuphead game and jumped to Stage 39 (King Dice)!',
      };
    },
  },
];

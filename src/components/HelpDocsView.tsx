import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  FlaskConical,
  Gamepad2,
  Keyboard,
  Layers,
  Lightbulb,
  Play,
  RotateCcw,
  Rocket,
  Sparkles,
  Zap,
} from 'lucide-react';
import { createCameraEntity, createCharacterEntity, createLightEntity, createPropEntity, makeUid } from '../data/forgePresets';
import {
  BEGINNER_GLOSSARY,
  GUIDE_CHAPTERS,
  WORKED_EXAMPLES,
  type WorkedExampleSpec,
} from '../data/helpCurriculum';
import { DEFAULT_PHYSICS_CONFIG, WORKFLOW_TEMPLATES } from '../data/workflowCatalog';
import { ForgeProject, Language, LogicRule, WorkspaceTab } from '../types/forge';

interface HelpDocsViewProps {
  project: ForgeProject;
  language: Language;
  onCommitProject: (updater: (prev: ForgeProject) => ForgeProject) => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onPlayInEditor: () => void;
}

type HelpSubTab = 'guide' | 'simulation' | 'examples';

function GuideIllustration({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div className="w-full aspect-[16/9] rounded-xl bg-gradient-to-br from-[#EFF6FF] via-[#F8FAFC] to-[#E2E8F0] border border-[#D8DCE3] flex flex-col items-center justify-center p-6 text-center gap-2">
        <BookOpen className="w-8 h-8 text-[#2563EB]" />
        <p className="text-xs font-medium text-[#374151] max-w-md">{alt}</p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-hidden rounded-xl border border-[#E2E5EA] bg-[#F8FAFC]">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full max-h-[380px] object-contain bg-white"
      />
    </div>
  );
}

export function HelpDocsView({
  language,
  onCommitProject,
  onNavigateTab,
  onPlayInEditor,
}: HelpDocsViewProps) {
  const isAr = language === 'ar';
  const [subTab, setSubTab] = useState<HelpSubTab>('guide');
  const [chapterIdx, setChapterIdx] = useState(0);
  const [glossarySearch, setGlossarySearch] = useState('');
  const [notice, setNotice] = useState('');

  // Interactive Training Simulation Lab state
  const [simStep, setSimStep] = useState(0);
  const [simMood, setSimMood] = useState<'daylight' | 'cyberpunk' | 'sunset'>('daylight');
  const [simGravity, setSimGravity] = useState(9.8);
  const [simJumpForce, setSimJumpForce] = useState(9.2);
  const [simBounciness, setSimBounciness] = useState(0.2);
  const [simHasEnemy, setSimHasEnemy] = useState(true);
  const [simHasCoin, setSimHasCoin] = useState(true);
  const [simRuleTrigger, setSimRuleTrigger] = useState<'on_collect' | 'on_jump'>('on_collect');
  const [simSignalHot, setSimSignalHot] = useState(false);

  // Live 2D canvas-like physics simulation coordinates (normalized stage X: 40..640, Y height above floor >= 0)
  const [heroX, setHeroX] = useState(110);
  const [heroY, setHeroY] = useState(0);
  const [heroScore, setHeroScore] = useState(0);
  const [coinCollected, setCoinCollected] = useState(false);
  const [enemyX, setEnemyX] = useState(430);
  const [simLog, setSimLog] = useState('');

  const simRef = useRef({
    x: 110,
    y: 0,
    vx: 0,
    vy: 0,
    grounded: true,
    t: 0,
    collected: false,
  });

  // Update simulation loop cleanly with requestAnimationFrame
  useEffect(() => {
    if (subTab !== 'simulation') return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const s = simRef.current;
      s.t += dt;

      // Move horizontally smoothly when velocity active
      if (Math.abs(s.vx) > 0.1) {
        s.x = Math.max(55, Math.min(585, s.x + s.vx * dt));
        s.vx *= 0.92;
      }

      // Gravity & parabolic jump
      if (!s.grounded || s.y > 0 || s.vy > 0) {
        s.vy -= simGravity * 24 * dt;
        s.y += s.vy * dt;
        if (s.y <= 0) {
          s.y = 0;
          if (simBounciness > 0.12 && s.vy < -55) {
            s.vy = -s.vy * Math.min(0.82, simBounciness);
            s.grounded = false;
          } else {
            s.vy = 0;
            s.grounded = true;
          }
        }
      }

      // Coin pickup collision at x ~ 315, y ~ 70
      if (simHasCoin && !s.collected && Math.hypot(s.x - 315, s.y - 68) < 42) {
        s.collected = true;
        setCoinCollected(true);
        setHeroScore((sc) => sc + 100);
        if (simRuleTrigger === 'on_collect') {
          setSimSignalHot(true);
          window.setTimeout(() => setSimSignalHot(false), 750);
          setSimLog(
            isAr
              ? 'تم جمع العملة! اشتغل حدث on_collect وأضاف +100 نقطة.'
              : 'Coin collected! on_collect trigger fired -> +100 Score.'
          );
        }
      }

      // Patrol enemy oscillation
      const nextEnemyX = 450 + Math.sin(s.t * 1.9) * 85;
      setHeroX(s.x);
      setHeroY(s.y);
      setEnemyX(nextEnemyX);

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [subTab, simGravity, simBounciness, simHasCoin, simRuleTrigger, isAr]);

  const triggerSimJump = () => {
    const s = simRef.current;
    if (s.grounded) {
      s.vy = simJumpForce * 28;
      s.vx = 140;
      s.grounded = false;
      if (simRuleTrigger === 'on_jump') {
        setSimSignalHot(true);
        window.setTimeout(() => setSimSignalHot(false), 750);
        setHeroScore((sc) => sc + 25);
        setSimLog(
          isAr
            ? 'قفزة ناجحة! اشتغل حدث on_jump وأضاف +25 نقطة.'
            : 'Jump triggered! on_jump rule fired -> +25 Score.'
        );
      }
    }
  };

  const nudgeHero = (dir: -1 | 1) => {
    simRef.current.vx = dir * 210;
  };

  const resetTrainingSim = () => {
    simRef.current = { x: 110, y: 0, vx: 0, vy: 0, grounded: true, t: 0, collected: false };
    setHeroX(110);
    setHeroY(0);
    setCoinCollected(false);
    setHeroScore(0);
    setSimLog('');
  };

  // Theoretical peak height formula H = v^2 / (2g) scaled to meters
  const estimatedPeakMeters = Number(
    ((simJumpForce * simJumpForce) / (2 * Math.max(1, simGravity))).toFixed(2)
  );

  const deployTrainingSandboxToReal3D = () => {
    onCommitProject((prev) => {
      const matCobalt = prev.materials[0]?.id ?? 'mat-cobalt';
      const matStone = prev.materials[1]?.id ?? matCobalt;
      const matGold = prev.materials[4]?.id ?? matCobalt;

      const hero = createCharacterEntity('explorer', 1, matCobalt);
      hero.role = 'player';
      hero.name = 'Training Hero';
      hero.jumpForce = simJumpForce;
      hero.moveSpeed = 5.5;
      hero.transform.position = [-3, 0, 3];

      const cam = createCameraEntity(2);
      cam.name = 'Training Follow Cam';
      cam.cameraMode = 'follow';
      cam.fov = 56;
      cam.transform.position = [0, 5.2, 10];

      const sun = createLightEntity(3);
      sun.lightKind = 'directional';
      sun.name = 'Training Sun';
      sun.color = simMood === 'sunset' ? '#FDBA74' : simMood === 'cyberpunk' ? '#38BDF8' : '#FFF7ED';
      sun.intensity = 2.0;
      sun.transform.position = [8, 12, 6];

      const plat = createPropEntity('platform', 4, matStone);
      plat.name = 'Training Jump Pad';
      plat.transform.position = [0, 0.9, 0];

      const entities = [hero, cam, sun, plat];

      if (simHasCoin) {
        const coin = createPropEntity('coin', 5, matGold);
        coin.name = 'Training Gold Coin';
        coin.collectible = true;
        coin.scoreValue = 100;
        coin.transform.position = [0, 1.75, 0];
        entities.push(coin);
      }

      if (simHasEnemy) {
        const enemy = createCharacterEntity('robot', 6, matStone);
        enemy.name = 'Training Patrol Bot';
        enemy.role = 'enemy';
        enemy.patrol = true;
        enemy.patrolRadius = 2.6;
        enemy.accentColor = '#EF4444';
        enemy.transform.position = [3.5, 0, -2];
        entities.push(enemy);
      }

      const rule: LogicRule = {
        id: makeUid('rule'),
        name: 'Training Rule Bonus',
        enabled: true,
        trigger: simRuleTrigger === 'on_collect' ? 'on_collect' : 'on_key_press',
        triggerParam: simRuleTrigger === 'on_collect' ? '' : 'Space',
        action: 'show_message',
        targetEntityId: hero.id,
        actionValue:
          simRuleTrigger === 'on_collect'
            ? 'Training Goal Collected! Great job!'
            : 'Jump Rule Active!',
      };

      const skyColor =
        simMood === 'cyberpunk' ? '#0F172A' : simMood === 'sunset' ? '#FDE7CC' : '#DBEAFE';
      const groundColor =
        simMood === 'cyberpunk' ? '#1E293B' : simMood === 'sunset' ? '#D6D3D1' : '#E2E8F0';

      return {
        ...prev,
        name: 'My Training Game Stage',
        skyColor,
        groundColor,
        fogDensity: simMood === 'cyberpunk' ? 0.02 : simMood === 'sunset' ? 0.01 : 0,
        ambientIntensity: simMood === 'cyberpunk' ? 0.55 : 0.9,
        activeCameraId: cam.id,
        entities,
        logicRules: [rule],
        physics: {
          ...DEFAULT_PHYSICS_CONFIG,
          gravity: simGravity,
          jumpMultiplier: Number((simJumpForce / 9.2).toFixed(2)),
          bounciness: simBounciness,
        },
        updatedAt: new Date().toISOString().slice(0, 10),
      };
    });
    setNotice(
      isAr
        ? 'تم نقل مرحلة التدريب إلى المحرر ثلاثي الأبعاد وتشغيلها!'
        : 'Deployed your Training Simulation level straight into the 3D Editor Play Mode!'
    );
    onPlayInEditor();
  };

  const runWorkedExample = (ex: WorkedExampleSpec, playAfter: boolean) => {
    onCommitProject((prev) => {
      let current = prev;
      for (const id of ex.workflowIds) {
        const wf = WORKFLOW_TEMPLATES.find((w) => w.id === id);
        if (wf) {
          current = wf.run(current).project;
        }
      }
      return {
        ...current,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
    });
    setNotice(
      isAr
        ? `تم تطبيق المثال "${ex.titleAr}" بنجاح.`
        : `Loaded example "${ex.title}" into your 3D project.`
    );
    if (playAfter) {
      onPlayInEditor();
    } else {
      onNavigateTab('editor');
    }
  };

  const activeChapter = GUIDE_CHAPTERS[chapterIdx] ?? GUIDE_CHAPTERS[0];

  const filteredGlossary = useMemo(() => {
    if (!glossarySearch.trim()) return BEGINNER_GLOSSARY;
    const q = glossarySearch.toLowerCase();
    return BEGINNER_GLOSSARY.filter(
      (g) =>
        g.term.toLowerCase().includes(q) ||
        g.termAr.includes(glossarySearch) ||
        g.definition.toLowerCase().includes(q) ||
        g.definitionAr.includes(glossarySearch)
    );
  }, [glossarySearch]);

  const simSkyBg =
    simMood === 'cyberpunk'
      ? 'linear-gradient(180deg, #0F172A 0%, #1E293B 100%)'
      : simMood === 'sunset'
        ? 'linear-gradient(180deg, #FED7AA 0%, #FDE68A 100%)'
        : 'linear-gradient(180deg, #DBEAFE 0%, #EFF6FF 100%)';

  const simGroundColor =
    simMood === 'cyberpunk' ? '#334155' : simMood === 'sunset' ? '#D6D3D1' : '#CBD5E1';

  return (
    <section className="space-y-4">
      {/* Header */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] px-4 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#2563EB] shrink-0" />
            <h1 className="font-display text-base sm:text-lg font-semibold text-[#111827] truncate">
              {isAr
                ? 'الدليل المصور الكامل للمبتدئين ومختبر التدريب'
                : 'Illustrated Beginner Guide & Training Simulation Lab'}
            </h1>
          </div>
          <p className="text-[11px] text-[#5B6472] mt-0.5 truncate">
            {isAr
              ? 'شرح تفصيلي مبسط من الصفر · رسومات توضيحية · أمثلة جاهزة · محاكاة تفاعلية لتعلم الفيزياء والوورك فلو'
              : 'Zero-to-hero step-by-step illustrated handbook · Worked examples · Live physics & logic training simulator'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg">
          {(
            [
              ['guide', isAr ? 'الدليل المصور (6 فصول)' : 'Illustrated Manual (6)', BookOpen],
              ['simulation', isAr ? 'مختبر محاكاة التدريب' : 'Training Simulation Lab', FlaskConical],
              ['examples', isAr ? 'أمثلة وقاموس المبتدئين' : 'Examples & Glossary', Compass],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                subTab === id
                  ? 'bg-white text-[#111827] shadow-sm font-semibold'
                  : 'text-[#5B6472] hover:text-[#111827]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="rounded-lg bg-blue-50 border border-blue-200 px-3.5 py-2 text-xs text-[#1E3A8A] flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="text-[11px] font-semibold text-[#2563EB] hover:underline shrink-0 cursor-pointer"
          >
            {isAr ? 'إغلاق' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 1) ILLUSTRATED BEGINNER MANUAL                                        */}
      {/* ===================================================================== */}
      {subTab === 'guide' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Chapter List Sidebar */}
          <aside className="lg:col-span-4 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-2">
            <div className="pb-2 border-b border-[#ECEEF2] flex items-center justify-between">
              <span className="text-xs font-semibold text-[#111827]">
                {isAr ? 'فصول الدليل التعليمي' : 'Learning Chapters'}
              </span>
              <span className="font-code text-[11px] text-[#5B6472] tabular-nums">
                {chapterIdx + 1} / {GUIDE_CHAPTERS.length}
              </span>
            </div>

            {GUIDE_CHAPTERS.map((ch, idx) => {
              const active = idx === chapterIdx;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setChapterIdx(idx)}
                  className={`w-full text-start px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EFF6FF] border-[#2563EB]'
                      : 'bg-[#F8F9FB] border-[#E2E5EA] hover:bg-[#F1F5F9]'
                  }`}
                >
                  <div className="text-[10.5px] font-code font-bold text-[#2563EB]">
                    {isAr ? `الفصل ${ch.number}` : `Chapter ${ch.number}`}
                  </div>
                  <div className="text-xs font-semibold text-[#111827] mt-0.5">
                    {isAr ? ch.titleAr : ch.title}
                  </div>
                </button>
              );
            })}

            <div className="pt-2 border-t border-[#ECEEF2]">
              <button
                type="button"
                onClick={() => setSubTab('simulation')}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>{isAr ? 'انتقل لمحاكاة التدريب العملي' : 'Jump to Training Simulation'}</span>
              </button>
            </div>
          </aside>

          {/* Main Chapter Reader */}
          <article className="lg:col-span-8 rounded-xl bg-white border border-[#E2E5EA] p-5 space-y-5">
            <div className="space-y-1.5">
              <div className="text-[11px] font-code font-semibold text-[#2563EB]">
                {isAr ? `الفصل ${activeChapter.number} من 06` : `CHAPTER ${activeChapter.number} OF 06`}
              </div>
              <h2 className="font-display text-xl font-bold text-[#111827]">
                {isAr ? activeChapter.titleAr : activeChapter.title}
              </h2>
              <p className="text-sm text-[#374151] leading-relaxed">
                {isAr ? activeChapter.summaryAr : activeChapter.summary}
              </p>
            </div>

            {/* Generated Educational Illustration */}
            <GuideIllustration src={activeChapter.imageSrc} alt={activeChapter.imageAlt} />

            {/* Real-World Analogy Box (Clean border, zero thick left accent bar) */}
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E5EA] p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
                <Lightbulb className="w-4 h-4 text-[#D97706]" />
                <span>{isAr ? activeChapter.analogyTitleAr : activeChapter.analogyTitle}</span>
              </div>
              <p className="text-xs text-[#374151] leading-relaxed">
                {isAr ? activeChapter.analogyTextAr : activeChapter.analogyText}
              </p>
            </div>

            {/* Detailed Step-by-Step Breakdown */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#5B6472]">
                {isAr ? 'الشرح التفصيلي خطوة بخطوة' : 'Step-by-Step Detailed Breakdown'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeChapter.steps.map((st, i) => (
                  <div
                    key={i}
                    className="rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] p-3.5 space-y-1"
                  >
                    <div className="text-xs font-semibold text-[#111827]">
                      {isAr ? st.titleAr : st.title}
                    </div>
                    <p className="text-xs text-[#4B5563] leading-relaxed">
                      {isAr ? st.detailAr : st.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Beginner Pro Tip + Direct Workspace Action */}
            <div className="rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-[#1E3A8A]">
                <span className="font-semibold">{isAr ? 'نصيحة سريعة: ' : 'Beginner Tip: '}</span>
                {isAr ? activeChapter.proTipAr : activeChapter.proTip}
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab(activeChapter.tryTab)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold shrink-0 cursor-pointer whitespace-nowrap"
              >
                <span>{isAr ? activeChapter.tryLabelAr : activeChapter.tryLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Chapter Footer Navigation */}
            <div className="pt-3 border-t border-[#ECEEF2] flex items-center justify-between">
              <button
                type="button"
                disabled={chapterIdx === 0}
                onClick={() => setChapterIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer disabled:opacity-40"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{isAr ? 'الفصل السابق' : 'Previous Chapter'}</span>
              </button>

              <button
                type="button"
                disabled={chapterIdx === GUIDE_CHAPTERS.length - 1}
                onClick={() => setChapterIdx((i) => Math.min(GUIDE_CHAPTERS.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                <span>{isAr ? 'الفصل التالي' : 'Next Chapter'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 2) INTERACTIVE TRAINING SIMULATION LAB (60-70% STAGE + 30-40% DECK)   */}
      {/* ===================================================================== */}
      {subTab === 'simulation' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left: Interactive Stage + Visual Trigger->Action Pulse */}
          <div className="lg:col-span-7 rounded-xl bg-white border border-[#E2E5EA] p-4 flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#ECEEF2]">
              <div>
                <h2 className="text-sm font-semibold text-[#111827]">
                  {isAr
                    ? 'مسرح محاكاة الفيزياء والمنطق التفاعلي للتدريب'
                    : 'Live Interactive Physics & Logic Training Stage'}
                </h2>
                <p className="text-[11px] text-[#5B6472]">
                  {isAr
                    ? 'جرّب تغيير الجاذبية وقوة القفز والارتداد وشاهد مسار البطل وتدفق القاعدة المنطقية لحظياً.'
                    : 'Adjust gravity, jump force & bounciness sliders, then jump or collect the gold coin to test real game math.'}
                </p>
              </div>
              <div className="flex items-center gap-2 font-code text-xs tabular-nums">
                <span className="text-[#111827] font-semibold">
                  {isAr ? `النقاط: ${heroScore}` : `Score: ${heroScore}`}
                </span>
                <button
                  type="button"
                  onClick={resetTrainingSim}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#F4F5F7] border border-[#E2E5EA] text-[11px] font-sans font-medium text-[#111827] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{isAr ? 'إعادة' : 'Reset'}</span>
                </button>
              </div>
            </div>

            {/* Interactive SVG Simulation Canvas */}
            <div className="rounded-xl border border-[#D8DCE3] overflow-hidden">
              <svg
                viewBox="0 0 640 270"
                className="w-full h-[270px] block"
                style={{ background: simSkyBg }}
              >
                {/* Ground & Elevated Pad */}
                <rect x={0} y={220} width={640} height={50} fill={simGroundColor} />
                <line x1={0} y1={220} x2={640} y2={220} stroke="#64748B" strokeWidth={2} />

                {/* Predicted Parabolic Jump Trajectory Arc */}
                <path
                  d={`M ${heroX} 215 Q ${heroX + 95} ${Math.max(25, 215 - estimatedPeakMeters * 34)} ${Math.min(590, heroX + 190)} 215`}
                  fill="none"
                  stroke={simMood === 'cyberpunk' ? '#38BDF8' : '#2563EB'}
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  opacity={0.65}
                />

                {/* Elevated Jump Platform */}
                <rect x={260} y={175} width={110} height={14} rx={4} fill="#334155" />

                {/* Collectible Coin */}
                {simHasCoin && !coinCollected && (
                  <g transform="translate(315, 148)">
                    <circle r={13} fill="#FACC15" stroke="#CA8A04" strokeWidth={2.5} />
                    <text textAnchor="middle" y={4} fontSize={11} fontWeight={700} fill="#713F12">
                      +100
                    </text>
                  </g>
                )}

                {/* Patrol Enemy Bot */}
                {simHasEnemy && (
                  <g transform={`translate(${enemyX}, 182)`}>
                    <rect x={-14} y={0} width={28} height={34} rx={6} fill="#EF4444" stroke="#991B1B" strokeWidth={2} />
                    <circle cx={-5} cy={12} r={3} fill="#FFFFFF" />
                    <circle cx={5} cy={12} r={3} fill="#FFFFFF" />
                    <text x={0} y={-7} textAnchor="middle" fontSize={9.5} fontWeight={600} fill="#DC2626">
                      Enemy Patrol
                    </text>
                  </g>
                )}

                {/* Player Hero + Green Capsule Collider Wireframe */}
                <g transform={`translate(${heroX}, ${216 - heroY})`}>
                  {/* Downward Gravity Vector Arrow */}
                  <line x1={-28} y1={-36} x2={-28} y2={-6} stroke="#D97706" strokeWidth={2.5} />
                  <polygon points="-33,-10 -23,-10 -28,-2" fill="#D97706" />
                  <text x={-32} y={-41} textAnchor="middle" fontSize={9} fontWeight={700} fill="#B45309">
                    g={simGravity.toFixed(1)}
                  </text>

                  {/* Green Wireframe Capsule Collider */}
                  <rect
                    x={-18}
                    y={-48}
                    width={36}
                    height={48}
                    rx={16}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth={2}
                    strokeDasharray="3 3"
                  />
                  {/* Hero Character Body */}
                  <rect x={-11} y={-34} width={22} height={24} rx={5} fill="#2563EB" />
                  <circle cx={0} cy={-41} r={8} fill="#1D4ED8" />
                  <rect x={-9} y={-10} width={7} height={10} rx={2} fill="#1E3A8A" />
                  <rect x={2} y={-10} width={7} height={10} rx={2} fill="#1E3A8A" />
                </g>
              </svg>
            </div>

            {/* Sandbox Controls + Live Visual Signal Pulse Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => nudgeHero(-1)}
                  className="px-3 py-1.5 rounded-lg bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer"
                >
                  {isAr ? '← تحرك يسار' : '← Move Left'}
                </button>
                <button
                  type="button"
                  onClick={() => nudgeHero(1)}
                  className="px-3 py-1.5 rounded-lg bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer"
                >
                  {isAr ? 'تحرك يمين →' : 'Move Right →'}
                </button>
                <button
                  type="button"
                  onClick={triggerSimJump}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isAr ? 'اقفز (Space)' : 'Jump (Space)'}</span>
                </button>
              </div>

              <div className="flex items-center gap-3 font-code text-[11px] text-[#5B6472] tabular-nums">
                <span>Y: {heroY.toFixed(0)}px</span>
                <span>Peak: {estimatedPeakMeters}m</span>
              </div>
            </div>

            {/* Live Trigger -> Action Signal Flow Strip */}
            <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E5EA] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded bg-white border border-[#D8DCE3] font-semibold text-[#111827]">
                  Trigger: {simRuleTrigger === 'on_collect' ? 'On Coin Collect' : 'On Space Jump'}
                </span>
                <div
                  className={`h-0.5 w-8 transition-colors ${
                    simSignalHot ? 'bg-[#2563EB]' : 'bg-[#CBD5E1]'
                  }`}
                />
                <span
                  className={`px-2.5 py-1 rounded border font-semibold transition-colors ${
                    simSignalHot
                      ? 'bg-[#2563EB] border-[#2563EB] text-white'
                      : 'bg-white border-[#D8DCE3] text-[#111827]'
                  }`}
                >
                  <Zap className="w-3 h-3 inline me-1" />
                  Action: {simRuleTrigger === 'on_collect' ? '+100 Score' : '+25 Score'}
                </span>
              </div>
              {simLog && <span className="text-[11px] font-medium text-[#2563EB]">{simLog}</span>}
            </div>
          </div>

          {/* Right: 5-Step Guided Simulation Training Workflow */}
          <div className="lg:col-span-5 rounded-xl bg-white border border-[#E2E5EA] p-4 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#ECEEF2]">
                <span className="text-xs font-semibold text-[#111827]">
                  {isAr ? 'وورك فلو التدريب التفاعلي (5 خطوات)' : 'Guided Training Workflow (5 Steps)'}
                </span>
                <span className="font-code text-[11px] font-semibold text-[#2563EB] tabular-nums">
                  {simStep + 1} / 5
                </span>
              </div>

              {/* Training Steps Pills */}
              <div className="grid grid-cols-5 gap-1">
                {['01 Sky', '02 Physics', '03 Entities', '04 Logic', '05 Deploy'].map((lbl, idx) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setSimStep(idx)}
                    className={`py-1.5 rounded text-[10.5px] font-semibold cursor-pointer ${
                      simStep === idx
                        ? 'bg-[#111827] text-white'
                        : 'bg-[#F4F5F7] text-[#5B6472] hover:text-[#111827]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {simStep === 0 && (
                <div className="space-y-3 pt-1">
                  <div className="text-xs font-semibold text-[#111827]">
                    {isAr ? 'الخطوة 1: اختر أجواء السماء والإضاءة' : 'Step 1: Choose Sky & Lighting Mood'}
                  </div>
                  <p className="text-xs text-[#5B6472]">
                    {isAr
                      ? 'بدّل بين أجواء النهار الصافي أو ليل النيون أو الغروب الدافئ ولاحظ تغيّر الخلفية فوراً.'
                      : 'Switch between Clear Daylight, Cyberpunk Night, or Golden Sunset to learn atmosphere mood.'}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['daylight', isAr ? 'نهار صافي' : 'Daylight'],
                        ['cyberpunk', isAr ? 'نيون ليلي' : 'Neon Night'],
                        ['sunset', isAr ? 'غروب ذهبي' : 'Sunset'],
                      ] as const
                    ).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setSimMood(m)}
                        className={`py-2 px-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                          simMood === m
                            ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8]'
                            : 'bg-[#F8F9FB] border-[#E2E5EA] text-[#111827]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {simStep === 1 && (
                <div className="space-y-3 pt-1">
                  <div className="text-xs font-semibold text-[#111827]">
                    {isAr ? 'الخطوة 2: اضبط الجاذبية وقوة القفز والارتداد' : 'Step 2: Tune Gravity, Jump & Bounce'}
                  </div>
                  <label className="block space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>{isAr ? 'الجاذبية (m/s²)' : 'Gravity (m/s²)'}</span>
                      <span className="font-code font-semibold tabular-nums">{simGravity.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      min={3.0}
                      max={18.0}
                      step={0.2}
                      value={simGravity}
                      onChange={(e) => setSimGravity(Number(e.target.value))}
                      className="studio-slider w-full"
                    />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>{isAr ? 'قوة القفز (Jump Force)' : 'Jump Force'}</span>
                      <span className="font-code font-semibold tabular-nums">{simJumpForce.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      min={5.0}
                      max={15.0}
                      step={0.2}
                      value={simJumpForce}
                      onChange={(e) => setSimJumpForce(Number(e.target.value))}
                      className="studio-slider w-full"
                    />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>{isAr ? 'الارتداد المطاطي (Bounciness)' : 'Bounciness'}</span>
                      <span className="font-code font-semibold tabular-nums">{simBounciness.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.85}
                      step={0.05}
                      value={simBounciness}
                      onChange={(e) => setSimBounciness(Number(e.target.value))}
                      className="studio-slider w-full"
                    />
                  </label>
                </div>
              )}

              {simStep === 2 && (
                <div className="space-y-3 pt-1">
                  <div className="text-xs font-semibold text-[#111827]">
                    {isAr ? 'الخطوة 3: أضف عملة ذهبية وروبوت دورية' : 'Step 3: Toggle Coin & Enemy Patrol Bot'}
                  </div>
                  <label className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] text-xs cursor-pointer">
                    <span>{isAr ? 'عملة ذهبية قابلة للجمع (+100)' : 'Collectible Gold Coin (+100)'}</span>
                    <input
                      type="checkbox"
                      checked={simHasCoin}
                      onChange={(e) => setSimHasCoin(e.target.checked)}
                      className="accent-[#2563EB]"
                    />
                  </label>
                  <label className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] text-xs cursor-pointer">
                    <span>{isAr ? 'عدو آلي بدورية تلقائية' : 'Patrolling Enemy Robot'}</span>
                    <input
                      type="checkbox"
                      checked={simHasEnemy}
                      onChange={(e) => setSimHasEnemy(e.target.checked)}
                      className="accent-[#2563EB]"
                    />
                  </label>
                </div>
              )}

              {simStep === 3 && (
                <div className="space-y-3 pt-1">
                  <div className="text-xs font-semibold text-[#111827]">
                    {isAr ? 'الخطوة 4: اربط قاعدة منطقية بدون كود' : 'Step 4: Wire a Trigger → Action Rule'}
                  </div>
                  <p className="text-xs text-[#5B6472]">
                    {isAr
                      ? 'اختر الحدث الذي يشغل النقاط، ثم جربه بالقفز نحو العملة في المسرح!'
                      : 'Pick which event fires the rule, then test it on the stage by jumping into the coin!'}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSimRuleTrigger('on_collect')}
                      className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                        simRuleTrigger === 'on_collect'
                          ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8]'
                          : 'bg-[#F8F9FB] border-[#E2E5EA]'
                      }`}
                    >
                      On Coin Collect
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimRuleTrigger('on_jump')}
                      className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                        simRuleTrigger === 'on_jump'
                          ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8]'
                          : 'bg-[#F8F9FB] border-[#E2E5EA]'
                      }`}
                    >
                      On Space Jump
                    </button>
                  </div>
                </div>
              )}

              {simStep === 4 && (
                <div className="space-y-3 pt-1">
                  <div className="text-xs font-semibold text-[#111827]">
                    {isAr ? 'الخطوة 5: أنشئ لعبتك الحقيقية في المحرر 3D!' : 'Step 5: Deploy Training Stage to 3D Editor'}
                  </div>
                  <p className="text-xs text-[#5B6472] leading-relaxed">
                    {isAr
                      ? 'كل الإعدادات التي تدربت عليها الآن (السماء، الجاذبية، قوة القفز، العملة، العدو، والقاعدة) ستتحول فوراً لمشهد ثلاثي الأبعاد حقيقي جاهز للعب!'
                      : 'Everything you configured in this simulator will now compile into a real 3D scene and launch Play Mode immediately.'}
                  </p>
                  <button
                    type="button"
                    onClick={deployTrainingSandboxToReal3D}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Rocket className="w-4 h-4" />
                    <span>
                      {isAr ? 'تشغيل مرحلة التدريب في المحرر 3D' : 'Deploy & Play in Real 3D Editor'}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Stepper Footer */}
            <div className="pt-3 border-t border-[#ECEEF2] flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={simStep === 0}
                onClick={() => setSimStep((s) => Math.max(0, s - 1))}
                className="px-3 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer disabled:opacity-40"
              >
                {isAr ? 'السابق' : 'Back'}
              </button>
              {simStep < 4 ? (
                <button
                  type="button"
                  onClick={() => setSimStep((s) => Math.min(4, s + 1))}
                  className="px-3.5 py-1.5 rounded-md bg-[#111827] text-white text-xs font-semibold cursor-pointer"
                >
                  {isAr ? 'الخطوة التالية' : 'Next Step'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={deployTrainingSandboxToReal3D}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'العب الآن' : 'Play Now'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 3) WORKED EXAMPLES, SHORTCUTS & GLOSSARY                              */}
      {/* ===================================================================== */}
      {subTab === 'examples' && (
        <div className="space-y-6">
          {/* 4 Worked Examples */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#111827]">
                {isAr
                  ? 'أمثلة عملية متكاملة جاهزة للتطبيق والتجربة'
                  : 'Complete Worked Examples (1-Click Load into 3D Scene)'}
              </h2>
              <span className="text-xs text-[#5B6472]">
                {isAr ? 'تجمع عدة وورك فلو معاً لبناء لعبة فورية' : 'Multi-workflow recipes you can play right away'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {WORKED_EXAMPLES.map((ex) => (
                <div
                  key={ex.id}
                  className="rounded-xl bg-white border border-[#E2E5EA] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[#5B6472]">
                      <span className="font-semibold text-[#2563EB]">
                        {isAr ? ex.difficultyAr : ex.difficulty}
                      </span>
                      <span className="font-code tabular-nums">
                        {ex.workflowIds.length} {isAr ? 'وورك فلو مدمجة' : 'chained workflows'}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#111827]">
                      {isAr ? ex.titleAr : ex.title}
                    </h3>
                    <p className="text-xs text-[#5B6472] leading-relaxed">
                      {isAr ? ex.whatYouLearnAr : ex.whatYouLearn}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => runWorkedExample(ex, false)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-semibold text-[#111827] cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>{isAr ? 'فتح في المحرر' : 'Load in Editor'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => runWorkedExample(ex, true)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isAr ? 'تطبيق واللعب فوراً' : 'Load & Playtest'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Essential Keyboard Shortcuts Table */}
          <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Keyboard className="w-4 h-4 text-[#2563EB]" />
              <h2 className="text-sm font-semibold text-[#111827]">
                {isAr ? 'أهم اختصارات لوحة المفاتيح' : 'Essential Keyboard Shortcuts'}
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {[
                ['Q', isAr ? 'وضع اليد لتحريك الكاميرا فقط' : 'Hand Pan Camera Tool'],
                ['W', isAr ? 'أداة التحريك (Move Arrows)' : 'Move / Translate Gizmo'],
                ['E', isAr ? 'أداة التدوير (Rotate Rings)' : 'Rotate Gizmo'],
                ['R / S', isAr ? 'أداة التحجيم (Scale)' : 'Scale / Resize Gizmo'],
                ['F', isAr ? 'تقريب الكاميرا للعنصر المختار' : 'Focus Camera on Selected'],
                ['Ctrl + P', isAr ? 'تشغيل / إيقاف وضع اللعب' : 'Toggle Play Mode'],
                ['WASD + Space', isAr ? 'تحريك البطل والقفز أثناء اللعب' : 'Move Player & Jump in Play Mode'],
                ['Ctrl + Z / D', isAr ? 'تراجع / مضاعفة العنصر' : 'Undo / Duplicate Selected'],
              ].map(([keys, desc]) => (
                <div
                  key={keys}
                  className="rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] px-3 py-2 flex items-center justify-between gap-2"
                >
                  <span className="text-[#374151]">{desc}</span>
                  <kbd className="font-code text-[11px] font-semibold text-[#111827] bg-white border border-[#D8DCE3] px-1.5 py-0.5 rounded shrink-0">
                    {keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>

          {/* Searchable Beginner Glossary */}
          <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#2563EB]" />
                <h2 className="text-sm font-semibold text-[#111827]">
                  {isAr ? 'قاموس مصطلحات تطوير الألعاب للمبتدئين' : 'Beginner Game Dev Glossary (Plain Language)'}
                </h2>
              </div>
              <input
                type="search"
                value={glossarySearch}
                onChange={(e) => setGlossarySearch(e.target.value)}
                placeholder={isAr ? 'ابحث عن مصطلح (Mesh, Gizmo, Gravity...)' : 'Search terms (Mesh, Gizmo, Gravity...)'}
                className="px-3 py-1.5 rounded-lg border border-[#D8DCE3] text-xs w-full sm:w-64 outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredGlossary.map((item) => (
                <div
                  key={item.term}
                  className="rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#111827]">
                      {isAr ? item.termAr : item.term}
                    </span>
                    <span className="text-[11px] text-[#5B6472]">
                      {isAr ? item.categoryAr : item.category}
                    </span>
                  </div>
                  <p className="text-xs text-[#4B5563] leading-relaxed">
                    {isAr ? item.definitionAr : item.definition}
                  </p>
                </div>
              ))}
            </div>

            {filteredGlossary.length === 0 && (
              <div className="text-center py-6 text-xs text-[#5B6472]">
                {isAr ? 'لا توجد مصطلحات مطابقة لبحثك.' : 'No matching glossary terms found.'}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

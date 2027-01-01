import { useMemo, useState } from 'react';
import {
  Box,
  Dice5,
  Film,
  GitBranch,
  Layers,
  Play,
  Sliders,
  Sparkles,
  Wand2,
  Workflow,
  X,
} from 'lucide-react';
import { STUDIO_3D_WORKFLOWS, synthesize3DFromPrompt } from '../data/studio3dWorkflows';
import { Synthesize3DTheme, synthesize3DGameFromSpec } from '../data/workflowCatalog';
import { ForgeProject, Language } from '../types/forge';
import { WorkflowTemplate } from '../types/workflow';

interface Studio3DWorkflowDrawerProps {
  project: ForgeProject;
  language: Language;
  onApplyProject: (
    nextProject: ForgeProject,
    meta: {
      title: string;
      titleAr: string;
      summary: string;
      openVideo: boolean;
      autoPlay?: boolean;
    }
  ) => void;
  onOpenVisualWorkflow: (workflowId: string) => void;
  onOpenCurrentVideo: () => void;
  onClose: () => void;
}

const ENUM_CHOICES: Record<string, { value: string; en: string; ar: string }[]> = {
  layoutPattern: [
    { value: 'parkour_stairs', en: 'Parkour Stairs', ar: 'درج باركور' },
    { value: 'ring', en: 'Monument Ring', ar: 'حلقة أعمدة' },
    { value: 'fortress_grid', en: 'Fortress Columns', ar: 'صفوف قلعة' },
    { value: 'obstacle_maze', en: 'Obstacle Cover', ar: 'متاهة حواجز' },
  ],
  atmosphereMood: [
    { value: 'cyber_neon', en: 'Cyber Neon Night', ar: 'نيون ليلي' },
    { value: 'sunset_golden', en: 'Golden Sunset', ar: 'غروب ذهبي' },
    { value: 'obsidian_torch', en: 'Obsidian Torches', ar: 'مشاعل قلعة' },
    { value: 'lunar_cold', en: 'Lunar Cold Blue', ar: 'قمر أزرق بارد' },
    { value: 'daylight_studio', en: 'Daylight Studio', ar: 'نهار ساطع' },
  ],
  cameraMode: [
    { value: 'follow', en: 'Follow Player', ar: 'تتبع اللاعب' },
    { value: 'perspective', en: 'Cinematic Perspective', ar: 'منظور سينمائي' },
    { value: 'overview', en: 'Overview Top-Down', ar: 'نظرة شاملة علوية' },
  ],
};

const PARAM_LABELS: Record<string, { en: string; ar: string; min?: number; max?: number; step?: number }> = {
  enemies: { en: 'Enemies', ar: 'الأعداء', min: 1, max: 8, step: 1 },
  coins: { en: 'Collectibles', ar: 'العملات', min: 1, max: 10, step: 1 },
  coinCount: { en: 'Coins', ar: 'العملات', min: 0, max: 10, step: 1 },
  propCount: { en: 'Props Count', ar: 'عدد العناصر', min: 2, max: 12, step: 1 },
  gravity: { en: 'Gravity (m/s²)', ar: 'الجاذبية', min: 1.5, max: 20, step: 0.5 },
  jumpMultiplier: { en: 'Jump Mult', ar: 'قوة القفز', min: 0.5, max: 2.5, step: 0.05 },
  playerSpeedMultiplier: { en: 'Speed Mult', ar: 'السرعة', min: 0.5, max: 2.5, step: 0.05 },
  fogDensity: { en: 'Fog Density', ar: 'كثافة الضباب', min: 0, max: 0.05, step: 0.002 },
  lightIntensity: { en: 'Light Power', ar: 'شدة الإضاءة', min: 5, max: 60, step: 1 },
  ambientIntensity: { en: 'Ambient', ar: 'الإضاءة المحيطة', min: 0.2, max: 1.5, step: 0.05 },
  fov: { en: 'Camera FOV°', ar: 'زاوية الرؤية', min: 30, max: 100, step: 2 },
  addGoalGate: { en: 'Add Victory Gate', ar: 'إضافة بوابة الفوز' },
  layoutPattern: { en: 'Layout Pattern', ar: 'نمط التوزيع' },
  atmosphereMood: { en: 'Atmosphere Mood', ar: 'جو الإضاءة' },
  cameraMode: { en: 'Camera Mode', ar: 'وضع الكاميرا' },
};

const HIDDEN_TECHNICAL_KEYS = new Set(['autoAlign', 'syncFog', 'setActive', 'autoPreview3D']);

const PROMPT_EXAMPLES: { en: string; ar: string }[] = [
  {
    en: 'Neon cyberpunk parkour 3D game with 5 bots and 8 coins',
    ar: 'لعبة باركور نيون 3D مع 5 أعداء و 8 عملات طاقة',
  },
  {
    en: 'Low gravity lunar space colony with 4 drones',
    ar: 'مستعمرة فضاء على القمر بجاذبية خفيفة و 4 روبوتات',
  },
  {
    en: 'Obsidian knight castle with 4 guards and 6 treasures',
    ar: 'قلعة فارس مدرع 3D مع 4 حراس و 6 كنوز ذهبية',
  },
  {
    en: 'Desert oasis rally 3D with GT car and 7 gold coins',
    ar: 'سباق واحة صحراوية 3D مع سيارة GT و 7 عملات ذهبية',
  },
];

type DrawerFilter = 'all' | 'games' | 'builders';

export function Studio3DWorkflowDrawer({
  project,
  language,
  onApplyProject,
  onOpenVisualWorkflow,
  onOpenCurrentVideo,
  onClose,
}: Studio3DWorkflowDrawerProps) {
  const isAr = language === 'ar';
  const [prompt, setPrompt] = useState('');
  const [filter, setFilter] = useState<DrawerFilter>('all');
  const [autoVideo, setAutoVideo] = useState(true);
  const [paramState, setParamState] = useState<Record<string, Record<string, string | number | boolean>>>({});
  const [lastSummary, setLastSummary] = useState('');

  const filteredWorkflows = useMemo(() => {
    return STUDIO_3D_WORKFLOWS.filter((wf) => {
      const isBuilder =
        wf.id.includes('scene-architect') ||
        wf.id.includes('lighting-atmosphere') ||
        wf.id.includes('camera-physics');
      if (filter === 'games') return !isBuilder;
      if (filter === 'builders') return isBuilder;
      return true;
    });
  }, [filter]);

  const getEffectiveParams = (wf: WorkflowTemplate): Record<string, string | number | boolean> => {
    const base: Record<string, string | number | boolean> = {};
    for (const node of wf.nodes) {
      if (node.kind === 'input' || node.kind === 'output') continue;
      for (const [k, v] of Object.entries(node.params)) {
        if (!HIDDEN_TECHNICAL_KEYS.has(k)) {
          base[k] = v;
        }
      }
    }
    return { ...base, ...(paramState[wf.id] ?? {}) };
  };

  const setWfParam = (wfId: string, key: string, value: string | number | boolean) => {
    setParamState((prev) => ({
      ...prev,
      [wfId]: {
        ...(prev[wfId] ?? {}),
        [key]: value,
      },
    }));
  };

  const handleRunPrompt = (customPrompt?: string) => {
    const text = (customPrompt ?? prompt).trim();
    if (!text) return;
    const res = synthesize3DFromPrompt(project, text);
    setLastSummary(res.summary);
    onApplyProject(res.project, {
      title: text.slice(0, 46),
      titleAr: text.slice(0, 46),
      summary: res.summary,
      openVideo: autoVideo,
    });
  };

  const handleSurpriseMix3D = () => {
    const themes: { id: Synthesize3DTheme; en: string; ar: string }[] = [
      { id: 'cyber_parkour', en: 'Neon Cyber Sky Mix 3D', ar: 'ميكس باركور النيون 3D' },
      { id: 'space_colony', en: 'Lunar Low-G Colony Mix 3D', ar: 'ميكس مستعمرة القمر 3D' },
      { id: 'knight_castle', en: 'Obsidian Knight Castle Mix 3D', ar: 'ميكس قلعة الفارس 3D' },
      { id: 'volcano_arena', en: 'Volcanic Survival Arena Mix 3D', ar: 'ميكس حلبة البركان 3D' },
      { id: 'desert_oasis', en: 'Desert GT Rally Mix 3D', ar: 'ميكس سباق الواحة 3D' },
    ];
    const picked = themes[Math.floor(Math.random() * themes.length)];
    const hero: 'explorer' | 'knight' =
      picked.id === 'knight_castle' || picked.id === 'volcano_arena' ? 'knight' : 'explorer';
    const enemies = 4 + Math.floor(Math.random() * 4);
    const coins = 6 + Math.floor(Math.random() * 4);
    const gravity = picked.id === 'space_colony' ? 3.2 : 9.4;
    const title = isAr ? picked.ar : picked.en;
    const nextProj = synthesize3DGameFromSpec(project, {
      title,
      theme: picked.id,
      heroArchetype: hero,
      enemyCount: enemies,
      coinCount: coins,
      gravity,
      jumpMultiplier: picked.id === 'space_colony' ? 1.6 : 1.25,
      speedMultiplier: 1.25,
      multiLevel: true,
    });
    const summary = isAr
      ? `تم توليد لعبة 3D كاملة بـ 10 مستويات مختلفة: "${title}" (10 ديكورات، 10 أسلحة، تطور البطل، موسيقى ومؤثرات).`
      : `Surprise 3D 10-Level Mix: "${title}" (10 Biomes, 10 Weapons, Evolution, Bosses, Music & VFX).`;
    setLastSummary(summary);
    onApplyProject(nextProj, {
      title,
      titleAr: title,
      summary,
      openVideo: autoVideo,
    });
  };

  const handleRunWorkflow = (wf: WorkflowTemplate, forcePlay = false) => {
    const overrides = getEffectiveParams(wf);
    const res = wf.run(project, undefined, overrides);
    setLastSummary(res.summary);
    onApplyProject(res.project, {
      title: wf.title,
      titleAr: wf.titleAr,
      summary: res.summary,
      openVideo: forcePlay ? false : autoVideo,
      autoPlay: forcePlay,
    });
  };

  return (
    <section className="rounded-xl bg-white border border-[#D4D9E2] shadow-lg overflow-hidden">
      {/* Drawer Header */}
      <div className="bg-[#F8FAFC] border-b border-[#E2E5EA] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#111827] text-white flex items-center justify-center shrink-0">
            <Workflow className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-semibold text-[#111827] truncate">
              {isAr ? 'وورك فلو ستوديو 3D — توليد المشاهد والألعاب' : '3D Studio Workflows — Scene & Game Generator'}
            </h2>
            <p className="text-[11px] text-[#5B6472] truncate">
              {isAr
                ? 'اكتب وصفاً أو شغّل أي وورك فلو لتوليد ألعاب ومشاهد 3D مباشرة في المحرر الثلاثي الأبعاد'
                : 'Describe a 3D game or run live parametric workflows straight into the Three.js 3D Viewport'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white border border-[#E2E5EA] text-xs font-medium text-[#374151] cursor-pointer">
            <input
              type="checkbox"
              checked={autoVideo}
              onChange={(e) => setAutoVideo(e.target.checked)}
              className="accent-[#2563EB]"
            />
            <span>{isAr ? 'عرض الفيديو تلقائياً' : 'Auto Result Video'}</span>
          </label>
          <button
            type="button"
            onClick={onOpenCurrentVideo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold cursor-pointer"
          >
            <Film className="w-3.5 h-3.5" />
            <span>{isAr ? 'فيديو المشهد الحالي' : 'Watch Scene Video'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close 3D Workflow Drawer"
            className="p-1.5 rounded-md text-[#5B6472] hover:text-[#111827] hover:bg-[#E5E7EB] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Prompt-to-3D Synthesizer Bar */}
        <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E5EA] p-3.5 space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Sparkles className="w-4 h-4 text-[#2563EB] absolute top-2.5 start-3 pointer-events-none" />
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRunPrompt();
                }}
                placeholder={
                  isAr
                    ? 'اكتب فكرة مشهد أو لعبة 3D (مثال: لعبة فضاء بجاذبية قمرية و 5 أعداء و 8 عملات)...'
                    : 'Describe a 3D scene or game (e.g. "lunar space colony with 5 bots and 8 coins")...'
                }
                className="w-full ps-9 pe-3 py-2 rounded-lg bg-white border border-[#D4D9E2] text-xs sm:text-sm text-[#111827] focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <button
              type="button"
              onClick={() => handleRunPrompt()}
              disabled={!prompt.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-45 text-white text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <Wand2 className="w-4 h-4" />
              <span>{isAr ? 'توليد لعبة 3D بالوصف' : 'Generate 3D from Prompt'}</span>
            </button>
            <button
              type="button"
              onClick={handleSurpriseMix3D}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F3F4F6] border border-[#D4D9E2] text-[#111827] text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <Dice5 className="w-4 h-4 text-[#7C3AED]" />
              <span>{isAr ? 'خلطة لعبة 3D كاملة' : 'Surprise Mix 3D'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-[#5B6472] me-1">
              {isAr ? 'أمثلة سريعة:' : 'Quick Ideas:'}
            </span>
            {PROMPT_EXAMPLES.map((ex, i) => {
              const txt = isAr ? ex.ar : ex.en;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setPrompt(txt);
                    handleRunPrompt(txt);
                  }}
                  className="px-2.5 py-1 rounded-md bg-white hover:bg-[#EFF6FF] border border-[#E2E5EA] hover:border-[#BFDBFE] text-[11px] text-[#374151] hover:text-[#1D4ED8] transition-colors cursor-pointer"
                >
                  {txt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Bar + Feedback */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg">
            {(
              [
                ['all', isAr ? `كل وورك فلو 3D (${STUDIO_3D_WORKFLOWS.length})` : `All 3D (${STUDIO_3D_WORKFLOWS.length})`, Layers],
                ['games', isAr ? 'ألعاب 3D كاملة (5)' : 'Full 3D Games (5)', Box],
                ['builders', isAr ? 'بناء وتعديل المشهد (3)' : 'Scene Builders (3)', Sliders],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  filter === id
                    ? 'bg-white text-[#111827] shadow-sm font-semibold'
                    : 'text-[#5B6472] hover:text-[#111827]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {lastSummary && (
            <div className="text-xs font-medium text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-1.5 rounded-md">
              {lastSummary}
            </div>
          )}
        </div>

        {/* 8 Parametric 3D Workflows Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {filteredWorkflows.map((wf) => {
            const params = getEffectiveParams(wf);
            const paramEntries = Object.entries(params);
            return (
              <div
                key={wf.id}
                className="rounded-xl border border-[#E2E5EA] bg-[#FCFDFF] p-3.5 flex flex-col justify-between gap-3 hover:border-[#94A3B8] transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-code font-semibold uppercase tracking-wide text-[#2563EB] bg-[#EFF6FF] px-2 py-0.5 rounded">
                      {wf.outputsLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenVisualWorkflow(wf.id)}
                      title={isAr ? 'فتح المخطط المرئي للعقد' : 'Edit in Visual Workflow Graph'}
                      className="inline-flex items-center gap-1 text-[11px] text-[#5B6472] hover:text-[#111827] cursor-pointer"
                    >
                      <GitBranch className="w-3 h-3" />
                      <span>{isAr ? 'العقد' : 'Nodes'}</span>
                    </button>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-[#111827] leading-snug">
                      {isAr ? wf.titleAr : wf.title}
                    </h3>
                    <p className="text-[11px] text-[#5B6472] mt-1 leading-relaxed">
                      {isAr ? wf.subtitleAr : wf.subtitle}
                    </p>
                  </div>

                  {/* Live Editable Parameters */}
                  {paramEntries.length > 0 && (
                    <div className="pt-2 border-t border-[#E6E9EF] space-y-1.5">
                      {paramEntries.map(([key, val]) => {
                        const meta = PARAM_LABELS[key] ?? { en: key, ar: key };
                        const label = isAr ? meta.ar : meta.en;
                        const enumOpts = ENUM_CHOICES[key];

                        if (enumOpts) {
                          return (
                            <label key={key} className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-[#5B6472] shrink-0">{label}</span>
                              <select
                                value={String(val)}
                                onChange={(e) => setWfParam(wf.id, key, e.target.value)}
                                className="px-2 py-1 rounded border border-[#D4D9E2] bg-white text-[#111827] text-[11px] font-medium max-w-[145px]"
                              >
                                {enumOpts.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {isAr ? opt.ar : opt.en}
                                  </option>
                                ))}
                              </select>
                            </label>
                          );
                        }

                        if (typeof val === 'boolean') {
                          return (
                            <label key={key} className="flex items-center justify-between gap-2 text-[11px] cursor-pointer">
                              <span className="text-[#5B6472]">{label}</span>
                              <input
                                type="checkbox"
                                checked={val}
                                onChange={(e) => setWfParam(wf.id, key, e.target.checked)}
                                className="accent-[#2563EB]"
                              />
                            </label>
                          );
                        }

                        return (
                          <label key={key} className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-[#5B6472] shrink-0">{label}</span>
                            <input
                              type="number"
                              value={Number(val)}
                              min={meta.min}
                              max={meta.max}
                              step={meta.step ?? 1}
                              onChange={(e) => {
                                const n = Number(e.target.value);
                                if (Number.isFinite(n)) setWfParam(wf.id, key, n);
                              }}
                              className="w-20 px-2 py-0.5 rounded border border-[#D4D9E2] bg-white text-[#111827] text-[11px] font-code tabular-nums text-end"
                            />
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleRunWorkflow(wf, false)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-[11px] font-semibold cursor-pointer transition-colors"
                  >
                    <Wand2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{isAr ? wf.actionLabelAr : wf.actionLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRunWorkflow(wf, true)}
                    title={isAr ? 'توليد وتشغيل اللعب فوراً' : 'Generate & Play Live 3D'}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-semibold cursor-pointer transition-colors shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

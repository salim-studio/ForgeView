import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Camera,
  CheckCircle2,
  Cpu,
  Flag,
  Layers,
  Palette,
  Play,
  Plus,
  RotateCcw,
  Sliders,
  Sun,
  Trash2,
  Users,
  Volume2,
  Workflow,
  Zap,
} from 'lucide-react';
import { Language } from '../types/forge';
import {
  WorkflowCategoryId,
  WorkflowNodeKind,
  WorkflowNodeSpec,
  WorkflowTemplate,
} from '../types/workflow';

const NODE_WIDTH = 196;
const NODE_HEIGHT = 82;

const KIND_STYLE: Record<
  WorkflowNodeKind,
  { accent: string; text: string; bgTint: string; label: string }
> = {
  input: { accent: '#64748B', text: '#334155', bgTint: '#F1F5F9', label: 'INPUT' },
  level: { accent: '#2563EB', text: '#1D4ED8', bgTint: '#EFF6FF', label: 'LEVEL' },
  character: { accent: '#059669', text: '#047857', bgTint: '#ECFDF5', label: 'CHARACTER' },
  prop: { accent: '#D97706', text: '#B45309', bgTint: '#FFFBEB', label: 'PROP' },
  physics: { accent: '#7C3AED', text: '#6D28D9', bgTint: '#F5F3FF', label: 'PHYSICS' },
  camera: { accent: '#0284C7', text: '#0369A1', bgTint: '#F0F9FF', label: 'CAMERA' },
  light: { accent: '#EA580C', text: '#C2410C', bgTint: '#FFF7ED', label: 'LIGHT' },
  material: { accent: '#DB2777', text: '#BE185D', bgTint: '#FDF2F8', label: 'MATERIAL' },
  logic: { accent: '#4F46E5', text: '#4338CA', bgTint: '#EEF2FF', label: 'LOGIC' },
  audio: { accent: '#0D9488', text: '#0F766E', bgTint: '#F0FDFA', label: 'AUDIO' },
  output: { accent: '#111827', text: '#111827', bgTint: '#F3F4F6', label: 'COMMIT' },
};

function NodeKindIcon({ kind }: { kind: WorkflowNodeKind }) {
  const cls = 'w-3.5 h-3.5 shrink-0';
  switch (kind) {
    case 'input':
      return <Cpu className={cls} />;
    case 'level':
      return <Layers className={cls} />;
    case 'character':
      return <Users className={cls} />;
    case 'prop':
      return <Box className={cls} />;
    case 'physics':
      return <Sliders className={cls} />;
    case 'camera':
      return <Camera className={cls} />;
    case 'light':
      return <Sun className={cls} />;
    case 'material':
      return <Palette className={cls} />;
    case 'logic':
      return <Zap className={cls} />;
    case 'audio':
      return <Volume2 className={cls} />;
    case 'output':
      return <Flag className={cls} />;
  }
}

export function MiniWorkflowDiagram({ wf }: { wf: WorkflowTemplate }) {
  // Normalized compact SVG topology preview for library cards
  const bounds = useMemo(() => {
    const maxX = Math.max(600, ...wf.nodes.map((n) => n.x + NODE_WIDTH));
    const maxY = Math.max(240, ...wf.nodes.map((n) => n.y + NODE_HEIGHT));
    return { maxX, maxY };
  }, [wf]);

  return (
    <svg
      viewBox={`0 0 ${bounds.maxX + 24} ${bounds.maxY + 24}`}
      className="w-full h-16 rounded-lg bg-[#F8FAFC] border border-[#E6E9EF]"
      aria-hidden="true"
    >
      {wf.edges.map((edge) => {
        const from = wf.nodes.find((n) => n.id === edge.from);
        const to = wf.nodes.find((n) => n.id === edge.to);
        if (!from || !to) return null;
        const x1 = from.x + NODE_WIDTH;
        const y1 = from.y + NODE_HEIGHT / 2;
        const x2 = to.x;
        const y2 = to.y + NODE_HEIGHT / 2;
        const cx = (x1 + x2) / 2;
        return (
          <path
            key={edge.id}
            d={`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`}
            fill="none"
            stroke="#94A3B8"
            strokeWidth={5}
            strokeLinecap="round"
          />
        );
      })}
      {wf.nodes.map((node) => {
        const st = KIND_STYLE[node.kind];
        return (
          <g key={node.id}>
            <rect
              x={node.x}
              y={node.y}
              width={NODE_WIDTH}
              height={NODE_HEIGHT}
              rx={16}
              fill="#FFFFFF"
              stroke={st.accent}
              strokeWidth={6}
            />
            <rect
              x={node.x + 18}
              y={node.y + 20}
              width={NODE_WIDTH * 0.56}
              height={14}
              rx={6}
              fill={st.accent}
              opacity={0.82}
            />
            <rect
              x={node.x + 18}
              y={node.y + 46}
              width={NODE_WIDTH * 0.72}
              height={10}
              rx={5}
              fill="#CBD5E1"
            />
          </g>
        );
      })}
    </svg>
  );
}

interface VisualWorkflowCanvasProps {
  workflows: WorkflowTemplate[];
  categories: { id: WorkflowCategoryId; label: string; labelAr: string }[];
  language: Language;
  selectedWorkflowId: string;
  onSelectWorkflowId: (id: string) => void;
  chainIds: string[];
  onChangeChainIds: (ids: string[]) => void;
  onExecuteSingle: (
    wf: WorkflowTemplate,
    paramOverrides?: Record<string, string | number | boolean>
  ) => void;
  onExecuteChain: (chain: WorkflowTemplate[]) => void;
}

const PARAM_ENUM_OPTIONS: Record<string, string[]> = {
  worldStyle: [
    'london_city',
    'cyber_metropolis',
    'space_nebula',
    'ancient_dungeon',
    'sky_citadel',
    'ocean_abyss',
    'desert_pyramid',
    'volcano_mech',
  ],
  heroStyle: [
    'bean_man',
    'cyber_runner',
    'space_ship',
    'knight_hero',
    'sub_diver',
    'ninja_shadow',
    'mech_walker',
  ],
  enemyStyle: [
    'alien_pod',
    'cyber_drone',
    'meteor_turret',
    'gargoyle_bat',
    'abyss_jelly',
    'sand_scarab',
    'sentry_mech',
  ],
  gameMode: [
    'platformer',
    'shooter',
    'space_shooter',
    'dungeon_crawler',
    'parkour_climb',
    'boss_rush',
    'underwater_swim',
  ],
  layoutPattern: [
    'parkour_stairs',
    'ring',
    'fortress_grid',
    'obstacle_maze',
  ],
  atmosphereMood: [
    'cyber_neon',
    'sunset_golden',
    'obsidian_torch',
    'lunar_cold',
    'daylight_studio',
  ],
  cameraMode: [
    'follow',
    'perspective',
    'overview',
  ],
  theme: [
    'cyber_parkour',
    'space_colony',
    'knight_castle',
    'volcano_arena',
    'desert_oasis',
  ],
};

export function VisualWorkflowCanvas({
  workflows,
  categories,
  language,
  selectedWorkflowId,
  onSelectWorkflowId,
  chainIds,
  onChangeChainIds,
  onExecuteSingle,
  onExecuteChain,
}: VisualWorkflowCanvasProps) {
  const isAr = language === 'ar';
  const [mode, setMode] = useState<'single' | 'chain'>('single');
  const [sidebarCat, setSidebarCat] = useState<WorkflowCategoryId>('all');
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [nodePositions, setNodePositions] = useState<Record<string, { x: number; y: number }>>({});
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [editedParams, setEditedParams] = useState<Record<string, string | number | boolean>>({});
  const [activeAnimNodeIds, setActiveAnimNodeIds] = useState<string[]>([]);
  const [activeChainStep, setActiveChainStep] = useState<number | null>(null);
  const dragRef = useRef<{
    nodeId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const activeWf = useMemo(
    () => workflows.find((w) => w.id === selectedWorkflowId) ?? workflows[0],
    [workflows, selectedWorkflowId]
  );

  // Sync default node coordinates and clear stale overrides when switching active workflow
  useEffect(() => {
    if (!activeWf) return;
    const init: Record<string, { x: number; y: number }> = {};
    for (const n of activeWf.nodes) {
      init[n.id] = { x: n.x, y: n.y };
    }
    setNodePositions(init);
    setEditedParams({});
    setSelectedNodeId(activeWf.nodes[1]?.id ?? activeWf.nodes[0]?.id ?? null);
    setActiveAnimNodeIds([]);
  }, [activeWf]);

  const filteredSidebar = useMemo(() => {
    return workflows.filter((w) => {
      if (sidebarCat !== 'all' && w.category !== sidebarCat) return false;
      if (sidebarSearch.trim()) {
        const q = sidebarSearch.toLowerCase();
        return (
          w.title.toLowerCase().includes(q) ||
          w.titleAr.includes(sidebarSearch) ||
          w.category.includes(q)
        );
      }
      return true;
    });
  }, [workflows, sidebarCat, sidebarSearch]);

  const chainedWorkflows = useMemo(
    () =>
      chainIds
        .map((id) => workflows.find((w) => w.id === id))
        .filter((w): w is WorkflowTemplate => Boolean(w)),
    [chainIds, workflows]
  );

  const selectedNode: WorkflowNodeSpec | null = useMemo(
    () => activeWf?.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [activeWf, selectedNodeId]
  );

  // Pointer drag handlers for interactive node repositioning
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = e.clientX - d.startClientX;
      const dy = e.clientY - d.startClientY;
      setNodePositions((prev) => ({
        ...prev,
        [d.nodeId]: {
          x: Math.max(12, Math.min(820, Math.round(d.origX + dx))),
          y: Math.max(12, Math.min(310, Math.round(d.origY + dy))),
        },
      }));
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleRunAnimatedSingle = () => {
    if (!activeWf) return;
    setActiveAnimNodeIds([]);
    const mergedParams: Record<string, string | number | boolean> = {};
    for (const n of activeWf.nodes) {
      Object.assign(mergedParams, n.params);
    }
    Object.assign(mergedParams, editedParams);
    activeWf.nodes.forEach((n, idx) => {
      window.setTimeout(() => {
        setActiveAnimNodeIds((prev) => [...prev, n.id]);
      }, idx * 130);
    });
    window.setTimeout(() => {
      onExecuteSingle(activeWf, mergedParams);
    }, activeWf.nodes.length * 130);
  };

  const handleRunAnimatedChain = () => {
    if (chainedWorkflows.length === 0) return;
    setActiveChainStep(0);
    chainedWorkflows.forEach((_, idx) => {
      window.setTimeout(() => {
        setActiveChainStep(idx);
      }, idx * 180);
    });
    window.setTimeout(() => {
      onExecuteChain(chainedWorkflows);
      setActiveChainStep(null);
    }, chainedWorkflows.length * 180 + 120);
  };

  const handleLoadStarterGameChain = () => {
    onChangeChainIds([
      'wf-add-level-rooftop',
      'wf-light-3point',
      'wf-player-hero-rig',
      'wf-enemy-patrol-squad',
      'wf-coin-ring',
      'wf-level-exit-portal',
      'wf-vfx-sound-hooks',
    ]);
    setMode('chain');
  };

  const handleResetLayout = () => {
    if (!activeWf) return;
    const reset: Record<string, { x: number; y: number }> = {};
    for (const n of activeWf.nodes) {
      reset[n.id] = { x: n.x, y: n.y };
    }
    setNodePositions(reset);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      {/* Left Sidebar: All Library Workflows Selector */}
      <aside className="lg:col-span-4 xl:col-span-3 rounded-xl bg-white border border-[#E2E5EA] p-3.5 flex flex-col gap-3 max-h-[680px]">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#ECEEF2]">
          <div className="flex items-center gap-1.5">
            <Workflow className="w-4 h-4 text-[#2563EB]" />
            <span className="text-xs font-semibold text-[#111827]">
              {isAr ? `جميع المسارات (${workflows.length})` : `Workflow Nodes (${workflows.length})`}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLoadStarterGameChain}
            className="text-[11px] font-semibold text-[#2563EB] hover:underline cursor-pointer whitespace-nowrap"
          >
            {isAr ? 'سلسلة لعبة كاملة' : 'Starter Chain'}
          </button>
        </div>

        <input
          type="search"
          value={sidebarSearch}
          onChange={(e) => setSidebarSearch(e.target.value)}
          placeholder={isAr ? 'ابحث في المسارات...' : 'Search workflows...'}
          className="px-2.5 py-1.5 rounded-lg border border-[#D8DCE3] text-xs outline-none focus:border-[#2563EB]"
        />

        <div className="flex flex-wrap gap-1">
          {categories.slice(0, 6).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSidebarCat(cat.id)}
              className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                sidebarCat === cat.id
                  ? 'bg-[#111827] text-white'
                  : 'bg-[#F4F5F7] text-[#5B6472] hover:text-[#111827]'
              }`}
            >
              {isAr ? cat.labelAr : cat.label}
            </button>
          ))}
          <select
            value={sidebarCat}
            onChange={(e) => setSidebarCat(e.target.value as WorkflowCategoryId)}
            aria-label="Filter category"
            className="px-2 py-1 rounded text-[11px] bg-[#F4F5F7] border border-[#E2E5EA] text-[#111827]"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {isAr ? cat.labelAr : cat.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
          {filteredSidebar.map((wf) => {
            const isSelected = wf.id === activeWf?.id && mode === 'single';
            return (
              <div
                key={wf.id}
                className={`rounded-lg border p-2.5 transition-colors ${
                  isSelected
                    ? 'bg-[#EFF6FF] border-[#2563EB]'
                    : 'bg-[#F8F9FB] border-[#E2E5EA] hover:border-[#CBD5E1]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectWorkflowId(wf.id);
                      setMode('single');
                    }}
                    className="text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-[#2563EB]">
                      {wf.category} · {wf.nodes.length} nodes
                    </div>
                    <div className="text-xs font-semibold text-[#111827] truncate mt-0.5">
                      {isAr ? wf.titleAr : wf.title}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeChainIds([...chainIds, wf.id]);
                      setMode('chain');
                    }}
                    title={isAr ? 'أضف للسلسلة المرئية' : 'Add to Visual Chain'}
                    className="p-1.5 rounded-md bg-white border border-[#D8DCE3] hover:border-[#2563EB] hover:text-[#2563EB] text-[#374151] shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Right Main Area: Interactive Visual Node Canvas + Parameter Inspector */}
      <div className="lg:col-span-8 xl:col-span-9 flex flex-col gap-4">
        {/* Canvas Mode & Execution Header */}
        <div className="rounded-xl bg-white border border-[#E2E5EA] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                mode === 'single'
                  ? 'bg-white text-[#111827] shadow-sm font-semibold'
                  : 'text-[#5B6472] hover:text-[#111827]'
              }`}
            >
              {isAr ? 'مخطط العقد التفاعلي' : 'Node Graph Inspector'}
            </button>
            <button
              type="button"
              onClick={() => setMode('chain')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                mode === 'chain'
                  ? 'bg-white text-[#111827] shadow-sm font-semibold'
                  : 'text-[#5B6472] hover:text-[#111827]'
              }`}
            >
              {isAr ? `ربط سلسلة مرئية (${chainedWorkflows.length})` : `Visual Chain Builder (${chainedWorkflows.length})`}
            </button>
          </div>

          {mode === 'single' && activeWf && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetLayout}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isAr ? 'ترتيب' : 'Reset Layout'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeChainIds([...chainIds, activeWf.id]);
                  setMode('chain');
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'أضف للسلسلة' : 'Add to Chain'}</span>
              </button>
              <button
                type="button"
                onClick={handleRunAnimatedSingle}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isAr ? 'تشغيل الفزيال وورك فلو' : 'Run Visual Graph'}</span>
              </button>
            </div>
          )}

          {mode === 'chain' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLoadStarterGameChain}
                className="px-2.5 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer"
              >
                {isAr ? 'تحميل سلسلة لعبة كاملة' : 'Load Full Game Chain'}
              </button>
              <button
                type="button"
                disabled={chainedWorkflows.length === 0}
                onClick={() => onChangeChainIds([])}
                className="px-2.5 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-red-50 hover:text-red-700 border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer disabled:opacity-40"
              >
                {isAr ? 'مسح' : 'Clear'}
              </button>
              <button
                type="button"
                disabled={chainedWorkflows.length === 0}
                onClick={handleRunAnimatedChain}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isAr ? `تنفيذ السلسلة (${chainedWorkflows.length})` : `Execute Chain (${chainedWorkflows.length})`}</span>
              </button>
            </div>
          )}
        </div>

        {/* SINGLE WORKFLOW INTERACTIVE NODE GRAPH */}
        {mode === 'single' && activeWf && (
          <>
            <div className="rounded-xl bg-white border border-[#E2E5EA] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[#ECEEF2] flex items-center justify-between gap-2 bg-[#FAFBFC]">
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-[#111827]">
                    {isAr ? activeWf.titleAr : activeWf.title}
                  </span>
                  <span className="text-[11px] text-[#5B6472] ms-2">
                    — {isAr ? 'اسحب العقد لتحريكها واضغط على أي عقدة لفحص المعاملات' : 'Drag nodes to rearrange · Click any node to inspect payload'}
                  </span>
                </div>
                <span className="font-code text-[11px] text-[#5B6472] tabular-nums shrink-0">
                  {activeWf.nodes.length} nodes · {activeWf.edges.length} wires
                </span>
              </div>

              {/* Blueprint Dot-Grid Canvas */}
              <div
                className="relative w-full overflow-x-auto select-none"
                style={{
                  minHeight: '390px',
                  backgroundColor: '#F8FAFC',
                  backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              >
                <div className="relative min-w-[990px] h-[390px]">
                  {/* SVG Bezier Wires */}
                  <svg className="absolute inset-0 w-full h-full pointer-events-none">
                    <defs>
                      <marker
                        id="wf-arrow"
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="6"
                        markerHeight="6"
                        orient="auto-start-reverse"
                      >
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
                      </marker>
                      <marker
                        id="wf-arrow-active"
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="6"
                        markerHeight="6"
                        orient="auto-start-reverse"
                      >
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" />
                      </marker>
                    </defs>

                    {activeWf.edges.map((edge) => {
                      const p1 = nodePositions[edge.from];
                      const p2 = nodePositions[edge.to];
                      if (!p1 || !p2) return null;
                      const x1 = p1.x + NODE_WIDTH;
                      const y1 = p1.y + NODE_HEIGHT / 2;
                      const x2 = p2.x;
                      const y2 = p2.y + NODE_HEIGHT / 2;
                      const dx = Math.max(45, Math.abs(x2 - x1) * 0.48);
                      const pathD = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2 - 4} ${y2}`;
                      const wireHot =
                        activeAnimNodeIds.includes(edge.from) &&
                        activeAnimNodeIds.includes(edge.to);
                      const midX = (x1 + x2) / 2;
                      const midY = (y1 + y2) / 2;

                      return (
                        <g key={edge.id}>
                          <path
                            d={pathD}
                            fill="none"
                            stroke={wireHot ? '#2563EB' : '#94A3B8'}
                            strokeWidth={wireHot ? 2.6 : 1.9}
                            markerEnd={wireHot ? 'url(#wf-arrow-active)' : 'url(#wf-arrow)'}
                          />
                          {edge.label && (
                            <g transform={`translate(${midX}, ${midY - 8})`}>
                              <rect
                                x={-26}
                                y={-9}
                                width={52}
                                height={16}
                                rx={4}
                                fill="#FFFFFF"
                                stroke="#E2E5EA"
                              />
                              <text
                                textAnchor="middle"
                                y={2.5}
                                fontSize={9.5}
                                fontWeight={600}
                                fill={wireHot ? '#1D4ED8' : '#475569'}
                              >
                                {edge.label}
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </svg>

                  {/* Draggable Node Cards */}
                  {activeWf.nodes.map((node) => {
                    const pos = nodePositions[node.id] ?? { x: node.x, y: node.y };
                    const st = KIND_STYLE[node.kind];
                    const isSel = selectedNodeId === node.id;
                    const isExec = activeAnimNodeIds.includes(node.id);

                    return (
                      <div
                        key={node.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedNodeId(node.id)}
                        onPointerDown={(e) => {
                          setSelectedNodeId(node.id);
                          dragRef.current = {
                            nodeId: node.id,
                            startClientX: e.clientX,
                            startClientY: e.clientY,
                            origX: pos.x,
                            origY: pos.y,
                          };
                        }}
                        style={{
                          transform: `translate(${pos.x}px, ${pos.y}px)`,
                          width: `${NODE_WIDTH}px`,
                          height: `${NODE_HEIGHT}px`,
                        }}
                        className={`absolute top-0 left-0 rounded-xl bg-white border transition-shadow cursor-grab active:cursor-grabbing flex flex-col justify-between p-2.5 ${
                          isExec
                            ? 'border-[#2563EB] ring-2 ring-[#2563EB]/25 shadow-md'
                            : isSel
                              ? 'border-[#111827] shadow-md'
                              : 'border-[#D8DCE3] shadow-sm hover:border-[#94A3B8]'
                        }`}
                      >
                        {/* Input / Output Sockets */}
                        {node.kind !== 'input' && (
                          <span
                            className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2"
                            style={{ borderColor: st.accent }}
                          />
                        )}
                        {node.kind !== 'output' && (
                          <span
                            className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2"
                            style={{ borderColor: st.accent }}
                          />
                        )}

                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wide"
                            style={{ color: st.text }}
                          >
                            <NodeKindIcon kind={node.kind} />
                            <span>{st.label}</span>
                          </span>
                          {isExec && <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />}
                        </div>

                        <div className="min-w-0">
                          <div className="text-[11.5px] font-semibold text-[#111827] truncate">
                            {isAr ? node.titleAr : node.title}
                          </div>
                          <div className="text-[10px] text-[#5B6472] truncate">{node.subtitle}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Selected Node Live Editable Parameter Inspector */}
            {selectedNode && (
              <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#2563EB]">
                      Selected Node · {KIND_STYLE[selectedNode.kind].label}
                    </span>
                    {Object.keys(editedParams).length > 0 && (
                      <button
                        type="button"
                        onClick={() => setEditedParams({})}
                        className="text-[10.5px] font-semibold text-[#D97706] hover:underline cursor-pointer"
                      >
                        {isAr ? 'إعادة ضبط القيم' : 'Reset Custom Values'}
                      </button>
                    )}
                  </div>
                  <div className="text-sm font-semibold text-[#111827]">
                    {isAr ? selectedNode.titleAr : selectedNode.title}
                  </div>
                  <div className="text-xs text-[#5B6472]">{selectedNode.subtitle}</div>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {Object.entries(selectedNode.params).map(([k, defaultVal]) => {
                    const currentVal = k in editedParams ? editedParams[k] : defaultVal;
                    const enumOpts = PARAM_ENUM_OPTIONS[k];
                    return (
                      <label
                        key={k}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] text-xs"
                      >
                        <span className="text-[#5B6472] font-medium">{k}:</span>
                        {enumOpts ? (
                          <select
                            value={String(currentVal)}
                            onChange={(e) =>
                              setEditedParams((prev) => ({ ...prev, [k]: e.target.value }))
                            }
                            className="bg-white border border-[#CBD5E1] rounded px-1.5 py-0.5 font-code text-[11px] font-semibold text-[#111827]"
                          >
                            {enumOpts.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : typeof defaultVal === 'boolean' ? (
                          <input
                            type="checkbox"
                            checked={Boolean(currentVal)}
                            onChange={(e) =>
                              setEditedParams((prev) => ({ ...prev, [k]: e.target.checked }))
                            }
                            className="accent-[#2563EB] cursor-pointer"
                          />
                        ) : typeof defaultVal === 'number' ? (
                          <input
                            type="number"
                            step={Number.isInteger(defaultVal) ? 1 : 0.1}
                            value={Number(currentVal)}
                            onChange={(e) =>
                              setEditedParams((prev) => ({
                                ...prev,
                                [k]: Number(e.target.value),
                              }))
                            }
                            className="w-16 bg-white border border-[#CBD5E1] rounded px-1.5 py-0.5 font-code text-[11px] font-semibold text-[#111827] tabular-nums"
                          />
                        ) : (
                          <input
                            type="text"
                            value={String(currentVal)}
                            onChange={(e) =>
                              setEditedParams((prev) => ({ ...prev, [k]: e.target.value }))
                            }
                            className="w-28 bg-white border border-[#CBD5E1] rounded px-1.5 py-0.5 font-code text-[11px] font-semibold text-[#111827]"
                          />
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {/* VISUAL CHAIN BUILDER (MULTI-WORKFLOW PIPELINE GRAPH) */}
        {mode === 'chain' && (
          <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-[#ECEEF2] pb-2.5">
              <div>
                <h3 className="text-sm font-semibold text-[#111827]">
                  {isAr ? 'مُنشئ سلسلة الوورك فلو المرئية' : 'Multi-Workflow Visual Chain Composer'}
                </h3>
                <p className="text-[11px] text-[#5B6472]">
                  {isAr
                    ? 'أضف مسارات من القائمة الجانبية بالضغط على (+) لربطها وتشغيلها كسلسلة متصلة لبناء لعبتك كاملة.'
                    : 'Click (+) on any workflow in the sidebar to wire multiple workflows into one continuous visual pipeline.'}
                </p>
              </div>
              <span className="font-code text-xs text-[#2563EB] font-semibold tabular-nums">
                {chainedWorkflows.length} Connected Nodes
              </span>
            </div>

            {chainedWorkflows.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-8 text-center space-y-3">
                <p className="text-xs text-[#5B6472]">
                  {isAr
                    ? 'السلسلة المرئية فارغة حالياً. أضف خطوات من القائمة أو حمل قالب اللعبة الكاملة.'
                    : 'Your Visual Chain is empty. Add workflows from the left sidebar or load a complete starter game chain.'}
                </p>
                <button
                  type="button"
                  onClick={handleLoadStarterGameChain}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تحميل سلسلة بناء لعبة كاملة (7 خطوات)' : 'Load 7-Step Full Game Chain'}</span>
                </button>
              </div>
            ) : (
              <div
                className="rounded-lg border border-[#E2E5EA] p-4 overflow-x-auto"
                style={{
                  backgroundColor: '#F8FAFC',
                  backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              >
                <div className="flex items-center gap-3 min-w-max py-2">
                  {chainedWorkflows.map((wf, idx) => {
                    const isHot = activeChainStep !== null && idx <= activeChainStep;
                    return (
                      <div key={`${wf.id}-${idx}`} className="flex items-center gap-3">
                        <div
                          className={`w-[225px] rounded-xl bg-white border p-3 space-y-2 transition-all ${
                            isHot
                              ? 'border-[#2563EB] ring-2 ring-[#2563EB]/25 shadow-md'
                              : 'border-[#D8DCE3] shadow-sm'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10.5px]">
                            <span className="font-code font-bold text-[#2563EB] tabular-nums">
                              STEP {String(idx + 1).padStart(2, '0')} · {wf.category.toUpperCase()}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => {
                                  const next = [...chainIds];
                                  const [m] = next.splice(idx, 1);
                                  next.splice(idx - 1, 0, m);
                                  onChangeChainIds(next);
                                }}
                                className="p-0.5 rounded hover:bg-[#F1F5F9] disabled:opacity-30 cursor-pointer"
                                title="Move Left"
                              >
                                <ArrowLeft className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === chainedWorkflows.length - 1}
                                onClick={() => {
                                  const next = [...chainIds];
                                  const [m] = next.splice(idx, 1);
                                  next.splice(idx + 1, 0, m);
                                  onChangeChainIds(next);
                                }}
                                className="p-0.5 rounded hover:bg-[#F1F5F9] disabled:opacity-30 cursor-pointer"
                                title="Move Right"
                              >
                                <ArrowRight className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onChangeChainIds(chainIds.filter((_, i) => i !== idx))
                                }
                                className="p-0.5 rounded hover:bg-red-50 hover:text-red-700 cursor-pointer"
                                title="Remove Step"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <div className="text-xs font-semibold text-[#111827] truncate">
                            {isAr ? wf.titleAr : wf.title}
                          </div>
                          <div className="font-code text-[10px] text-[#5B6472] truncate">
                            {wf.outputsLabel}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              onSelectWorkflowId(wf.id);
                              setMode('single');
                            }}
                            className="w-full py-1 rounded bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[10.5px] font-medium text-[#111827] cursor-pointer"
                          >
                            {isAr ? 'عرض العقد الداخلية' : 'Inspect Internal Graph'}
                          </button>
                        </div>

                        {idx < chainedWorkflows.length - 1 && (
                          <div className="flex items-center">
                            <div
                              className={`w-7 h-0.5 ${
                                activeChainStep !== null && idx < activeChainStep
                                  ? 'bg-[#2563EB]'
                                  : 'bg-[#94A3B8]'
                              }`}
                            />
                            <ArrowRight
                              className={`w-4 h-4 -ms-1 ${
                                activeChainStep !== null && idx < activeChainStep
                                  ? 'text-[#2563EB]'
                                  : 'text-[#64748B]'
                              }`}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

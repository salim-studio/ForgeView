import { useRef, useState } from 'react';
import { ArrowRight, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { ClipName } from '../types/platformer2d';

export interface AnimatorNodeDef {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tone: 'any' | 'entry' | 'exit' | 'default' | 'normal';
}

export interface AnimatorTransitionDef {
  id: string;
  from: string;
  to: string;
  condition: string;
  hasExitTime: boolean;
  duration: number;
  solo?: boolean;
  mute?: boolean;
  interruptionSource?: 'None' | 'CurrentState' | 'NextState';
  offset?: number;
}

export interface AnimatorLayerDef {
  name: string;
  weight: number;
  nodes: AnimatorNodeDef[];
  transitions: AnimatorTransitionDef[];
}

export interface AnimatorParamDef {
  name: string;
  kind: 'float' | 'int' | 'bool' | 'trigger';
  numValue?: number;
  boolValue?: boolean;
}

const DEFAULT_BASE_NODES: AnimatorNodeDef[] = [
  { id: 'Entry', label: 'Entry', x: 110, y: 192, w: 100, h: 30, tone: 'entry' },
  { id: 'Any State', label: 'Any State', x: 315, y: 42, w: 120, h: 32, tone: 'any' },
  { id: 'Exit', label: 'Exit', x: 540, y: 202, w: 96, h: 30, tone: 'exit' },
  { id: 'Death', label: 'Death', x: 315, y: 112, w: 146, h: 32, tone: 'normal' },
  { id: 'Falling', label: 'Falling', x: 515, y: 112, w: 146, h: 32, tone: 'normal' },
  { id: 'Idle', label: 'Idle', x: 315, y: 192, w: 146, h: 34, tone: 'default' },
  { id: 'Run', label: 'Run', x: 205, y: 298, w: 146, h: 32, tone: 'normal' },
  { id: 'Jump', label: 'Jump', x: 435, y: 298, w: 146, h: 32, tone: 'normal' },
];

const DEFAULT_BASE_TRANSITIONS: AnimatorTransitionDef[] = [
  { id: 't-entry-idle', from: 'Entry', to: 'Idle', condition: 'Default', hasExitTime: false, duration: 0.05 },
  { id: 't-any-death', from: 'Any State', to: 'Death', condition: 'Die (Trigger)', hasExitTime: false, duration: 0.1 },
  { id: 't-death-fall', from: 'Death', to: 'Falling', condition: 'Exit Time', hasExitTime: true, duration: 0.2 },
  { id: 't-fall-exit', from: 'Falling', to: 'Exit', condition: 'Exit Time', hasExitTime: true, duration: 0.15 },
  { id: 't-idle-run', from: 'Idle', to: 'Run', condition: 'Speed > 0.1', hasExitTime: false, duration: 0.08, offset: -7 },
  { id: 't-run-idle', from: 'Run', to: 'Idle', condition: 'Speed < 0.1', hasExitTime: false, duration: 0.08, offset: 7 },
  { id: 't-idle-jump', from: 'Idle', to: 'Jump', condition: 'Jump (Trigger)', hasExitTime: false, duration: 0.06, offset: -7 },
  { id: 't-jump-idle', from: 'Jump', to: 'Idle', condition: 'Exit Time', hasExitTime: true, duration: 0.15, offset: 7 },
  { id: 't-run-jump', from: 'Run', to: 'Jump', condition: 'Jump (Trigger)', hasExitTime: false, duration: 0.06, offset: -5 },
  { id: 't-jump-run', from: 'Jump', to: 'Run', condition: 'Speed > 0.1', hasExitTime: true, duration: 0.12, offset: 5 },
];

const DEFAULT_SHOOT_NODES: AnimatorNodeDef[] = [
  { id: 'Any State', label: 'Any State', x: 315, y: 48, w: 120, h: 32, tone: 'any' },
  { id: 'Empty', label: 'Empty', x: 315, y: 148, w: 146, h: 34, tone: 'default' },
  { id: 'Shoot', label: 'Shoot', x: 315, y: 252, w: 146, h: 34, tone: 'normal' },
];

const DEFAULT_SHOOT_TRANSITIONS: AnimatorTransitionDef[] = [
  { id: 't-any-shoot', from: 'Any State', to: 'Shoot', condition: 'Shoot (Trigger)', hasExitTime: false, duration: 0.05, offset: 18 },
  { id: 't-shoot-empty', from: 'Shoot', to: 'Empty', condition: 'Exit Time', hasExitTime: true, duration: 0.18, offset: -10 },
];

function createDefaultLayers(): AnimatorLayerDef[] {
  return [
    { name: 'Base Layer', weight: 1, nodes: DEFAULT_BASE_NODES, transitions: DEFAULT_BASE_TRANSITIONS },
    { name: 'shouting', weight: 1, nodes: DEFAULT_SHOOT_NODES, transitions: DEFAULT_SHOOT_TRANSITIONS },
  ];
}

function getTransitionSegment(a: AnimatorNodeDef, b: AnimatorNodeDef, offset = 0) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;

  const startDist = Math.abs(ux) * (a.w / 2) > Math.abs(uy) * (a.h / 2)
    ? (a.w / 2) / Math.max(0.01, Math.abs(ux))
    : (a.h / 2) / Math.max(0.01, Math.abs(uy));
  const endDist = Math.abs(ux) * (b.w / 2) > Math.abs(uy) * (b.h / 2)
    ? (b.w / 2) / Math.max(0.01, Math.abs(ux))
    : (b.h / 2) / Math.max(0.01, Math.abs(uy));

  const x1 = a.x + ux * Math.min(startDist, len * 0.45) + px * offset;
  const y1 = a.y + uy * Math.min(startDist, len * 0.45) + py * offset;
  const x2 = b.x - ux * Math.min(endDist, len * 0.45) + px * offset;
  const y2 = b.y - uy * Math.min(endDist, len * 0.45) + py * offset;
  return { x1, y1, x2, y2, ux, uy, px, py };
}

export function UnityAnimatorPanel({
  activeClip,
  animTime,
  speedParam,
  onSpeedChange,
  onSelectClip,
  onTriggerJump,
  onTriggerShoot,
  onTriggerDie,
  onOpenAnimationClip,
  onLog,
}: {
  activeClip: ClipName;
  animTime: number;
  speedParam: number;
  onSpeedChange: (val: number) => void;
  onSelectClip: (clip: ClipName) => void;
  onTriggerJump: () => void;
  onTriggerShoot: () => void;
  onTriggerDie: () => void;
  onOpenAnimationClip?: (clip: ClipName) => void;
  onLog?: (msg: string) => void;
}) {
  const [layers, setLayers] = useState<AnimatorLayerDef[]>(createDefaultLayers);
  const [activeLayerName, setActiveLayerName] = useState<string>('Base Layer');
  const [params, setParams] = useState<AnimatorParamDef[]>([
    { name: 'Speed', kind: 'float', numValue: speedParam },
    { name: 'Jump', kind: 'trigger' },
    { name: 'Shoot', kind: 'trigger' },
    { name: 'Die', kind: 'trigger' },
  ]);
  const [addParamKind, setAddParamKind] = useState<'float' | 'int' | 'bool' | 'trigger'>('trigger');
  const [showAddParam, setShowAddParam] = useState(false);
  const [newParamName, setNewParamName] = useState('');
  const [selectedStateId, setSelectedStateId] = useState<string>('Run');
  const [selectedTransitionId, setSelectedTransitionId] = useState<string | null>(null);
  const [makeTransitionFrom, setMakeTransitionFrom] = useState<string | null>(null);
  const [autoLiveLink, setAutoLiveLink] = useState(true);

  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    rectW: number;
    rectH: number;
  } | null>(null);

  const activeLayer = layers.find((l) => l.name === activeLayerName) || layers[0];
  const nodes = activeLayer.nodes;
  const transitions = activeLayer.transitions;

  const updateActiveLayer = (fn: (l: AnimatorLayerDef) => AnimatorLayerDef) => {
    setLayers((prev) => prev.map((l) => (l.name === activeLayer.name ? fn(l) : l)));
  };

  const handleStateClick = (node: AnimatorNodeDef) => {
    if (makeTransitionFrom) {
      if (makeTransitionFrom !== node.id) {
        const newTr: AnimatorTransitionDef = {
          id: `t-${Date.now()}`,
          from: makeTransitionFrom,
          to: node.id,
          condition: 'Exit Time',
          hasExitTime: true,
          duration: 0.15,
          offset: 0,
        };
        updateActiveLayer((l) => ({ ...l, transitions: [...l.transitions, newTr] }));
        setSelectedTransitionId(newTr.id);
        onLog?.(`Animator transition created: ${makeTransitionFrom} → ${node.id}`);
      }
      setMakeTransitionFrom(null);
      return;
    }

    setSelectedStateId(node.id);
    setSelectedTransitionId(null);
    if (!autoLiveLink) return;
    if (node.id === 'Run') onSelectClip('Run');
    else if (node.id === 'Idle') onSelectClip('Idle');
    else if (node.id === 'Jump') {
      onSelectClip('Jump');
      onTriggerJump();
    } else if (node.id === 'Shoot') {
      onSelectClip('Shoot');
      onTriggerShoot();
    } else if (node.id === 'Death') {
      onTriggerDie();
    }
  };

  const addState = () => {
    const idx = nodes.length + 1;
    const id = `State_${idx}`;
    const newNode: AnimatorNodeDef = {
      id,
      label: id,
      x: 120 + (idx * 35) % 420,
      y: 80 + (idx * 45) % 210,
      w: 132,
      h: 32,
      tone: 'normal',
    };
    updateActiveLayer((l) => ({ ...l, nodes: [...l.nodes, newNode] }));
    setSelectedStateId(id);
    setSelectedTransitionId(null);
    onLog?.(`Animator added state "${id}" in ${activeLayer.name}`);
  };

  const deleteSelected = () => {
    if (selectedTransitionId) {
      updateActiveLayer((l) => ({
        ...l,
        transitions: l.transitions.filter((t) => t.id !== selectedTransitionId),
      }));
      setSelectedTransitionId(null);
      onLog?.('Deleted Animator transition');
      return;
    }
    if (selectedStateId && selectedStateId !== 'Any State') {
      updateActiveLayer((l) => ({
        ...l,
        nodes: l.nodes.filter((n) => n.id !== selectedStateId),
        transitions: l.transitions.filter((t) => t.from !== selectedStateId && t.to !== selectedStateId),
      }));
      onLog?.(`Deleted Animator state "${selectedStateId}"`);
      setSelectedStateId('Any State');
    }
  };

  const addLayer = () => {
    const nextName = `Layer ${layers.length + 1}`;
    const nextLayer: AnimatorLayerDef = {
      name: nextName,
      weight: 1,
      nodes: [
        { id: 'Any State', label: 'Any State', x: 315, y: 48, w: 120, h: 32, tone: 'any' },
        { id: 'Empty', label: 'Empty', x: 315, y: 170, w: 146, h: 34, tone: 'default' },
      ],
      transitions: [],
    };
    setLayers((prev) => [...prev, nextLayer]);
    setActiveLayerName(nextName);
    onLog?.(`Added Animator layer "${nextName}"`);
  };

  const addParam = () => {
    const clean = newParamName.trim() || `${addParamKind}_${params.length + 1}`;
    if (params.some((p) => p.name === clean)) return;
    setParams((prev) => [
      ...prev,
      {
        name: clean,
        kind: addParamKind,
        numValue: addParamKind === 'float' || addParamKind === 'int' ? 0 : undefined,
        boolValue: addParamKind === 'bool' ? false : undefined,
      },
    ]);
    setNewParamName('');
    setShowAddParam(false);
    onLog?.(`Added Animator ${addParamKind} parameter "${clean}"`);
  };

  const selectedTransition = transitions.find((t) => t.id === selectedTransitionId) || null;
  const selectedNode = nodes.find((n) => n.id === selectedStateId) || null;
  const progress = Math.max(0.08, Math.min(1, (animTime % 0.4) / 0.4));

  return (
    <div className="relative flex flex-col h-[292px] sm:h-[312px] bg-[#262626] overflow-hidden select-none">
      {/* Unity Animator Sub-toolbar */}
      <div className="h-6 bg-[#313131] border-b border-[#1E1E1E] px-2 flex items-center justify-between gap-2 text-[10px] text-[#BDBDBD]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-white font-semibold truncate">{activeLayer.name}</span>
          <button
            type="button"
            onClick={addState}
            className="px-1.5 py-0.5 rounded bg-[#464646] hover:bg-[#5A5A5A] text-white inline-flex items-center gap-0.5 cursor-pointer"
            title="Create New State"
          >
            <Plus className="w-2.5 h-2.5" /> State
          </button>
          <button
            type="button"
            onClick={() => {
              if (!selectedStateId) return;
              setMakeTransitionFrom((prev) => (prev ? null : selectedStateId));
            }}
            className={`px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 cursor-pointer ${
              makeTransitionFrom ? 'bg-[#2563EB] text-white' : 'bg-[#464646] hover:bg-[#5A5A5A] text-white'
            }`}
            title="Make Transition from selected state"
          >
            <ArrowRight className="w-2.5 h-2.5" />
            {makeTransitionFrom ? `From ${makeTransitionFrom}...` : 'Transition'}
          </button>
          {(selectedTransition || (selectedNode && selectedNode.id !== 'Any State')) && (
            <button
              type="button"
              onClick={deleteSelected}
              className="p-0.5 rounded bg-[#464646] hover:bg-[#7F1D1D] text-white cursor-pointer"
              title="Delete Selected State / Transition"
            >
              <Trash2 className="w-2.5 h-2.5" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <label className="flex items-center gap-1 cursor-pointer">
            <input
              type="checkbox"
              checked={autoLiveLink}
              onChange={(e) => setAutoLiveLink(e.target.checked)}
              className="accent-[#38BDF8]"
            />
            <span className="hidden sm:inline">Auto Live Link</span>
          </label>
          <button
            type="button"
            onClick={() => {
              setLayers(createDefaultLayers());
              setActiveLayerName('Base Layer');
              setSelectedTransitionId(null);
              setMakeTransitionFrom(null);
              onLog?.('Animator graph layout reset');
            }}
            className="hover:text-white cursor-pointer"
            title="Reset Animator Layout"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-[164px_1fr] overflow-hidden">
        {/* Left Animator Sidebar: Layers + Parameters (Connected) */}
        <div className="bg-[#303030] border-r border-[#1F1F1F] flex flex-col justify-between text-[10px] overflow-hidden">
          {/* Layers */}
          <div className="border-b border-[#222222] overflow-y-auto max-h-[126px]">
            {layers.map((ly) => (
              <div
                key={ly.name}
                onClick={() => {
                  setActiveLayerName(ly.name);
                  setSelectedTransitionId(null);
                  setMakeTransitionFrom(null);
                }}
                className={`px-2 py-1 border-b border-[#262626] cursor-pointer space-y-0.5 ${
                  activeLayer.name === ly.name ? 'bg-[#3F3F3F] text-white' : 'text-[#CCCCCC] hover:bg-[#383838]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={`truncate ${activeLayer.name === ly.name ? 'font-semibold' : ''}`}>{ly.name}</span>
                  <div className="flex items-center gap-1">
                    <span className="text-[9px] font-code text-[#9CA3AF]">{ly.weight.toFixed(1)}</span>
                    {ly.name !== 'Base Layer' && ly.name !== 'shouting' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLayers((prev) => prev.filter((x) => x.name !== ly.name));
                          if (activeLayerName === ly.name) setActiveLayerName('Base Layer');
                        }}
                        className="hover:text-red-300 cursor-pointer"
                        title="Remove Layer"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                </div>
                {activeLayer.name === ly.name && (
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.1}
                    value={ly.weight}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      const w = Number(e.target.value);
                      updateActiveLayer((cur) => ({ ...cur, weight: w }));
                    }}
                    className="w-full h-1 accent-[#38BDF8] cursor-pointer"
                    title="Layer Weight"
                  />
                )}
              </div>
            ))}
            <div className="px-2 py-1 flex items-center justify-between text-[#BDBDBD] bg-[#2B2B2B] sticky bottom-0">
              <span>Layers</span>
              <button
                type="button"
                title="Add Layer"
                onClick={addLayer}
                className="hover:text-white cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Parameters (Connected) */}
          <div className="bg-[#2B2B2B] flex flex-col flex-1 min-h-0">
            <div className="px-2 py-1 flex items-center justify-between border-b border-[#222222] text-[#BDBDBD]">
              <span className="truncate">Parameters (Connected)</span>
              <button
                type="button"
                title="Add Parameter"
                onClick={() => setShowAddParam((v) => !v)}
                className="hover:text-white cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            {showAddParam && (
              <div className="p-1.5 border-b border-[#222222] bg-[#232323] space-y-1 text-[9px]">
                <input
                  value={newParamName}
                  onChange={(e) => setNewParamName(e.target.value)}
                  placeholder="Parameter name"
                  className="w-full bg-[#1B1B1B] border border-[#4A4A4A] rounded px-1 py-0.5 text-white outline-none"
                />
                <div className="flex gap-1">
                  <select
                    value={addParamKind}
                    onChange={(e) => setAddParamKind(e.target.value as 'float' | 'int' | 'bool' | 'trigger')}
                    className="flex-1 bg-[#1B1B1B] border border-[#4A4A4A] rounded px-1 py-0.5 text-white"
                  >
                    <option value="float">Float</option>
                    <option value="int">Int</option>
                    <option value="bool">Bool</option>
                    <option value="trigger">Trigger</option>
                  </select>
                  <button
                    type="button"
                    onClick={addParam}
                    className="px-2 py-0.5 rounded bg-[#2563EB] text-white cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>
            )}
            <div className="p-1.5 space-y-1 overflow-y-auto flex-1">
              {params.map((pm) => (
                <div key={pm.name} className="group flex items-center justify-between gap-1 text-[9.5px]">
                  <span className="text-[#D4D4D4] truncate" title={pm.kind}>{pm.name}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {pm.name === 'Speed' ? (
                      <input
                        type="number"
                        step={0.1}
                        min={0}
                        max={2}
                        value={speedParam}
                        onChange={(e) => {
                          const v = Math.max(0, Math.min(2, Number(e.target.value) || 0));
                          onSpeedChange(v);
                          if (v > 0.1) {
                            setSelectedStateId('Run');
                            onSelectClip('Run');
                          } else {
                            setSelectedStateId('Idle');
                            onSelectClip('Idle');
                          }
                        }}
                        className="w-11 bg-[#1E1E1E] border border-[#4A4A4A] rounded px-1 py-0.5 text-right font-code text-white"
                      />
                    ) : pm.kind === 'float' || pm.kind === 'int' ? (
                      <input
                        type="number"
                        step={pm.kind === 'int' ? 1 : 0.1}
                        value={pm.numValue ?? 0}
                        onChange={(e) => {
                          const v = Number(e.target.value) || 0;
                          setParams((prev) => prev.map((x) => (x.name === pm.name ? { ...x, numValue: v } : x)));
                        }}
                        className="w-11 bg-[#1E1E1E] border border-[#4A4A4A] rounded px-1 py-0.5 text-right font-code text-white"
                      />
                    ) : pm.kind === 'bool' ? (
                      <input
                        type="checkbox"
                        checked={Boolean(pm.boolValue)}
                        onChange={(e) => {
                          const v = e.target.checked;
                          setParams((prev) => prev.map((x) => (x.name === pm.name ? { ...x, boolValue: v } : x)));
                        }}
                        className="accent-[#38BDF8]"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (pm.name === 'Jump') {
                            setSelectedStateId('Jump');
                            onTriggerJump();
                          } else if (pm.name === 'Shoot') {
                            setActiveLayerName('shouting');
                            setSelectedStateId('Shoot');
                            onTriggerShoot();
                          } else if (pm.name === 'Die') {
                            setActiveLayerName('Base Layer');
                            setSelectedStateId('Death');
                            onTriggerDie();
                          } else {
                            onLog?.(`Animator Trigger fired → ${pm.name}`);
                          }
                        }}
                        className="w-3.5 h-3.5 rounded-full border border-[#9CA3AF] hover:bg-[#38BDF8] hover:border-[#38BDF8] cursor-pointer shrink-0"
                        title={`Trigger ${pm.name}`}
                      />
                    )}
                    {!['Speed', 'Jump', 'Shoot', 'Die'].includes(pm.name) && (
                      <button
                        type="button"
                        onClick={() => setParams((prev) => prev.filter((x) => x.name !== pm.name))}
                        className="opacity-0 group-hover:opacity-100 hover:text-red-300 cursor-pointer"
                        title="Delete parameter"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Graph Canvas + Transition Inspector Footer */}
        <div className="relative flex flex-col overflow-hidden">
          <svg
            ref={svgRef}
            viewBox="0 0 640 350"
            className={`w-full flex-1 block ${makeTransitionFrom ? 'cursor-crosshair' : ''}`}
            onPointerDown={() => {
              setSelectedTransitionId(null);
            }}
            onPointerMove={(e) => {
              if (!dragRef.current) return;
              const d = dragRef.current;
              const dx = ((e.clientX - d.startX) * 640) / d.rectW;
              const dy = ((e.clientY - d.startY) * 350) / d.rectH;
              updateActiveLayer((l) => ({
                ...l,
                nodes: l.nodes.map((n) =>
                  n.id === d.id
                    ? {
                        ...n,
                        x: Math.max(75, Math.min(565, d.origX + dx)),
                        y: Math.max(24, Math.min(326, d.origY + dy)),
                      }
                    : n
                ),
              }));
            }}
            onPointerUp={() => { dragRef.current = null; }}
            onPointerLeave={() => { dragRef.current = null; }}
          >
            <defs>
              <pattern id="anim-grid-sm" width="16" height="16" patternUnits="userSpaceOnUse">
                <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#2D2D2D" strokeWidth="1" />
              </pattern>
              <pattern id="anim-grid-lg" width="80" height="80" patternUnits="userSpaceOnUse">
                <rect width="80" height="80" fill="url(#anim-grid-sm)" />
                <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#1F1F1F" strokeWidth="1.2" />
              </pattern>
            </defs>
            <rect width="640" height="350" fill="url(#anim-grid-lg)" />

            {/* Clickable Transition Arrows */}
            {transitions.map((tr) => {
              const a = nodes.find((n) => n.id === tr.from);
              const b = nodes.find((n) => n.id === tr.to);
              if (!a || !b) return null;
              const { x1, y1, x2, y2, ux, uy, px, py } = getTransitionSegment(a, b, tr.offset ?? 0);
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;
              const head = `${mx + ux * 6},${my + uy * 6} ${mx - ux * 5 + px * 4.5},${my - uy * 5 + py * 4.5} ${mx - ux * 5 - px * 4.5},${my - uy * 5 - py * 4.5}`;
              const isSelected = selectedTransitionId === tr.id;
              const isActive =
                (tr.to === 'Run' && selectedStateId === 'Run' && speedParam > 0.1) ||
                (tr.to === 'Idle' && selectedStateId === 'Idle' && tr.from === 'Run') ||
                (tr.to === 'Jump' && selectedStateId === 'Jump' && tr.from === 'Idle') ||
                (tr.to === 'Death' && selectedStateId === 'Death') ||
                (tr.to === 'Shoot' && selectedStateId === 'Shoot');
              const stroke = tr.mute
                ? '#EF4444'
                : tr.solo
                  ? '#22C55E'
                  : isSelected
                    ? '#FACC15'
                    : isActive
                      ? '#60A5FA'
                      : '#E5E7EB';
              return (
                <g
                  key={tr.id}
                  className="cursor-pointer"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedTransitionId(tr.id);
                    setMakeTransitionFrom(null);
                  }}
                >
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth="10" />
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={stroke}
                    strokeWidth={isSelected ? 2.8 : tr.solo || tr.mute || isActive ? 2.2 : 1.5}
                    strokeDasharray={tr.mute ? '4 3' : undefined}
                    opacity={isSelected || isActive || tr.solo || tr.mute ? 1 : 0.88}
                  />
                  <polygon points={head} fill={stroke} />
                </g>
              );
            })}

            {/* State Machine Nodes */}
            {nodes.map((node) => {
              const fill =
                node.tone === 'entry'
                  ? '#15803D'
                  : node.tone === 'exit'
                    ? '#991B1B'
                    : node.tone === 'any'
                      ? '#4D8E8C'
                      : node.tone === 'default'
                        ? '#B96B22'
                        : '#3C3E42';
              const isActiveClip =
                (node.id === 'Run' && activeClip === 'Run') ||
                (node.id === 'Idle' && activeClip === 'Idle') ||
                (node.id === 'Jump' && activeClip === 'Jump') ||
                (node.id === 'Shoot' && activeClip === 'Shoot');
              const isSelected = selectedStateId === node.id || isActiveClip || makeTransitionFrom === node.id;
              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x} ${node.y})`}
                  className="cursor-pointer"
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (['Run', 'Idle', 'Jump', 'Shoot'].includes(node.id)) {
                      onOpenAnimationClip?.(node.id as ClipName);
                    }
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    handleStateClick(node);
                    const svg = svgRef.current;
                    if (svg && !makeTransitionFrom) {
                      const rect = svg.getBoundingClientRect();
                      dragRef.current = {
                        id: node.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: node.x,
                        origY: node.y,
                        rectW: Math.max(1, rect.width),
                        rectH: Math.max(1, rect.height),
                      };
                    }
                  }}
                >
                  <rect
                    x={-node.w / 2}
                    y={-node.h / 2}
                    width={node.w}
                    height={node.h}
                    rx="3"
                    fill={fill}
                    stroke={makeTransitionFrom === node.id ? '#FACC15' : isSelected ? '#60A5FA' : '#181818'}
                    strokeWidth={isSelected ? 1.8 : 1.2}
                  />
                  {isActiveClip && node.tone !== 'any' && (
                    <g>
                      <rect x={-node.w / 2 + 2} y={node.h / 2 - 6} width={node.w - 4} height="4" rx="1" fill="#1F2937" />
                      <rect
                        x={-node.w / 2 + 2}
                        y={node.h / 2 - 6}
                        width={(node.w - 4) * progress}
                        height="4"
                        rx="1"
                        fill="#38BDF8"
                      />
                    </g>
                  )}
                  <text
                    textAnchor="middle"
                    y={isActiveClip && node.tone !== 'any' ? 1 : 4}
                    fontSize="11.5"
                    fontWeight="600"
                    fill="#F3F4F6"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Compact Selected Transition Inspector Strip */}
          {selectedTransition && (
            <div className="bg-[#2F2F2F] border-t border-[#1E1E1E] px-2 py-1 flex flex-wrap items-center justify-between gap-2 text-[9.5px]">
              <span className="text-amber-300 font-semibold">
                {selectedTransition.from} → {selectedTransition.to}
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                <label className="flex items-center gap-1 cursor-pointer text-emerald-300">
                  <input
                    type="checkbox"
                    checked={Boolean(selectedTransition.solo)}
                    onChange={(e) => {
                      const v = e.target.checked;
                      updateActiveLayer((l) => ({
                        ...l,
                        transitions: l.transitions.map((t) =>
                          t.id === selectedTransition.id ? { ...t, solo: v } : t
                        ),
                      }));
                    }}
                    className="accent-emerald-500"
                  />
                  Solo
                </label>
                <label className="flex items-center gap-1 cursor-pointer text-rose-300">
                  <input
                    type="checkbox"
                    checked={Boolean(selectedTransition.mute)}
                    onChange={(e) => {
                      const v = e.target.checked;
                      updateActiveLayer((l) => ({
                        ...l,
                        transitions: l.transitions.map((t) =>
                          t.id === selectedTransition.id ? { ...t, mute: v } : t
                        ),
                      }));
                    }}
                    className="accent-rose-500"
                  />
                  Mute
                </label>
                <input
                  value={selectedTransition.condition}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateActiveLayer((l) => ({
                      ...l,
                      transitions: l.transitions.map((t) =>
                        t.id === selectedTransition.id ? { ...t, condition: val } : t
                      ),
                    }));
                  }}
                  className="w-24 bg-[#1F1F1F] border border-[#4A4A4A] rounded px-1 py-0.5 text-white"
                  title="Transition Condition"
                />
                <label className="flex items-center gap-1 cursor-pointer text-[#D4D4D4]">
                  <input
                    type="checkbox"
                    checked={selectedTransition.hasExitTime}
                    onChange={(e) => {
                      const v = e.target.checked;
                      updateActiveLayer((l) => ({
                        ...l,
                        transitions: l.transitions.map((t) =>
                          t.id === selectedTransition.id ? { ...t, hasExitTime: v } : t
                        ),
                      }));
                    }}
                    className="accent-[#38BDF8]"
                  />
                  Exit Time
                </label>
                <label className="flex items-center gap-1 text-[#BDBDBD]">
                  Dur
                  <input
                    type="number"
                    step={0.05}
                    min={0}
                    max={2}
                    value={selectedTransition.duration}
                    onChange={(e) => {
                      const v = Math.max(0, Number(e.target.value) || 0);
                      updateActiveLayer((l) => ({
                        ...l,
                        transitions: l.transitions.map((t) =>
                          t.id === selectedTransition.id ? { ...t, duration: v } : t
                        ),
                      }));
                    }}
                    className="w-10 bg-[#1F1F1F] border border-[#4A4A4A] rounded px-1 py-0.5 font-code text-white text-right"
                  />
                </label>
                <button
                  type="button"
                  onClick={deleteSelected}
                  className="text-red-300 hover:text-red-200 cursor-pointer"
                  title="Delete Transition"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

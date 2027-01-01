import { useState } from 'react';
import { Check, Crosshair, Grid, Layers, Package, RotateCcw, Scissors } from 'lucide-react';
import { DEFAULT_SPRITE_SHEETS } from '../data/platformer2dDefaults';
import { Scene2DNode, SpriteSliceRect } from '../types/platformer2d';

interface SpriteEditorPanelProps {
  selectedNode: Scene2DNode | null;
  onApplySliceToNode: (patch: Partial<Scene2DNode>, message: string) => void;
}

const SHEET_W = 400;
const SHEET_H = 190;

export function SpriteEditorPanel({
  selectedNode,
  onApplySliceToNode,
}: SpriteEditorPanelProps) {
  const defaultSheetKey =
    selectedNode?.kind === 'ufo_platform' || selectedNode?.kind === 'bridge' || selectedNode?.kind === 'platform' || selectedNode?.kind === 'tower'
      ? 'env_atlas'
      : 'char_hero_parts';

  const [sheetKey, setSheetKey] = useState<'char_hero_parts' | 'env_atlas'>(defaultSheetKey);
  const [sheets, setSheets] = useState<Record<string, SpriteSliceRect[]>>(() =>
    JSON.parse(JSON.stringify(DEFAULT_SPRITE_SHEETS)) as Record<string, SpriteSliceRect[]>
  );
  const [selectedSliceId, setSelectedSliceId] = useState<string>(
    DEFAULT_SPRITE_SHEETS[defaultSheetKey][0].id
  );
  const [sliceMode, setSliceMode] = useState<'automatic' | 'cell_size' | 'cell_count'>('automatic');
  const [sliceOpen, setSliceOpen] = useState(false);
  const [trimAlpha, setTrimAlpha] = useState(true);
  const [cellW, setCellW] = useState(96);
  const [cellH, setCellH] = useState(80);
  const [cols, setCols] = useState(3);
  const [rows, setRows] = useState(2);

  const slices = sheets[sheetKey] || [];
  const activeSlice = slices.find((s) => s.id === selectedSliceId) || slices[0] || null;

  const updateActiveSlice = (patch: Partial<SpriteSliceRect>) => {
    if (!activeSlice) return;
    setSheets((prev) => ({
      ...prev,
      [sheetKey]: prev[sheetKey].map((s) => (s.id === activeSlice.id ? { ...s, ...patch } : s)),
    }));
  };

  const runSlice = () => {
    if (sliceMode === 'automatic') {
      const resetList = JSON.parse(JSON.stringify(DEFAULT_SPRITE_SHEETS[sheetKey])) as SpriteSliceRect[];
      setSheets((prev) => ({ ...prev, [sheetKey]: resetList }));
      setSelectedSliceId(resetList[0]?.id || '');
      setSliceOpen(false);
      onApplySliceToNode({}, `Sprite Editor: Automatic tight slice generated ${resetList.length} sprites`);
      return;
    }

    const generated: SpriteSliceRect[] = [];
    if (sliceMode === 'cell_size') {
      const cw = Math.max(32, Math.min(200, cellW));
      const ch = Math.max(32, Math.min(180, cellH));
      let idx = 0;
      for (let y = 8; y + ch <= SHEET_H; y += ch + 4) {
        for (let x = 8; x + cw <= SHEET_W; x += cw + 4) {
          generated.push({
            id: `sl-grid-${idx}`,
            name: `${sheetKey}_${idx}`,
            x,
            y,
            w: cw,
            h: ch,
            pivotX: 0.5,
            pivotY: 0.5,
            border: { l: 0, t: 0, r: 0, b: 0 },
          });
          idx += 1;
        }
      }
    } else {
      const c = Math.max(1, Math.min(6, cols));
      const r = Math.max(1, Math.min(4, rows));
      const cw = Math.floor((SHEET_W - 16) / c);
      const ch = Math.floor((SHEET_H - 16) / r);
      let idx = 0;
      for (let ri = 0; ri < r; ri++) {
        for (let ci = 0; ci < c; ci++) {
          generated.push({
            id: `sl-cnt-${idx}`,
            name: `${sheetKey}_${idx}`,
            x: 8 + ci * cw,
            y: 8 + ri * ch,
            w: cw - 4,
            h: ch - 4,
            pivotX: 0.5,
            pivotY: 0.5,
            border: { l: 0, t: 0, r: 0, b: 0 },
          });
          idx += 1;
        }
      }
    }
    if (generated.length > 0) {
      setSheets((prev) => ({ ...prev, [sheetKey]: generated }));
      setSelectedSliceId(generated[0].id);
    }
    setSliceOpen(false);
    onApplySliceToNode({}, `Sprite Editor: Sliced ${generated.length} grid sprites`);
  };

  const applyToSelected = () => {
    if (!activeSlice) return;
    onApplySliceToNode(
      {
        spriteName: activeSlice.name,
        spritePivot: { x: activeSlice.pivotX, y: activeSlice.pivotY },
      },
      `Applied Sprite Editor slice "${activeSlice.name}" (Pivot ${activeSlice.pivotX.toFixed(2)}, ${activeSlice.pivotY.toFixed(2)})`
    );
  };

  const handleRevert = () => {
    const fresh = JSON.parse(JSON.stringify(DEFAULT_SPRITE_SHEETS[sheetKey])) as SpriteSliceRect[];
    setSheets((prev) => ({ ...prev, [sheetKey]: fresh }));
    setSelectedSliceId(fresh[0]?.id || '');
    onApplySliceToNode({}, 'Sprite Editor: Reverted changes');
  };

  return (
    <div className="h-[292px] sm:h-[312px] bg-[#2B2B2B] flex flex-col select-none">
      {/* Unity Sprite Editor Toolbar */}
      <div className="bg-[#363636] border-b border-[#222222] px-2 py-1 flex flex-wrap items-center justify-between gap-2 text-[10px]">
        <div className="flex items-center gap-1.5">
          <select
            value={sheetKey}
            onChange={(e) => {
              const next = e.target.value as 'char_hero_parts' | 'env_atlas';
              setSheetKey(next);
              setSelectedSliceId((sheets[next] || [])[0]?.id || '');
            }}
            className="bg-[#252525] border border-[#4A4A4A] rounded px-1.5 py-0.5 text-white text-[10px] cursor-pointer"
          >
            <option value="char_hero_parts">char_hero_parts.png</option>
            <option value="env_atlas">env_atlas.png</option>
          </select>

          <div className="relative">
            <button
              type="button"
              onClick={() => setSliceOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#4A4A4A] hover:bg-[#5A5A5A] text-white cursor-pointer"
            >
              <Scissors className="w-3 h-3 text-sky-300" />
              <span>Slice</span>
            </button>
            {sliceOpen && (
              <div className="absolute left-0 top-full mt-1 z-40 w-52 rounded bg-[#2B2B2B] border border-[#171717] shadow-2xl p-2 space-y-1.5 text-[10px] text-[#E5E5E5]">
                <label className="grid grid-cols-[64px_1fr] items-center gap-1">
                  <span className="text-[#9CA3AF]">Type</span>
                  <select
                    value={sliceMode}
                    onChange={(e) => setSliceMode(e.target.value as 'automatic' | 'cell_size' | 'cell_count')}
                    className="bg-[#383838] border border-[#4D4D4D] rounded px-1 py-0.5 text-white"
                  >
                    <option value="automatic">Automatic</option>
                    <option value="cell_size">Grid By Cell Size</option>
                    <option value="cell_count">Grid By Cell Count</option>
                  </select>
                </label>
                {sliceMode === 'cell_size' && (
                  <div className="grid grid-cols-2 gap-1">
                    <label className="flex items-center gap-1">
                      <span className="text-[#9CA3AF]">X</span>
                      <input type="number" value={cellW} onChange={(e) => setCellW(Number(e.target.value))} className="w-full bg-[#383838] border border-[#4D4D4D] rounded px-1 py-0.5 text-white font-code" />
                    </label>
                    <label className="flex items-center gap-1">
                      <span className="text-[#9CA3AF]">Y</span>
                      <input type="number" value={cellH} onChange={(e) => setCellH(Number(e.target.value))} className="w-full bg-[#383838] border border-[#4D4D4D] rounded px-1 py-0.5 text-white font-code" />
                    </label>
                  </div>
                )}
                {sliceMode === 'cell_count' && (
                  <div className="grid grid-cols-2 gap-1">
                    <label className="flex items-center gap-1">
                      <span className="text-[#9CA3AF]">Cols</span>
                      <input type="number" value={cols} onChange={(e) => setCols(Number(e.target.value))} className="w-full bg-[#383838] border border-[#4D4D4D] rounded px-1 py-0.5 text-white font-code" />
                    </label>
                    <label className="flex items-center gap-1">
                      <span className="text-[#9CA3AF]">Rows</span>
                      <input type="number" value={rows} onChange={(e) => setRows(Number(e.target.value))} className="w-full bg-[#383838] border border-[#4D4D4D] rounded px-1 py-0.5 text-white font-code" />
                    </label>
                  </div>
                )}
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={trimAlpha} onChange={(e) => setTrimAlpha(e.target.checked)} />
                  <span>Trim Alpha Bounds</span>
                </label>
                <button
                  type="button"
                  onClick={runSlice}
                  className="w-full py-1 rounded bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold cursor-pointer"
                >
                  Slice Sheet
                </button>
              </div>
            )}
          </div>

          <span className="text-[#9CA3AF] hidden sm:inline">
            {slices.length} Sprites · Alpha{trimAlpha ? ' Trimmed' : ''}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleRevert}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#4A4A4A] hover:bg-[#5A5A5A] text-white cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Revert</span>
          </button>
          <button
            type="button"
            onClick={applyToSelected}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold cursor-pointer"
          >
            <Check className="w-3 h-3" />
            <span>Apply</span>
          </button>
        </div>
      </div>

      {/* Main Checkerboard Sheet + Floating Sprite Rect Inspector */}
      <div className="flex-1 grid grid-cols-[1fr_218px] overflow-hidden">
        <div
          className="relative overflow-hidden flex items-center justify-center p-2"
          style={{
            backgroundImage:
              'linear-gradient(45deg, #343434 25%, transparent 25%), linear-gradient(-45deg, #343434 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #343434 75%), linear-gradient(-45deg, transparent 75%, #343434 75%)',
            backgroundSize: '16px 16px',
            backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
            backgroundColor: '#252525',
          }}
        >
          <svg viewBox={`0 0 ${SHEET_W} ${SHEET_H}`} className="w-full h-full max-h-[250px]">
            {/* Built-in Vector Sprite Sheet Artwork */}
            {sheetKey === 'char_hero_parts' ? (
              <g>
                {/* body */}
                <g transform="translate(64 82)">
                  <path d="M -24 -36 C -34 -10, -34 26, -20 44 C -6 56, 18 54, 28 40 C 38 20, 32 -18, 22 -38 C 10 -52, -14 -52, -24 -36 Z" fill="#C79B74" stroke="#4A2F1B" strokeWidth="3" />
                  <circle cx="-4" cy="-14" r="9" fill="#FFFFFF" stroke="#111" strokeWidth="1.8" />
                  <circle cx="-2" cy="-14" r="3" fill="#111" />
                  <circle cx="13" cy="-15" r="4" fill="#111" />
                </g>
                {/* bazooka */}
                <g transform="translate(192 50)">
                  <rect x="-56" y="-14" width="96" height="28" rx="8" fill="#2A2320" stroke="#111" strokeWidth="2.5" />
                  <ellipse cx="42" cy="0" rx="11" ry="18" fill="#DC2626" stroke="#111" strokeWidth="2.5" />
                </g>
                {/* hat */}
                <g transform="translate(154 114)">
                  <ellipse cx="0" cy="8" rx="20" ry="6" fill="#18181B" />
                  <path d="M -12 8 Q -12 -14 0 -14 Q 12 -14 12 8 Z" fill="#27272A" />
                </g>
                {/* tache */}
                <path transform="translate(230 108)" d="M 0 0 C -10 -4, -18 8, -26 -2 C -16 4, -8 4, 0 0 C 8 4, 16 4, 26 -2 C 18 8, 10 -4, 0 0 Z" fill="#171412" />
                {/* foot */}
                <ellipse cx="305" cy="45" rx="20" ry="11" fill="#18181B" />
                {/* alien ship */}
                <g transform="translate(320 118)">
                  <ellipse cx="0" cy="4" rx="34" ry="16" fill="#84CC16" stroke="#1A2E05" strokeWidth="2.5" />
                  <path d="M -18 0 Q 0 -26 18 0 Z" fill="#67E8F9" stroke="#155E75" strokeWidth="2" />
                </g>
              </g>
            ) : (
              <g>
                {/* UFO */}
                <g transform="translate(124 58) scale(0.36)">
                  <path d="M -276 8 C -276 -8, -210 -22, -162 -30 C -118 -50, -64 -62, 0 -62 C 64 -62, 118 -50, 162 -30 C 210 -22, 276 -8, 276 8 C 240 22, 130 28, 0 28 C -130 28, -240 22, -276 8 Z" fill="#6E6188" stroke="#221C2C" strokeWidth="4" />
                  <ellipse cx="0" cy="-22" rx="26" ry="20" fill="#22F7D6" stroke="#2E263D" strokeWidth="4" />
                </g>
                {/* Bridge */}
                <g transform="translate(106 135) scale(0.8)">
                  <rect x="-95" y="-6" width="190" height="16" rx="4" fill="#19D3E6" stroke="#05414A" strokeWidth="2.5" />
                </g>
                {/* Tower */}
                <g transform="translate(306 105) scale(0.42)">
                  <polygon points="-28,-128 0,-188 28,-128" fill="#768792" stroke="#454E54" strokeWidth="2.5" />
                  <rect x="-48" y="-128" width="96" height="220" fill="#C7B89A" stroke="#6E634F" strokeWidth="2.5" />
                </g>
              </g>
            )}

            {/* Interactive Slice Rects + 9-Slice Borders + Pivot Handles */}
            {slices.map((sl) => {
              const isSel = activeSlice?.id === sl.id;
              const px = sl.x + sl.w * sl.pivotX;
              const py = sl.y + sl.h * sl.pivotY;
              return (
                <g
                  key={sl.id}
                  onClick={() => setSelectedSliceId(sl.id)}
                  className="cursor-pointer"
                >
                  <rect
                    x={sl.x}
                    y={sl.y}
                    width={sl.w}
                    height={sl.h}
                    fill={isSel ? 'rgba(56, 189, 248, 0.12)' : 'transparent'}
                    stroke={isSel ? '#38BDF8' : '#4ADE80'}
                    strokeWidth={isSel ? 1.8 : 1}
                  />
                  {/* 9-slice inner borders */}
                  {isSel && sl.border.l > 0 && (
                    <line x1={sl.x + sl.border.l} y1={sl.y} x2={sl.x + sl.border.l} y2={sl.y + sl.h} stroke="#4ADE80" strokeDasharray="3 2" strokeWidth="1" />
                  )}
                  {isSel && sl.border.r > 0 && (
                    <line x1={sl.x + sl.w - sl.border.r} y1={sl.y} x2={sl.x + sl.w - sl.border.r} y2={sl.y + sl.h} stroke="#4ADE80" strokeDasharray="3 2" strokeWidth="1" />
                  )}
                  {isSel && sl.border.t > 0 && (
                    <line x1={sl.x} y1={sl.y + sl.border.t} x2={sl.x + sl.w} y2={sl.y + sl.border.t} stroke="#4ADE80" strokeDasharray="3 2" strokeWidth="1" />
                  )}
                  {isSel && sl.border.b > 0 && (
                    <line x1={sl.x} y1={sl.y + sl.h - sl.border.b} x2={sl.x + sl.w} y2={sl.y + sl.h - sl.border.b} stroke="#4ADE80" strokeDasharray="3 2" strokeWidth="1" />
                  )}
                  {/* Pivot crosshair */}
                  <circle
                    cx={px}
                    cy={py}
                    r={isSel ? 5 : 3.2}
                    fill={isSel ? '#38BDF8' : 'rgba(255,255,255,0.6)'}
                    stroke="#111827"
                    strokeWidth="1.2"
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Unity Floating Sprite Rect & Pivot Inspector */}
        <div className="bg-[#333333] border-l border-[#222222] p-2 overflow-y-auto space-y-1.5 text-[10px]">
          <div className="font-semibold text-white flex items-center gap-1 border-b border-[#242424] pb-1">
            <Crosshair className="w-3 h-3 text-sky-400" />
            <span>Sprite</span>
          </div>
          {activeSlice ? (
            <>
              <label className="block space-y-0.5">
                <span className="text-[#9CA3AF]">Name</span>
                <input
                  value={activeSlice.name}
                  onChange={(e) => updateActiveSlice({ name: e.target.value })}
                  className="w-full bg-[#252525] border border-[#4A4A4A] rounded px-1.5 py-0.5 text-white"
                />
              </label>
              <div className="grid grid-cols-2 gap-1">
                {(['x', 'y', 'w', 'h'] as const).map((k) => (
                  <label key={k} className="grid grid-cols-[14px_1fr] items-center gap-1">
                    <span className="uppercase text-[#9CA3AF] font-code">{k}</span>
                    <input
                      type="number"
                      value={activeSlice[k]}
                      onChange={(e) => updateActiveSlice({ [k]: Math.max(4, Number(e.target.value) || 0) })}
                      className="w-full bg-[#252525] border border-[#4A4A4A] rounded px-1 py-0.5 font-code text-white"
                    />
                  </label>
                ))}
              </div>
              <div className="pt-0.5">
                <span className="text-[#9CA3AF]">Border (9-Slice L / T / R / B)</span>
                <div className="grid grid-cols-4 gap-1 mt-0.5">
                  {(['l', 't', 'r', 'b'] as const).map((bk) => (
                    <input
                      key={bk}
                      type="number"
                      min={0}
                      max={40}
                      value={activeSlice.border[bk]}
                      onChange={(e) =>
                        updateActiveSlice({
                          border: { ...activeSlice.border, [bk]: Math.max(0, Number(e.target.value) || 0) },
                        })
                      }
                      className="w-full bg-[#252525] border border-[#4A4A4A] rounded px-1 py-0.5 font-code text-white text-center"
                    />
                  ))}
                </div>
              </div>
              <div className="pt-0.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[#9CA3AF]">Pivot</span>
                  <div className="flex gap-1 text-[9px]">
                    <button
                      type="button"
                      onClick={() => updateActiveSlice({ pivotX: 0.5, pivotY: 0.5 })}
                      className="px-1.5 py-0.5 rounded bg-[#464646] hover:bg-[#5A5A5A] text-white cursor-pointer"
                    >
                      Center
                    </button>
                    <button
                      type="button"
                      onClick={() => updateActiveSlice({ pivotX: 0.5, pivotY: 1 })}
                      className="px-1.5 py-0.5 rounded bg-[#464646] hover:bg-[#5A5A5A] text-white cursor-pointer"
                    >
                      Bottom
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <label className="grid grid-cols-[14px_1fr] items-center gap-1">
                    <span className="text-[#9CA3AF] font-code">X</span>
                    <input
                      type="number"
                      step={0.05}
                      min={0}
                      max={1}
                      value={activeSlice.pivotX}
                      onChange={(e) => updateActiveSlice({ pivotX: Math.max(0, Math.min(1, Number(e.target.value) || 0)) })}
                      className="w-full bg-[#252525] border border-[#4A4A4A] rounded px-1 py-0.5 font-code text-white"
                    />
                  </label>
                  <label className="grid grid-cols-[14px_1fr] items-center gap-1">
                    <span className="text-[#9CA3AF] font-code">Y</span>
                    <input
                      type="number"
                      step={0.05}
                      min={0}
                      max={1}
                      value={activeSlice.pivotY}
                      onChange={(e) => updateActiveSlice({ pivotY: Math.max(0, Math.min(1, Number(e.target.value) || 0)) })}
                      className="w-full bg-[#252525] border border-[#4A4A4A] rounded px-1 py-0.5 font-code text-white"
                    />
                  </label>
                </div>
              </div>
              <button
                type="button"
                onClick={applyToSelected}
                className="w-full mt-1 py-1 rounded bg-[#2C5D87] hover:bg-[#3670A3] text-white font-semibold cursor-pointer"
              >
                Assign to {selectedNode?.name || 'Selection'}
              </button>
            </>
          ) : (
            <div className="text-[#9CA3AF]">Select a slice rect</div>
          )}
        </div>
      </div>
    </div>
  );
}

interface AtlasEntry {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

export function SpritePackerPanel({
  nodes,
  onPackDone,
}: {
  nodes: Scene2DNode[];
  onPackDone: (msg: string) => void;
}) {
  const [policy, setPolicy] = useState<'TightPackerPolicy' | 'DefaultPackerPolicy'>('TightPackerPolicy');
  const [padding, setPadding] = useState<number>(4);
  const [atlasSize, setAtlasSize] = useState<'512x512' | '1024x1024'>('1024x1024');
  const [packedCount, setPackedCount] = useState<number>(1);
  const [selectedAtlasId, setSelectedAtlasId] = useState<string>('env_PlatformUfo');

  const baseItems: AtlasEntry[] = [
    { id: 'env_PlatformUfo', label: 'env_PlatformUfo', x: 12, y: 12, w: 196, h: 74, color: '#6E6188' },
    { id: 'env_TowerFull', label: 'env_TowerFull', x: 218, y: 12, w: 82, h: 158, color: '#C7B89A' },
    { id: 'char_hero_beanMan', label: 'char_hero_beanMan', x: 310, y: 12, w: 78, h: 98, color: '#C79B74' },
    { id: 'env_PlatformBridge', label: 'env_PlatformBridge', x: 12, y: 96, w: 196, h: 42, color: '#19D3E6' },
    { id: 'char_enemy_alienShip', label: 'char_enemy_alienShip', x: 12, y: 146, w: 84, h: 46, color: '#84CC16' },
    { id: 'ui_healthDisplay', label: 'ui_healthDisplay', x: 106, y: 146, w: 54, h: 46, color: '#6F8C58' },
    { id: 'fx_explosion', label: 'fx_explosion', x: 310, y: 118, w: 78, h: 74, color: '#F97316' },
  ];

  const handlePack = () => {
    setPackedCount((c) => c + 1);
    onPackDone(`Sprite Packer: Packed ${nodes.length} scene sprites into ${atlasSize} atlas (${policy})`);
  };

  return (
    <div className="h-[292px] sm:h-[312px] bg-[#2B2B2B] flex flex-col select-none">
      <div className="bg-[#363636] border-b border-[#222222] px-2 py-1 flex flex-wrap items-center justify-between gap-2 text-[10px]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePack}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold cursor-pointer"
          >
            <Package className="w-3 h-3" />
            <span>Pack</span>
          </button>
          <select
            value={policy}
            onChange={(e) => setPolicy(e.target.value as 'TightPackerPolicy' | 'DefaultPackerPolicy')}
            className="bg-[#252525] border border-[#4A4A4A] rounded px-1.5 py-0.5 text-white cursor-pointer"
          >
            <option value="TightPackerPolicy">TightPackerPolicy</option>
            <option value="DefaultPackerPolicy">DefaultPackerPolicy</option>
          </select>
          <select
            value={atlasSize}
            onChange={(e) => setAtlasSize(e.target.value as '512x512' | '1024x1024')}
            className="bg-[#252525] border border-[#4A4A4A] rounded px-1.5 py-0.5 text-white cursor-pointer"
          >
            <option value="512x512">512 x 512</option>
            <option value="1024x1024">1024 x 1024</option>
          </select>
          <label className="hidden sm:inline-flex items-center gap-1 text-[#BDBDBD]">
            <Grid className="w-3 h-3" />
            <span>Pad</span>
            <input
              type="number"
              min={0}
              max={12}
              value={padding}
              onChange={(e) => setPadding(Math.max(0, Math.min(12, Number(e.target.value) || 0)))}
              className="w-9 bg-[#252525] border border-[#4A4A4A] rounded px-1 py-0.5 font-code text-white text-center"
            />
          </label>
        </div>
        <span className="text-[#9CA3AF] font-code">
          Page 1/1 · {policy === 'TightPackerPolicy' ? '82%' : '68%'} Fill · Batch #{packedCount}
        </span>
      </div>

      <div className="flex-1 grid grid-cols-[1fr_205px] overflow-hidden">
        <div
          className="p-2 flex items-center justify-center overflow-hidden"
          style={{
            backgroundImage:
              'linear-gradient(45deg, #343434 25%, transparent 25%), linear-gradient(-45deg, #343434 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #343434 75%), linear-gradient(-45deg, transparent 75%, #343434 75%)',
            backgroundSize: '16px 16px',
            backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
            backgroundColor: '#252525',
          }}
        >
          <svg viewBox="0 0 400 204" className="w-full h-full max-h-[245px]">
            {baseItems.map((it) => {
              const pad = Math.min(6, padding * 0.6);
              const sel = selectedAtlasId === it.id;
              return (
                <g
                  key={it.id}
                  onClick={() => setSelectedAtlasId(it.id)}
                  className="cursor-pointer"
                >
                  <rect
                    x={it.x + pad * 0.5}
                    y={it.y + pad * 0.5}
                    width={it.w - pad}
                    height={it.h - pad}
                    rx="4"
                    fill={it.color}
                    fillOpacity="0.88"
                    stroke={sel ? '#38BDF8' : '#4ADE80'}
                    strokeWidth={sel ? 2 : 1.2}
                  />
                  <text
                    x={it.x + it.w / 2}
                    y={it.y + it.h / 2 + 3}
                    textAnchor="middle"
                    fontSize="8.5"
                    fill="#111827"
                    fontWeight="700"
                  >
                    {it.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="bg-[#333333] border-l border-[#222222] p-2 text-[10px] space-y-1.5 overflow-y-auto">
          <div className="font-semibold text-white flex items-center gap-1 border-b border-[#242424] pb-1">
            <Layers className="w-3 h-3 text-emerald-400" />
            <span>Atlas Summary</span>
          </div>
          <div className="text-[#BDBDBD]">
            Selected Sprite: <span className="text-white font-semibold">{selectedAtlasId}</span>
          </div>
          <div className="text-[#BDBDBD]">
            Draw Call Batching: <span className="text-emerald-400 font-code">1 Pass</span>
          </div>
          <div className="text-[#BDBDBD]">
            Compression: <span className="text-white">RGBA 32 bit</span>
          </div>
          <div className="pt-1 border-t border-[#242424] text-[9.5px] text-[#9CA3AF]">
            Packing sprites into one shared atlas reduces draw calls across Background, Midground, and Foreground sorting layers.
          </div>
        </div>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Boxes,
  Check,
  Code2,
  Copy,
  Download,
  Eraser,
  FlaskConical,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCw,
  Settings2,
  SkipForward,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  createCharacterEntity,
  createPropEntity,
  makeUid,
} from '../data/forgePresets';
import {
  DEFAULT_FACTORY_ELEMENTS,
  DEFAULT_FACTORY_RECIPES,
  DEFAULT_MACHINE_TUNING,
  FACTORY_GRID_SIZE,
  FACTORY_STARTER_BLUEPRINTS,
  findRecipeOutput,
  generateUnityFactoryCSharp,
} from '../data/factoryCatalog';
import { ForgeProject, Language, MaterialAsset, SceneEntity } from '../types/forge';
import {
  FactoryBlockItem,
  FactoryDirection,
  FactoryElement,
  FactoryMachineTuning,
  FactoryMachineType,
  FactoryRecipe,
  FactoryStudioSubTab,
  FactoryTile,
} from '../types/factory';
import { downloadTextFile } from '../utils/roboticsFormats';
import { playSparkSfx } from '../utils/sparkAudio';
import { Factory3DViewport } from './Factory3DViewport';

interface FactoryWorkflowViewProps {
  project: ForgeProject;
  language: Language;
  onCommitProject: (updater: (prev: ForgeProject) => ForgeProject) => void;
  onOpenEditor: () => void;
}

const DIR_OFFSETS: Record<FactoryDirection, [number, number]> = {
  N: [0, -1],
  E: [1, 0],
  S: [0, 1],
  W: [-1, 0],
};

const DIR_ORDER: FactoryDirection[] = ['N', 'E', 'S', 'W'];

function rotateDir(dir: FactoryDirection): FactoryDirection {
  return DIR_ORDER[(DIR_ORDER.indexOf(dir) + 1) % 4];
}

function rightOfDir(dir: FactoryDirection): FactoryDirection {
  return DIR_ORDER[(DIR_ORDER.indexOf(dir) + 1) % 4];
}

function leftOfDir(dir: FactoryDirection): FactoryDirection {
  return DIR_ORDER[(DIR_ORDER.indexOf(dir) + 3) % 4];
}

const MACHINE_TOOLS: {
  id: FactoryMachineType | 'erase';
  label: string;
  labelAr: string;
  hint: string;
}[] = [
  { id: 'belt', label: 'Conveyor Belt', labelAr: 'سير ناقل', hint: 'Moves blocks 1 tile forward' },
  { id: 'source', label: 'Element Spawner', labelAr: 'مولد عنصر', hint: 'Emits Fire, Water, Earth, or Air' },
  { id: 'combiner', label: 'Combiner Forge', labelAr: 'آلة الدمج', hint: 'Merges 2 elements via Recipe Book' },
  { id: 'splitter', label: 'Splitter / Sorter', labelAr: 'موزع المسار', hint: 'Splits flow left & right' },
  { id: 'pusher', label: 'Pusher', labelAr: 'دافع مبرمج', hint: 'Pushes blocks across gaps' },
  { id: 'gravity_pad', label: 'Gravity Pad', labelAr: 'منصة جاذبية', hint: 'Launches blocks 2 tiles over lines' },
  { id: 'collector', label: 'Vault Collector', labelAr: 'خزنة التجميع', hint: 'Scores blocks & Legendary relics' },
  { id: 'waka_station', label: 'Waka Helper', labelAr: 'محطة واكا', hint: 'Tiny workforce boosting factory speed' },
  { id: 'erase', label: 'Erase Tile', labelAr: 'مسح', hint: 'Remove machine at grid cell' },
];

export function FactoryWorkflowView({
  project,
  language,
  onCommitProject,
  onOpenEditor,
}: FactoryWorkflowViewProps) {
  const isAr = language === 'ar';
  const [subTab, setSubTab] = useState<FactoryStudioSubTab>('sandbox');

  // Elements, Recipes & Discovery Progression
  const [elements, setElements] = useState<FactoryElement[]>(DEFAULT_FACTORY_ELEMENTS);
  const [recipes, setRecipes] = useState<FactoryRecipe[]>(DEFAULT_FACTORY_RECIPES);
  const [discoveredIds, setDiscoveredIds] = useState<string[]>([
    'fire',
    'water',
    'earth',
    'air',
  ]);

  const elementsMap = useMemo(() => {
    const map = new Map<string, FactoryElement>();
    for (const e of elements) map.set(e.id, e);
    return map;
  }, [elements]);

  // Grid & Placement Tools
  const [tiles, setTiles] = useState<FactoryTile[]>(
    () => FACTORY_STARTER_BLUEPRINTS[0].tiles
  );
  const [activeTool, setActiveTool] = useState<FactoryMachineType | 'erase'>('belt');
  const [toolDir, setToolDir] = useState<FactoryDirection>('E');
  const [sourceElemId, setSourceElemId] = useState<string>('fire');
  const [selectedCoord, setSelectedCoord] = useState<{ x: number; z: number } | null>(null);

  // Machine Tuning
  const [tuning, setTuning] = useState<FactoryMachineTuning>(DEFAULT_MACHINE_TUNING);

  // Live Simulation State
  const [running, setRunning] = useState(true);
  const [speedMult, setSpeedMult] = useState<1 | 2 | 4>(1);
  const [items, setItems] = useState<FactoryBlockItem[]>([]);
  const [collectedCounts, setCollectedCounts] = useState<Record<string, number>>({});
  const [totalCrafted, setTotalCrafted] = useState(0);
  const [factoryScore, setFactoryScore] = useState(0);
  const [lastEvent, setLastEvent] = useState<string>(
    isAr
      ? 'المصنع جاهز — انقر على أي خلية لبناء سير أو آلة دمج'
      : 'Factory simulation ready — click any 3D grid cell to place or rotate machines'
  );

  // Mutable simulation refs for glitch-free ticking
  const itemsRef = useRef<FactoryBlockItem[]>([]);
  const combinerHoldRef = useRef<Map<string, string>>(new Map());
  const splitterFlipRef = useRef<Map<string, number>>(new Map());
  const tickCountRef = useRef(0);

  // Alchemy Workbench (Tab 2)
  const [benchA, setBenchA] = useState<string | null>('fire');
  const [benchB, setBenchB] = useState<string | null>('water');
  const [newElemName, setNewElemName] = useState('');
  const [newElemColor, setNewElemColor] = useState('#14B8A6');
  const [newRecipeA, setNewRecipeA] = useState('fire');
  const [newRecipeB, setNewRecipeB] = useState('air');
  const [newRecipeOut, setNewRecipeOut] = useState('energy');
  const [csCopied, setCsCopied] = useState(false);

  const chimeElement = useCallback((isLegendary?: boolean) => {
    playSparkSfx({
      id: 'factory-chime',
      name: 'Craft Chime',
      category: 'pickup',
      prompt: '',
      waveform: isLegendary ? 'triangle' : 'sine',
      freqStart: isLegendary ? 780 : 540,
      freqEnd: isLegendary ? 1560 : 880,
      durationSec: isLegendary ? 0.42 : 0.16,
      attackSec: 0.01,
      decaySec: isLegendary ? 0.38 : 0.14,
      noiseMix: 0,
      filterType: 'lowpass',
      filterFreq: 3200,
      delayMix: isLegendary ? 0.35 : 0.1,
      gain: isLegendary ? 0.32 : 0.18,
      binding: 'none',
    });
  }, []);

  const stepSimulationTick = useCallback(() => {
    tickCountRef.current += 1;
    const tick = tickCountRef.current;

    const tileMap = new Map<string, FactoryTile>();
    let wakaCount = 0;
    for (const t of tiles) {
      tileMap.set(`${t.x},${t.z}`, t);
      if (t.type === 'waka_station') wakaCount += 1;
    }

    const nextItems: FactoryBlockItem[] = [];
    const occupied = new Set<string>();

    // Advance existing blocks
    for (const item of itemsRef.current) {
      if (item.ageTicks > 36) continue;
      const key = `${item.x},${item.z}`;
      const tile = tileMap.get(key);
      if (!tile) continue;

      if (tile.type === 'collector') {
        const elem = elementsMap.get(item.elementId);
        setCollectedCounts((prev) => ({
          ...prev,
          [item.elementId]: (prev[item.elementId] || 0) + 1,
        }));
        setFactoryScore((s) => s + (elem?.legendary ? 250 : 25));
        setDiscoveredIds((prev) =>
          prev.includes(item.elementId) ? prev : [...prev, item.elementId]
        );
        if (elem?.legendary) {
          setLastEvent(`Legendary Block Secured: ${elem.name}!`);
          chimeElement(true);
        }
        continue;
      }

      let outDir = tile.dir;
      let stepDist = 1;

      if (tile.type === 'gravity_pad') {
        stepDist = tuning.gravityJumpTiles;
      } else if (tile.type === 'splitter') {
        const flip = splitterFlipRef.current.get(key) ?? 0;
        outDir = flip % 2 === 0 ? rightOfDir(tile.dir) : leftOfDir(tile.dir);
        splitterFlipRef.current.set(key, flip + 1);
      }

      const [dx, dz] = DIR_OFFSETS[outDir];
      const nx = item.x + dx * stepDist;
      const nz = item.z + dz * stepDist;
      if (nx < 0 || nz < 0 || nx >= FACTORY_GRID_SIZE || nz >= FACTORY_GRID_SIZE) {
        continue;
      }

      const destKey = `${nx},${nz}`;
      const destTile = tileMap.get(destKey);

      if (destTile?.type === 'combiner') {
        const held = combinerHoldRef.current.get(destKey);
        if (!held) {
          combinerHoldRef.current.set(destKey, item.elementId);
          continue;
        }
        const outId = findRecipeOutput(recipes, held, item.elementId);
        if (outId) {
          combinerHoldRef.current.delete(destKey);
          const outElem = elementsMap.get(outId);
          const [cdx, cdz] = DIR_OFFSETS[destTile.dir];
          const ox = destTile.x + cdx;
          const oz = destTile.z + cdz;
          if (ox >= 0 && oz >= 0 && ox < FACTORY_GRID_SIZE && oz < FACTORY_GRID_SIZE) {
            nextItems.push({
              id: makeUid('blk'),
              elementId: outId,
              x: ox,
              z: oz,
              prevX: destTile.x,
              prevZ: destTile.z,
              progress: 0,
              ageTicks: 0,
            });
            occupied.add(`${ox},${oz}`);
          }
          setTotalCrafted((c) => c + tuning.combinerCraftBonus);
          setDiscoveredIds((prev) => {
            if (!prev.includes(outId)) {
              setLastEvent(`Discovered: ${outElem?.name ?? outId}!`);
              chimeElement(outElem?.legendary);
              return [...prev, outId];
            }
            return prev;
          });
          continue;
        } else {
          // Non-matching pair: refresh held element so combiner stays fluid
          combinerHoldRef.current.set(destKey, item.elementId);
          continue;
        }
      }

      if (!destTile) {
        // Keep item on edge if pusher doesn't extend, otherwise drop cleanly
        continue;
      }

      if (!occupied.has(destKey)) {
        occupied.add(destKey);
        nextItems.push({
          ...item,
          prevX: item.x,
          prevZ: item.z,
          x: nx,
          z: nz,
          progress: 0,
          ageTicks: item.ageTicks + 1,
        });
      } else {
        nextItems.push({ ...item, prevX: item.x, prevZ: item.z, progress: 1, ageTicks: item.ageTicks + 1 });
      }
    }

    // Spawn from sources every 2 ticks (faster if Waka helpers present)
    const spawnCadence = wakaCount > 0 ? 2 : 3;
    if (tick % spawnCadence === 0 && nextItems.length < 48) {
      for (const tile of tiles) {
        if (tile.type !== 'source') continue;
        const [dx, dz] = DIR_OFFSETS[tile.dir];
        const nx = tile.x + dx;
        const nz = tile.z + dz;
        const nKey = `${nx},${nz}`;
        if (
          nx >= 0 &&
          nz >= 0 &&
          nx < FACTORY_GRID_SIZE &&
          nz < FACTORY_GRID_SIZE &&
          !occupied.has(nKey) &&
          tileMap.has(nKey)
        ) {
          occupied.add(nKey);
          nextItems.push({
            id: makeUid('blk'),
            elementId: tile.sourceElementId || 'fire',
            x: nx,
            z: nz,
            prevX: tile.x,
            prevZ: tile.z,
            progress: 0,
            ageTicks: 0,
          });
        }
      }
    }

    itemsRef.current = nextItems;
    setItems(nextItems);
  }, [tiles, recipes, elementsMap, tuning, chimeElement]);

  // Tick timer + smooth 60fps progress interpolation
  useEffect(() => {
    if (!running) return;
    const effectiveMs = Math.max(
      110,
      Math.round(tuning.tickIntervalMs / (speedMult * tuning.beltSpeed))
    );
    const interval = window.setInterval(() => {
      stepSimulationTick();
    }, effectiveMs);

    let last = performance.now();
    let raf = 0;
    const anim = (now: number) => {
      raf = requestAnimationFrame(anim);
      const dt = now - last;
      last = now;
      if (itemsRef.current.length === 0) return;
      const step = dt / effectiveMs;
      itemsRef.current = itemsRef.current.map((it) => ({
        ...it,
        progress: Math.min(1, it.progress + step),
      }));
      setItems([...itemsRef.current]);
    };
    raf = requestAnimationFrame(anim);

    return () => {
      window.clearInterval(interval);
      cancelAnimationFrame(raf);
    };
  }, [running, speedMult, tuning.tickIntervalMs, tuning.beltSpeed, stepSimulationTick]);

  // Keyboard shortcut 'R' to rotate active machine direction
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (subTab !== 'sandbox') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'KeyR') {
        setToolDir((d) => rotateDir(d));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [subTab]);

  const handleTileClick = (x: number, z: number) => {
    setSelectedCoord({ x, z });
    setTiles((prev) => {
      const existingIdx = prev.findIndex((t) => t.x === x && t.z === z);
      if (activeTool === 'erase') {
        if (existingIdx < 0) return prev;
        return prev.filter((_, i) => i !== existingIdx);
      }
      if (existingIdx >= 0 && prev[existingIdx].type === activeTool) {
        // Clicking same machine type rotates it!
        const nextDir = rotateDir(prev[existingIdx].dir);
        setToolDir(nextDir);
        return prev.map((t, i) =>
          i === existingIdx
            ? {
                ...t,
                dir: nextDir,
                sourceElementId: activeTool === 'source' ? sourceElemId : t.sourceElementId,
              }
            : t
        );
      }
      const nextTile: FactoryTile = {
        id: makeUid('tile'),
        x,
        z,
        type: activeTool,
        dir: toolDir,
        sourceElementId: activeTool === 'source' ? sourceElemId : undefined,
      };
      if (existingIdx >= 0) {
        return prev.map((t, i) => (i === existingIdx ? nextTile : t));
      }
      return [...prev, nextTile];
    });
  };

  const loadBlueprint = (bpId: string) => {
    const bp = FACTORY_STARTER_BLUEPRINTS.find((b) => b.id === bpId);
    if (!bp) return;
    itemsRef.current = [];
    combinerHoldRef.current.clear();
    splitterFlipRef.current.clear();
    setItems([]);
    setTiles(bp.tiles.map((t) => ({ ...t })));
    setLastEvent(`Loaded blueprint: ${bp.name}`);
  };

  const handleManualCombine = () => {
    if (!benchA || !benchB) return;
    const outId = findRecipeOutput(recipes, benchA, benchB);
    if (!outId) {
      setLastEvent('No matching recipe for that element pair — create one below!');
      return;
    }
    const elem = elementsMap.get(outId);
    setDiscoveredIds((prev) => (prev.includes(outId) ? prev : [...prev, outId]));
    setTotalCrafted((c) => c + 1);
    chimeElement(elem?.legendary);
    setLastEvent(`Alchemy Success: Crafted ${elem?.name ?? outId}!`);
  };

  const handleAddCustomElementAndRecipe = () => {
    if (!newElemName.trim()) return;
    const id = newElemName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
    if (!elementsMap.has(id)) {
      const elem: FactoryElement = {
        id,
        name: newElemName.trim(),
        nameAr: newElemName.trim(),
        tier: 2,
        color: newElemColor,
        emissive: newElemColor,
        description: `Custom element crafted from ${newRecipeA} + ${newRecipeB}`,
      };
      setElements((prev) => [...prev, elem]);
    }
    setRecipes((prev) => [
      ...prev,
      { id: makeUid('rec'), inputA: newRecipeA, inputB: newRecipeB, output: id },
    ]);
    setDiscoveredIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setNewElemName('');
    setLastEvent(`Registered custom recipe → ${newElemName.trim()}`);
  };

  const handleSendFactoryTo3DEditor = () => {
    const half = (FACTORY_GRID_SIZE - 1) / 2;
    onCommitProject((prev) => {
      const nextMats: MaterialAsset[] = [...prev.materials];
      const beltMatId = makeUid('mat-belt');
      nextMats.push({
        id: beltMatId,
        name: 'Factory Belt Slate',
        baseColor: '#475569',
        emissive: '#0284C7',
        emissiveIntensity: 0.2,
        roughness: 0.45,
        metalness: 0.55,
        clearcoat: 0.1,
        opacity: 1,
        wireframe: false,
      });

      const legMatId = makeUid('mat-legendary');
      nextMats.push({
        id: legMatId,
        name: 'Legendary Relic Gold',
        baseColor: '#06B6D4',
        emissive: '#22D3EE',
        emissiveIntensity: 0.85,
        roughness: 0.18,
        metalness: 0.85,
        clearcoat: 0.8,
        opacity: 1,
        wireframe: false,
      });

      const nextEntities: SceneEntity[] = [...prev.entities];
      tiles.slice(0, 20).forEach((t, idx) => {
        const px = Number(((t.x - half) * 1.4).toFixed(2));
        const pz = Number(((t.z - half) * 1.4).toFixed(2));

        if (t.type === 'waka_station') {
          const waka = createCharacterEntity('robot', nextEntities.length + 1, beltMatId);
          waka.name = `Waka Helper ${idx + 1}`;
          waka.role = 'npc';
          waka.patrol = true;
          waka.patrolRadius = 1.6;
          waka.accentColor = '#FB923C';
          waka.transform.position = [px, 0, pz];
          waka.transform.scale = [0.65, 0.65, 0.65];
          nextEntities.push(waka);
        } else {
          const propKind =
            t.type === 'collector'
              ? 'coin'
              : t.type === 'combiner'
                ? 'pillar'
                : t.type === 'gravity_pad'
                  ? 'platform'
                  : 'crate';
          const prop = createPropEntity(
            propKind,
            nextEntities.length + 1,
            t.type === 'collector' ? legMatId : beltMatId
          );
          prop.name = `Factory ${t.type} (${t.x},${t.z})`;
          prop.collectible = t.type === 'collector';
          prop.scoreValue = t.type === 'collector' ? 250 : 0;
          prop.transform.position = [px, 0, pz];
          prop.transform.scale = t.type === 'belt' ? [1.1, 0.28, 1.1] : [0.95, 0.85, 0.95];
          nextEntities.push(prop);
        }
      });

      return {
        ...prev,
        materials: nextMats,
        entities: nextEntities,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
    });
    onOpenEditor();
  };

  const unityCsSource = useMemo(
    () => generateUnityFactoryCSharp(recipes, elements, tuning),
    [recipes, elements, tuning]
  );

  const legendariesUnlocked = elements.filter(
    (e) => e.legendary && discoveredIds.includes(e.id)
  ).length;
  const totalLegendaries = elements.filter((e) => e.legendary).length;

  return (
    <section className="space-y-4">
      {/* Studio Header Bar */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] px-4 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Boxes className="w-4 h-4 text-[#2563EB] shrink-0" />
            <h1 className="font-display text-base sm:text-lg font-semibold text-[#111827] truncate">
              {isAr ? 'استوديو بناء ألعاب الأتمتة والمصانع (نمط Fakutori)' : 'Automation Factory Game Studio'}
            </h1>
          </div>
          <p className="text-[11px] text-[#5B6472] mt-0.5 truncate">
            {isAr
              ? 'شبكة ثلاثية الأبعاد · سيور ناقلة وآلات دمج العناصر · شجرة الوصفات والكتل الأسطورية · عمال Waka · تصدير Unity C#'
              : '3D Grid Sandbox · Element Alchemy Recipes · Legendary Blocks · Waka Workforce · Unity C# Simulation Pipeline'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg">
          {(
            [
              ['sandbox', isAr ? '01. المصنع ثلاثي الأبعاد' : '01. 3D Factory', Boxes],
              ['recipes', isAr ? '02. وصفات العناصر' : '02. Alchemy Tree', FlaskConical],
              ['machines', isAr ? '03. الآلات و Waka' : '03. Machines & Waka', Settings2],
              ['unity', isAr ? '04. أكواد Unity C#' : '04. Unity C# Code', Code2],
              ['export', isAr ? '05. المزامنة والتصدير' : '05. Sync & Export', Layers],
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

      {/* 1) 3D FACTORY SANDBOX */}
      {subTab === 'sandbox' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left Palette: Machines, Direction, Spawner Element, Blueprints */}
          <aside className="lg:col-span-4 rounded-xl bg-white border border-[#E2E5EA] p-4 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#ECEEF2]">
              <span className="text-xs font-semibold text-[#111827]">
                {isAr ? 'أدوات وآلات المصنع' : 'Factory Machine Palette'}
              </span>
              <button
                type="button"
                onClick={() => setToolDir((d) => rotateDir(d))}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-code font-semibold text-[#111827] cursor-pointer"
                title="Rotate Placement Direction (R)"
              >
                <RotateCw className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Dir: {toolDir} (R)</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {MACHINE_TOOLS.map((tool) => {
                const active = activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setActiveTool(tool.id)}
                    className={`text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1E3A8A]'
                        : 'bg-[#F8F9FB] border-[#E2E5EA] text-[#374151] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold truncate">
                        {isAr ? tool.labelAr : tool.label}
                      </span>
                      {tool.id === 'erase' && <Eraser className="w-3 h-3 shrink-0" />}
                    </div>
                    <div className="text-[10px] text-[#5B6472] truncate mt-0.5">{tool.hint}</div>
                  </button>
                );
              })}
            </div>

            {activeTool === 'source' && (
              <div className="rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] p-2.5 space-y-1.5">
                <div className="text-[11px] font-semibold text-[#111827]">
                  Spawner Output Element
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {elements.slice(0, 4).map((el) => (
                    <button
                      key={el.id}
                      type="button"
                      onClick={() => setSourceElemId(el.id)}
                      className={`py-1.5 px-1 rounded-md border text-[11px] font-semibold cursor-pointer flex items-center justify-center gap-1 ${
                        sourceElemId === el.id
                          ? 'bg-white border-[#2563EB] text-[#111827] shadow-sm'
                          : 'bg-transparent border-[#E2E5EA] text-[#5B6472]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: el.color }}
                      />
                      <span>{el.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Starter Blueprints */}
            <div className="space-y-1.5 pt-2 border-t border-[#ECEEF2]">
              <div className="text-[11px] font-semibold text-[#5B6472]">
                {isAr ? 'مخططات خطوط إنتاج جاهزة' : 'Starter Production Blueprints'}
              </div>
              {FACTORY_STARTER_BLUEPRINTS.map((bp) => (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => loadBlueprint(bp.id)}
                  className="w-full text-left px-3 py-2 rounded-lg bg-[#F8F9FB] hover:bg-[#EFF6FF] border border-[#E2E5EA] transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold text-[#111827]">{bp.name}</div>
                  <div className="text-[10.5px] text-[#5B6472] truncate">{bp.subtitle}</div>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  itemsRef.current = [];
                  combinerHoldRef.current.clear();
                  setItems([]);
                  setTiles([]);
                  setLastEvent('Cleared factory grid.');
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-[#F4F5F7] hover:bg-red-50 hover:text-red-700 border border-[#E2E5EA] text-xs font-medium text-[#374151] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Grid</span>
              </button>
            </div>
          </aside>

          {/* Right: Live Isometric 3D Factory + Simulation Controls + Discovery Strip */}
          <div className="lg:col-span-8 rounded-xl bg-white border border-[#E2E5EA] p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#5B6472]">
                <span className="font-semibold text-[#111827]">
                  Discovered: <span className="font-code tabular-nums">{discoveredIds.length}/{elements.length}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Legendary: <span className="font-code tabular-nums font-semibold text-[#111827]">{legendariesUnlocked}/{totalLegendaries}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Crafted: <span className="font-code tabular-nums font-semibold text-[#111827]">{totalCrafted}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Score: <span className="font-code tabular-nums font-semibold text-[#2563EB]">{factoryScore}</span>
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {([1, 2, 4] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeedMult(sp)}
                    className={`px-2 py-1 rounded text-[11px] font-code font-semibold cursor-pointer ${
                      speedMult === sp
                        ? 'bg-[#111827] text-white'
                        : 'bg-[#F4F5F7] text-[#374151] hover:bg-[#E7EAEE]'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
                <button
                  type="button"
                  onClick={stepSimulationTick}
                  className="p-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[#111827] cursor-pointer"
                  title="Step 1 Factory Tick"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    running
                      ? 'bg-[#111827] text-white'
                      : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white'
                  }`}
                >
                  {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{running ? 'Pause Sim' : 'Run Sim'}</span>
                </button>
              </div>
            </div>

            <div className="relative flex-1 min-h-[430px]">
              <Factory3DViewport
                tiles={tiles}
                items={items}
                elementsMap={elementsMap}
                selectedCoord={selectedCoord}
                onTileClick={handleTileClick}
              />
              <div className="pointer-events-none absolute bottom-3 left-3 z-10 px-3 py-1.5 rounded-lg bg-[#0F172A]/80 text-white text-[11px] backdrop-blur-sm border border-white/10">
                {lastEvent} · Click cell to place/rotate · R to rotate tool
              </div>
            </div>

            {/* Discovered Elements Live Inventory Ribbon */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {elements
                .filter((e) => discoveredIds.includes(e.id))
                .map((e) => (
                  <div
                    key={e.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F8F9FB] border border-[#E2E5EA] text-[11px]"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: e.color }}
                    />
                    <span className="font-medium text-[#111827]">
                      {isAr ? e.nameAr : e.name}
                    </span>
                    {e.legendary && <Sparkles className="w-3 h-3 text-[#F59E0B]" />}
                    {collectedCounts[e.id] ? (
                      <span className="font-code text-[10px] text-[#5B6472] tabular-nums">
                        ×{collectedCounts[e.id]}
                      </span>
                    ) : null}
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* 2) ELEMENT ALCHEMY RECIPE TREE & COMPENDIUM */}
      {subTab === 'recipes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-[#111827]">
                {isAr ? 'طاولة اختبار دمج العناصر' : 'Manual Alchemy Workbench'}
              </h2>
              <p className="text-[11px] text-[#5B6472]">
                Test element combinations directly just like early-game Fakutori discovery before automating them.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={benchA ?? 'fire'}
                onChange={(e) => setBenchA(e.target.value)}
                className="flex-1 px-2.5 py-2 rounded-lg border border-[#D8DCE3] bg-[#F8F9FB] text-xs font-medium"
              >
                {elements.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} (Tier {e.tier})
                  </option>
                ))}
              </select>
              <span className="text-xs font-bold text-[#5B6472]">+</span>
              <select
                value={benchB ?? 'water'}
                onChange={(e) => setBenchB(e.target.value)}
                className="flex-1 px-2.5 py-2 rounded-lg border border-[#D8DCE3] bg-[#F8F9FB] text-xs font-medium"
              >
                {elements.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} (Tier {e.tier})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleManualCombine}
                className="px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer shrink-0"
              >
                Combine
              </button>
            </div>

            <div className="rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] px-3 py-2 text-xs text-[#111827]">
              {lastEvent}
            </div>

            {/* Author Custom Element + Recipe */}
            <div className="pt-3 border-t border-[#ECEEF2] space-y-2.5">
              <div className="text-xs font-semibold text-[#111827]">
                Author Custom Element &amp; Recipe
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={newElemName}
                  onChange={(e) => setNewElemName(e.target.value)}
                  placeholder="New element (e.g. Plasma)"
                  className="col-span-2 px-2.5 py-1.5 rounded-md border border-[#D8DCE3] text-xs"
                />
                <input
                  type="color"
                  value={newElemColor}
                  onChange={(e) => setNewElemColor(e.target.value)}
                  className="w-full h-8 rounded border border-[#D8DCE3] cursor-pointer"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newRecipeA}
                  onChange={(e) => setNewRecipeA(e.target.value)}
                  className="px-2 py-1.5 rounded-md border border-[#D8DCE3] bg-white text-xs"
                >
                  {elements.map((e) => (
                    <option key={e.id} value={e.id}>
                      A: {e.name}
                    </option>
                  ))}
                </select>
                <select
                  value={newRecipeB}
                  onChange={(e) => setNewRecipeB(e.target.value)}
                  className="px-2 py-1.5 rounded-md border border-[#D8DCE3] bg-white text-xs"
                >
                  {elements.map((e) => (
                    <option key={e.id} value={e.id}>
                      B: {e.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={handleAddCustomElementAndRecipe}
                disabled={!newElemName.trim()}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Element &amp; Register Recipe</span>
              </button>

              <div className="hidden">{newRecipeOut}</div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#111827]">
                Compendium &amp; Legendary Recipe Matrix ({recipes.length} Recipes)
              </h2>
              <span className="font-code text-xs text-[#5B6472] tabular-nums">
                {discoveredIds.length}/{elements.length} Unlocked
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[440px] overflow-y-auto pr-1">
              {recipes.map((r) => {
                const a = elementsMap.get(r.inputA);
                const b = elementsMap.get(r.inputB);
                const out = elementsMap.get(r.output);
                const unlocked = out ? discoveredIds.includes(out.id) : false;
                return (
                  <div
                    key={r.id}
                    className={`rounded-lg border px-3 py-2.5 flex items-center justify-between gap-2 text-xs ${
                      unlocked
                        ? 'bg-[#FCFDFF] border-[#E2E5EA]'
                        : 'bg-[#F4F5F7] border-[#E2E5EA] opacity-85'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: a?.color ?? '#94A3B8' }}
                      />
                      <span className="truncate">{a?.name}</span>
                      <span className="text-[#6B7280]">+</span>
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: b?.color ?? '#94A3B8' }}
                      />
                      <span className="truncate">{b?.name}</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                    <div className="flex items-center gap-1.5 shrink-0 font-semibold text-[#111827]">
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{ backgroundColor: out?.color ?? '#2563EB' }}
                      />
                      <span>{out?.name}</span>
                      {out?.legendary && <Sparkles className="w-3 h-3 text-[#F59E0B]" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 3) MACHINE & WAKA TUNING */}
      {subTab === 'machines' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-[#111827]">
                Factory Tick, Belt &amp; Waka Simulation Tuning
              </h2>
              <p className="text-xs text-[#5B6472]">
                Adjust simulation pacing directly and sync values straight into the generated Unity C# runtime script.
              </p>
            </div>

            <div className="space-y-3.5">
              {(
                [
                  ['tickIntervalMs', 'Base Factory Tick Interval (ms)', 180, 1200, 20],
                  ['beltSpeed', 'Conveyor Belt Speed Multiplier', 0.4, 3.0, 0.1],
                  ['combinerCraftBonus', 'Combiner Output Batch Size', 1, 5, 1],
                  ['gravityJumpTiles', 'Gravity Pad Launch Distance (Tiles)', 2, 5, 1],
                  ['wakaBoostRadius', 'Waka Helper Aura Radius (Tiles)', 1, 5, 1],
                  ['wakaSpeedMultiplier', 'Waka Speed Multiplier', 1.1, 3.0, 0.1],
                ] as const
              ).map(([key, label, min, max, step]) => (
                <label key={key} className="space-y-1 block">
                  <div className="flex justify-between text-xs text-[#374151]">
                    <span>{label}</span>
                    <span className="font-code font-semibold tabular-nums">
                      {Number(tuning[key]).toFixed(key === 'beltSpeed' || key === 'wakaSpeedMultiplier' ? 1 : 0)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={tuning[key]}
                    onChange={(e) =>
                      setTuning((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                    }
                    className="studio-slider w-full"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3">
            <h2 className="text-sm font-semibold text-[#111827]">
              Game Production Architecture (Fakutori Blueprint)
            </h2>
            <div className="space-y-2.5 text-xs text-[#374151]">
              <div className="p-3 rounded-lg bg-[#F8F9FB] border border-[#E2E5EA]">
                <div className="font-semibold text-[#111827]">1. Deterministic Grid Tick Engine</div>
                <p className="text-[#5B6472] mt-0.5">
                  Separate simulation ticks ({tuning.tickIntervalMs}ms) from 60fps visual interpolation so thousands of blocks never stutter or desync.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8F9FB] border border-[#E2E5EA]">
                <div className="font-semibold text-[#111827]">2. ScriptableObject Alchemy Matrix</div>
                <p className="text-[#5B6472] mt-0.5">
                  Store {recipes.length} symmetric ElementA + ElementB recipes in an O(1) dictionary lookup keyed by sorted pair IDs.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8F9FB] border border-[#E2E5EA]">
                <div className="font-semibold text-[#111827]">3. Waka Workforce &amp; Legendary Milestones</div>
                <p className="text-[#5B6472] mt-0.5">
                  Wakas roam stations applying a {tuning.wakaSpeedMultiplier.toFixed(1)}x tick boost while Vault Collectors track Tier-4 Legendary Blocks.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4) UNITY C# AUTOMATION CODE */}
      {subTab === 'unity' && (
        <div className="rounded-xl bg-white border border-[#E2E5EA] overflow-hidden">
          <div className="px-4 py-3 bg-[#F8F9FB] border-b border-[#E2E5EA] flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-code text-xs font-bold text-[#111827]">
                FactoryGridSimulation.cs + ElementRecipeBookSO.cs
              </div>
              <div className="text-[11px] text-[#5B6472]">
                Ready-to-drop Unity C# scripts synced to your {recipes.length} recipes and machine tuning.
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(unityCsSource).catch(() => undefined);
                  setCsCopied(true);
                  window.setTimeout(() => setCsCopied(false), 1600);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#D8DCE3] bg-white text-xs cursor-pointer"
              >
                {csCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{csCopied ? 'Copied' : 'Copy C#'}</span>
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile('FactoryGridSimulation.cs', unityCsSource, 'text/plain')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .cs</span>
              </button>
            </div>
          </div>
          <pre dir="ltr" className="p-4 font-code text-xs leading-6 text-[#1F2937] bg-[#FCFDFF] overflow-auto max-h-[470px]">
            {unityCsSource}
          </pre>
        </div>
      )}

      {/* 5) SYNC TO 3D EDITOR & EXPORT JSON */}
      {subTab === 'export' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3.5">
            <h2 className="text-sm font-semibold text-[#111827]">
              Send Factory Layout into 3D Scene Editor
            </h2>
            <p className="text-xs text-[#5B6472] leading-relaxed">
              Converts your current {tiles.length} factory machines, Vault Legendary collectibles, and Waka helpers into real editable entities inside ForgeView&apos;s main 3D Editor (playable with WASD + collectible scoring!).
            </p>
            <button
              type="button"
              onClick={handleSendFactoryTo3DEditor}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
            >
              <Layers className="w-4 h-4" />
              <span>Send {tiles.length} Machines &amp; Wakas to 3D Editor</span>
            </button>
          </div>

          <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3.5">
            <h2 className="text-sm font-semibold text-[#111827]">
              Export Complete Factory Blueprint (.json)
            </h2>
            <p className="text-xs text-[#5B6472] leading-relaxed">
              Export your element compendium ({elements.length} elements), {recipes.length} recipes, machine tuning parameters, and 10×10 grid tiles as portable JSON for Unity / Bevy / Unreal loaders.
            </p>
            <button
              type="button"
              onClick={() => {
                const payload = JSON.stringify(
                  {
                    schema: 'forgeview-factory-workflow-v1',
                    gridSize: FACTORY_GRID_SIZE,
                    tuning,
                    elements,
                    recipes,
                    tiles,
                  },
                  null,
                  2
                );
                downloadTextFile('factory_automation_blueprint.json', payload, 'application/json');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Blueprint JSON</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

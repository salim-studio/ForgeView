import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Eraser,
  FlipHorizontal2,
  ImagePlus,
  Layers,
  Play,
  RotateCcw,
  Scissors,
  Sliders,
  Sparkles,
  Upload,
} from 'lucide-react';
import { createCustomFighterSpec, SF_MK_STAGES } from '../data/streetFighterRoster';
import { Language } from '../types/forge';
import {
  FighterBodyStyle,
  FighterDefinition,
  FighterFranchise,
  FighterHeadgear,
  ProjectileStyle,
  SpecialRushStyle,
} from '../types/streetFighter';
import { FighterAvatar } from './FighterAvatar';
import { drawFighterSprite, FighterPose } from './StreetFighterArtwork';

type CutoutMode = 'auto' | 'chroma' | 'original';

interface CapCutCharacterStudioProps {
  language: Language;
  bodyStyles: { id: FighterBodyStyle; label: string; labelAr: string }[];
  headgearStyles: { id: FighterHeadgear; label: string; labelAr: string }[];
  projectiles: { id: ProjectileStyle; label: string; labelAr: string }[];
  specialRushes: { id: SpecialRushStyle; label: string; labelAr: string }[];
  onSaveFighter: (fighter: FighterDefinition, fightNow: boolean, topicText?: string) => void;
}

function processCutoutCanvas(
  img: HTMLImageElement,
  mode: CutoutMode,
  tolerance: number,
  feather: number
): string | null {
  if (typeof document === 'undefined' || img.naturalWidth === 0 || img.naturalHeight === 0) {
    return null;
  }

  const maxWork = 460;
  const scale = Math.min(1, maxWork / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(24, Math.round(img.naturalWidth * scale));
  const h = Math.max(24, Math.round(img.naturalHeight * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d');
  if (!wctx) return null;

  wctx.drawImage(img, 0, 0, w, h);
  const imgData = wctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Sample average edge color from 4 corners for smart auto-cutout
  const corners = [
    0,
    (w - 1) * 4,
    (h - 1) * w * 4,
    ((h - 1) * w + (w - 1)) * 4,
  ];
  let refR = 255;
  let refG = 255;
  let refB = 255;
  let opaqueCorners = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (const idx of corners) {
    if (data[idx + 3] > 200) {
      sumR += data[idx];
      sumG += data[idx + 1];
      sumB += data[idx + 2];
      opaqueCorners++;
    }
  }
  if (opaqueCorners > 0) {
    refR = sumR / opaqueCorners;
    refG = sumG / opaqueCorners;
    refB = sumB / opaqueCorners;
  }

  const visited = new Uint8Array(w * h);

  if (mode === 'auto' && opaqueCorners > 0) {
    const distLimit = tolerance * 1.65;
    const isMatch = (idx: number) => {
      const a = data[idx + 3];
      if (a < 20) return true;
      const dr = data[idx] - refR;
      const dg = data[idx + 1] - refG;
      const db = data[idx + 2] - refB;
      return Math.sqrt(dr * dr + dg * dg + db * db) <= distLimit;
    };

    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const enqueue = (px: number, py: number) => {
      if (px < 0 || px >= w || py < 0 || py >= h) return;
      const p = py * w + px;
      if (visited[p]) return;
      if (isMatch(p * 4)) {
        visited[p] = 1;
        queue[tail++] = p;
      }
    };

    for (let x = 0; x < w; x++) {
      enqueue(x, 0);
      enqueue(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      enqueue(0, y);
      enqueue(w - 1, y);
    }

    while (head < tail) {
      const p = queue[head++];
      const px = p % w;
      const py = (p - px) / w;
      data[p * 4 + 3] = 0;
      if (px > 0) enqueue(px - 1, py);
      if (px + 1 < w) enqueue(px + 1, py);
      if (py > 0) enqueue(px, py - 1);
      if (py + 1 < h) enqueue(px, py + 1);
    }
  } else if (mode === 'chroma') {
    const chromaDiff = Math.max(16, 75 - tolerance * 0.65);
    for (let p = 0; p < w * h; p++) {
      const idx = p * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const greenExcess = g - Math.max(r, b);
      if (greenExcess > chromaDiff && g > 70) {
        data[idx + 3] = 0;
        visited[p] = 1;
      } else if (greenExcess > chromaDiff * 0.45 && g > 60) {
        data[idx + 3] = Math.round(data[idx + 3] * 0.35);
        // Despill green fringe
        data[idx + 1] = Math.min(g, Math.round((r + b) * 0.55));
      }
    }
  }

  // Optional edge feathering on cutout boundary
  if (feather > 0 && mode !== 'original') {
    const alphaCopy = new Uint8ClampedArray(w * h);
    for (let p = 0; p < w * h; p++) alphaCopy[p] = data[p * 4 + 3];

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (alphaCopy[p] === 0) continue;
        let bgNeighbors = 0;
        for (let oy = -feather; oy <= feather; oy++) {
          for (let ox = -feather; ox <= feather; ox++) {
            const nx = x + ox;
            const ny = y + oy;
            if (nx >= 0 && nx < w && ny >= 0 && ny < h && alphaCopy[ny * w + nx] === 0) {
              bgNeighbors++;
            }
          }
        }
        if (bgNeighbors > 0) {
          const factor = Math.max(0.25, 1 - bgNeighbors / ((feather * 2 + 1) * (feather * 2 + 1)));
          data[p * 4 + 3] = Math.round(alphaCopy[p] * factor);
        }
      }
    }
  }

  wctx.putImageData(imgData, 0, 0);

  // Tight bounding-box crop
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 18) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return work.toDataURL('image/png');
  }

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const outScale = Math.min(1, 380 / Math.max(cw, ch));
  const outW = Math.max(16, Math.round(cw * outScale));
  const outH = Math.max(16, Math.round(ch * outScale));

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const octx = out.getContext('2d');
  if (!octx) return null;
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(work, minX, minY, cw, ch, 0, 0, outW, outH);
  return out.toDataURL('image/png');
}

export function CapCutCharacterStudio({
  language,
  bodyStyles,
  headgearStyles,
  projectiles,
  specialRushes,
  onSaveFighter,
}: CapCutCharacterStudioProps) {
  const isAr = language === 'ar';
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [sourceMode, setSourceMode] = useState<'cutout' | 'vector'>('cutout');
  const [rawImageEl, setRawImageEl] = useState<HTMLImageElement | null>(null);
  const [cutoutDataUrl, setCutoutDataUrl] = useState<string>('');
  const [cutoutMode, setCutoutMode] = useState<CutoutMode>('auto');
  const [tolerance, setTolerance] = useState<number>(36);
  const [feather, setFeather] = useState<number>(1);
  const [naturalFacing, setNaturalFacing] = useState<'right' | 'left'>('right');
  const [motionScale, setMotionScale] = useState<number>(1.15);
  const [previewPose, setPreviewPose] = useState<FighterPose>('idle');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Character attributes
  const [customName, setCustomName] = useState('');
  const [customTopic, setCustomTopic] = useState('');
  const [customFranchise, setCustomFranchise] = useState<FighterFranchise>('custom');
  const [customBody, setCustomBody] = useState<FighterBodyStyle>('ninja');
  const [customHead, setCustomHead] = useState<FighterHeadgear>('headband');
  const [customPrimary, setCustomPrimary] = useState('#2563EB');
  const [customSecondary, setCustomSecondary] = useState('#FACC15');
  const [customGlow, setCustomGlow] = useState('#38BDF8');
  const [customProj, setCustomProj] = useState<ProjectileStyle>('hadouken');
  const [customRush, setCustomRush] = useState<SpecialRushStyle>('shoryuken');
  const [customPower, setCustomPower] = useState(8);
  const [customSpeed, setCustomSpeed] = useState(8);
  const [customDefense, setCustomDefense] = useState(8);

  const loadImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setUploadError(isAr ? 'الرجاء اختيار ملف صورة صالح (PNG / JPG / WebP).' : 'Please select a valid image file.');
      return;
    }
    setUploadError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        setRawImageEl(img);
        setSourceMode('cutout');
        if (!customName.trim()) {
          const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 22);
          if (baseName) setCustomName(baseName);
        }
      };
      img.onerror = () => {
        setUploadError(isAr ? 'تعذر قراءة الصورة المختارة.' : 'Could not decode image.');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadImageFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadImageFile(file);
  };

  // Re-run CapCut smart background removal whenever sliders/mode change
  useEffect(() => {
    if (!rawImageEl) {
      setCutoutDataUrl('');
      return;
    }
    const result = processCutoutCanvas(rawImageEl, cutoutMode, tolerance, feather);
    if (result) {
      setCutoutDataUrl(result);
    }
  }, [rawImageEl, cutoutMode, tolerance, feather]);

  const previewFighter = useMemo(
    () =>
      createCustomFighterSpec({
        name: customName.trim() || (isAr ? 'مقاتل جديد' : 'New Challenger'),
        franchise: customFranchise,
        bodyStyle: customBody,
        headgear: customHead,
        primaryColor: customPrimary,
        secondaryColor: customSecondary,
        glowColor: customGlow,
        projectile: customProj,
        specialRush: customRush,
        power: customPower,
        speed: customSpeed,
        defense: customDefense,
        portraitUrl: sourceMode === 'cutout' && cutoutDataUrl ? cutoutDataUrl : undefined,
        naturalFacing,
        motionScale,
      }),
    [
      customName,
      isAr,
      customFranchise,
      customBody,
      customHead,
      customPrimary,
      customSecondary,
      customGlow,
      customProj,
      customRush,
      customPower,
      customSpeed,
      customDefense,
      sourceMode,
      cutoutDataUrl,
      naturalFacing,
      motionScale,
    ]
  );

  // Live 60fps CapCut-style Motion Preview Canvas
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const startMs = performance.now();

    const renderPreview = (now: number) => {
      const t = (now - startMs) / 1000;
      const W = canvas.width;
      const H = canvas.height;
      const floorY = H - 36;

      ctx.clearRect(0, 0, W, H);

      // Clean dark studio backdrop with stage horizon
      const bg = ctx.createLinearGradient(0, 0, 0, floorY);
      bg.addColorStop(0, '#0D1322');
      bg.addColorStop(1, '#1A243B');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, floorY);

      const floor = ctx.createLinearGradient(0, floorY, 0, H);
      floor.addColorStop(0, '#27324A');
      floor.addColorStop(1, '#0B0F1A');
      ctx.fillStyle = floor;
      ctx.fillRect(0, floorY, W, H - floorY);

      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, floorY);
      ctx.lineTo(W, floorY);
      ctx.stroke();

      const loopDur = previewPose === 'punch' ? 0.42 : previewPose === 'kick' ? 0.52 : 0.72;
      const cycleRemaining = loopDur - (t % loopDur);
      const jumpArc =
        previewPose === 'special' ? -Math.abs(Math.sin(t * 4.2)) * 28 : 0;

      drawFighterSprite(ctx, previewFighter, {
        x: W * 0.5,
        y: floorY + jumpArc,
        facing: 1,
        vx: previewPose === 'walk' ? 140 : previewPose === 'special' ? 180 : 0,
        vy: jumpArc < -2 ? -120 : 0,
        pose: previewPose,
        poseTimer: cycleRemaining,
        poseDuration: loopDur,
        animTime: t,
        flashHit: false,
        frozenTimer: 0,
        burnTimer: 0,
        superActive: previewPose === 'special',
        floorY,
        scale: 1.04,
        stage: SF_MK_STAGES[0],
      });

      rafId = requestAnimationFrame(renderPreview);
    };

    rafId = requestAnimationFrame(renderPreview);
    return () => cancelAnimationFrame(rafId);
  }, [previewFighter, previewPose]);

  const canSubmit = customName.trim().length > 0 && (sourceMode === 'vector' || Boolean(cutoutDataUrl));

  const handleSave = (fightNow: boolean) => {
    if (!canSubmit) return;
    onSaveFighter(previewFighter, fightNow, customTopic.trim() || undefined);
    setCustomName('');
    setCustomTopic('');
    if (sourceMode === 'cutout') {
      setRawImageEl(null);
      setCutoutDataUrl('');
    }
  };

  return (
    <div className="rounded-xl bg-[#111521] border border-[#1E2536] p-6 space-y-6">
      {/* Studio Top Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1E2536]">
        <div className="flex items-center gap-4">
          <FighterAvatar fighter={previewFighter} size={64} variant="fullbody" />
          <div>
            <h2 className="text-xl font-bold text-white">
              {isAr ? 'استوديو إضافة وقص الشخصيات (بأسلوب كاب كات)' : 'CapCut-Style Character Cutout & Motion Studio'}
            </h2>
            <p className="text-xs text-[#94A3B8]">
              {isAr
                ? 'ارفع صورة أي مقاتل، أزل الخلفية تلقائياً أو بالكروما الخضراء، اضبط حركة الجسم وشاهد المعاينة الحية قبل القتال.'
                : 'Upload any character image, auto-remove the backdrop or green screen, tune body motion intensity, and fight immediately.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#090D16] rounded-lg border border-[#1E2536]">
          <button
            type="button"
            onClick={() => setSourceMode('cutout')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
              sourceMode === 'cutout' ? 'bg-[#38BDF8] text-[#090D16]' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>{isAr ? 'استيراد وقص صورة (CapCut)' : 'Photo Cutout (CapCut)'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSourceMode('vector')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
              sourceMode === 'vector' ? 'bg-[#F8FAFC] text-[#0B0D14]' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{isAr ? 'تصميم مقاتل جاهز' : 'Avatar Builder'}</span>
          </button>
        </div>
      </div>

      {/* CapCut Cutout Workspace + Live Motion Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left: Upload + Smart Cutout Tools */}
        {sourceMode === 'cutout' ? (
          <div className="rounded-xl bg-[#090D16] border border-[#1E2536] p-4 flex flex-col justify-between gap-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {!rawImageEl ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`flex-1 min-h-[250px] rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-3 p-6 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-[#38BDF8] bg-[#38BDF8]/10'
                    : 'border-[#2D3750] hover:border-[#38BDF8] bg-[#0D1322]'
                }`}
              >
                <div className="w-12 h-12 rounded-xl bg-[#11192D] border border-[#252E44] flex items-center justify-center text-[#38BDF8]">
                  <ImagePlus className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-bold text-white">
                    {isAr ? 'اسحب صورة الشخصية هنا أو اضغط للرفع' : 'Drop character image here or click to upload'}
                  </div>
                  <div className="text-xs text-[#94A3B8]">
                    {isAr
                      ? 'يدعم PNG و JPG و WebP — قص تلقائي للخلفية البيضاء أو الكروما الخضراء'
                      : 'Supports PNG, JPG, WebP — smart auto-cutout & green screen removal'}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#38BDF8] text-[#090D16] text-xs font-bold">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isAr ? 'اختر صورة من الجهاز' : 'Choose Image'}</span>
                </span>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Checkerboard Transparent Result Preview */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#CBD5E1]">
                    {isAr ? 'معاينة القص الشفاف (CapCut Cutout)' : 'Transparent Cutout Preview'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#11192D] border border-[#252E44] text-[11px] text-[#E2E8F0] hover:border-[#38BDF8] cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{isAr ? 'تغيير الصورة' : 'Change'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRawImageEl(null);
                        setCutoutDataUrl('');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#11192D] border border-[#252E44] text-[11px] text-[#94A3B8] hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{isAr ? 'إلغاء' : 'Clear'}</span>
                    </button>
                  </div>
                </div>

                <div
                  className="h-52 rounded-xl border border-[#252E44] flex items-center justify-center overflow-hidden p-3"
                  style={{
                    backgroundImage:
                      'linear-gradient(45deg, #161C2E 25%, transparent 25%), linear-gradient(-45deg, #161C2E 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #161C2E 75%), linear-gradient(-45deg, transparent 75%, #161C2E 75%)',
                    backgroundSize: '20px 20px',
                    backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                    backgroundColor: '#0E1320',
                  }}
                >
                  {cutoutDataUrl && (
                    <img
                      src={cutoutDataUrl}
                      alt={customName || 'Cutout character'}
                      className="max-h-full max-w-full object-contain"
                      style={{
                        transform: naturalFacing === 'left' ? 'scaleX(-1)' : undefined,
                      }}
                    />
                  )}
                </div>

                {/* CapCut Cutout Mode Tabs */}
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#111521] rounded-lg border border-[#1E2536]">
                  <button
                    type="button"
                    onClick={() => setCutoutMode('auto')}
                    className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                      cutoutMode === 'auto' ? 'bg-[#38BDF8] text-[#090D16]' : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{isAr ? 'قص تلقائي ذكي' : 'Auto Cutout'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCutoutMode('chroma')}
                    className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                      cutoutMode === 'chroma' ? 'bg-[#22C55E] text-[#090D16]' : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <Eraser className="w-3 h-3" />
                    <span>{isAr ? 'كروما خضراء' : 'Chroma Key'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCutoutMode('original')}
                    className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                      cutoutMode === 'original' ? 'bg-[#F8FAFC] text-[#0B0D14]' : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <Scissors className="w-3 h-3" />
                    <span>{isAr ? 'الصورة كما هي' : 'Original PNG'}</span>
                  </button>
                </div>

                {/* Cutout Sliders & Flip */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#94A3B8] flex justify-between">
                      <span>{isAr ? 'حساسية إزالة الخلفية' : 'Cutout Tolerance'}</span>
                      <span className="font-code text-[#38BDF8] tabular-nums">{tolerance}</span>
                    </span>
                    <input
                      type="range"
                      min={10}
                      max={85}
                      value={tolerance}
                      disabled={cutoutMode === 'original'}
                      onChange={(e) => setTolerance(Number(e.target.value))}
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#94A3B8] flex justify-between">
                      <span>{isAr ? 'تنعيم الحواف' : 'Edge Feather'}</span>
                      <span className="font-code text-[#38BDF8] tabular-nums">{feather}px</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={3}
                      value={feather}
                      disabled={cutoutMode === 'original'}
                      onChange={(e) => setFeather(Number(e.target.value))}
                      className="w-full accent-[#38BDF8]"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#1E2536]">
                  <button
                    type="button"
                    onClick={() => setNaturalFacing((f) => (f === 'right' ? 'left' : 'right'))}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111521] border border-[#252E44] text-xs font-medium text-[#E2E8F0] hover:border-[#38BDF8] cursor-pointer"
                  >
                    <FlipHorizontal2 className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>
                      {isAr
                        ? `اتجاه النظر: ${naturalFacing === 'right' ? 'يمين' : 'يسار'}`
                        : `Facing: ${naturalFacing === 'right' ? 'Right' : 'Left'}`}
                    </span>
                  </button>

                  <label className="flex items-center gap-2 text-xs text-[#94A3B8]">
                    <Sliders className="w-3.5 h-3.5 text-[#FACC15]" />
                    <span>{isAr ? 'شدة حركة الجسم' : 'Body Motion'}</span>
                    <input
                      type="range"
                      min={0.6}
                      max={1.6}
                      step={0.1}
                      value={motionScale}
                      onChange={(e) => setMotionScale(Number(e.target.value))}
                      className="w-24 accent-[#FACC15]"
                    />
                    <span className="font-code text-[#FACC15] tabular-nums">{motionScale.toFixed(1)}x</span>
                  </label>
                </div>
              </div>
            )}

            {uploadError && <div className="text-xs text-[#FDA4AF]">{uploadError}</div>}
          </div>
        ) : (
          <div className="rounded-xl bg-[#090D16] border border-[#1E2536] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
            <label className="space-y-1">
              <span className="text-xs text-[#94A3B8]">{isAr ? 'شكل الجسم والزي' : 'Body & Outfit'}</span>
              <select
                value={customBody}
                onChange={(e) => setCustomBody(e.target.value as FighterBodyStyle)}
                className="w-full px-3 py-2 rounded-lg border border-[#252E44] bg-[#111521] text-xs text-white"
              >
                {bodyStyles.map((b) => (
                  <option key={b.id} value={b.id}>
                    {isAr ? b.labelAr : b.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs text-[#94A3B8]">{isAr ? 'القناع / القبعة / الرأس' : 'Mask / Headgear'}</span>
              <select
                value={customHead}
                onChange={(e) => setCustomHead(e.target.value as FighterHeadgear)}
                className="w-full px-3 py-2 rounded-lg border border-[#252E44] bg-[#111521] text-xs text-white"
              >
                {headgearStyles.map((h) => (
                  <option key={h.id} value={h.id}>
                    {isAr ? h.labelAr : h.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="sm:col-span-2 grid grid-cols-3 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-[#94A3B8]">{isAr ? 'لون أساسي' : 'Primary'}</span>
                <input
                  type="color"
                  value={customPrimary}
                  onChange={(e) => setCustomPrimary(e.target.value)}
                  className="w-full h-9 rounded bg-[#111521] border border-[#252E44] cursor-pointer"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#94A3B8]">{isAr ? 'لون ثانوي' : 'Accent'}</span>
                <input
                  type="color"
                  value={customSecondary}
                  onChange={(e) => setCustomSecondary(e.target.value)}
                  className="w-full h-9 rounded bg-[#111521] border border-[#252E44] cursor-pointer"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#94A3B8]">{isAr ? 'لون الطاقة' : 'Aura'}</span>
                <input
                  type="color"
                  value={customGlow}
                  onChange={(e) => setCustomGlow(e.target.value)}
                  className="w-full h-9 rounded bg-[#111521] border border-[#252E44] cursor-pointer"
                />
              </label>
            </div>
          </div>
        )}

        {/* Right: Live 60fps Animated Body Movement Stage Preview */}
        <div className="rounded-xl bg-[#090D16] border border-[#1E2536] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#CBD5E1]">
              {isAr ? 'معاينة حركة الجسم المباشرة في الحلبة' : 'Live Body Motion Preview'}
            </span>
            <span className="text-[11px] text-[#94A3B8]">
              {isAr ? 'اختبر الحركات قبل الإضافة' : 'Test animations live'}
            </span>
          </div>

          <canvas
            ref={previewCanvasRef}
            width={420}
            height={230}
            className="w-full h-[220px] rounded-xl border border-[#252E44] bg-[#0B0F1A]"
          />

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {(
              [
                { id: 'idle', ar: 'وقفة', en: 'Idle' },
                { id: 'walk', ar: 'مشي', en: 'Walk' },
                { id: 'punch', ar: 'لكمة', en: 'Punch' },
                { id: 'kick', ar: 'ركلة', en: 'Kick' },
                { id: 'projectile', ar: 'قذيفة', en: 'Blast' },
                { id: 'special', ar: 'خارق', en: 'Special' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setPreviewPose(btn.id)}
                className={`px-2 py-1.5 rounded-md text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                  previewPose === btn.id
                    ? 'bg-[#E11D48] text-white'
                    : 'bg-[#111521] border border-[#252E44] text-[#94A3B8] hover:text-white'
                }`}
              >
                {isAr ? btn.ar : btn.en}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Character Name, Franchise, Special Moves & Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-[#1E2536]">
        <label className="space-y-1">
          <span className="text-xs text-[#94A3B8]">{isAr ? 'اسم الشخصية' : 'Fighter Name'}</span>
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder={isAr ? 'مثلاً: مقاتل الظل أو اسم البطل...' : 'e.g., Shadow Striker...'}
            className="w-full px-3 py-2 rounded-lg border border-[#252E44] bg-[#090D16] text-xs text-white"
          />
        </label>

        <label className="space-y-1">
          <span className="text-xs text-[#94A3B8]">{isAr ? 'الانتماء / السلسلة' : 'Affiliation'}</span>
          <select
            value={customFranchise}
            onChange={(e) => setCustomFranchise(e.target.value as FighterFranchise)}
            className="w-full px-3 py-2 rounded-lg border border-[#252E44] bg-[#090D16] text-xs text-white"
          >
            <option value="custom">{isAr ? 'مقاتل مخصص (CapCut)' : 'Custom Cutout Fighter'}</option>
            <option value="sf">{isAr ? 'ستريت فايتر (SF)' : 'Street Fighter (SF)'}</option>
            <option value="mk">{isAr ? 'مورتال كومبات (MK)' : 'Mortal Kombat (MK)'}</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-xs text-[#94A3B8]">{isAr ? 'القذيفة الخاصة (H)' : 'Special Projectile (H)'}</span>
          <select
            value={customProj}
            onChange={(e) => setCustomProj(e.target.value as ProjectileStyle)}
            className="w-full px-3 py-2 rounded-lg border border-[#252E44] bg-[#090D16] text-xs text-white"
          >
            {projectiles.map((p) => (
              <option key={p.id} value={p.id}>
                {isAr ? p.labelAr : p.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-xs text-[#94A3B8]">{isAr ? 'الهجوم الاندفاعي (R)' : 'Special Rush Attack (R)'}</span>
          <select
            value={customRush}
            onChange={(e) => setCustomRush(e.target.value as SpecialRushStyle)}
            className="w-full px-3 py-2 rounded-lg border border-[#252E44] bg-[#090D16] text-xs text-white"
          >
            {specialRushes.map((r) => (
              <option key={r.id} value={r.id}>
                {isAr ? r.labelAr : r.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-xs text-[#94A3B8]">
            {isAr ? `القوة (${customPower}/10)` : `Power (${customPower}/10)`}
          </span>
          <input
            type="range"
            min={4}
            max={10}
            value={customPower}
            onChange={(e) => setCustomPower(Number(e.target.value))}
            className="w-full accent-[#E11D48]"
          />
        </label>

        <label className="space-y-1">
          <span className="text-xs text-[#94A3B8]">
            {isAr ? `السرعة (${customSpeed}/10)` : `Speed (${customSpeed}/10)`}
          </span>
          <input
            type="range"
            min={4}
            max={10}
            value={customSpeed}
            onChange={(e) => setCustomSpeed(Number(e.target.value))}
            className="w-full accent-[#38BDF8]"
          />
        </label>

        <label className="space-y-1">
          <span className="text-xs text-[#94A3B8]">
            {isAr ? `الدفاع (${customDefense}/10)` : `Defense (${customDefense}/10)`}
          </span>
          <input
            type="range"
            min={4}
            max={10}
            value={customDefense}
            onChange={(e) => setCustomDefense(Number(e.target.value))}
            className="w-full accent-[#4ADE80]"
          />
        </label>

        <label className="space-y-1">
          <span className="text-xs text-[#94A3B8]">{isAr ? 'لون الهالة والطاقة' : 'Aura Energy Color'}</span>
          <input
            type="color"
            value={customGlow}
            onChange={(e) => setCustomGlow(e.target.value)}
            className="w-full h-9 rounded bg-[#090D16] border border-[#252E44] cursor-pointer"
          />
        </label>

        <label className="space-y-1 sm:col-span-2 lg:col-span-3">
          <span className="text-xs text-[#CBD5E1]">
            {isAr
              ? 'موضوع الشخصية (اختياري — يغيّر المشهد والسلاح والعدو تلقائياً)'
              : 'Character Topic (optional — auto-adapts scene, weapon & enemy)'}
          </span>
          <input
            type="text"
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            placeholder={
              isAr
                ? 'مثال: كرة قدم، ذكاء اصطناعي، حفلة موسيقية، فضاء، مختبر علوم، باتمان...'
                : 'Example: football, AI chip, concert, space Mars, science lab, Batman...'
            }
            className="w-full px-3 py-2 rounded-lg border border-[#252E44] bg-[#090D16] text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
          />
        </label>
      </div>

      {/* Save / Fight Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1E2536]">
        <div className="text-xs text-[#94A3B8]">
          {sourceMode === 'cutout' && !cutoutDataUrl
            ? isAr
              ? 'ارفع صورة الشخصية واكتب اسمها لتفعيل زر الإضافة.'
              : 'Upload a character photo and enter a name to save.'
            : isAr
              ? 'الشخصية جاهزة للإضافة إلى قائمة المقاتلين واللعب بها مباشرة.'
              : 'Character is ready to be added to your playable roster.'}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => handleSave(false)}
            className="px-4 py-2 rounded-lg bg-[#1E293B] hover:bg-[#334155] disabled:opacity-45 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
          >
            {isAr ? 'حفظ في قائمة المقاتلين' : 'Save to Roster'}
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-45 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isAr ? 'إضافة والقتال فوراً' : 'Add & Fight Now'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

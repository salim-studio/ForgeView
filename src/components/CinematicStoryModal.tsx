import { useEffect, useState } from 'react';
import { ChevronRight, Film, Play, SkipForward } from 'lucide-react';
import { CinematicScene } from '../types/strategy';
import cinemaTwinCastles from '../assets/images/cinema_twin_castles_1798331198048.jpg';
import cinemaSiegeStorm from '../assets/images/cinema_siege_storm_1798331198139.jpg';
import cinemaVictoryDawn from '../assets/images/cinema_victory_dawn_1798331197793.jpg';

interface CinematicStoryModalProps {
  scenes: CinematicScene[];
  isAr: boolean;
  onComplete: () => void;
  finishLabel?: string;
  finishLabelAr?: string;
}

const CINEMA_BACKDROPS: Record<CinematicScene['mood'], string> = {
  dawn: cinemaTwinCastles,
  storm: cinemaSiegeStorm,
  fire: cinemaSiegeStorm,
  eclipse: cinemaSiegeStorm,
  victory: cinemaVictoryDawn,
};

function FallbackSceneSvg({ mood }: { mood: CinematicScene['mood'] }) {
  const sky =
    mood === 'dawn'
      ? ['#0F172A', '#3B2F4A', '#D97706']
      : mood === 'storm'
        ? ['#020617', '#0F172A', '#1E3A8A']
        : mood === 'fire'
          ? ['#180505', '#450A0A', '#DC2626']
          : mood === 'eclipse'
            ? ['#09040E', '#2E1065', '#7C3AED']
            : ['#06241B', '#065F46', '#D97706'];
  const id = `cin-${mood}`;

  return (
    <svg viewBox="0 0 960 320" className="w-full h-full block" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={sky[0]} />
          <stop offset="58%" stopColor={sky[1]} />
          <stop offset="100%" stopColor={sky[2]} stopOpacity="0.88" />
        </linearGradient>
      </defs>
      <rect width="960" height="320" fill={`url(#${id})`} />
      <circle cx="480" cy="136" r="46" fill="#FEF08A" opacity="0.28" />
      <polygon points="0,320 140,170 290,320" fill="rgba(2,6,23,0.55)" />
      <polygon points="670,320 820,165 960,320" fill="rgba(2,6,23,0.55)" />
      <rect x="0" y="256" width="960" height="64" fill="rgba(2,6,23,0.82)" />
    </svg>
  );
}

export function CinematicStoryModal({
  scenes,
  isAr,
  onComplete,
  finishLabel = 'Enter Battle',
  finishLabelAr = 'بدء المعركة',
}: CinematicStoryModalProps) {
  const [idx, setIdx] = useState(0);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});
  const [zoomed, setZoomed] = useState(false);

  const scene = scenes[idx] ?? scenes[0];
  const isLast = idx >= scenes.length - 1;
  const imgSrc = CINEMA_BACKDROPS[scene.mood] ?? CINEMA_BACKDROPS.dawn;

  // Typewriter subtitle reveal + gentle Ken Burns slow zoom per scene
  const fullLine = isAr ? scene.lineAr : scene.line;
  const [typedLen, setTypedLen] = useState(0);

  useEffect(() => {
    setTypedLen(0);
    setZoomed(false);
    const zId = window.setTimeout(() => setZoomed(true), 60);
    const id = window.setInterval(() => {
      setTypedLen((prev) => {
        if (prev >= fullLine.length) {
          window.clearInterval(id);
          return prev;
        }
        return prev + 2;
      });
    }, 24);
    return () => {
      window.clearTimeout(zId);
      window.clearInterval(id);
    };
  }, [scene.id, fullLine]);

  const roleColor =
    scene.role === 'rival' || scene.role === 'omen'
      ? 'text-[#FCA5A5]'
      : scene.role === 'hero'
        ? 'text-[#93C5FD]'
        : 'text-[#FACC15]';

  const moodTint =
    scene.mood === 'fire'
      ? 'bg-[#DC2626]/18'
      : scene.mood === 'eclipse'
        ? 'bg-[#581C87]/28'
        : scene.mood === 'storm'
          ? 'bg-[#0F172A]/24'
          : scene.mood === 'victory'
            ? 'bg-[#F59E0B]/10'
            : 'bg-transparent';

  return (
    <div className="rounded-xl overflow-hidden bg-[#020617] border-2 border-[#334155] shadow-2xl">
      {/* Top Cinema Letterbox Bar */}
      <div className="bg-black px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-[#94A3B8]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#FACC15]">
          <Film className="w-3.5 h-3.5" />
          <span>{isAr ? scene.chapterLabelAr : scene.chapterLabel}</span>
        </span>
        <div className="flex items-center gap-3">
          <span className="font-code tabular-nums">
            {idx + 1} / {scenes.length}
          </span>
          <button
            type="button"
            onClick={onComplete}
            className="inline-flex items-center gap-1 text-[#CBD5E1] hover:text-white cursor-pointer whitespace-nowrap"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>{isAr ? 'تخطي المشهد' : 'Skip'}</span>
          </button>
        </div>
      </div>

      {/* Widescreen 2.39:1 Painterly Matte-Painting Frame with Ken Burns Camera Pan */}
      <div className="relative h-64 sm:h-80 overflow-hidden bg-[#020617]">
        {imgFailed[imgSrc] ? (
          <FallbackSceneSvg mood={scene.mood} />
        ) : (
          <img
            key={`${scene.id}-${imgSrc}`}
            src={imgSrc}
            alt={isAr ? scene.headlineAr : scene.headline}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed((prev) => ({ ...prev, [imgSrc]: true }))}
            className="absolute inset-0 w-full h-full object-cover"
            style={{
              transform: zoomed ? 'scale(1.09) translate3d(-1.5%, -1%, 0)' : 'scale(1.01) translate3d(0, 0, 0)',
              transition: 'transform 8500ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        )}

        {/* Mood color grading wash */}
        <div className={`absolute inset-0 ${moodTint} pointer-events-none`} />

        {/* Subtle drifting dust/ember sparkles overlay */}
        <svg viewBox="0 0 960 320" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="xMidYMid slice">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
            <circle
              key={i}
              cx={60 + i * 78}
              cy={50 + ((i * 53) % 210)}
              r={i % 3 === 0 ? 2.4 : 1.5}
              fill={scene.mood === 'fire' || scene.mood === 'storm' ? '#FDBA74' : '#FEF08A'}
              opacity={0.45}
            />
          ))}
        </svg>

        {/* Measured cinema scrim for crisp WCAG AA subtitle readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/48 to-black/15 pointer-events-none" />

        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 space-y-2">
          <div className={`text-xs font-semibold tracking-wide ${roleColor}`}>
            {isAr ? scene.speakerAr : scene.speaker}
          </div>
          <h3 className="font-display text-2xl sm:text-3xl font-semibold text-white drop-shadow-md">
            {isAr ? scene.headlineAr : scene.headline}
          </h3>
          <p className="text-sm sm:text-[15px] text-[#E2E8F0] max-w-3xl leading-relaxed min-h-[2.6rem] drop-shadow">
            {fullLine.slice(0, typedLen)}
          </p>
        </div>
      </div>

      {/* Bottom Cinema Letterbox Controls */}
      <div className="bg-black px-5 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {scenes.map((sc, i) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => setIdx(i)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                i === idx ? 'w-8 bg-[#FACC15]' : 'w-2 bg-[#475569] hover:bg-[#64748B]'
              }`}
              aria-label={`Scene ${i + 1}`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            if (typedLen < fullLine.length) {
              setTypedLen(fullLine.length);
            } else if (isLast) {
              onComplete();
            } else {
              setIdx((p) => p + 1);
            }
          }}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
        >
          {isLast ? <Play className="w-3.5 h-3.5 fill-current" /> : <ChevronRight className="w-4 h-4" />}
          <span>{isLast ? (isAr ? finishLabelAr : finishLabel) : isAr ? 'المشهد التالي' : 'Next Scene'}</span>
        </button>
      </div>
    </div>
  );
}

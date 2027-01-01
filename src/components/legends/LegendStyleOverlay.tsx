import type { LegendArtStyle } from './legendStylePipeline';

interface LegendStyleOverlayProps {
  style: LegendArtStyle;
  impactFlash: boolean;
}

const SPEED_ANGLES = Array.from({ length: 24 }, (_, i) => i * 15);

export function LegendStyleOverlay({ style, impactFlash }: LegendStyleOverlayProps) {
  if (style === 'ue5') {
    return (
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          boxShadow: impactFlash
            ? 'inset 0 0 95px rgba(250,204,21,0.42)'
            : 'inset 0 0 85px rgba(2,6,23,0.42)',
        }}
      />
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* ANIME CEL: dynamic radial speed lines on combat impact + crisp frame */}
      {style === 'anime' && (
        <>
          <div className="absolute inset-0 border-[2px] border-zinc-950/60" />
          {impactFlash && (
            <>
              <svg
                viewBox="0 0 880 490"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full opacity-75"
              >
                {SPEED_ANGLES.map((deg) => {
                  const rad = (deg * Math.PI) / 180;
                  const inner = 175;
                  const outer = 620;
                  const x1 = 440 + Math.cos(rad) * inner;
                  const y1 = 245 + Math.sin(rad) * inner;
                  const x2 = 440 + Math.cos(rad) * outer;
                  const y2 = 245 + Math.sin(rad) * outer;
                  return (
                    <line
                      key={deg}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={deg % 30 === 0 ? '#09090b' : '#ffffff'}
                      strokeWidth={3.2}
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 border-[6px] border-sky-300/65" />
            </>
          )}
        </>
      )}

      {/* MANGA INK: screentone halftone dots + thick ink panel frame + crimson slash accent */}
      {style === 'manga' && (
        <>
          {/* Halftone dot screentone shading around corners */}
          <div
            className="absolute inset-0 opacity-30 mix-blend-multiply"
            style={{
              backgroundImage: 'radial-gradient(#0a0a0c 1.15px, transparent 1.15px)',
              backgroundSize: '7px 7px',
              maskImage: 'radial-gradient(ellipse at center, transparent 42%, black 98%)',
              WebkitMaskImage: 'radial-gradient(ellipse at center, transparent 42%, black 98%)',
            }}
          />
          {/* Thick Sumi ink comic page border */}
          <div className="absolute inset-0 border-[7px] border-[#0a0a0c]" />
          <div className="absolute inset-[10px] border border-[#0a0a0c]/75" />
          {/* Speed lines on attack / impact */}
          <svg
            viewBox="0 0 880 490"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full transition-opacity duration-150"
            style={{ opacity: impactFlash ? 0.92 : 0.35 }}
          >
            {SPEED_ANGLES.map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const inner = impactFlash ? 140 : 275;
              const outer = 620;
              const x1 = 440 + Math.cos(rad) * inner;
              const y1 = 245 + Math.sin(rad) * inner;
              const x2 = 440 + Math.cos(rad) * outer;
              const y2 = 245 + Math.sin(rad) * outer;
              return (
                <line
                  key={deg}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#0a0a0c"
                  strokeWidth={deg % 30 === 0 ? 3.2 : 1.6}
                />
              );
            })}
            {/* Dramatic crimson manga slash accent on impact */}
            {impactFlash && (
              <line
                x1="90"
                y1="430"
                x2="790"
                y2="60"
                stroke="#dc2626"
                strokeWidth="11"
                strokeLinecap="round"
                opacity="0.88"
              />
            )}
          </svg>
        </>
      )}

      {/* CYBERPUNK NEON: scanlines + neon edge bloom */}
      {style === 'cyber' && (
        <>
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(34,211,238,0.22) 0px, rgba(34,211,238,0.22) 1px, transparent 1px, transparent 4px)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              boxShadow: 'inset 0 0 68px rgba(236,72,153,0.48), inset 0 0 28px rgba(34,211,238,0.38)',
            }}
          />
        </>
      )}

      {/* GHIBLI WATERCOLOR: warm sunlit paper border & soft grain */}
      {style === 'watercolor' && (
        <div
          className="absolute inset-0"
          style={{
            boxShadow: 'inset 0 0 90px rgba(254,243,199,0.55)',
            backgroundImage: 'radial-gradient(rgba(120,80,40,0.06) 1px, transparent 1px)',
            backgroundSize: '5px 5px',
          }}
        />
      )}

      {/* 90s ARCADE CRT: subtle horizontal phosphor scanlines & curved rim */}
      {style === 'retro' && (
        <>
          <div
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(0,0,0,0.55) 0px, rgba(0,0,0,0.55) 1px, transparent 1px, transparent 3px)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              boxShadow: 'inset 0 0 85px rgba(0,0,0,0.68)',
            }}
          />
        </>
      )}
    </div>
  );
}

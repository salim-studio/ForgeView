import { useState } from 'react';
import { Compass, MapPin, Navigation, Users, X, ZoomIn, ZoomOut } from 'lucide-react';
import { DbzZoneSpec } from '../types/dragonBall25d';
import { Language } from '../types/forge';
import { DBZ_BOSS_X, DBZ_BOSS_Y } from '../data/dbzRpgWorld';

interface DbzWorldMapModalProps {
  language: Language;
  zone: DbzZoneSpec;
  targetWorlds: number;
  playerX: number;
  playerY: number;
  playerFacing: number;
  collectedBalls: number[];
  collectedBallKeys: string[];
  openedChests: string[];
  activatedSwitches: string[];
  metNpcs: string[];
  bossAlive: boolean;
  waypoint: { x: number; y: number } | null;
  onSetWaypoint: (pt: { x: number; y: number } | null) => void;
  onFastTravel: (x: number, y: number, label: string) => void;
  onClose: () => void;
}

export function DbzWorldMapModal({
  language,
  zone,
  targetWorlds,
  playerX,
  playerY,
  playerFacing,
  collectedBalls,
  collectedBallKeys,
  openedChests,
  activatedSwitches,
  metNpcs,
  bossAlive,
  waypoint,
  onSetWaypoint,
  onFastTravel,
  onClose,
}: DbzWorldMapModalProps) {
  const isAr = language === 'ar';
  const [zoom, setZoom] = useState(1);

  const isBallCollected = (bKey: string, stars: number) =>
    collectedBallKeys.includes(bKey) ||
    (targetWorlds === 4 && collectedBallKeys.length === 0 && collectedBalls.includes(stars));

  const remainingBalls = zone.dragonBalls.filter((b) => !isBallCollected(b.key, b.stars));
  const shrines = zone.props.filter((p) => p.kind === 'shrine');
  const bossSpawn = zone.enemies.find((e) => e.isBoss);
  const zoneMetCount = zone.npcs.filter((n) => metNpcs.includes(n.id)).length;
  const portalUnlocked = zoneMetCount >= zone.npcs.length;

  const vw = zone.width / zoom;
  const vh = zone.height / zoom;
  const vx = zoom <= 1 ? 0 : Math.max(0, Math.min(zone.width - vw, playerX - vw * 0.5));
  const vy = zoom <= 1 ? 0 : Math.max(0, Math.min(zone.height - vh, playerY - vh * 0.5));
  const sc = 1 / Math.pow(zoom, 0.55);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const wx = Math.round(vx + ((e.clientX - rect.left) / rect.width) * vw);
    const wy = Math.round(vy + ((e.clientY - rect.top) / rect.height) * vh);
    onSetWaypoint({
      x: Math.max(120, Math.min(zone.width - 120, wx)),
      y: Math.max(120, Math.min(zone.height - 120, wy)),
    });
  };

  return (
    <div className="absolute inset-0 bg-[#090D16]/92 z-30 flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-5xl rounded-2xl bg-[#111521] border-2 border-[#FACC15]/70 shadow-2xl overflow-hidden flex flex-col max-h-[95%]">
        {/* Header */}
        <div className="px-4 py-3 border-b border-[#1E2536] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-[#FACC15]" />
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-white">
                {isAr
                  ? `خريطة ${zone.nameAr} (84000×60000 · ${zone.worldIndex}/${targetWorlds})`
                  : `${zone.name} Map (84000×60000 · W${zone.worldIndex}/${targetWorlds})`}
              </h3>
              <p className="text-[11px] text-[#94A3B8]">
                {isAr
                  ? 'انقر في أي مكان لوضع علامة · انقر على أي مزار ذهبي (24 مزاراً) للانتقال السريع · انقر على شخصية وردية لتحديد اتجاهها'
                  : 'Click anywhere for waypoint · Click any gold shrine (24 shrines) to fast travel · Click pink NPC to track'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z <= 2 ? z - 0.5 : z - 1).toFixed(1))))}
              className="p-1.5 rounded-lg bg-[#1E2536] text-white cursor-pointer"
              title={isAr ? 'تصغير' : 'Zoom Out'}
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(6, Number((z < 2 ? z + 0.5 : z + 1).toFixed(1))))}
              className="p-1.5 rounded-lg bg-[#1E2536] text-white cursor-pointer"
              title={isAr ? 'تكبير' : 'Zoom In'}
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            {zoom > 1 && (
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="px-2 py-1 rounded-lg bg-[#1E2536] text-[11px] font-bold text-[#FEF08A] cursor-pointer"
              >
                {isAr ? 'الكل' : 'Reset'} ({zoom}×)
              </button>
            )}
            {waypoint && (
              <button
                type="button"
                onClick={() => onSetWaypoint(null)}
                className="px-2.5 py-1 rounded-lg bg-[#1E2536] text-[11px] font-semibold text-[#38BDF8] cursor-pointer"
              >
                {isAr ? 'مسح' : 'Clear'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-xs font-bold text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{isAr ? 'إغلاق [M]' : 'Close [M]'}</span>
            </button>
          </div>
        </div>

        {/* Interactive Supercontinent Map SVG */}
        <div className="relative bg-[#0B0D14] flex-1 overflow-hidden p-3">
          <svg
            viewBox={`${vx} ${vy} ${vw} ${vh}`}
            onClick={handleSvgClick}
            className="w-full h-auto max-h-[370px] rounded-xl border border-[#334155] cursor-crosshair select-none"
            style={{ background: zone.groundAlt }}
          >
            <rect x="0" y="0" width={zone.width} height={zone.height} fill={zone.groundBase} rx="450" />

            {/* Supercontinent Highways */}
            {zone.roads.map((r, i) => (
              <line
                key={i}
                x1={r.x1}
                y1={r.y1}
                x2={r.x2}
                y2={r.y2}
                stroke={zone.pathColor}
                strokeWidth={Math.max(520, r.width * 2.1)}
                strokeLinecap="round"
                opacity="0.78"
              />
            ))}

            {/* Boss Citadel Arena Ring */}
            <circle cx={DBZ_BOSS_X} cy={DBZ_BOSS_Y} r={2200 * sc} fill="none" stroke={zone.accentColor} strokeWidth={180 * sc} opacity="0.55" />

            {/* City Hub Markers */}
            {zone.props
              .filter((p) => p.kind === 'house' || p.kind === 'tower')
              .map((b) => (
                <rect
                  key={b.id}
                  x={b.x - 380 * sc}
                  y={b.y - 340 * sc}
                  width={760 * sc}
                  height={680 * sc}
                  rx={120 * sc}
                  fill={b.kind === 'tower' ? '#64748B' : '#CBD5E1'}
                  opacity="0.75"
                />
              ))}

            {/* Sealed Continental Vaults */}
            {zone.props
              .filter((p) => p.kind === 'chest' && p.sealedByPuzzle && !openedChests.includes(p.id))
              .map((ch) => (
                <rect
                  key={ch.id}
                  x={ch.x - 650 * sc}
                  y={ch.y - 650 * sc}
                  width={1300 * sc}
                  height={1300 * sc}
                  rx={180 * sc}
                  fill="#38BDF8"
                  stroke="#090D16"
                  strokeWidth={140 * sc}
                />
              ))}

            {/* Macro Puzzle Switches */}
            {zone.puzzleSwitches.map((sw) => (
              <circle
                key={sw.id}
                cx={sw.x}
                cy={sw.y}
                r={420 * sc}
                fill={activatedSwitches.includes(sw.id) ? '#4ADE80' : '#22D3EE'}
                stroke="#090D16"
                strokeWidth={100 * sc}
              />
            ))}

            {/* Portals */}
            {zone.props
              .filter((p) => p.kind === 'portal')
              .map((pt) => {
                const isEastLocked = pt.x > zone.width * 0.5 && !portalUnlocked;
                return (
                  <g key={pt.id}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={1100 * sc}
                      fill={isEastLocked ? '#EF4444' : '#38BDF8'}
                      stroke="#FFFFFF"
                      strokeWidth={180 * sc}
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 1550 * sc}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize={1200 * sc}
                      fontWeight="900"
                    >
                      {pt.label || 'Portal'}
                    </text>
                  </g>
                );
              })}

            {/* Colossal Roaming Guardians */}
            {zone.enemies
              .filter((e) => e.isTitan)
              .map((t) => (
                <circle
                  key={t.id}
                  cx={t.x}
                  cy={t.y}
                  r={700 * sc}
                  fill="#FB923C"
                  stroke="#450A0A"
                  strokeWidth={120 * sc}
                  opacity="0.85"
                />
              ))}

            {/* 24 District Labels */}
            {(zone.districts ?? []).map((d, idx) => (
              zoom >= 1.5 || idx % 2 === 0 ? (
                <text
                  key={d.name}
                  x={d.x}
                  y={d.y - 1200 * sc}
                  textAnchor="middle"
                  fill="#FEF08A"
                  stroke="#090D16"
                  strokeWidth={260 * sc}
                  paintOrder="stroke"
                  fontSize={1050 * sc}
                  fontWeight="900"
                >
                  {isAr ? d.nameAr : d.name}
                </text>
              ) : null
            ))}

            {/* Dragon Balls */}
            {remainingBalls.map((b) => (
              <g key={b.key}>
                <circle cx={b.x} cy={b.y} r={1150 * sc} fill="#F59E0B" stroke="#FEF08A" strokeWidth={220 * sc} />
                <text x={b.x} y={b.y + 440 * sc} textAnchor="middle" fill="#7C2D12" fontSize={1350 * sc} fontWeight="900">
                  {b.stars}
                </text>
              </g>
            ))}

            {/* Boss Marker */}
            {bossAlive && bossSpawn && (
              <g>
                <circle cx={bossSpawn.x} cy={bossSpawn.y} r={1400 * sc} fill="#DC2626" stroke="#FEF08A" strokeWidth={240 * sc} />
                <text x={bossSpawn.x} y={bossSpawn.y + 500 * sc} textAnchor="middle" fill="#FFFFFF" fontSize={1450 * sc} fontWeight="900">
                  B
                </text>
              </g>
            )}

            {/* Required Story NPCs (clickable to drop waypoint pin!) */}
            {zone.npcs.map((n) => {
              const met = metNpcs.includes(n.id);
              return (
                <g
                  key={n.id}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    onSetWaypoint({ x: n.x, y: n.y });
                  }}
                  className="cursor-pointer"
                >
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={1050 * sc}
                    fill={met ? '#16A34A' : '#EC4899'}
                    stroke="#FFFFFF"
                    strokeWidth={200 * sc}
                  />
                  <text
                    x={n.x}
                    y={n.y + 420 * sc}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize={1250 * sc}
                    fontWeight="900"
                  >
                    {met ? '✓' : '!'}
                  </text>
                </g>
              );
            })}

            {/* 24 Fast-Travel Shrines */}
            {shrines.map((s) => (
              <g
                key={s.id}
                onClick={(ev) => {
                  ev.stopPropagation();
                  onFastTravel(s.x, s.y + 110, s.label || (isAr ? 'مزار النعمة' : 'Shrine'));
                }}
                className="cursor-pointer"
              >
                <circle cx={s.x} cy={s.y} r={920 * sc} fill="#FACC15" stroke="#090D16" strokeWidth={180 * sc} />
                <text x={s.x} y={s.y + 340 * sc} textAnchor="middle" fill="#090D16" fontSize={1060 * sc} fontWeight="900">
                  ★
                </text>
              </g>
            ))}

            {/* Waypoint Pin */}
            {waypoint && (
              <g>
                <circle
                  cx={waypoint.x}
                  cy={waypoint.y}
                  r={1250 * sc}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth={240 * sc}
                  strokeDasharray={`${420 * sc} ${280 * sc}`}
                />
                <circle cx={waypoint.x} cy={waypoint.y} r={460 * sc} fill="#38BDF8" />
              </g>
            )}

            {/* Player Arrow */}
            <g transform={`translate(${playerX}, ${playerY}) rotate(${(playerFacing * 180) / Math.PI}) scale(${sc})`}>
              <polygon
                points="1650,0 -1050,-960 -500,0 -1050,960"
                fill="#38BDF8"
                stroke="#FFFFFF"
                strokeWidth="220"
              />
            </g>

            {/* Cardinal Compass */}
            <text x={zone.width * 0.5} y="2400" textAnchor="middle" fill="#FEF08A" fontSize="1850" fontWeight="900">
              {isAr ? 'شمال (N)' : 'N'}
            </text>
            <text x={zone.width * 0.5} y={zone.height - 1100} textAnchor="middle" fill="#FEF08A" fontSize="1850" fontWeight="900">
              {isAr ? 'جنوب (S)' : 'S'}
            </text>
            <text x={zone.width - 1800} y={zone.height * 0.5 + 500} textAnchor="end" fill="#FEF08A" fontSize="1850" fontWeight="900">
              {isAr ? 'شرق (E)' : 'E'}
            </text>
            <text x="1800" y={zone.height * 0.5 + 500} textAnchor="start" fill="#FEF08A" fontSize="1850" fontWeight="900">
              {isAr ? 'غرب (W)' : 'W'}
            </text>
          </svg>
        </div>

        {/* NPC Quest Strip + Legend */}
        <div className="px-4 py-2.5 border-t border-[#1E2536] space-y-2 text-[11px] text-[#CBD5E1]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-bold text-[#F472B6]">
              <Users className="w-3.5 h-3.5" />
              {isAr ? `شخصيات فتح البوابة (${zoneMetCount}/${zone.npcs.length}):` : `Portal NPCs (${zoneMetCount}/${zone.npcs.length}):`}
            </span>
            {zone.npcs.map((n) => {
              const met = metNpcs.includes(n.id);
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onSetWaypoint({ x: n.x, y: n.y })}
                  className={`px-2 py-0.5 rounded-full border font-bold cursor-pointer ${
                    met
                      ? 'bg-[#14532D] border-[#4ADE80] text-[#BBF7D0]'
                      : 'bg-[#500724] border-[#F472B6] text-[#FBCFE8]'
                  }`}
                >
                  {met ? '✓ ' : '! '}
                  {isAr ? n.nameAr : n.name}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[#94A3B8]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1"><Navigation className="w-3.5 h-3.5 text-[#38BDF8]" /> {isAr ? 'أنت' : 'You'}</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] inline-block" /> {isAr ? 'كرة تنين' : 'Ball'}</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#FACC15] inline-block" /> {isAr ? 'مزار (انتقال)' : 'Shrine'}</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#EC4899] inline-block" /> {isAr ? 'شخصية مطلوبة' : 'NPC'}</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#FB923C] inline-block" /> {isAr ? 'عملاق' : 'Titan'}</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] inline-block" /> {isAr ? 'الزعيم' : 'Boss'}</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#38BDF8] inline-block" /> {isAr ? 'خزنة' : 'Vault'}</span>
              {waypoint && (
                <span className="inline-flex items-center gap-1 text-[#38BDF8] font-bold">
                  <MapPin className="w-3.5 h-3.5" />
                  {isAr ? 'علامة نشطة!' : 'Pin Active!'}
                </span>
              )}
            </div>
            <div>
              {isAr ? `الموقع: ${Math.round(playerX)}, ${Math.round(playerY)}` : `Pos: ${Math.round(playerX)}, ${Math.round(playerY)}`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { Gamepad2, X } from 'lucide-react';
import { Language, WorkspaceTab } from '../types/forge';
import {
  ConnectedGamepadInfo,
  emitVirtualKey,
  getJoystickProfileForTab,
} from '../utils/universalJoystick';

interface UniversalJoystickOverlayProps {
  tab: WorkspaceTab;
  language: Language;
  visible: boolean;
  gamepadInfo: ConnectedGamepadInfo;
  onClose: () => void;
}

/**
 * Sleek, low-latency Virtual Analog Joystick + Arcade Action Buttons overlay.
 * Works across ALL games (SF × MK, Cuphead 40, Hollow Knight 20, 2D Studio,
 * Derby Arena 3D, 3D Editor Play Mode, Game Simulator, Strategy).
 */
export function UniversalJoystickOverlay({
  tab,
  language,
  visible,
  gamepadInfo,
  onClose,
}: UniversalJoystickOverlayProps) {
  const isAr = language === 'ar';
  const profile = getJoystickProfileForTab(tab);

  const stickRef = useRef<HTMLDivElement | null>(null);
  const activeStickPointerRef = useRef<number | null>(null);
  const activeDirsRef = useRef<Set<string>>(new Set());
  const activeButtonsRef = useRef<Set<string>>(new Set());

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [pressedIds, setPressedIds] = useState<string[]>([]);

  const releaseStickDirs = () => {
    activeDirsRef.current.forEach((code) => emitVirtualKey(code, false));
    activeDirsRef.current.clear();
    setKnobOffset({ x: 0, y: 0 });
  };

  const releaseAllButtons = () => {
    activeButtonsRef.current.forEach((code) => emitVirtualKey(code, false));
    activeButtonsRef.current.clear();
    setPressedIds([]);
  };

  // Release held virtual keys cleanly when switching games or hiding overlay
  useEffect(() => {
    return () => {
      releaseStickDirs();
      releaseAllButtons();
    };
  }, [tab, visible]);

  if (!visible) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });

    const nx = dx / maxR;
    const ny = dy / maxR;
    const threshold = 0.28;
    const next = new Set<string>();
    if (nx < -threshold) next.add(profile.left);
    if (nx > threshold) next.add(profile.right);
    if (ny < -threshold) next.add(profile.up);
    if (ny > threshold) next.add(profile.down);

    activeDirsRef.current.forEach((code) => {
      if (!next.has(code)) emitVirtualKey(code, false);
    });
    next.forEach((code) => {
      if (!activeDirsRef.current.has(code)) emitVirtualKey(code, true);
    });
    activeDirsRef.current = next;
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    activeStickPointerRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeStickPointerRef.current !== e.pointerId) return;
    e.preventDefault();
    updateStick(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeStickPointerRef.current !== e.pointerId) return;
    e.preventDefault();
    activeStickPointerRef.current = null;
    releaseStickDirs();
  };

  const setActionBtn = (id: string, keyCode: string, down: boolean) => {
    if (down) {
      if (!activeButtonsRef.current.has(keyCode)) {
        activeButtonsRef.current.add(keyCode);
        emitVirtualKey(keyCode, true);
        setPressedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      }
    } else if (activeButtonsRef.current.has(keyCode)) {
      activeButtonsRef.current.delete(keyCode);
      emitVirtualKey(keyCode, false);
      setPressedIds((prev) => prev.filter((item) => item !== id));
    }
  };

  return (
    <div
      dir="ltr"
      className="fixed bottom-4 inset-x-4 z-50 pointer-events-none flex items-end justify-between gap-4 select-none"
    >
      {/* Left Side: Analog Virtual Joystick */}
      <div className="pointer-events-auto flex flex-col items-center gap-2">
        <div
          ref={stickRef}
          onPointerDown={handleStickDown}
          onPointerMove={handleStickMove}
          onPointerUp={handleStickUp}
          onPointerCancel={handleStickUp}
          className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-full bg-[#090D16]/72 border-2 border-[#334155]/90 shadow-2xl backdrop-blur-sm touch-none cursor-grab active:cursor-grabbing flex items-center justify-center"
          aria-label={isAr ? 'عصا التحكم (الجوي ستيك)' : 'Analog Joystick'}
        >
          {/* Subtle cardinal guide arrows */}
          <span className="absolute top-2 text-[10px] font-bold text-[#64748B]">▲</span>
          <span className="absolute bottom-2 text-[10px] font-bold text-[#64748B]">▼</span>
          <span className="absolute left-2.5 text-[10px] font-bold text-[#64748B]">◀</span>
          <span className="absolute right-2.5 text-[10px] font-bold text-[#64748B]">▶</span>

          {/* Inner ring */}
          <div className="w-16 h-16 rounded-full border border-[#475569]/50" />

          {/* Analog Thumb Knob */}
          <div
            className="absolute w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-[#38BDF8] shadow-lg transition-transform duration-75"
            style={{
              background:
                'radial-gradient(circle at 35% 30%, #475569 0%, #1E293B 55%, #0F172A 100%)',
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          />
        </div>
      </div>

      {/* Center Compact Profile & Close Strip */}
      <div className="pointer-events-auto hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#090D16]/80 border border-[#1E2536] backdrop-blur-sm text-[11px] text-[#CBD5E1]">
        <Gamepad2 className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
        <span className="font-semibold text-white whitespace-nowrap">
          {isAr ? profile.titleAr : profile.title}
        </span>
        {gamepadInfo.count > 0 && (
          <span className="text-[#4ADE80] font-code whitespace-nowrap">
            · {gamepadInfo.count}x USB/BT
          </span>
        )}
        <button
          type="button"
          onClick={onClose}
          className="ms-1 p-1 rounded hover:bg-[#1E293B] text-[#94A3B8] hover:text-white cursor-pointer"
          title={isAr ? 'إخفاء الجوي ستيك' : 'Hide Joystick'}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Right Side: Game-Specific Arcade Action Buttons */}
      <div className="pointer-events-auto relative flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#090D16]/85 border border-[#334155] text-[10px] font-semibold text-[#CBD5E1]"
        >
          <X className="w-3 h-3" />
          <span>{isAr ? 'إخفاء' : 'Hide'}</span>
        </button>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 p-2.5 rounded-2xl bg-[#090D16]/72 border-2 border-[#334155]/85 shadow-2xl backdrop-blur-sm touch-none">
          {profile.actions.map((act) => {
            const isDown = pressedIds.includes(act.id);
            return (
              <button
                key={`${profile.id}-${act.id}`}
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setActionBtn(act.id, act.keyCode, true);
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  setActionBtn(act.id, act.keyCode, false);
                }}
                onPointerCancel={() => setActionBtn(act.id, act.keyCode, false)}
                onLostPointerCapture={() => setActionBtn(act.id, act.keyCode, false)}
                className="w-13 h-13 sm:w-14 sm:h-14 rounded-full flex flex-col items-center justify-center border-2 transition-transform cursor-pointer touch-none"
                style={{
                  borderColor: act.color,
                  backgroundColor: isDown ? act.color : 'rgba(15, 23, 42, 0.88)',
                  color: isDown ? '#090D16' : '#F8FAFC',
                  transform: isDown ? 'scale(0.92)' : 'scale(1)',
                }}
              >
                <span className="text-[11px] font-extrabold leading-none">{act.shortTag}</span>
                <span className="text-[9px] font-semibold leading-tight mt-0.5 whitespace-nowrap">
                  {isAr ? act.labelAr : act.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { WorkspaceTab } from '../types/forge';

export interface JoystickActionBind {
  id: 'a' | 'b' | 'x' | 'y' | 'lb' | 'rb' | 'rt';
  keyCode: string;
  label: string;
  labelAr: string;
  shortTag: string;
  color: string;
}

export interface JoystickProfile {
  id: string;
  title: string;
  titleAr: string;
  left: string;
  right: string;
  up: string;
  down: string;
  p2?: {
    left: string;
    right: string;
    up: string;
    down: string;
    a: string;
    b: string;
    x: string;
    y: string;
    lb: string;
    rb: string;
    rt: string;
  };
  actions: JoystickActionBind[];
}

export const JOYSTICK_VISIBLE_KEY = 'forgeview-joystick-overlay-v1';

const KEY_VALUE_MAP: Record<string, string> = {
  ArrowLeft: 'ArrowLeft',
  ArrowRight: 'ArrowRight',
  ArrowUp: 'ArrowUp',
  ArrowDown: 'ArrowDown',
  Space: ' ',
  Enter: 'Enter',
  Escape: 'Escape',
  Tab: 'Tab',
  ShiftLeft: 'Shift',
  ShiftRight: 'Shift',
};

function codeToKey(code: string): string {
  if (KEY_VALUE_MAP[code]) return KEY_VALUE_MAP[code];
  if (code.startsWith('Key') && code.length === 4) {
    return code.slice(3).toLowerCase();
  }
  return code;
}

export function emitVirtualKey(code: string, pressed: boolean): void {
  if (typeof window === 'undefined' || !code) return;
  const ev = new KeyboardEvent(pressed ? 'keydown' : 'keyup', {
    code,
    key: codeToKey(code),
    bubbles: true,
    cancelable: true,
  });
  window.dispatchEvent(ev);
}

export function getJoystickProfileForTab(tab: WorkspaceTab): JoystickProfile {
  switch (tab) {
    case 'dragonball25d':
      return {
        id: 'dragonball25d',
        title: 'Dragon Ball 2.5D',
        titleAr: 'دراغون بول 2.5D',
        left: 'KeyA',
        right: 'KeyD',
        up: 'KeyW',
        down: 'KeyS',
        actions: [
          { id: 'x', keyCode: 'KeyJ', label: 'Attack', labelAr: 'ضربة', shortTag: 'X', color: '#F97316' },
          { id: 'a', keyCode: 'Space', label: 'Ki Blast', labelAr: 'طاقة', shortTag: 'A', color: '#22C55E' },
          { id: 'b', keyCode: 'KeyK', label: 'Beam', labelAr: 'شعاع', shortTag: 'B', color: '#38BDF8' },
          { id: 'y', keyCode: 'KeyQ', label: 'SSJ', labelAr: 'سايان', shortTag: 'Y', color: '#FACC15' },
          { id: 'lb', keyCode: 'KeyH', label: 'Senzu', labelAr: 'سينزو', shortTag: 'LB', color: '#10B981' },
          { id: 'rb', keyCode: 'KeyE', label: 'Interact', labelAr: 'تفاعل', shortTag: 'RB', color: '#94A3B8' },
          { id: 'rt', keyCode: 'KeyL', label: 'Ult', labelAr: 'قاضية', shortTag: 'RT', color: '#E11D48' },
        ],
      };

    case 'relicshift':
      return {
        id: 'relicshift',
        title: 'Relic Shift 2.5D',
        titleAr: 'أطلال الأبعاد 2.5D',
        left: 'KeyA',
        right: 'KeyD',
        up: 'KeyW',
        down: 'KeyS',
        actions: [
          { id: 'a', keyCode: 'Space', label: 'Grapple', labelAr: 'خطاف', shortTag: 'A', color: '#F59E0B' },
          { id: 'x', keyCode: 'KeyE', label: 'Rotate', labelAr: 'تدوير', shortTag: 'X', color: '#38BDF8' },
          { id: 'y', keyCode: 'KeyQ', label: 'Shift', labelAr: 'البُعد', shortTag: 'Y', color: '#A855F7' },
          { id: 'b', keyCode: 'KeyZ', label: 'Undo', labelAr: 'تراجع', shortTag: 'B', color: '#10B981' },
          { id: 'lb', keyCode: 'ShiftLeft', label: 'Pull', labelAr: 'سحب', shortTag: 'LB', color: '#94A3B8' },
          { id: 'rb', keyCode: 'KeyH', label: 'Hint', labelAr: 'تلميح', shortTag: 'RB', color: '#FACC15' },
          { id: 'rt', keyCode: 'KeyR', label: 'Reset', labelAr: 'إعادة', shortTag: 'RT', color: '#E11D48' },
        ],
      };

    case 'tankwar3d':
      return {
        id: 'tankwar3d',
        title: 'Tank War 3D',
        titleAr: 'حرب الدبابات 3D',
        left: 'KeyA',
        right: 'KeyD',
        up: 'KeyW',
        down: 'KeyS',
        actions: [
          { id: 'a', keyCode: 'Space', label: 'Fire', labelAr: 'قذيفة', shortTag: 'A', color: '#F59E0B' },
          { id: 'y', keyCode: 'KeyQ', label: 'HEAT', labelAr: 'ثقيلة', shortTag: 'Y', color: '#38BDF8' },
          { id: 'x', keyCode: 'KeyE', label: 'Repair', labelAr: 'إصلاح', shortTag: 'X', color: '#10B981' },
          { id: 'b', keyCode: 'KeyC', label: 'Scope', labelAr: 'منظار', shortTag: 'B', color: '#F43F5E' },
          { id: 'lb', keyCode: 'ArrowLeft', label: 'Turret L', labelAr: 'برج ◀', shortTag: 'LB', color: '#94A3B8' },
          { id: 'rb', keyCode: 'ArrowRight', label: 'Turret R', labelAr: 'برج ▶', shortTag: 'RB', color: '#94A3B8' },
          { id: 'rt', keyCode: 'ShiftLeft', label: 'Boost', labelAr: 'توربو', shortTag: 'RT', color: '#0EA5E9' },
        ],
      };

    case 'streetfighter':
      return {
        id: 'streetfighter',
        title: 'SF × MK Arena',
        titleAr: 'ستريت × مورتال',
        left: 'KeyA',
        right: 'KeyD',
        up: 'KeyW',
        down: 'KeyS',
        p2: {
          left: 'ArrowLeft',
          right: 'ArrowRight',
          up: 'ArrowUp',
          down: 'ArrowDown',
          a: 'ArrowUp',
          b: 'KeyL',
          x: 'KeyJ',
          y: 'KeyK',
          lb: 'ArrowDown',
          rb: 'KeyO',
          rt: 'KeyU',
        },
        actions: [
          { id: 'x', keyCode: 'KeyF', label: 'Punch', labelAr: 'لكمة', shortTag: 'X', color: '#38BDF8' },
          { id: 'y', keyCode: 'KeyG', label: 'Kick', labelAr: 'ركلة', shortTag: 'Y', color: '#FACC15' },
          { id: 'b', keyCode: 'KeyH', label: 'Proj', labelAr: 'قذيفة', shortTag: 'B', color: '#F97316' },
          { id: 'a', keyCode: 'KeyW', label: 'Jump', labelAr: 'قفز', shortTag: 'A', color: '#22C55E' },
          { id: 'lb', keyCode: 'KeyS', label: 'Block', labelAr: 'صد', shortTag: 'LB', color: '#94A3B8' },
          { id: 'rb', keyCode: 'KeyR', label: 'Rush', labelAr: 'خاصة', shortTag: 'RB', color: '#C084FC' },
          { id: 'rt', keyCode: 'KeyT', label: 'SUPER', labelAr: 'سوبر', shortTag: 'RT', color: '#E11D48' },
        ],
      };

    case 'cuphead':
      return {
        id: 'cuphead',
        title: 'Cuphead 40',
        titleAr: 'كاب هيد 40',
        left: 'ArrowLeft',
        right: 'ArrowRight',
        up: 'ArrowUp',
        down: 'ArrowDown',
        actions: [
          { id: 'x', keyCode: 'KeyZ', label: 'Shoot', labelAr: 'إطلاق', shortTag: 'X', color: '#38BDF8' },
          { id: 'a', keyCode: 'Space', label: 'Jump', labelAr: 'قفز', shortTag: 'A', color: '#22C55E' },
          { id: 'b', keyCode: 'ShiftLeft', label: 'Dash', labelAr: 'داش', shortTag: 'B', color: '#F97316' },
          { id: 'y', keyCode: 'KeyL', label: 'EX Super', labelAr: 'سوبر', shortTag: 'Y', color: '#E11D48' },
          { id: 'lb', keyCode: 'KeyC', label: 'Lock', labelAr: 'تثبيت', shortTag: 'LB', color: '#94A3B8' },
          { id: 'rb', keyCode: 'Tab', label: 'Weapon', labelAr: 'سلاح', shortTag: 'RB', color: '#FACC15' },
        ],
      };

    case 'hollow':
      return {
        id: 'hollow',
        title: 'Hollow Knight 20',
        titleAr: 'هولو نايت 20',
        left: 'ArrowLeft',
        right: 'ArrowRight',
        up: 'ArrowUp',
        down: 'ArrowDown',
        actions: [
          { id: 'x', keyCode: 'KeyZ', label: 'Slash', labelAr: 'ضربة', shortTag: 'X', color: '#E2E8F0' },
          { id: 'a', keyCode: 'Space', label: 'Jump', labelAr: 'قفز', shortTag: 'A', color: '#22C55E' },
          { id: 'b', keyCode: 'ShiftLeft', label: 'Dash', labelAr: 'داش', shortTag: 'B', color: '#38BDF8' },
          { id: 'y', keyCode: 'KeyF', label: 'Spell', labelAr: 'سحر', shortTag: 'Y', color: '#C084FC' },
          { id: 'lb', keyCode: 'KeyE', label: 'Focus', labelAr: 'علاج', shortTag: 'LB', color: '#FACC15' },
          { id: 'rb', keyCode: 'Tab', label: 'Next', labelAr: 'تغيير', shortTag: 'RB', color: '#94A3B8' },
        ],
      };

    case 'platformer2d':
      return {
        id: 'platformer2d',
        title: '2D Studio',
        titleAr: '2D ستوديو',
        left: 'ArrowLeft',
        right: 'ArrowRight',
        up: 'ArrowUp',
        down: 'ArrowDown',
        actions: [
          { id: 'a', keyCode: 'Space', label: 'Jump', labelAr: 'قفز', shortTag: 'A', color: '#22C55E' },
          { id: 'x', keyCode: 'KeyF', label: 'Fire', labelAr: 'إطلاق', shortTag: 'X', color: '#38BDF8' },
          { id: 'b', keyCode: 'KeyB', label: 'Bomb', labelAr: 'قنبلة', shortTag: 'B', color: '#F97316' },
          { id: 'y', keyCode: 'KeyE', label: 'Action', labelAr: 'تفاعل', shortTag: 'Y', color: '#FACC15' },
        ],
      };

    case 'arena':
      return {
        id: 'arena',
        title: 'Derby Arena 3D',
        titleAr: 'حلبة السيارات',
        left: 'ArrowLeft',
        right: 'ArrowRight',
        up: 'ArrowUp',
        down: 'ArrowDown',
        actions: [
          { id: 'x', keyCode: 'KeyF', label: 'Fire', labelAr: 'إطلاق', shortTag: 'X', color: '#E11D48' },
          { id: 'a', keyCode: 'Space', label: 'Brake', labelAr: 'فرامل', shortTag: 'A', color: '#22C55E' },
          { id: 'b', keyCode: 'ShiftLeft', label: 'Boost', labelAr: 'تيربو', shortTag: 'B', color: '#F59E0B' },
          { id: 'y', keyCode: 'KeyR', label: 'Reset', labelAr: 'إعادة', shortTag: 'Y', color: '#38BDF8' },
        ],
      };

    case 'editor':
      return {
        id: 'editor',
        title: '3D Play Mode',
        titleAr: 'مشهد 3D',
        left: 'KeyA',
        right: 'KeyD',
        up: 'KeyW',
        down: 'KeyS',
        actions: [
          { id: 'a', keyCode: 'Space', label: 'Jump', labelAr: 'قفز', shortTag: 'A', color: '#22C55E' },
          { id: 'x', keyCode: 'KeyF', label: 'Action', labelAr: 'تفاعل', shortTag: 'X', color: '#38BDF8' },
          { id: 'b', keyCode: 'ShiftLeft', label: 'Sprint', labelAr: 'جري', shortTag: 'B', color: '#F97316' },
          { id: 'y', keyCode: 'KeyE', label: 'Use', labelAr: 'استخدام', shortTag: 'Y', color: '#FACC15' },
        ],
      };

    case 'simulator':
      return {
        id: 'simulator',
        title: 'Game Simulator',
        titleAr: 'محاكي اللعبة',
        left: 'ArrowLeft',
        right: 'ArrowRight',
        up: 'ArrowUp',
        down: 'ArrowDown',
        actions: [
          { id: 'a', keyCode: 'Space', label: 'Jump', labelAr: 'قفز', shortTag: 'A', color: '#22C55E' },
          { id: 'x', keyCode: 'KeyF', label: 'Fire', labelAr: 'إطلاق', shortTag: 'X', color: '#38BDF8' },
          { id: 'b', keyCode: 'ShiftLeft', label: 'Dash', labelAr: 'اندفاع', shortTag: 'B', color: '#F97316' },
          { id: 'y', keyCode: 'KeyE', label: 'Special', labelAr: 'خاصة', shortTag: 'Y', color: '#C084FC' },
        ],
      };

    default:
      return {
        id: 'universal',
        title: 'Universal Pad',
        titleAr: 'تحكم شامل',
        left: 'ArrowLeft',
        right: 'ArrowRight',
        up: 'ArrowUp',
        down: 'ArrowDown',
        actions: [
          { id: 'a', keyCode: 'Space', label: 'Action', labelAr: 'تأكيد', shortTag: 'A', color: '#22C55E' },
          { id: 'x', keyCode: 'KeyF', label: 'Fire', labelAr: 'هجوم', shortTag: 'X', color: '#38BDF8' },
          { id: 'b', keyCode: 'Enter', label: 'Confirm', labelAr: 'دخول', shortTag: 'B', color: '#F97316' },
          { id: 'y', keyCode: 'KeyE', label: 'Special', labelAr: 'خاصة', shortTag: 'Y', color: '#FACC15' },
        ],
      };
  }
}

export interface ConnectedGamepadInfo {
  count: number;
  primaryName: string;
}

/**
 * Polls ALL connected USB/Bluetooth gamepads at 60fps and translates
 * analog sticks, D-Pad, and face/shoulder buttons into exact game keyboard events.
 * Supports up to 2 simultaneous controllers (P1 + P2 in Street Fighter × MK!).
 */
export function useUniversalHardwareGamepad(tab: WorkspaceTab): ConnectedGamepadInfo {
  const [info, setInfo] = useState<ConnectedGamepadInfo>({ count: 0, primaryName: '' });
  const activeKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const profile = getJoystickProfileForTab(tab);

    const releaseAll = () => {
      activeKeysRef.current.forEach((code) => emitVirtualKey(code, false));
      activeKeysRef.current.clear();
    };

    const syncKeySet = (next: Set<string>) => {
      activeKeysRef.current.forEach((code) => {
        if (!next.has(code)) emitVirtualKey(code, false);
      });
      next.forEach((code) => {
        if (!activeKeysRef.current.has(code)) emitVirtualKey(code, true);
      });
      activeKeysRef.current = next;
    };

    const refreshInfo = () => {
      if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
      const pads = Array.from(navigator.getGamepads()).filter(
        (p): p is Gamepad => Boolean(p && p.connected)
      );
      setInfo((prev) => {
        const name = pads[0]?.id?.slice(0, 32) ?? '';
        if (prev.count === pads.length && prev.primaryName === name) return prev;
        return { count: pads.length, primaryName: name };
      });
    };

    const btnDown = (pad: Gamepad, idx: number): boolean => {
      const b = pad.buttons[idx];
      return Boolean(b && (b.pressed || b.value > 0.45));
    };

    const DEADZONE = 0.28;
    let raf = 0;

    const poll = () => {
      if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
        const pads = Array.from(navigator.getGamepads()).filter(
          (p): p is Gamepad => Boolean(p && p.connected)
        );
        const nextKeys = new Set<string>();

        // Player 1 controller (index 0)
        const p1 = pads[0];
        if (p1) {
          const ax = p1.axes[0] ?? 0;
          const ay = p1.axes[1] ?? 0;
          if (ax < -DEADZONE || btnDown(p1, 14)) nextKeys.add(profile.left);
          if (ax > DEADZONE || btnDown(p1, 15)) nextKeys.add(profile.right);
          if (ay < -DEADZONE || btnDown(p1, 12)) nextKeys.add(profile.up);
          if (ay > DEADZONE || btnDown(p1, 13)) nextKeys.add(profile.down);

          // Standard W3C Gamepad API mapping: 0=A, 1=B, 2=X, 3=Y, 4=LB, 5=RB, 6=LT, 7=RT
          const btnMap: Record<string, boolean> = {
            a: btnDown(p1, 0),
            b: btnDown(p1, 1),
            x: btnDown(p1, 2),
            y: btnDown(p1, 3),
            lb: btnDown(p1, 4) || btnDown(p1, 6),
            rb: btnDown(p1, 5),
            rt: btnDown(p1, 7),
          };
          for (const act of profile.actions) {
            if (btnMap[act.id]) nextKeys.add(act.keyCode);
          }
          if (btnDown(p1, 9)) nextKeys.add('Escape'); // Start → Pause
        }

        // Player 2 controller (index 1 — active in SF × MK 2P Versus!)
        const p2 = pads[1];
        if (p2 && profile.p2) {
          const ax = p2.axes[0] ?? 0;
          const ay = p2.axes[1] ?? 0;
          if (ax < -DEADZONE || btnDown(p2, 14)) nextKeys.add(profile.p2.left);
          if (ax > DEADZONE || btnDown(p2, 15)) nextKeys.add(profile.p2.right);
          if (ay < -DEADZONE || btnDown(p2, 12)) nextKeys.add(profile.p2.up);
          if (ay > DEADZONE || btnDown(p2, 13)) nextKeys.add(profile.p2.down);
          if (btnDown(p2, 0)) nextKeys.add(profile.p2.a);
          if (btnDown(p2, 1)) nextKeys.add(profile.p2.b);
          if (btnDown(p2, 2)) nextKeys.add(profile.p2.x);
          if (btnDown(p2, 3)) nextKeys.add(profile.p2.y);
          if (btnDown(p2, 4) || btnDown(p2, 6)) nextKeys.add(profile.p2.lb);
          if (btnDown(p2, 5)) nextKeys.add(profile.p2.rb);
          if (btnDown(p2, 7)) nextKeys.add(profile.p2.rt);
        }

        if (nextKeys.size > 0 || activeKeysRef.current.size > 0) {
          syncKeySet(nextKeys);
        }
      }
      raf = requestAnimationFrame(poll);
    };

    refreshInfo();
    window.addEventListener('gamepadconnected', refreshInfo);
    window.addEventListener('gamepaddisconnected', refreshInfo);
    raf = requestAnimationFrame(poll);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('gamepadconnected', refreshInfo);
      window.removeEventListener('gamepaddisconnected', refreshInfo);
      releaseAll();
    };
  }, [tab]);

  return info;
}

export function loadJoystickVisible(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(JOYSTICK_VISIBLE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveJoystickVisible(visible: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(JOYSTICK_VISIBLE_KEY, visible ? '1' : '0');
  } catch {
    // ignore
  }
}

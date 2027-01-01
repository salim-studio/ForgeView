/**
 * Shared rock-solid keyboard & focus controller for all 2D & 3D Legend games.
 * - Prevents stuck keys when focus leaves iframe, Alt+Tab, or modal opens (`blur` + `visibilitychange`).
 * - Supports physical QWERTY/AZERTY (`e.code`), Arrow keys, AND Arabic IME / virtual keyboard letters (`e.key`).
 * - Never swallows keys while typing inside inputs/modals, and keeps buttons from stealing Space/Enter focus.
 */

export type MoveDir = 'up' | 'down' | 'left' | 'right' | 'sprint' | 'jump';

const AR_TO_CODE: Record<string, string> = {
  'ص': 'KeyW',
  'ث': 'KeyE',
  'ض': 'KeyQ',
  'ش': 'KeyA',
  'س': 'KeyS',
  'ي': 'KeyD',
  'ب': 'KeyF',
  'ا': 'KeyH',
  'أ': 'KeyH',
  'ت': 'KeyJ',
  'ن': 'KeyK',
  'م': 'KeyL',
  'ه': 'KeyI',
  'ع': 'KeyU',
  'لا': 'KeyB',
  'ف': 'KeyT',
  'ئ': 'KeyZ',
};

const LETTER_TO_CODE: Record<string, string> = {
  w: 'KeyW',
  a: 'KeyA',
  s: 'KeyS',
  d: 'KeyD',
  j: 'KeyJ',
  k: 'KeyK',
  l: 'KeyL',
  i: 'KeyI',
  u: 'KeyU',
  b: 'KeyB',
  f: 'KeyF',
  q: 'KeyQ',
  h: 'KeyH',
  t: 'KeyT',
  e: 'KeyE',
  z: 'KeyZ',
};

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLInputElement && target.type === 'range') return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

/**
 * Resolves a KeyboardEvent into a canonical code string (`KeyW`, `ArrowUp`, `Space`, etc.)
 * regardless of English/Arabic IME or virtual keyboard layout.
 */
export function resolveCanonicalCode(e: KeyboardEvent): string {
  if (e.code && e.code !== 'Unidentified') {
    return e.code;
  }
  const k = e.key;
  if (k === ' ') return 'Space';
  if (k.startsWith('Arrow') || k === 'Enter' || k === 'Shift') return k === 'Shift' ? 'ShiftLeft' : k;
  const lower = k.toLowerCase();
  if (LETTER_TO_CODE[lower]) return LETTER_TO_CODE[lower];
  if (AR_TO_CODE[k]) return AR_TO_CODE[k];
  return k;
}

/**
 * Checks whether a directional movement is currently pressed (supports WASD + Arrows + Numpad).
 */
export function readDirectionalInput(keys: Set<string>): { dx: number; dz: number; sprint: boolean } {
  let dx = 0;
  let dz = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft') || keys.has('Numpad4')) dx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight') || keys.has('Numpad6')) dx += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp') || keys.has('Numpad8')) dz -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown') || keys.has('Numpad2')) dz += 1;
  const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  return { dx, dz, sprint };
}

/**
 * Prevents HUD / dock `<button>` clicks from trapping keyboard focus away from the game canvas
 * (which otherwise makes Spacebar accidentally re-click Mute/Reset/etc.).
 */
export function preventButtonFocus(e: React.MouseEvent | React.PointerEvent): void {
  e.preventDefault();
}

/**
 * Attaches capture-phase keydown/keyup + blur/visibilitychange clearing so keys can NEVER stick.
 */
export function attachSafeKeyboard(
  keysSet: Set<string>,
  onKeyTrigger: (code: string, isRepeat: boolean, rawEvent: KeyboardEvent) => void
): () => void {
  const clearAll = () => {
    keysSet.clear();
  };

  const onDown = (e: KeyboardEvent) => {
    if (isTypingTarget(e.target)) return;
    const code = resolveCanonicalCode(e);
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }
    const alreadyDown = keysSet.has(code);
    keysSet.add(code);
    onKeyTrigger(code, alreadyDown || e.repeat, e);
  };

  const onUp = (e: KeyboardEvent) => {
    const code = resolveCanonicalCode(e);
    keysSet.delete(code);
    if (e.code) keysSet.delete(e.code);
    // Safety: if Shift/Meta was released, also clean alternate shift codes
    if (code === 'ShiftLeft' || code === 'ShiftRight') {
      keysSet.delete('ShiftLeft');
      keysSet.delete('ShiftRight');
    }
  };

  const onVisChange = () => {
    if (document.hidden) clearAll();
  };

  window.addEventListener('keydown', onDown, { capture: true });
  window.addEventListener('keyup', onUp, { capture: true });
  window.addEventListener('blur', clearAll);
  document.addEventListener('visibilitychange', onVisChange);

  return () => {
    window.removeEventListener('keydown', onDown, { capture: true });
    window.removeEventListener('keyup', onUp, { capture: true });
    window.removeEventListener('blur', clearAll);
    document.removeEventListener('visibilitychange', onVisChange);
    clearAll();
  };
}

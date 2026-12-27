import { SPAWN } from './city';
import { useGame } from './store';

/** Currently held keyboard codes (KeyboardEvent.code). */
export const keys = new Set<string>();

/**
 * Key presses captured on keydown so a very quick tap (down + up inside one
 * animation frame) is never lost. Gameplay systems consume entries with
 * consumePress().
 */
const pressed = new Set<string>();

export function consumePress(code: string): boolean {
  if (!pressed.has(code)) return false;
  pressed.delete(code);
  return true;
}

/** Camera orbit state, mutated by pointer input and the camera rig. */
export const view = {
  yaw: SPAWN.yaw,
  pitch: 0.33,
  zoomOffset: 0,
  dragging: false,
  lastDragAt: 0,
  shake: 0,
};

const GAME_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyE',
  'KeyF',
  'Space',
  'ShiftLeft',
  'ShiftRight',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

export function clearInput() {
  keys.clear();
  pressed.clear();
  view.dragging = false;
}

let initialized = false;

/** Registers global keyboard listeners once. Returns a cleanup function. */
export function initInput(): () => void {
  if (initialized) return () => undefined;
  initialized = true;

  const onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    if (GAME_KEYS.has(e.code)) {
      if (useGame.getState().phase === 'playing') e.preventDefault();
      if (!e.repeat) pressed.add(e.code);
      keys.add(e.code);
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.code);
  };
  const onBlur = () => clearInput();
  const onVisibility = () => {
    if (document.hidden) clearInput();
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    document.removeEventListener('visibilitychange', onVisibility);
    initialized = false;
  };
}

export function resetViewForSpawn() {
  view.yaw = SPAWN.yaw;
  view.pitch = 0.33;
  view.zoomOffset = 0;
  view.shake = 0;
  view.dragging = false;
}

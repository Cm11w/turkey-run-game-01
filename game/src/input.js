// Gobble Run — keyboard and mouse input.
// The game reads this one object every frame. Keys are tracked as held sets
// plus edge-triggered "just pressed" sets that the main loop clears once per
// frame, so a jump or a dash never fires twice from one press.

export const KEY_LEFT = 'left';
export const KEY_RIGHT = 'right';
export const KEY_JUMP = 'jump';
export const KEY_DUCK = 'duck';
export const KEY_DASH = 'dash';
export const KEY_PAUSE = 'pause';
export const KEY_MUTE = 'mute';
export const KEY_RESTART = 'restart';
export const KEY_START = 'start';

const KEY_MAP = {
  ArrowLeft: KEY_LEFT,
  KeyA: KEY_LEFT,
  ArrowRight: KEY_RIGHT,
  KeyD: KEY_RIGHT,
  ArrowUp: KEY_JUMP,
  KeyW: KEY_JUMP,
  Space: KEY_JUMP,
  ArrowDown: KEY_DUCK,
  KeyS: KEY_DUCK,
  ShiftLeft: KEY_DASH,
  ShiftRight: KEY_DASH,
  KeyP: KEY_PAUSE,
  KeyM: KEY_MUTE,
  KeyR: KEY_RESTART,
  Enter: KEY_START,
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];
  let focused = true;

  function onKeyDown(event) {
    const action = KEY_MAP[event.code];
    if (!action) return;
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (!event.repeat) pressed.add(action);
    held.add(action);
  }

  function onKeyUp(event) {
    const action = KEY_MAP[event.code];
    if (!action) return;
    held.delete(action);
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    clicks.push({
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    });
  }

  function onBlur() {
    held.clear();
    focused = false;
  }

  function onFocus() {
    focused = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  window.addEventListener('focus', onFocus);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    isHeld(action) {
      return held.has(action);
    },
    // True once per physical press; the main loop calls endFrame() to clear.
    wasPressed(action) {
      return pressed.has(action);
    },
    // -1, 0 or 1 from the left/right keys.
    moveDirection() {
      const left = held.has(KEY_LEFT) ? 1 : 0;
      const right = held.has(KEY_RIGHT) ? 1 : 0;
      return right - left;
    },
    // Mouse clicks since the last frame, in canvas coordinates.
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    hasFocus() {
      return focused;
    },
    endFrame() {
      pressed.clear();
    },
  };
}

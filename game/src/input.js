// Keyboard and pointer input. One-shot presses (cast, strike, confirm) are queued as flags
// and taken once by the loop, so a press between two frames is never lost or counted twice.
// Holding Space or the mouse button reels the line in; the pointer's position aims the cast
// and picks cards on the select and shop screens.
export const ACTION_CONFIRM = 1;

const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const SPOT_KEYS = { Digit1: 0, Digit2: 1, Digit3: 2 };
const TIME_KEYS = { KeyQ: 0, KeyW: 1, KeyE: 2 };

export function createInput(canvas) {
  let actions = 0;
  let reelHeld = false;
  let pointer = { x: 640, y: 360, down: false };
  let spotPick = undefined;
  let timePick = undefined;
  let clicked = null; // {x, y} in logical canvas coordinates, consumed once

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (CONFIRM_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      reelHeld = true;
    } else if (event.code in SPOT_KEYS) spotPick = SPOT_KEYS[event.code];
    else if (event.code in TIME_KEYS) timePick = TIME_KEYS[event.code];
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (CONFIRM_KEYS.has(event.code)) reelHeld = false;
  });
  window.addEventListener('blur', () => { reelHeld = false; pointer.down = false; });

  canvas.addEventListener('pointerdown', (event) => {
    pointer = { ...toLogical(event), down: true };
    clicked = toLogical(event);
    actions |= ACTION_CONFIRM;
    event.preventDefault();
  });
  canvas.addEventListener('pointerup', () => { pointer.down = false; });
  canvas.addEventListener('pointermove', (event) => {
    pointer = { ...toLogical(event), down: pointer.down };
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    reelHeld() { return reelHeld || pointer.down; },
    pointer() { return pointer; },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const c = clicked;
      clicked = null;
      return c;
    },
    takePicks() {
      const picks = { spot: spotPick, time: timePick };
      spotPick = undefined;
      timePick = undefined;
      return picks;
    },
  };
}

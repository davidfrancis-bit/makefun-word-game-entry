// Sink or Spell: keyboard and mouse input, read as actions.
// The game is turn based, so every key press is one discrete action: an
// arrow press moves the falling letter one column, Space drops it. Clicking
// a column drops the letter straight into it; clicking the swap button swaps.
export const ACTION_LEFT = 1;
export const ACTION_RIGHT = 2;
export const ACTION_DROP = 4;
export const ACTION_SWAP = 8;
export const ACTION_CONFIRM = 16;
export const ACTION_PAUSE = 32;

const KEY_ACTIONS = {
  ArrowLeft: ACTION_LEFT,
  a: ACTION_LEFT,
  A: ACTION_LEFT,
  ArrowRight: ACTION_RIGHT,
  d: ACTION_RIGHT,
  D: ACTION_RIGHT,
  ArrowDown: ACTION_DROP,
  ' ': ACTION_DROP,
  s: ACTION_SWAP,
  S: ACTION_SWAP,
  Enter: ACTION_CONFIRM,
  r: ACTION_CONFIRM,
  R: ACTION_CONFIRM,
  p: ACTION_PAUSE,
  P: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
};

export function createInput(canvas) {
  let actions = 0;
  let clicks = [];

  function onKeyDown(event) {
    const action = KEY_ACTIONS[event.key];
    if (action === undefined) return;
    event.preventDefault();
    if (!event.repeat) actions |= action;
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    clicks.push({ x, y });
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** The action bits pressed since the last call, then cleared. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The canvas-coordinate clicks since the last call, then cleared. */
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('pointerdown', onPointerDown);
    },
  };
}

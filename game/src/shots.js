// Sink or Spell: the screenshot scenes behind ?shot=start|play|end.
// Each one plays the real rules forward from a fresh well with a fixed
// seed, steered by an autopilot, so the frame is what a short game really
// looks like and the same seed always gives the same frame. The smart
// pilot takes the best-scoring column; the careless one piles letters into
// the tallest column until the well fills.
import { COLS } from './config.js';
import { EVENT_OVER, canDrop, dropLetter, resetWell, simulateDrop } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The smart pilot's pick: most points, then the lowest board left behind. */
function smartColumn(state) {
  let bestCol = -1;
  let bestGained = -1;
  let bestHeight = Infinity;
  for (let col = 0; col < COLS; col += 1) {
    if (!canDrop(state, col)) continue;
    const trial = simulateDrop(state, col);
    if (trial.gained > bestGained || (trial.gained === bestGained && trial.maxHeight < bestHeight)) {
      bestCol = col;
      bestGained = trial.gained;
      bestHeight = trial.maxHeight;
    }
  }
  return bestCol;
}

/** The careless pilot's pick: the tallest column that still takes a letter. */
function carelessColumn(state) {
  let bestCol = -1;
  let bestHeight = -1;
  for (let col = 0; col < COLS; col += 1) {
    if (!canDrop(state, col)) continue;
    const trial = simulateDrop(state, col);
    if (trial.maxHeight > bestHeight) {
      bestCol = col;
      bestHeight = trial.maxHeight;
    }
  }
  return bestCol;
}

/**
 * Set `state` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it, the best score to show,
 * and the clear to glow, if the scene ends on one.
 */
export function stageShot(name, state) {
  resetWell(state);
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < 14; index += 1) {
      const col = smartColumn(state);
      if (col === -1) break;
      dropLetter(state, col);
    }
    return { screen: SCREEN_TITLE, best: 0, flash: null };
  }
  if (name === 'play') {
    for (let index = 0; index < 60; index += 1) {
      const col = smartColumn(state);
      if (col === -1) break;
      const result = dropLetter(state, col);
      if (result.gained >= 160 && state.moves >= 10) {
        return { screen: SCREEN_PLAY, best: state.score, flash: state.lastClear };
      }
    }
    return { screen: SCREEN_PLAY, best: state.score, flash: null };
  }
  for (let index = 0; index < 400; index += 1) {
    const col = carelessColumn(state);
    if (col === -1) break;
    const result = dropLetter(state, col);
    if (result.events & EVENT_OVER) break;
  }
  return { screen: SCREEN_OVER, best: state.score, flash: null };
}

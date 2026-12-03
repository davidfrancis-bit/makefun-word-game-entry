// Sink or Spell: boot and the one loop. The game moves between four
// screens: title, play, paused and game over. Input is read every frame and
// each press is one move: the world itself is turn based, so nothing ticks
// while the player thinks.
//
// ?seed=N fixes the letters drawn. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { EVENT_OVER, createWell, dropLetter, moveColumn, resetWell, swapLetter } from './world.js';
import { ACTION_CONFIRM, ACTION_DROP, ACTION_LEFT, ACTION_PAUSE, ACTION_RIGHT, ACTION_SWAP, createInput } from './input.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createWell(createRandom(seed));
const renderer = createRenderer(canvas);
const rects = renderer.hitRects;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, state);
  const flash = scene.flash === null ? null : { info: scene.flash, until: 1e15, now: 0 };
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best, flash);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let flashUntil = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetWell(state);
    flashUntil = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Drop the letter into a column. Spell a word to clear it.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (state.score > best) {
      best = state.score;
      saveBest(best);
    }
    announce(`Game over. The well is full. Score ${state.score}. Best ${best}.`);
  }

  function dropCurrent() {
    const result = dropLetter(state, state.column);
    if (result.gained > 0) {
      flashUntil = performance.now() + 1200;
      const words = result.cleared.map((entry) => entry.word).join(', ');
      announce(`${words}. Plus ${result.gained} points. Score ${state.score}.`);
    }
    if (result.events & EVENT_OVER) endGame();
  }

  function columnAt(x, y) {
    if (y < rects.boardTop || y > rects.boardTop + rects.boardHeight) return -1;
    if (x < rects.boardLeft || x > rects.boardLeft + rects.boardWidth) return -1;
    return Math.floor((x - rects.boardLeft) / (rects.cell + rects.gap));
  }

  function inRect(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & (ACTION_CONFIRM | ACTION_DROP)) startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (actions & ACTION_LEFT) moveColumn(state, -1);
    if (actions & ACTION_RIGHT) moveColumn(state, 1);
    if (actions & ACTION_SWAP) swapLetter(state);
    if (actions & ACTION_DROP) dropCurrent();
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  }

  function handleClicks() {
    for (const click of input.takeClicks()) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        startGame();
        return;
      }
      if (screen !== SCREEN_PLAY) continue;
      if (inRect(click.x, click.y, rects.swap)) {
        swapLetter(state);
        continue;
      }
      if (inRect(click.x, click.y, rects.pause)) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
        continue;
      }
      const col = columnAt(click.x, click.y);
      if (col >= 0) {
        state.column = col;
        dropCurrent();
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    handleActions();
    handleClicks();
    const flash = state.lastClear !== null && now < flashUntil
      ? { info: state.lastClear, until: flashUntil, now }
      : null;
    renderer.draw(state, screen, best, flash);
  }

  // Leaving the tab pauses a running game rather than letting it sit unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sink or Spell. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// Sink or Spell: the well itself. Pure state, no DOM, no clock: a letter is
// dropped into a column, rows and columns that spell a word clear, the
// letters above fall, and chains pay more. The well is full when no cell is
// empty after a drop settles: that is the only way a game ends.
import { COLS, ROWS, MIN_WORD, MAX_WORD, PREVIEW_COUNT, wordPoints } from './config.js';
import { createRandom } from './random.js';
import { isWord, drawLetter } from './words.js';

export const EVENT_CLEAR = 1;
export const EVENT_OVER = 2;

/** An empty well: every cell null. */
function emptyCells() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

/** A fresh game state for `random`. */
export function createWell(random) {
  const state = {
    random,
    cells: emptyCells(),
    column: Math.floor(COLS / 2),
    current: null,
    next: [],
    swapped: false,
    score: 0,
    moves: 0,
    wordsCleared: 0,
    wordsFound: [],
    lastClear: null,
    over: false,
  };
  resetWell(state);
  return state;
}

/** Start `state` over: empty board, fresh letters, zero score. */
export function resetWell(state) {
  state.cells = emptyCells();
  state.column = Math.floor(COLS / 2);
  state.current = drawLetter(state.random);
  state.next = Array.from({ length: PREVIEW_COUNT }, () => drawLetter(state.random));
  state.swapped = false;
  state.score = 0;
  state.moves = 0;
  state.wordsCleared = 0;
  state.wordsFound = [];
  state.lastClear = null;
  state.over = false;
}

/** How many filled cells column `col` holds. */
export function columnHeight(state, col) {
  let height = 0;
  for (let row = ROWS - 1; row >= 0; row -= 1) {
    if (state.cells[row][col] !== null) height += 1;
    else break;
  }
  return height;
}

/** True when a letter can be dropped into column `col`. */
export function canDrop(state, col) {
  return columnHeight(state, col) < ROWS;
}

/** True when no cell in the well is empty. */
export function isFull(state) {
  for (let col = 0; col < COLS; col += 1) {
    if (columnHeight(state, col) < ROWS) return false;
  }
  return true;
}

/** Move the selected column by `dir` (-1 left, 1 right), skipping full columns. */
export function moveColumn(state, dir) {
  for (let step = 1; step <= COLS; step += 1) {
    const col = (state.column + dir * step + COLS * 2) % COLS;
    if (canDrop(state, col)) {
      state.column = col;
      return true;
    }
  }
  return false;
}

/** Swap the falling letter for a new one, once per letter. */
export function swapLetter(state) {
  if (state.swapped || state.over) return false;
  state.current = drawLetter(state.random);
  state.swapped = true;
  return true;
}

/**
 * The words in one run of filled cells, left to right (a row) or top to
 * bottom (a column). At each position the longest word wins, then the scan
 * continues past it, so DOGHOUSE clears as DOG and HOUSE.
 */
export function wordsInRun(letters, cells) {
  const found = [];
  let i = 0;
  while (i < letters.length) {
    let best = null;
    for (let len = Math.min(MAX_WORD, letters.length - i); len >= MIN_WORD; len -= 1) {
      const word = letters.slice(i, i + len).join('');
      if (isWord(word)) {
        best = { word, cells: cells.slice(i, i + len) };
        break;
      }
    }
    if (best !== null) {
      found.push(best);
      i += best.word.length;
    } else {
      i += 1;
    }
  }
  return found;
}

/** Every word on the board right now, rows first, then columns. */
export function scanWords(cells) {
  const found = [];
  for (let row = 0; row < ROWS; row += 1) {
    let run = [];
    let runCells = [];
    const flush = () => {
      if (run.length >= MIN_WORD) found.push(...wordsInRun(run, runCells));
      run = [];
      runCells = [];
    };
    for (let col = 0; col < COLS; col += 1) {
      const letter = cells[row][col];
      if (letter === null) flush();
      else {
        run.push(letter);
        runCells.push({ row, col });
      }
    }
    flush();
  }
  for (let col = 0; col < COLS; col += 1) {
    let run = [];
    let runCells = [];
    const flush = () => {
      if (run.length >= MIN_WORD) found.push(...wordsInRun(run, runCells));
      run = [];
      runCells = [];
    };
    for (let row = 0; row < ROWS; row += 1) {
      const letter = cells[row][col];
      if (letter === null) flush();
      else {
        run.push(letter);
        runCells.push({ row, col });
      }
    }
    flush();
  }
  return found;
}

/** Let the letters above every gap fall until they rest. */
export function applyGravity(cells) {
  for (let col = 0; col < COLS; col += 1) {
    let write = ROWS - 1;
    for (let row = ROWS - 1; row >= 0; row -= 1) {
      if (cells[row][col] !== null) {
        cells[write][col] = cells[row][col];
        if (write !== row) cells[row][col] = null;
        write -= 1;
      }
    }
  }
}

/**
 * Clear every word on the board, let the rest fall, and repeat while new
 * words form. Returns the words cleared, each with its points, in order.
 */
export function resolveClears(state) {
  const cleared = [];
  let chain = 0;
  for (;;) {
    const found = scanWords(state.cells);
    if (found.length === 0) break;
    chain += 1;
    for (const entry of found) {
      const points = wordPoints(entry.word.length, chain);
      cleared.push({ word: entry.word, cells: entry.cells, points, chain });
      for (const cell of entry.cells) state.cells[cell.row][cell.col] = null;
    }
    applyGravity(state.cells);
  }
  return cleared;
}

/**
 * Drop the current letter into column `col`, settle the board, and deal the
 * next letter. Returns what happened: events, the words cleared and the
 * points they paid, and whether the well is now full.
 */
export function dropLetter(state, col) {
  if (state.over || !canDrop(state, col)) return { events: 0, cleared: [], gained: 0 };
  const row = ROWS - 1 - columnHeight(state, col);
  state.cells[row][col] = state.current;
  state.moves += 1;
  const cleared = resolveClears(state);
  let gained = 0;
  for (const entry of cleared) {
    gained += entry.points;
    state.wordsCleared += 1;
    state.wordsFound.push(entry.word);
  }
  state.score += gained;
  state.lastClear = cleared.length > 0 ? { words: cleared, gained } : null;
  state.current = state.next.shift();
  state.next.push(drawLetter(state.random));
  state.swapped = false;
  let events = cleared.length > 0 ? EVENT_CLEAR : 0;
  if (isFull(state)) {
    state.over = true;
    events |= EVENT_OVER;
  }
  return { events, cleared, gained };
}

/**
 * What would happen if the current letter were dropped into `col`, on a
 * throwaway copy: the points it would pay and the tallest column it would
 * leave. The copy draws from its own fixed random source, so peeking never
 * eats the real game's letters. The autopilot in shots.js picks its move
 * from this.
 */
export function simulateDrop(state, col) {
  if (!canDrop(state, col)) return { gained: -1, maxHeight: ROWS + 1 };
  const copy = {
    ...state,
    cells: state.cells.map((row) => [...row]),
    next: [...state.next],
    wordsFound: [...state.wordsFound],
    random: createRandom(12345),
  };
  const result = dropLetter(copy, col);
  let maxHeight = 0;
  for (let c = 0; c < COLS; c += 1) maxHeight = Math.max(maxHeight, columnHeight(copy, c));
  return { gained: result.gained, maxHeight, over: copy.over };
}

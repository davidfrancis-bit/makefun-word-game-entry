// Sink or Spell: every number and colour the game uses, in one place.
// The well is 7 columns wide and 6 rows deep. A letter dropped into a column
// falls to the lowest empty cell; a row or a column that spells a real word
// of 3 letters or more clears, and the letters above it fall down.
export const COLS = 7;
export const ROWS = 6;
export const MIN_WORD = 3;
export const MAX_WORD = 6;

/** Points for clearing a word of `length` letters on a chain of `chain` (1 = first clear). */
export function wordPoints(length, chain) {
  return length * length * 10 * chain;
}

/** The letter bag: how often each letter is drawn, Scrabble-style weights. */
export const LETTER_BAG =
  'AAAAAAAAA' + // 9
  'BB' + 'CC' + 'DDDD' + 'EEEEEEEEEEEE' + // 2, 2, 4, 12
  'FF' + 'GGG' + 'HH' + 'IIIIIIIII' + // 2, 3, 2, 9
  'J' + 'K' + 'LLLL' + 'MM' + 'NNNNNN' + // 1, 1, 4, 2, 6
  'OOOOOOOO' + 'PP' + 'Q' + 'RRRRRR' + 'SSSS' + 'TTTTTT' + // 8, 2, 1, 6, 4, 6
  'UUUU' + 'VV' + 'WW' + 'X' + 'YY' + 'Z'; // 4, 2, 2, 1, 2, 1

/** How many next letters the player can see ahead. */
export const PREVIEW_COUNT = 2;

/** Fixed step for the world: one drop or one gravity pass per step. */
export const STEP = 1 / 60;

/** Local storage key for the best score. */
export const BEST_KEY = 'sink-or-spell-best';

/** Canvas size the game is laid out for (screenshots are taken at this size). */
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

/** The palette: deep ink water, warm paper tiles, gold for the well's rim. */
export const COLORS = {
  waterDeep: '#0d2436',
  water: '#12344d',
  waterLight: '#1b4a68',
  rim: '#e8b64c',
  rimDark: '#b98a2e',
  tile: '#f4ead8',
  tileEdge: '#d9c9a8',
  letter: '#20303f',
  tileUsed: '#9fc3d8',
  clear: '#7ed957',
  clearText: '#0d2436',
  text: '#f4ead8',
  textDim: '#a8c3d4',
  danger: '#ff6b5e',
  panel: '#0a1c2b',
};

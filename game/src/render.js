// Sink or Spell: everything the player sees, drawn on one canvas.
// The well sits in the middle, the falling letter hovers over its column,
// the score lives on the left and the next letters on the right. The title,
// pause and game-over screens are panels over the same board, so a
// screenshot always shows the game itself, never a blank menu.
import { COLS, ROWS, VIEW_WIDTH, VIEW_HEIGHT, COLORS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const CELL = 76;
const GAP = 6;
const BOARD_WIDTH = COLS * CELL + (COLS - 1) * GAP;
const BOARD_LEFT = (VIEW_WIDTH - BOARD_WIDTH) / 2;
const BOARD_TOP = 196;
const BOARD_HEIGHT = ROWS * CELL + (ROWS - 1) * GAP;
const TILE_RADIUS = 12;

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function cellX(col) {
  return BOARD_LEFT + col * (CELL + GAP);
}

function cellY(row) {
  return BOARD_TOP + row * (CELL + GAP);
}

function font(weight, px) {
  return `${weight} ${px}px 'Trebuchet MS', 'Segoe UI', system-ui, sans-serif`;
}

export function createRenderer(canvas) {
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  const ctx = canvas.getContext('2d');

  function drawTile(x, y, size, letter, fill, edge, textColor, textPx) {
    roundRect(ctx, x, y, size, size, Math.max(6, size / 6));
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = edge;
    ctx.stroke();
    if (letter !== null) {
      ctx.fillStyle = textColor;
      ctx.font = font(700, textPx);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, x + size / 2, y + size / 2 + 2);
    }
  }

  function drawWellFrame() {
    roundRect(ctx, BOARD_LEFT - 14, BOARD_TOP - 14, BOARD_WIDTH + 28, BOARD_HEIGHT + 28, 18);
    ctx.fillStyle = COLORS.waterLight;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.rim;
    ctx.stroke();
  }

  function drawCells(state, flash) {
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        const letter = state.cells[row][col];
        const x = cellX(col);
        const y = cellY(row);
        if (letter === null) {
          roundRect(ctx, x, y, CELL, CELL, TILE_RADIUS);
          ctx.fillStyle = COLORS.waterDeep;
          ctx.fill();
        } else {
          drawTile(x, y, CELL, letter, COLORS.tile, COLORS.tileEdge, COLORS.letter, 44);
        }
      }
    }
    // The words that just cleared, still glowing where they were.
    if (flash !== null) {
      ctx.save();
      ctx.globalAlpha = Math.max(0.25, Math.min(1, (flash.until - flash.now) / 900));
      for (const entry of flash.info.words) {
        entry.cells.forEach((cell, index) => {
          drawTile(cellX(cell.col), cellY(cell.row), CELL, entry.word[index], COLORS.clear, COLORS.clear, COLORS.clearText, 44);
        });
      }
      ctx.restore();
    }
  }

  function drawColumnGuide(state) {
    const x = cellX(state.column);
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = COLORS.rim;
    roundRect(ctx, x - 3, BOARD_TOP - 14, CELL + 6, BOARD_HEIGHT + 28, 12);
    ctx.fill();
    ctx.restore();
    // The falling letter, hovering over its column, with a drop arrow under it.
    drawTile(x, BOARD_TOP - CELL - 22, CELL, state.current, COLORS.tile, COLORS.rim, COLORS.letter, 44);
    ctx.fillStyle = COLORS.rim;
    ctx.font = font(700, 22);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('▼', x + CELL / 2, BOARD_TOP - 8);
  }

  function drawSidePanels(state, best) {
    // Left: the score and the run's numbers.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = COLORS.textDim;
    ctx.font = font(600, 20);
    ctx.fillText('SCORE', 40, 226);
    ctx.fillStyle = COLORS.text;
    ctx.font = font(800, 58);
    ctx.fillText(String(state.score), 40, 288);
    ctx.fillStyle = COLORS.textDim;
    ctx.font = font(600, 20);
    ctx.fillText(`BEST  ${Math.max(best, state.score)}`, 40, 330);
    ctx.fillText(`WORDS  ${state.wordsCleared}`, 40, 364);
    ctx.fillText(`DROPS  ${state.moves}`, 40, 398);
    if (state.lastClear !== null) {
      ctx.fillStyle = COLORS.textDim;
      ctx.font = font(600, 20);
      ctx.fillText('LAST WORD', 40, 470);
      const last = state.lastClear.words[state.lastClear.words.length - 1];
      ctx.fillStyle = COLORS.clear;
      ctx.font = font(800, 34);
      ctx.fillText(`${last.word}  +${state.lastClear.gained}`, 40, 512);
    }
    ctx.fillStyle = COLORS.textDim;
    ctx.font = font(600, 17);
    ctx.fillText('Spell a word in a row', 40, 640);
    ctx.fillText('or a column to clear it.', 40, 666);

    // Right: the next letters, the swap button and the pause button.
    ctx.fillStyle = COLORS.textDim;
    ctx.font = font(600, 20);
    ctx.fillText('NEXT', 964, 226);
    state.next.forEach((letter, index) => {
      drawTile(964 + index * 66, 244, 56, letter, COLORS.tile, COLORS.tileEdge, COLORS.letter, 32);
    });
    const swapY = 340;
    roundRect(ctx, 964, swapY, 220, 56, 12);
    ctx.fillStyle = state.swapped ? COLORS.waterLight : COLORS.rim;
    ctx.fill();
    ctx.fillStyle = state.swapped ? COLORS.textDim : COLORS.clearText;
    ctx.font = font(800, 24);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.swapped ? 'SWAPPED' : 'SWAP  (S)', 1074, swapY + 30);
    const pauseY = 412;
    roundRect(ctx, 964, pauseY, 220, 56, 12);
    ctx.fillStyle = COLORS.waterLight;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.rim;
    ctx.stroke();
    ctx.fillStyle = COLORS.text;
    ctx.font = font(800, 24);
    ctx.fillText('PAUSE  (P)', 1074, pauseY + 30);
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.textDim;
    ctx.font = font(600, 17);
    ctx.fillText('Click a column to drop', 964, 640);
    ctx.fillText('the letter straight in.', 964, 666);
  }

  function drawTopBar() {
    ctx.fillStyle = COLORS.rim;
    ctx.font = font(800, 38);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SINK OR SPELL', VIEW_WIDTH / 2, 44);
    ctx.fillStyle = COLORS.textDim;
    ctx.font = font(600, 18);
    ctx.fillText('letters fall · words clear · the well must not fill', VIEW_WIDTH / 2, 76);
  }

  function drawBottomHint() {
    ctx.fillStyle = COLORS.textDim;
    ctx.font = font(600, 18);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← → move    ↓ / Space drop    S swap    P pause    Click a column to drop', VIEW_WIDTH / 2, 724);
  }

  function drawPanel(x, y, width, height) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 18, 28, 0.72)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.restore();
    roundRect(ctx, x, y, width, height, 20);
    ctx.fillStyle = COLORS.panel;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.rim;
    ctx.stroke();
  }

  function drawTitle(best) {
    drawPanel(290, 130, 700, 540);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.rim;
    ctx.font = font(800, 72);
    ctx.textBaseline = 'middle';
    ctx.fillText('SINK OR SPELL', VIEW_WIDTH / 2, 210);
    ctx.fillStyle = COLORS.text;
    ctx.font = font(600, 26);
    ctx.fillText('Letters fall. Only words save you.', VIEW_WIDTH / 2, 262);
    ctx.fillStyle = COLORS.textDim;
    ctx.font = font(600, 23);
    const rules = [
      'Letters fall into the well, one at a time.',
      'Drop each letter into a column. A row or a column',
      'that spells a real word of 3+ letters clears,',
      'and the letters above it fall down. Chains pay double.',
      'If the well fills up completely, the game is over.',
    ];
    rules.forEach((line, index) => {
      ctx.fillText(line, VIEW_WIDTH / 2, 318 + index * 34);
    });
    ctx.fillStyle = COLORS.clear;
    ctx.font = font(700, 22);
    ctx.fillText('← → move   ·   ↓ / Space drop   ·   S swap', VIEW_WIDTH / 2, 532);
    ctx.fillText('Click a column to drop the letter straight in', VIEW_WIDTH / 2, 564);
    ctx.fillStyle = COLORS.text;
    ctx.font = font(800, 28);
    ctx.fillText('PRESS SPACE OR CLICK TO START', VIEW_WIDTH / 2, 596);
    if (best > 0) {
      ctx.fillStyle = COLORS.textDim;
      ctx.font = font(600, 20);
      ctx.fillText(`Best score: ${best}`, VIEW_WIDTH / 2, 636);
    }
  }

  function drawPaused() {
    drawPanel(440, 300, 400, 200);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.text;
    ctx.font = font(800, 52);
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', VIEW_WIDTH / 2, 372);
    ctx.fillStyle = COLORS.textDim;
    ctx.font = font(600, 22);
    ctx.fillText('Press P to keep playing', VIEW_WIDTH / 2, 432);
  }

  function drawOver(state, best) {
    drawPanel(290, 120, 700, 560);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.danger;
    ctx.font = font(800, 56);
    ctx.textBaseline = 'middle';
    ctx.fillText('THE WELL IS FULL', VIEW_WIDTH / 2, 190);
    ctx.fillStyle = COLORS.textDim;
    ctx.font = font(600, 22);
    ctx.fillText('No room left for one more letter.', VIEW_WIDTH / 2, 232);
    ctx.fillStyle = COLORS.text;
    ctx.font = font(600, 22);
    ctx.fillText('FINAL SCORE', VIEW_WIDTH / 2, 300);
    ctx.fillStyle = COLORS.rim;
    ctx.font = font(800, 84);
    ctx.fillText(String(state.score), VIEW_WIDTH / 2, 372);
    const isBest = state.score > 0 && state.score >= best;
    ctx.fillStyle = isBest ? COLORS.clear : COLORS.textDim;
    ctx.font = font(700, 24);
    ctx.fillText(isBest ? '★ NEW BEST ★' : `Best: ${best}`, VIEW_WIDTH / 2, 440);
    ctx.fillStyle = COLORS.textDim;
    ctx.font = font(600, 21);
    ctx.fillText(`${state.wordsCleared} word${state.wordsCleared === 1 ? '' : 's'} cleared in ${state.moves} drops`, VIEW_WIDTH / 2, 486);
    if (state.wordsFound.length > 0) {
      const shown = state.wordsFound.slice(-10).join('  ·  ');
      ctx.fillStyle = COLORS.text;
      ctx.font = font(600, 21);
      ctx.fillText(shown, VIEW_WIDTH / 2, 524);
    }
    ctx.fillStyle = COLORS.text;
    ctx.font = font(800, 26);
    ctx.fillText('PRESS R OR SPACE TO PLAY AGAIN', VIEW_WIDTH / 2, 606);
  }

  /** Paint the whole frame. `flash` is { info, until, now } while a clear glows. */
  function draw(state, screen, best, flash) {
    ctx.fillStyle = COLORS.water;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    drawTopBar();
    drawWellFrame();
    drawCells(state, flash);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawColumnGuide(state);
    drawSidePanels(state, best);
    drawBottomHint();
    if (screen === SCREEN_TITLE) drawTitle(best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return {
    draw,
    /** The board's rectangles, so clicks map back to columns and buttons. */
    hitRects: {
      boardLeft: BOARD_LEFT,
      boardTop: BOARD_TOP,
      boardWidth: BOARD_WIDTH,
      boardHeight: BOARD_HEIGHT,
      cell: CELL,
      gap: GAP,
      swap: { x: 964, y: 340, width: 220, height: 56 },
      pause: { x: 964, y: 412, width: 220, height: 56 },
    },
  };
}

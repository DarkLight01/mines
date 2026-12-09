// Pure Mines game logic: no React, no state. Money is handled in integer
// cents by the caller (see hooks/use-mines-game.js) to avoid float drift.
//
// A tile is { x, y, isMine, isRevealed }.
// Game status is one of: "config" (no active game), "playing" (board live),
// then a terminal state: "busted" | "cashedOut".

export const GRID_SIZE = 5;
export const TOTAL_TILES = GRID_SIZE * GRID_SIZE;
export const MIN_MINES = 1;
export const MAX_MINES = TOTAL_TILES - 1;

export function createEmptyBoard() {
  return Array.from({ length: GRID_SIZE }, (_, y) =>
    Array.from({ length: GRID_SIZE }, (_, x) => ({
      x,
      y,
      isMine: false,
      isRevealed: false,
    })),
  );
}

/**
 * Returns a fresh board with mines placed. With `mineIndices` (from
 * lib/fairness.js, provably-fair derivation) those exact tiles are mined;
 * without it, mines are shuffled randomly (kept for compatibility/tests).
 */
export function placeMines(minesToPlace, mineIndices = null) {
  const board = createEmptyBoard();
  const tiles = board.flat();
  if (mineIndices) {
    for (const idx of mineIndices) tiles[idx].isMine = true;
    return board;
  }
  // Fisher-Yates shuffle, then take the first N.
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  for (let i = 0; i < minesToPlace; i++) tiles[i].isMine = true;
  return board;
}

/** Safe tiles the player has revealed, derived from the board itself. */
export function countGems(board) {
  return board.flat().filter((t) => t.isRevealed && !t.isMine).length;
}

// Payout multipliers (Stake Mines table), preserved verbatim from the
// original page.tsx. Keyed by [numMines][gemsFound]. Note: a handful of
// entries differ from the 0.99 * C(25,g) / C(25-mines,g) formula
// (e.g. 1 mine/1 gem = 1.01, 5 mines/11 gems = 26.77) — kept as-is so
// payouts don't silently change; verify against Stake before "fixing".
const MULTIPLIERS = {
  1: { 1: 1.01, 2: 1.08, 3: 1.12, 4: 1.18, 5: 1.24, 6: 1.30, 7: 1.37, 8: 1.46, 9: 1.55, 10: 1.65, 11: 1.77, 12: 1.90, 13: 2.06, 14: 2.25, 15: 2.47, 16: 2.75, 17: 3.09, 18: 3.54, 19: 4.12, 20: 4.95, 21: 6.19, 22: 8.25, 23: 12.37, 24: 24.75 },
  2: { 1: 1.08, 2: 1.17, 3: 1.29, 4: 1.41, 5: 1.56, 6: 1.74, 7: 1.94, 8: 2.18, 9: 2.47, 10: 2.83, 11: 3.26, 12: 3.81, 13: 4.50, 14: 5.40, 15: 6.60, 16: 8.25, 17: 10.61, 18: 14.14, 19: 19.80, 20: 29.70, 21: 49.50, 22: 99.00, 23: 297.00 },
  3: { 1: 1.12, 2: 1.29, 3: 1.48, 4: 1.71, 5: 2.00, 6: 2.35, 7: 2.79, 8: 3.35, 9: 4.07, 10: 5.00, 11: 6.26, 12: 7.96, 13: 10.35, 14: 13.80, 15: 18.97, 16: 27.11, 17: 40.66, 18: 65.06, 19: 113.85, 20: 227.70, 21: 569.30, 22: 2277.00 },
  4: { 1: 1.18, 2: 1.41, 3: 1.71, 4: 2.09, 5: 2.58, 6: 3.23, 7: 4.09, 8: 5.26, 9: 6.88, 10: 9.17, 11: 12.51, 12: 17.52, 13: 25.30, 14: 37.95, 15: 59.64, 16: 99.39, 17: 178.91, 18: 357.81, 19: 834.90, 20: 2504.00, 21: 12523.00 },
  5: { 1: 1.24, 2: 1.56, 3: 2.00, 4: 2.58, 5: 3.39, 6: 4.52, 7: 6.14, 8: 8.50, 9: 12.04, 10: 17.52, 11: 26.77, 12: 40.87, 13: 66.41, 14: 113.85, 15: 208.72, 16: 417.45, 17: 939.26, 18: 2504.00, 19: 8768.00, 20: 52598.00 },
  6: { 1: 1.30, 2: 1.74, 3: 2.35, 4: 3.23, 5: 4.52, 6: 6.46, 7: 9.44, 8: 14.17, 9: 21.89, 10: 35.03, 11: 58.38, 12: 102.17, 13: 189.75, 14: 379.50, 15: 834.90, 16: 2087.00, 17: 6261.00, 18: 25047.00, 19: 175329.00 },
  7: { 1: 1.37, 2: 1.94, 3: 2.79, 4: 4.09, 5: 6.14, 6: 9.44, 7: 14.95, 8: 24.47, 9: 41.60, 10: 73.95, 11: 138.66, 12: 277.33, 13: 600.87, 14: 1442.00, 15: 3965.00, 16: 13219.00, 17: 59486.00, 18: 475893.00 },
  8: { 1: 1.46, 2: 2.18, 3: 3.35, 4: 5.26, 5: 8.50, 6: 14.17, 7: 24.47, 8: 44.05, 9: 83.20, 10: 166.40, 11: 356.56, 12: 831.98, 13: 2163.00, 14: 6489.00, 15: 23794.00, 16: 118973.00, 17: 1070759.00 },
  9: { 1: 1.55, 2: 2.47, 3: 4.07, 4: 6.88, 5: 12.04, 6: 21.89, 7: 41.60, 8: 83.20, 9: 176.80, 10: 404.10, 11: 1010.00, 12: 2828.00, 13: 9193.00, 14: 36773.00, 15: 202254.00, 16: 2022545.00 },
  10: { 1: 1.65, 2: 2.83, 3: 5.00, 4: 9.17, 5: 17.52, 6: 35.03, 7: 73.95, 8: 166.40, 9: 404.10, 10: 1077.00, 11: 3232.00, 12: 11314.00, 13: 49031.00, 14: 294188.00, 15: 3236072.00 },
  11: { 1: 1.77, 2: 3.26, 3: 6.26, 4: 12.51, 5: 26.27, 6: 58.38, 7: 138.66, 8: 356.56, 9: 1010.00, 10: 3232.00, 11: 12123.00, 12: 56574.00, 13: 367735.00, 14: 4412826.00 },
  12: { 1: 1.90, 2: 3.81, 3: 7.96, 4: 17.52, 5: 40.87, 6: 102.17, 7: 277.33, 8: 831.98, 9: 2828.00, 10: 11314.00, 11: 56574.00, 12: 396022.00, 13: 5148297.00 },
  13: { 1: 2.06, 2: 4.50, 3: 10.35, 4: 25.30, 5: 66.41, 6: 189.75, 7: 600.87, 8: 2163.00, 9: 9193.00, 10: 49031.00, 11: 367735.00, 12: 5148297.00 },
  14: { 1: 2.25, 2: 5.40, 3: 13.80, 4: 37.95, 5: 113.85, 6: 379.50, 7: 1442.00, 8: 6489.00, 9: 36773.00, 10: 294188.00, 11: 4412826.00 },
  15: { 1: 2.47, 2: 6.60, 3: 18.97, 4: 59.64, 5: 208.72, 6: 834.90, 7: 3965.00, 8: 23794.00, 9: 202254.00, 10: 3236072.00 },
  16: { 1: 2.75, 2: 8.25, 3: 27.11, 4: 99.39, 5: 417.45, 6: 2087.00, 7: 13219.00, 8: 118973.00, 9: 2022545.00 },
  17: { 1: 3.09, 2: 10.61, 3: 40.66, 4: 178.91, 5: 939.26, 6: 6261.00, 7: 59486.00, 8: 1070759.00 },
  18: { 1: 3.54, 2: 14.14, 3: 65.06, 4: 357.81, 5: 2504.00, 6: 25047.00, 7: 475893.00 },
  19: { 1: 4.12, 2: 19.80, 3: 113.85, 4: 834.90, 5: 8768.00, 6: 175329.00 },
  20: { 1: 4.95, 2: 29.70, 3: 227.70, 4: 2504.00, 5: 52598.00 },
  21: { 1: 6.19, 2: 49.50, 3: 569.30, 4: 12523.00 },
  22: { 1: 8.25, 2: 99.00, 3: 2277.00 },
  23: { 1: 12.37, 2: 297.00 },
  24: { 1: 24.75 },
};

/** Multiplier for `gemsFound` gems at `numMines` mines; 1.0 before any gem. */
export function multiplierFor(numMines, gemsFound) {
  if (gemsFound <= 0) return 1;
  return MULTIPLIERS[numMines]?.[gemsFound] ?? 1;
}

/** dollars -> cents, rounding like currency entry (not float truncation). */
export const toCents = (dollars) => Math.round(dollars * 100);
export const formatMoney = (cents) => (cents / 100).toFixed(2);

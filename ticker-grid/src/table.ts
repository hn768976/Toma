// The table's contents as a pure function of time (deterministic, seeded).
// Three value pools (small numbers, big numbers, negative changes) are shown
// through per-column permutations, like the reference: a value that ticks
// changes everywhere it appears.
import {DATA, LAYOUT, TIMING} from './config';
import {mulberry32} from './random';

type Rnd = () => number;
const int = (r: Rnd, n: number) => Math.floor(r() * n);
const digits = (r: Rnd, n: number) => {
  let s = '';
  for (let i = 0; i < n; i++) s += String(int(r, 10));
  return s;
};

// formats seen in the reference: 07.35, 45.0, 2.15, 4.3, 0.8, 32.29
const smallValue = (r: Rnd) => {
  const intLen = r() < 0.5 ? 1 : 2;
  const dec = r() < 0.45 ? 1 : 2;
  return `${digits(r, intLen)}.${digits(r, dec)}`;
};
// 0136.088, 762.323, 6164.907
const bigValue = (r: Rnd) => {
  const intLen = r() < 0.55 ? 3 : 4;
  return `${digits(r, intLen)}.${digits(r, 3)}`;
};
// -6.42
const negValue = (r: Rnd) => `-${int(r, 10)}.${digits(r, 2)}`;

const POOL_SIZE = LAYOUT.rows;
const makers = {small: smallValue, big: bigValue, neg: negValue};
export type PoolName = keyof typeof makers;

const shuffle = (r: Rnd, n: number) => {
  const a = Array.from({length: n}, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = int(r, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export type Cell = {text: string; lit: number; neg: boolean};
export type TableState = {cells: Cell[][]; table: number; tick: number};

const tableCache = new Map<number, TableState>();

// Cell shading is fixed for the whole clip, as in the reference (DATA.litMap);
// only the values change.
const LIT: number[][] = DATA.litMap.map((col) =>
  [...col].map((ch) =>
    ch === '1' ? DATA.litLevel.lit : ch === 'm' ? DATA.litLevel.mid : DATA.litLevel.unlit,
  ),
);

// Index of the table and of the tick inside it, at time t (seconds).
export const timeIndex = (t: number) => {
  const tickAbs = Math.floor((t + TIMING.tickOffset) / TIMING.tick + 1e-9);
  const table = Math.floor(tickAbs / TIMING.ticksPerTable);
  const tick = tickAbs - table * TIMING.ticksPerTable;
  return {table, tick};
};

export const tableAt = (t: number): TableState => {
  const {table, tick} = timeIndex(t);
  const key = table * 100 + tick;
  const hit = tableCache.get(key);
  if (hit) return hit;

  const r = mulberry32(DATA.seed + table * 7919);
  const pools: Record<PoolName, string[]> = {
    small: Array.from({length: POOL_SIZE}, () => smallValue(r)),
    big: Array.from({length: POOL_SIZE}, () => bigValue(r)),
    neg: Array.from({length: POOL_SIZE}, () => negValue(r)),
  };
  // the two change columns share one permutation (identical in the reference)
  const negPerm = shuffle(r, POOL_SIZE);
  const perms = LAYOUT.pool.map((p) => (p === 'neg' ? negPerm : shuffle(r, POOL_SIZE)));

  // replay the ticks of this table: a few values change each tick
  for (let k = 1; k <= tick; k++) {
    const rk = mulberry32(DATA.seed * 31 + table * 977 + k * 131);
    const n = DATA.changesPerTick[int(rk, DATA.changesPerTick.length)];
    for (let i = 0; i < n; i++) {
      const pool = (['small', 'big', 'neg', 'neg'] as PoolName[])[int(rk, 4)];
      pools[pool][int(rk, POOL_SIZE)] = makers[pool](rk);
    }
  }

  const cells: Cell[][] = LAYOUT.pool.map((p, c) =>
    Array.from({length: LAYOUT.rows}, (_, row) => ({
      text: pools[p][perms[c][row]],
      lit: LIT[c][row],
      neg: p === 'neg',
    })),
  );
  const state = {cells, table, tick};
  if (tableCache.size > 400) tableCache.clear();
  tableCache.set(key, state);
  return state;
};

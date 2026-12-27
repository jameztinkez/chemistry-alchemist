// What a level is made of. Four kinds of puzzle share the same frame: a mission, hints, and a question at the end.

import type { Mix } from '../acid';

export interface Choice { text: string; why: string }
export interface Quiz { ask: string; right: Choice; wrong: Choice[] }

interface Base {
  id: string;
  title: string;
  branch: string;
  /** How hard it is, 1 to 5. */
  stars: number;
  after: string | null;
  also?: string[];
  /** Each one gives away a little more. */
  hints: string[];
  /** Shown when it's done. */
  why: string;
  quiz: Quiz;
}

/** Join atoms up into a molecule. */
export interface Build extends Base {
  kind: 'build';
  mission: string;
  tray: string[];
  /** Any one of these wins, or every one is needed if `all` is set. Written as SMILES: see molecule.ts. */
  targets: string[];
  all?: boolean;
  /** A name for each target. */
  names: string[];
  /** Charges can be changed. */
  charges?: boolean;
  /** Offers a button that fills every gap with hydrogen. */
  fill?: boolean;
  /** Already on the bench at the start. */
  start?: string;
  /** Good guesses that aren't it, and what to say. */
  near?: [string, string][];
  /** Draws the target as a skeletal formula: a place on the page for each atom that isn't hydrogen. */
  card?: [number, number][];
}

/** Pick ions until their charges cancel. */
export interface Salt extends Base {
  kind: 'salt';
  mission: string;
  tray: string[];
  want: Record<string, number>;
  formula: string;
  /** The real crystal, where the game knows it. Otherwise the picture is just the ions huddled together. */
  crystal?: 'rock' | 'fluorite';
}

/** Find how many of each. */
export interface Balance extends Base {
  kind: 'balance';
  mission: string;
  left: string[];
  right: string[];
  answer: number[];
}

export type Vals = Record<string, number>;
export interface Dial {
  id: string;
  label: string;
  unit: string;
  /** Every setting it can have. */
  at: number[];
  start: number;
  /** Names for the settings, when they aren't plain numbers. */
  names?: string[];
}
export interface Part { label: string; colour: string; n: number }

/** Mix something to a target pH. */
export interface Flask extends Base {
  kind: 'flask';
  /** The numbers change each time you play. */
  goes: Vals[];
  mission(q: Vals): string;
  dials: Dial[];
  /** One right answer. */
  answer(q: Vals): Vals;
  mix(v: Vals, q: Vals): Mix;
  goal(q: Vals): number;
  tol: number;
  /** Something else that has to be true, checked first. Returns what's wrong. */
  rule?(v: Vals, q: Vals): string | null;
  /** Moles of strong acid tipped in after the first test, and how far the pH may move. */
  attack?: { mol: number; tol: number; label: string };
  /** What's floating about, for the picture. */
  parts(v: Vals, q: Vals, pH: number): Part[];
  /** How full the beaker is, 0 to 1. */
  full(v: Vals, q: Vals): number;
  /** Extra help for a miss. */
  missed?(v: Vals, q: Vals, pH: number): string;
  /** Draw pH against this dial, with the meter always on. */
  curve?: string;
  /** The last dial is an answer to give, not something to pour, and this says if it's right. */
  asks?: { dial: string; right(v: Vals, q: Vals): boolean; no(v: Vals, q: Vals): string; yes(q: Vals): string };
  /** The meter would give nothing away that matters, or is the whole point. */
  meter?: 'on';
}

export type Level = Build | Salt | Balance | Flask;
export type Entry<T extends Level> = Omit<T, 'branch' | 'after' | 'kind'> & { after?: string };

/** Puts a branch in order: each level opens the next. */
export const branch = <T extends Level>(id: string, kind: T['kind'], root: string | null, levels: Entry<T>[]): T[] =>
  levels.map((l, i) => ({ ...l, kind, branch: id, after: l.after ?? (i ? levels[i - 1].id : root) }) as unknown as T);

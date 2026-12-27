import type { Level } from './levels';
import { LEVELS } from './levels';

/** What doing the puzzle is worth, and what help costs. The question at the end makes it up to 200. */
export const TASK = 150, QUIZ = 50, FULL = TASK + QUIZ;
export const HINT = 25, METER = 50, LEAST = 50;
export const taskPoints = (hints: number, meter: boolean) => Math.max(LEAST, TASK - hints * HINT - (meter ? METER : 0));
/** All of it for the first answer, half for the second, then nothing. */
export const quizPoints = (wrong: number) => (wrong === 0 ? QUIZ : wrong === 1 ? QUIZ / 2 : 0);

const KEY = 'chemistry-alchemist:v1';
let best: Record<string, number> = {};
let found: string[] = [];
try {
  const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
  best = s.best ?? {}; found = s.found ?? [];
} catch { /* a damaged or blocked store just means a fresh start */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ best, found })); } catch { /* play on without saving */ } };

const openAll = typeof location !== 'undefined' && new URLSearchParams(location.search).has('all');

export const bestFor = (id: string) => best[id] ?? 0;
export const total = () => LEVELS.reduce((s, l) => s + bestFor(l.id), 0);
export const waitsFor = (l: Level) => (openAll ? [] : [l.after, ...(l.also ?? [])].filter((id): id is string => !!id && !bestFor(id)));
export const isOpen = (l: Level) => !waitsFor(l).length;
/** Keep the best score for a level. */
export function award(id: string, points: number) { if (points > bestFor(id)) { best[id] = points; save(); } }

export const discovered = () => found;
/** Returns true the first time. */
export function discover(name: string): boolean {
  if (found.includes(name)) return false;
  found = [...found, name];
  save();
  return true;
}

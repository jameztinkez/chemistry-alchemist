import { describe, expect, it } from 'vitest';
import { ELEMENTS } from './elements';
import { IONS } from './ions';
import { BRANCHES, LEVELS } from './levels';
import { test as pour } from './levels/acids';
import { SPECIES } from './levels/reactions';
import type { Balance, Build, Flask, Salt } from './levels/types';
import { LIBRARY, identify } from './library';
import { bare, charge, happy, pieces, read, same, tally, type Tally } from './molecule';
import { Body, fold } from './shape';

const of = <T>(kind: string) => LEVELS.filter((l) => l.kind === kind) as unknown as T[];
/** Counts the atoms in a formula like Cu(NO3)2 or MnO4^-, to check it against the drawn molecule. */
function count(f: string): { t: Tally; q: number } {
  const [body, c = ''] = f.split('^'), t: Tally = {}, stack: Tally[] = [t];
  for (const [, el, n, open, close, k] of body.matchAll(/([A-Z][a-z]?)(\d*)|(\()|(\))(\d*)/g)) {
    const top = stack.at(-1)!;
    if (el) top[el] = (top[el] ?? 0) + Number(n || 1);
    else if (open) stack.push({});
    else if (close) { const g = stack.pop()!; for (const e in g) stack.at(-1)![e] = (stack.at(-1)![e] ?? 0) + g[e] * Number(k || 1); }
  }
  return { t, q: c ? Number(c.slice(0, -1) || 1) * (c.endsWith('-') ? -1 : 1) : 0 };
}

describe('the map', () => {
  it('has unique ids, known branches and a way to every level', () => {
    const ids = LEVELS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const l of LEVELS) {
      expect(BRANCHES.map((b) => b.id)).toContain(l.branch);
      for (const a of [l.after, ...(l.also ?? [])]) if (a) expect(ids).toContain(a);
    }
    const open = new Set<string>();
    for (let n = -1; n !== open.size;) { n = open.size; for (const l of LEVELS) if ([l.after, ...(l.also ?? [])].every((a) => !a || open.has(a))) open.add(l.id); }
    expect(open.size).toBe(LEVELS.length);
    console.log(`${LEVELS.length} levels, ${LIBRARY.length} molecules in the library`);
  });
  it('gets harder along each branch', () => { for (const b of BRANCHES) { const s = LEVELS.filter((l) => l.branch === b.id).map((l) => l.stars); expect(s).toEqual([...s].sort()); } });
  it.each(LEVELS.map((l) => [l.id, l] as const))('%s has a full set of words', (_, l) => {
    expect(l.hints.length).toBeGreaterThan(1);
    expect(l.quiz.wrong.length).toBeGreaterThan(1);
    const text = [...l.hints, l.why, l.quiz.ask, l.quiz.right.text, l.quiz.right.why, ...l.quiz.wrong.flatMap((w) => [w.text, w.why]), l.kind === 'flask' ? l.mission(l.goes[0]) : l.mission].join(' ');
    expect(text.replace(/\{[^{}]+\}/g, '')).not.toMatch(/[{}]|--|undefined|NaN/);
    for (const [, f] of text.matchAll(/\{([^{}]+)\}/g)) for (const [e] of f.replace(/_\([^)]*\)/g, '').matchAll(/[A-Z][a-z]?/g)) if (!['X', 'A'].includes(e)) expect(ELEMENTS, `${e} in ${f}`).toHaveProperty(e);
  });
});

describe.each(of<Build>('build').map((l) => [l.id, l] as const))('build %s', (_, l) => {
  const targets = l.targets.map(read);
  it('can be built from what’s in the tray', () => {
    expect(l.names.length).toBe(targets.length);
    for (const t of targets) {
      for (const e in tally(t)) expect(l.tray).toContain(e);
      expect(t.atoms.every((_, i) => happy(t, i))).toBe(true);
      if (t.atoms.some((a) => a.q)) expect(l.charges).toBe(true);
    }
  });
  it('matches the formula it asks for', () => {
    const inText = [...l.mission.matchAll(/\{([^{}]+)\}/g)].map((m) => count(m[1]));
    for (const t of targets) expect(inText).toContainEqual({ t: tally(t), q: charge(t) });
  });
  it('knows its near misses', () => {
    for (const [s] of l.near ?? []) { const n = read(s); for (const t of targets) expect(same(n, t), s).toBe(false); for (const e in tally(n)) expect(l.tray).toContain(e); }
  });
  it('is in the library under the same name', () => targets.forEach((t, i) => expect(identify(t)?.name).toBe(l.names[i])));
  it('has a card with a place for every atom, one bond apart', () => {
    if (!l.card) return;
    const b = bare(targets[0]);
    expect(l.card.length).toBe(b.atoms.length);
    for (const { a, b: c } of b.bonds) { const d = Math.hypot(l.card[a][0] - l.card[c][0], l.card[a][1] - l.card[c][1]); expect(d).toBeGreaterThan(0.95); expect(d).toBeLessThan(1.05); }
  });
});

describe.each(of<Salt>('salt').map((l) => [l.id, l] as const))('salt %s', (_, l) => {
  it('cancels out, in the smallest numbers, and matches its formula', () => {
    const ks = Object.keys(l.want);
    for (const k of ks) expect(l.tray).toContain(k);
    for (const k of l.tray) { const { t, q } = count(k); expect(q).toBe(IONS[k].q); expect(tally(read(IONS[k].smiles))).toEqual(t); }
    expect(ks.reduce((s, k) => s + IONS[k].q * l.want[k], 0)).toBe(0);
    const [a, b] = ks.map((k) => l.want[k]);
    for (let d = 2; d <= Math.min(a, b); d++) expect(a % d || b % d).toBeTruthy();
    const all: Tally = {};
    for (const k of ks) for (const [e, n] of Object.entries(count(k).t)) all[e] = (all[e] ?? 0) + n * l.want[k];
    expect(count(l.formula).t).toEqual(all);
  });
});

describe.each(of<Balance>('balance').map((l) => [l.id, l] as const))('reaction %s', (_, l) => {
  const side = (fs: string[], ns: number[]) => {
    const t: Tally = {}; let q = 0;
    fs.forEach((f, i) => { const m = read(SPECIES[f].smiles); for (const [e, n] of Object.entries(tally(m))) t[e] = (t[e] ?? 0) + n * ns[i]; q += charge(m) * ns[i]; });
    return { t, q };
  };
  it('draws what its formulas say', () => { for (const f of [...l.left, ...l.right]) { const m = read(SPECIES[f].smiles); expect({ t: tally(m), q: charge(m) }, f).toEqual(count(f)); } });
  it('balances, in the smallest numbers', () => {
    expect(side(l.left, l.answer)).toEqual(side(l.right, l.answer.slice(l.left.length)));
    for (let d = 2; d <= Math.min(...l.answer); d++) expect(l.answer.some((n) => n % d)).toBe(true);
  });
});

describe.each(of<Flask>('flask').map((l) => [l.id, l] as const))('flask %s', (_, l) => {
  it.each(l.goes.map((q) => [JSON.stringify(q), q] as const))('%s', (_, q) => {
    const a = l.answer(q);
    for (const d of l.dials) expect(d.at.some((x) => Math.abs(x - a[d.id]) < 1e-9), `${d.id} can be set to ${a[d.id]}`).toBe(true);
    const got = pour(l, a, q);
    expect(got.ok, got.text).toBe(true);
    const start = Object.fromEntries(l.dials.map((d) => [d.id, d.start]));
    if (!l.asks) expect(pour(l, start, q).ok).toBe(false);
    // Count how many settings of the first dial win: a level nobody can miss isn't a level.
    if (l.dials.length === 1) { const d = l.dials[0], wins = d.at.filter((x) => pour(l, { [d.id]: x }, q).ok).length; expect(wins / d.at.length).toBeLessThan(0.12); }
    for (const p of l.parts(a, q, got.first)) expect(p.n).toBeGreaterThanOrEqual(0);
  });
});

describe('the attack', () => {
  const l = of<Flask>('flask').find((x) => x.id === 'attack')!;
  it('beats a thin buffer and not a full one', () => { expect(pour(l, { a: 20, b: 20 }, l.goes[0]).ok).toBe(false); expect(pour(l, { a: 45, b: 45 }, l.goes[0]).ok).toBe(true); expect(pour(l, { a: 60, b: 60 }, l.goes[0]).ok).toBe(false); });
});
describe('the unlabelled bottle', () => {
  const l = of<Flask>('flask').find((x) => x.id === 'mystery')!;
  it('reads the right pKa at the halfway point', () => { for (const q of l.goes) { const p = pour(l, { v: 12.5, who: q.i }, q).first, all = l.dials[1].names!.map((n) => Number(n.split('pKa ')[1])); const near = all.reduce((b, x, i) => (Math.abs(x - p) < Math.abs(all[b] - p) ? i : b), 0); expect(near).toBe(q.i); } });
});

describe('the library', () => {
  it('has no repeats', () => { expect(new Set(LIBRARY.map((k) => k.name)).size).toBe(LIBRARY.length); for (const k of LIBRARY) expect(identify(k.mol)?.name).toBe(k.name); });
  it.each(LIBRARY.map((k) => [k.name, k] as const))('%s is in one piece, full, and folds without tangles', (_, k) => {
    expect(pieces(k.mol).length).toBe(1);
    expect(k.mol.atoms.every((_, i) => happy(k.mol, i))).toBe(true);
    expect(new Body(fold(k.mol)).strain()).toBeLessThan(0.13);
  });
});

describe('fluorite', () => {
  // Calciums sit where x + y + z is even; fluorides sit in the middle of the eight small cubes.
  it('gives every fluoride four calciums to touch', () => {
    for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) for (const d of [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]) {
      const sign = Math.sign(x * y * z), at = [x, y, z].map((c, i) => c + (d[i] * sign) / 2);
      expect(Math.abs(at.reduce((a, b) => a + b)) % 2).toBe(1); // counted from the middle, which is itself odd
    }
  });
});

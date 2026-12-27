// Molecules as atoms joined by bonds, and what can be worked out from that. No drawing here.

import { el } from './elements';

export type P3 = [number, number, number];
export interface Atom { el: string; q: number; p?: P3 }
export interface Bond { a: number; b: number; n: number }
export interface Mol { atoms: Atom[]; bonds: Bond[] }

export const copy = (m: Mol): Mol => ({
  atoms: m.atoms.map((a) => ({ ...a, p: a.p && [...a.p] as P3 })),
  bonds: m.bonds.map((b) => ({ ...b })),
});

// ---------------------------------------------------------------- bonds each atom can make

export interface Link { to: number; n: number; bond: number }
export function links(m: Mol): Link[][] {
  const out: Link[][] = m.atoms.map(() => []);
  m.bonds.forEach((b, i) => {
    out[b.a].push({ to: b.b, n: b.n, bond: i });
    out[b.b].push({ to: b.a, n: b.n, bond: i });
  });
  return out;
}

/** Numbers of bonds an atom is happy with, given its charge. */
export function wants(sym: string, q: number): number[] {
  const e = el(sym);
  if (!q || !e.bonds.length) return e.bonds.length ? e.bonds : [0];
  if (sym === 'H') return [0];
  if (sym === 'B') return [q < 0 ? 4 : 2];
  if (e.outer === 4) return [3];
  // To the right of carbon, losing an electron makes room for a bond and gaining one uses a bond up.
  return [Math.max(0, e.bonds[0] + q)];
}

export const used = (ls: Link[]) => ls.reduce((s, l) => s + l.n, 0);

/** Sulfur and friends only go past their usual number of bonds for atoms that pull hard, never for hydrogen. */
const canStretch = (m: Mol, ls: Link[]) => ls.every((l) => m.atoms[l.to].el !== 'H');

/** The number of bonds this atom is heading for: the first of its happy numbers that isn't already passed. */
export function heading(m: Mol, i: number, ls = links(m)[i]): number {
  const n = used(ls), all = wants(m.atoms[i].el, m.atoms[i].q);
  const allowed = canStretch(m, ls) ? all : all.slice(0, 1);
  return allowed.find((w) => w >= n) ?? n;
}
/** Bonds still missing. */
export const gaps = (m: Mol, i: number, ls = links(m)[i]) => heading(m, i, ls) - used(ls);

/** Can this atom take `extra` more bonds, to an atom of element `to`? */
export function room(m: Mol, i: number, extra: number, to: string, ls = links(m)[i]): boolean {
  const all = wants(m.atoms[i].el, m.atoms[i].q);
  const max = canStretch(m, ls) && to !== 'H' ? Math.max(...all) : all[0];
  return used(ls) + extra <= max;
}
export const happy = (m: Mol, i: number, ls = links(m)[i]) => {
  const all = wants(m.atoms[i].el, m.atoms[i].q), n = used(ls);
  return all.includes(n) && (n <= all[0] || canStretch(m, ls));
};

/** Pairs of outer electrons not used in bonds, once the missing bonds are filled. */
export function lonePairs(m: Mol, i: number, ls = links(m)[i]): number {
  const a = m.atoms[i], e = el(a.el);
  if (!e.bonds.length || a.el === 'H') return 0;
  return Math.max(0, Math.floor((e.outer - a.q - heading(m, i, ls)) / 2));
}

// ---------------------------------------------------------------- SMILES, a one-line way to write a molecule

/** Reads the parts of SMILES the game needs: branches, rings, double and triple bonds, and charges in brackets. */
export function read(s: string): Mol {
  const m: Mol = { atoms: [], bonds: [] };
  const back: number[] = [], rings: Record<string, { at: number; n: number }> = {};
  const inBrackets = new Map<number, number>();
  let prev = -1, n = 1;
  const re = /\[([A-Z][a-z]?)(?:H(\d*))?(?:([+-])(\d*))?\]|(Cl|Br|[BCNOFPSIH])|([=#])|([()])|(\d)|(\.)/y;
  while (re.lastIndex < s.length) {
    const at = re.lastIndex, t = re.exec(s);
    if (!t) throw new Error(`Can't read ${s} at ${at}`);
    const sym = t[1] ?? t[5];
    if (sym) {
      el(sym);
      const i = m.atoms.push({ el: sym, q: t[3] ? (t[3] === '+' ? 1 : -1) * Number(t[4] || 1) : 0 }) - 1;
      if (t[1]) inBrackets.set(i, /H\d*[+\-\]]/.test(t[0].slice(1 + sym.length)) ? Number(t[2] || 1) : 0);
      if (prev >= 0) m.bonds.push({ a: prev, b: i, n });
      prev = i; n = 1;
    } else if (t[6]) n = t[6] === '=' ? 2 : 3;
    else if (t[7] === '(') back.push(prev);
    else if (t[7] === ')') prev = back.pop()!;
    else if (t[8]) {
      const open = rings[t[8]];
      if (open) { m.bonds.push({ a: open.at, b: prev, n: Math.max(open.n, n) }); delete rings[t[8]]; } else rings[t[8]] = { at: prev, n };
      n = 1;
    } else { prev = -1; n = 1; }
  }
  if (Object.keys(rings).length || back.length) throw new Error(`Unfinished: ${s}`);
  const ls = links(m);
  m.atoms.slice().forEach((_, i) => {
    const h = inBrackets.get(i) ?? gaps(m, i, ls[i]);
    for (let k = 0; k < h; k++) m.bonds.push({ a: i, b: m.atoms.push({ el: 'H', q: 0 }) - 1, n: 1 });
  });
  return m;
}

/** The same molecule with its hydrogens taken off, for a head start on the bench. */
export function bare(m: Mol): Mol {
  const keep = m.atoms.map((a) => a.el !== 'H');
  const to = new Map<number, number>();
  const atoms = m.atoms.filter((_, i) => keep[i] && (to.set(i, to.size), true));
  return { atoms, bonds: m.bonds.filter((b) => keep[b.a] && keep[b.b]).map((b) => ({ a: to.get(b.a)!, b: to.get(b.b)!, n: b.n })) };
}

// ---------------------------------------------------------------- counting

export type Tally = Record<string, number>;
export const tally = (m: Mol): Tally => m.atoms.reduce<Tally>((t, a) => ((t[a.el] = (t[a.el] ?? 0) + 1), t), {});
export const charge = (m: Mol) => m.atoms.reduce((s, a) => s + a.q, 0);
export const mass = (m: Mol) => m.atoms.reduce((s, a) => s + el(a.el).mass, 0);

const showCharge = (q: number) => (q ? `^${Math.abs(q) > 1 ? Math.abs(q) : ''}${q > 0 ? '+' : '-'}` : '');
/** The formula in the usual order: carbon, hydrogen, then by letter. Without carbon, hydrogen leads and oxygen goes last. */
export function formula(m: Mol): string {
  const t = tally(m);
  const rank = (e: string) => (e === 'C' ? '0' : e === 'H' ? (t.C || !t.N ? '1' : '3') : e === 'O' && !t.C ? '4' : `2${e}`);
  return Object.keys(t).sort((a, b) => (rank(a) < rank(b) ? -1 : 1)).map((e) => e + (t[e] > 1 ? t[e] : '')).join('') + showCharge(charge(m));
}

/** The separate pieces, as lists of atom numbers. */
export function pieces(m: Mol): number[][] {
  const ls = links(m), seen = new Set<number>(), out: number[][] = [];
  m.atoms.forEach((_, i) => {
    if (seen.has(i)) return;
    const piece = [i];
    seen.add(i);
    for (const at of piece) for (const l of ls[at]) if (!seen.has(l.to)) { seen.add(l.to); piece.push(l.to); }
    out.push(piece);
  });
  return out;
}

/** Bonds between every pair of atoms, or Infinity. */
export function steps(m: Mol): number[][] {
  const ls = links(m);
  return m.atoms.map((_, i) => {
    const d = m.atoms.map(() => Infinity), queue = [i];
    d[i] = 0;
    for (const at of queue) for (const l of ls[at]) if (d[l.to] === Infinity) { d[l.to] = d[at] + 1; queue.push(l.to); }
    return d;
  });
}

// ---------------------------------------------------------------- rings

/** Every ring of up to `most` atoms, each once. */
export function rings(m: Mol, most = 8): number[][] {
  const ls = links(m), out: number[][] = [], seen = new Set<string>();
  const walk = (path: number[]) => {
    for (const l of ls[path.at(-1)!]) {
      if (l.to === path[0] && path.length > 2) {
        const key = [...path].sort((a, b) => a - b).join();
        if (!seen.has(key)) { seen.add(key); out.push([...path]); }
      } else if (l.to > path[0] && !path.includes(l.to) && path.length < most) walk([...path, l.to]);
    }
  };
  m.atoms.forEach((_, i) => walk([i]));
  return out;
}

/** Bonds in rings like benzene's, where single and double take turns and really come out all the same. */
export function shared(m: Mol): Set<number> {
  const ls = links(m), out = new Set<number>();
  const six = rings(m, 6).filter((r) => r.length === 6 && r.every((i) => 'CN'.includes(m.atoms[i].el)));
  for (let again = true; again;) {
    again = false;
    for (const r of six) {
      const bs = r.map((i, k) => ls[i].find((l) => l.to === r[(k + 1) % 6])!.bond);
      if (bs.every((b) => out.has(b))) continue;
      const fits = (first: number) => bs.every((b, k) => out.has(b) || m.bonds[b].n === (k % 2 ? 3 - first : first));
      if (fits(1) || fits(2)) { bs.forEach((b) => out.add(b)); again = true; }
    }
  }
  return out;
}

// ---------------------------------------------------------------- are two molecules the same?

/** Same atoms, joined the same way. Turning it round, or swapping benzene's doubles, makes no difference. */
export function same(a: Mol, b: Mol): boolean {
  if (a.atoms.length !== b.atoms.length || a.bonds.length !== b.bonds.length) return false;
  const prep = (m: Mol) => {
    const ring = shared(m);
    const ls = links(m).map((x) => x.map((l) => ({ to: l.to, n: ring.has(l.bond) ? 1.5 : l.n })));
    let tag = m.atoms.map((x) => `${x.el}${x.q}`);
    // Give every atom a tag made from its neighbours' tags, a few times over.
    for (let k = 0; k < 6; k++) tag = tag.map((t, i) => hash(t + ls[i].map((l) => l.n + tag[l.to]).sort().join('|')));
    return { ls, tag };
  };
  const x = prep(a), y = prep(b);
  if ([...x.tag].sort().join() !== [...y.tag].sort().join()) return false;
  // Rarest tags first, so wrong turnings show up early.
  const count = (t: string) => x.tag.filter((s) => s === t).length;
  const order: number[] = [];
  while (order.length < a.atoms.length) {
    const left = a.atoms.map((_, i) => i).filter((i) => !order.includes(i));
    const near = left.filter((i) => x.ls[i].some((l) => order.includes(l.to)));
    order.push((near.length ? near : left).sort((i, j) => count(x.tag[i]) - count(x.tag[j]))[0]);
  }
  const to = new Map<number, number>(), taken = new Set<number>();
  const place = (k: number): boolean => {
    if (k === order.length) return true;
    const i = order[k];
    for (let j = 0; j < b.atoms.length; j++) {
      if (taken.has(j) || x.tag[i] !== y.tag[j]) continue;
      if (!x.ls[i].every((l) => !to.has(l.to) || y.ls[j].some((o) => o.to === to.get(l.to) && o.n === l.n))) continue;
      to.set(i, j); taken.add(j);
      if (place(k + 1)) return true;
      to.delete(i); taken.delete(j);
    }
    return false;
  };
  return place(0);
}
function hash(s: string): string {
  let a = 2166136261, b = 5381;
  for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 16777619); b = (Math.imul(b, 33) + s.charCodeAt(i)) | 0; }
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`;
}

// ---------------------------------------------------------------- shape

export interface Shape { name: string; angle: string }
const SHAPES: Record<string, [string, string]> = {
  '20': ['linear', '180°'], '21': ['bent', 'about 118°'], '22': ['bent', 'about 105°'], '23': ['linear', '180°'],
  '30': ['flat triangle (trigonal planar)', '120°'], '31': ['pyramid (trigonal pyramidal)', 'about 107°'], '32': ['T-shape', 'about 90°'],
  '40': ['tetrahedral', '109.5°'], '41': ['see-saw', 'about 90° and 120°'], '42': ['square planar', '90°'],
  '50': ['trigonal bipyramidal', '90° and 120°'], '51': ['square pyramid', 'about 90°'], '60': ['octahedral', '90°'],
};

/** Does a lone pair here spread into a double bond next door? That flattens the atom, as in an amide. */
export function spreads(m: Mol, i: number, all = links(m)): boolean {
  const a = m.atoms[i];
  if (!'NO'.includes(a.el) || a.q > 0 || all[i].some((l) => l.n > 1)) return false;
  return all[i].some((l) => 'CN'.includes(m.atoms[l.to].el) && all[l.to].some((k) => k.n > 1 && k.to !== i));
}

/** The arrangement around one atom, or null if it has fewer than two neighbours. */
export function shapeAt(m: Mol, i: number): Shape | null {
  const all = links(m), n = all[i].length;
  if (n < 2 || !happy(m, i, all[i])) return null;
  if (n === 3 && spreads(m, i, all)) return { name: 'flat triangle (trigonal planar)', angle: '120°' };
  const s = SHAPES[`${n}${lonePairs(m, i, all[i])}`];
  return s ? { name: s[0], angle: s[1] } : null;
}

// ---------------------------------------------------------------- functional groups

/** The families an organic molecule belongs to. */
export function groups(m: Mol): string[] {
  const all = links(m), ring = shared(m), out = new Set<string>();
  const e = (i: number) => m.atoms[i].el;
  const next = (i: number, sym: string, n?: number) => all[i].filter((l) => e(l.to) === sym && (!n || l.n === n));
  if (!m.atoms.some((_, i) => e(i) === 'C' && next(i, 'H').length + next(i, 'C').length)) return [];
  if (ring.size) out.add('aromatic ring');
  m.bonds.forEach((b, i) => {
    if (e(b.a) !== 'C' || e(b.b) !== 'C' || ring.has(i)) return;
    if (b.n === 2) out.add('alkene');
    if (b.n === 3) out.add('alkyne');
  });
  m.atoms.forEach((a, i) => {
    if (['F', 'Cl', 'Br', 'I'].includes(a.el) && next(i, 'C').length) out.add('halogenoalkane');
    if (a.el === 'N' && !a.q) {
      if (next(i, 'C', 3).length) out.add('nitrile');
      else if (next(i, 'C').some((c) => next(c.to, 'O', 2).length)) out.add('amide');
      else if (next(i, 'C').length && all[i].every((l) => l.n === 1 && !ring.has(l.bond)) && !next(i, 'O').length) out.add('amine');
    }
    if (a.el === 'O' && all[i].length === 2 && next(i, 'C').length) {
      const acid = next(i, 'C').some((c) => next(c.to, 'O', 2).length);
      if (next(i, 'H').length) out.add(acid ? 'carboxylic acid' : ring.size && next(i, 'C').some((c) => all[c.to].some((l) => ring.has(l.bond))) ? 'phenol' : 'alcohol');
      else if (next(i, 'C').length === 2) out.add(acid ? 'ester' : 'ether');
    }
    if (a.el === 'C' && next(i, 'O', 2).length === 1 && !next(i, 'O', 1).length && !next(i, 'N').length) {
      if (next(i, 'H').length) out.add('aldehyde');
      else if (next(i, 'C').length === 2) out.add('ketone');
    }
  });
  if (!out.size && Object.keys(tally(m)).every((x) => x === 'C' || x === 'H')) out.add('alkane');
  return [...out];
}

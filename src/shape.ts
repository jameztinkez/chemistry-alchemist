// Settles a molecule into its 3D shape. Bonds act like springs, and everything around an atom
// (bonds, missing bonds and lone pairs) pushes everything else around it as far away as it can.
// That one rule gives water its bend, methane its tripod and benzene its flat ring.

import { el } from './elements';
import { gaps, links, lonePairs, spreads, steps, type Mol, type P3 } from './molecule';

export interface Node { kind: 'atom' | 'gap' | 'pair'; p: P3; v: P3; f: P3; owner: number }

const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: P3) => Math.hypot(a[0], a[1], a[2]);
const push = (f: P3, d: P3, k: number) => { f[0] += d[0] * k; f[1] += d[1] * k; f[2] += d[2] * k; };

/** Bonds are drawn a third longer than life, so there's room to see them between the balls. */
const ROOM = 1.33;
export const bondLength = (a: string, b: string, n: number) => ROOM * (el(a).r + el(b).r) * (n === 3 ? 0.78 : n === 2 ? 0.87 : 1);

/** Lone pairs are held by one atom only, so they sit closer in and take up more room than a bond. */
const PAIR = 1.25, CROWD = 8;

export class Body {
  nodes: Node[] = [];
  private springs: { a: Node; b: Node; len: number }[] = [];
  private centres: { at: Node; round: { n: Node; w: number }[] }[] = [];
  private flats: [Node, Node, Node, Node][] = [];
  private far: { a: Node; b: Node; min: number }[] = [];
  private loose = false;

  constructor(public mol: Mol, rnd: () => number = Math.random) {
    const all = links(mol), away = steps(mol);
    const jitter = (k: number): P3 => [(rnd() - 0.5) * k, (rnd() - 0.5) * k, (rnd() - 0.5) * k];
    const node = (kind: Node['kind'], owner: number, p: P3): Node => {
      const n: Node = { kind, owner, p, v: [0, 0, 0], f: [0, 0, 0] };
      this.nodes.push(n);
      return n;
    };
    const atoms = mol.atoms.map((a, i) => node('atom', i, a.p ? [...a.p] : jitter(2 + mol.atoms.length ** (1 / 3) * 2)));
    for (const b of mol.bonds) this.springs.push({ a: atoms[b.a], b: atoms[b.b], len: bondLength(mol.atoms[b.a].el, mol.atoms[b.b].el, b.n) });

    const straight = new Set<number>();
    mol.atoms.forEach((a, i) => {
      const ls = all[i], open = gaps(mol, i, ls);
      let pairs = ls.length + open > 1 ? lonePairs(mol, i, ls) : 0;
      if (pairs && spreads(mol, i, all)) pairs--;
      if (ls.length + open + pairs < 2) { if (!open) return; }
      const round = ls.map((l) => ({ n: atoms[l.to], w: 1 }));
      // New spokes start on the side with the most space.
      const away: P3 = [0, 0, 0];
      for (const r of round) { const d = sub(atoms[i].p, r.n.p); push(away, d, 1 / (len(d) || 1)); }
      const k = 1 / (len(away) || 1);
      const add = (kind: 'gap' | 'pair', l: number, w: number) => {
        const j = jitter(1.6);
        const d: P3 = [away[0] * k + j[0], away[1] * k + j[1], away[2] * k + j[2]];
        const s = l / (len(d) || 1);
        const n = node(kind, i, [atoms[i].p[0] + d[0] * s, atoms[i].p[1] + d[1] * s, atoms[i].p[2] + d[2] * s]);
        this.springs.push({ a: atoms[i], b: n, len: l });
        round.push({ n, w });
      };
      for (let g = 0; g < open; g++) add('gap', el(a.el).r * ROOM + 0.4, 1);
      for (let g = 0; g < pairs; g++) add('pair', el(a.el).ball + 0.17, PAIR);
      this.centres.push({ at: atoms[i], round });
      if (round.length === 2) straight.add(i);
    });

    // Double bonds can't twist, and neither can the single bonds that share their electrons.
    const flat = (i: number) => all[i].some((l) => l.n > 1) || spreads(mol, i, all);
    for (const b of mol.bonds) {
      const stiff = b.n === 2 || (b.n === 1 && flat(b.a) && flat(b.b) && 'CNO'.includes(mol.atoms[b.a].el) && 'CNO'.includes(mol.atoms[b.b].el));
      if (!stiff || straight.has(b.a) || straight.has(b.b)) continue;
      const round = (i: number, not: number) => (this.centres.find((c) => c.at === atoms[i])?.round ?? []).filter((r) => r.n !== atoms[not] && r.n.kind !== 'pair');
      if (round(b.a, b.b).length > 2 || round(b.b, b.a).length > 2) continue; // tetrahedral, such as sulfur in an acid
      for (const x of round(b.a, b.b)) for (const y of round(b.b, b.a)) if (x.n !== y.n) this.flats.push([x.n, atoms[b.a], atoms[b.b], y.n]);
    }

    for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) {
      const d = away[i][j];
      if (d < 3) continue;
      const [x, y] = [mol.atoms[i], mol.atoms[j]];
      const apart = d === Infinity;
      if (apart) this.loose = true;
      this.far.push({ a: atoms[i], b: atoms[j], min: apart ? el(x.el).ball + el(y.el).ball + (x.q * y.q > 0 ? 1.1 : 0.12) : 0 });
    }
  }

  /** Move everything on a little. Returns the fastest speed left. */
  step(dt = 0.02, damp = 0.9): number {
    for (const n of this.nodes) n.f = [0, 0, 0];
    for (const s of this.springs) {
      const d = sub(s.b.p, s.a.p), l = len(d) || 1e-6, k = (160 * (l - s.len)) / l;
      push(s.a.f, d, k); push(s.b.f, d, -k);
    }
    for (const c of this.centres) {
      const u = c.round.map((r) => { const d = sub(r.n.p, c.at.p), l = len(d) || 1e-6; return { d: [d[0] / l, d[1] / l, d[2] / l] as P3, l }; });
      for (let i = 0; i < u.length; i++) for (let j = i + 1; j < u.length; j++) {
        const e = sub(u[i].d, u[j].d), l = Math.max(0.15, len(e));
        // Crowded atoms can get stuck half way. With six things round it, two lone pairs belong on opposite sides.
        // With five, they belong round the middle, which leaves two bonds to be the opposite ones.
        const pair = (n: number) => c.round[n].n.kind === 'pair';
        const opposite = (u.length === 6 && pair(i) && pair(j)) || (u.length === 5 && c.round.some((_, n) => pair(n)) && i === 0 && j === 1);
        const both = opposite ? CROWD : 1;
        const k = (26 * ROOM ** 2 * both * c.round[i].w * c.round[j].w) / l ** 4;
        for (const [q, s] of [[i, 1], [j, -1]] as const) {
          // Only the sideways part turns the bond. The rest would just stretch it.
          const t = dot(e, u[q].d);
          const f: P3 = [e[0] - t * u[q].d[0], e[1] - t * u[q].d[1], e[2] - t * u[q].d[2]];
          push(c.round[q].n.f, f, (s * k) / u[q].l); push(c.at.f, f, (-s * k) / u[q].l);
        }
      }
    }
    for (const [i, a, b, j] of this.flats) {
      // The volume of the box these four atoms make. It's nothing when they're flat.
      const x = sub(i.p, a.p), y = sub(b.p, a.p), z = sub(j.p, a.p);
      const gi = cross(y, z), gj = cross(x, y), gb = cross(z, x), k = (-6 / ROOM ** 4) * dot(x, gi);
      push(i.f, gi, k); push(j.f, gj, k); push(b.f, gb, k);
      push(a.f, [gi[0] + gj[0] + gb[0], gi[1] + gj[1] + gb[1], gi[2] + gj[2] + gb[2]], -k);
    }
    for (const o of this.far) {
      const d = sub(o.b.p, o.a.p), l = Math.max(0.3, len(d));
      let k = 0;
      if (o.min) { if (l < o.min) k = (-90 * (o.min - l)) / l; } else if (l < 6 * ROOM) k = (-2.2 * ROOM ** 3) / l ** 3;
      if (k) { push(o.a.f, d, k); push(o.b.f, d, -k); }
    }
    if (this.loose) for (const n of this.nodes) if (n.kind === 'atom') push(n.f, n.p, -1.6);
    let fastest = 0;
    for (const n of this.nodes) {
      const s = len(n.f), cap = s > 400 ? 400 / s : 1;
      for (let k = 0; k < 3; k++) { n.v[k] = (n.v[k] + n.f[k] * cap * dt) * damp; n.p[k] += n.v[k] * dt; }
      fastest = Math.max(fastest, len(n.v));
    }
    return fastest;
  }

  /** Turn the whole thing a little, so that it lies across the view and not along it. Returns how far it turned. */
  face(eye: P3, k: number): number {
    const w: P3 = [0, 0, 0], l = len(eye) || 1, e: P3 = [eye[0] / l, eye[1] / l, eye[2] / l];
    let size = 1e-6;
    for (const n of this.nodes) if (n.kind !== 'pair') { push(w, cross(n.p, e), -k * dot(n.p, e)); size += dot(n.p, n.p); }
    for (const n of this.nodes) push(n.p, cross(w, n.p), 1 / size);
    return len(w) / size;
  }

  /** Keep the middle at the origin and write the positions back to the molecule. */
  settle() {
    const atoms = this.nodes.filter((n) => n.kind === 'atom');
    const c: P3 = [0, 0, 0];
    for (const a of atoms) push(c, a.p, 1 / atoms.length);
    for (const n of this.nodes) push(n.p, c, -1);
    atoms.forEach((n, i) => { this.mol.atoms[i].p = [...n.p]; });
  }

  /** How badly bonds are stretched and atoms squashed together. Near 0 is good; a tangle is well over 0.1. */
  strain(): number {
    let worst = 0;
    for (const s of this.springs) worst = Math.max(worst, Math.abs(len(sub(s.a.p, s.b.p)) / s.len - 1));
    for (const o of this.far) if (!o.min) worst = Math.max(worst, 1 - len(sub(o.a.p, o.b.p)) / (1.7 * ROOM));
    for (const [i, a, b, j] of this.flats) { const x = sub(i.p, a.p), y = sub(b.p, a.p), z = sub(j.p, a.p); worst = Math.max(worst, Math.abs(dot(x, cross(y, z))) / (4 * ROOM ** 3)); }
    return worst;
  }
}

/** Random numbers that come out the same each time, so a molecule always settles the same way. */
export function dice(seed: number) {
  let a = Math.floor(seed * 7919) + 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A rough first map: every pair of atoms about as far apart as the number of bonds between them suggests. */
function sketch(mol: Mol, rnd: () => number): P3[] {
  const away = steps(mol), n = mol.atoms.length, wide = 2 * n ** 0.6;
  const p = mol.atoms.map(() => [(rnd() - 0.5) * wide, (rnd() - 0.5) * wide, (rnd() - 0.5) * wide] as P3);
  for (let k = 0; k < 80; k++) for (let i = 0; i < n; i++) {
    const to: P3 = [0, 0, 0];
    let sum = 0;
    for (let j = 0; j < n; j++) {
      if (i === j || away[i][j] === Infinity) continue;
      const d = sub(p[i], p[j]), l = len(d) || 1e-6, w = away[i][j] ** -2, want = 1.9 * away[i][j] ** 0.85;
      push(to, p[j], w); push(to, d, (w * want) / l);
      sum += w;
    }
    if (sum) p[i] = [to[0] / sum, to[1] / sum, to[2] / sum];
  }
  return p;
}

/** Give a molecule its shape from nothing. Tries a few starts and keeps the least strained. */
export function fold(mol: Mol): Mol {
  let best: Mol | null = null, least = Infinity;
  for (let go = 1; go <= 40 && least > 0.09; go++) {
    const rnd = dice(go), start = sketch(mol, rnd);
    const m: Mol = { atoms: mol.atoms.map((a, i) => ({ el: a.el, q: a.q, p: start[i] })), bonds: mol.bonds };
    const body = new Body(m, rnd);
    for (let i = 0; i < 700; i++) if (body.step(0.02, i < 500 ? 0.93 : 0.85) < 0.001 && i > 200) break;
    body.settle();
    const s = body.strain();
    if (s < least) { least = s; best = m; }
  }
  return best!;
}

/** Turn a molecule so its longest side runs across the page and its thinnest faces you. */
export function lay(m: Mol): Mol {
  const p = m.atoms.map((a) => a.p!);
  const axis = (not?: P3): P3 => {
    let v: P3 = [0.61, 0.53, 0.59];
    for (let k = 0; k < 60; k++) {
      const w: P3 = [v[0] * 1e-4, v[1] * 1e-4, v[2] * 1e-4];
      for (const q of p) push(w, q, dot(q, v));
      if (not) push(w, not, -dot(w, not));
      const l = len(w) || 1;
      v = [w[0] / l, w[1] / l, w[2] / l];
    }
    return v;
  };
  const x = axis(), y = axis(x), z = cross(x, y);
  m.atoms.forEach((a, i) => { a.p = [dot(p[i], x), dot(p[i], y), dot(p[i], z)]; });
  return m;
}

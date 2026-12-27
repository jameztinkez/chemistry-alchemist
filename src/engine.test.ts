import { describe, expect, it } from 'vitest';
import { forms, pH } from './acid';
import { charge, formula, groups, links, mass, read, same, shapeAt, type Mol, type P3 } from './molecule';
import { Body, dice, fold } from './shape';

const angle = (m: Mol, a: number, c: number, b: number) => {
  const d = (i: number) => m.atoms[i].p!.map((x, k) => x - m.atoms[c].p![k]) as P3;
  const [x, y] = [d(a), d(b)], dot = x.reduce((s, v, k) => s + v * y[k], 0);
  return (Math.acos(Math.max(-1, Math.min(1, dot / Math.hypot(...x) / Math.hypot(...y)))) * 180) / Math.PI;
};
const anglesAt = (m: Mol, c: number) => {
  const n = links(m)[c].map((l) => l.to), out: number[] = [];
  n.forEach((a, i) => n.slice(i + 1).forEach((b) => out.push(angle(m, a, c, b))));
  return out.sort((x, y) => x - y);
};

describe('reading and counting', () => {
  it.each([
    ['O', 'H2O'], ['CCO', 'C2H6O'], ['[NH4+]', 'NH4^+'], ['[O-]S(=O)(=O)[O-]', 'SO4^2-'], ['CC(=O)OC1=CC=CC=C1C(=O)O', 'C9H8O4'],
    ['CN1C=NC2=C1C(=O)N(C)C(=O)N2C', 'C8H10N4O2'], ['FS(F)(F)(F)(F)F', 'F6S'], ['N', 'NH3'], ['[H][H]', 'H2'], ['OS(=O)(=O)O', 'H2SO4'], ['[Fe+3]', 'Fe^3+'], ['O=[O+][O-]', 'O3'],
  ])('%s is %s', (s, f) => expect(formula(read(s))).toBe(f));
  it('weighs', () => { expect(mass(read('O'))).toBeCloseTo(18.015, 2); expect(mass(read('CC(=O)OC1=CC=CC=C1C(=O)O'))).toBeCloseTo(180.16, 1); });
  it('adds up charge', () => expect(charge(read('[O-]C(=O)[O-]'))).toBe(-2));
});

describe('telling molecules apart', () => {
  it('ignores the order they were built in', () => expect(same(read('CCO'), read('OCC'))).toBe(true));
  it('tells isomers apart', () => { expect(same(read('CCO'), read('COC'))).toBe(false); expect(same(read('CCCC'), read('CC(C)C'))).toBe(false); });
  it('treats both ways of drawing benzene as one', () => expect(same(read('CC1=C(O)C=CC=C1'), read('CC1=CC=CC=C1O'))).toBe(true));
  it('tells 1,2 from 1,4 on a ring', () => expect(same(read('CC1=CC=CC=C1O'), read('CC1=CC=C(O)C=C1'))).toBe(false));
  it('tells one ring of six from two of three', () => expect(same(read('C1CCCCC1'), read('C1CC1C1CC1'))).toBe(false));
  it('minds charge', () => expect(same(read('[NH4+]'), read('C'))).toBe(false));
});

describe('families', () => {
  it.each<[string, string[]]>([
    ['CCO', ['alcohol']], ['CC(=O)O', ['carboxylic acid']], ['CC(=O)OCC', ['ester']], ['CC(=O)C', ['ketone']], ['CC=O', ['aldehyde']], ['NCC(=O)O', ['amine', 'carboxylic acid']],
    ['CC(=O)NC1=CC=C(O)C=C1', ['aromatic ring', 'amide', 'phenol']], ['CCC', ['alkane']], ['C=C', ['alkene']], ['C#N', ['nitrile']], ['O', []], ['COC', ['ether']], ['CC(=O)N', ['amide']], ['O=C=O', []],
  ])('%s', (s, g) => expect(groups(read(s)).sort()).toEqual([...g].sort()));
});

describe('shapes', () => {
  it.each<[string, string, number, number]>([
    ['O', 'bent', 104.5, 2], ['N', 'pyramid', 107, 1.5], ['C', 'tetrahedral', 109.5, 1], ['O=C=O', 'linear', 180, 3], ['[O-]C(=O)[O-]', 'flat', 120, 2],
    ['O=[O+][O-]', 'bent', 118, 3], ['[NH4+]', 'tetrahedral', 109.5, 1], ['[OH3+]', 'pyramid', 107, 1.5], ['OO', 'bent', 104.5, 6],
  ])('%s is %s', (s, name, deg, tol) => {
    const m = read(s), c = m.atoms.findIndex((_, i) => links(m)[i].length > 1);
    expect(shapeAt(m, c)?.name).toContain(name);
    for (const a of anglesAt(fold(m), c)) expect(Math.abs(a - deg)).toBeLessThan(tol);
  });
  it('gives sulfur hexafluoride 90° corners', () => {
    const m = read('FS(F)(F)(F)(F)F');
    for (const a of anglesAt(fold(m), 1)) expect(Math.min(Math.abs(a - 90), Math.abs(a - 180))).toBeLessThan(3);
  });
  // Crowded atoms can get stuck in the wrong arrangement, so try many starts. Angles are smallest to largest.
  it.each<[string, string, string, number[], number]>([
    ['xenon tetrafluoride', 'F[Xe](F)(F)F', 'square planar', [90, 90, 90, 90, 180, 180], 4],
    ['xenon difluoride', 'F[Xe]F', 'linear', [180], 4],
    ['sulfur tetrafluoride', 'FS(F)(F)F', 'see-saw', [88, 88, 88, 88, 110, 175], 12],
    ['phosphorus pentachloride', 'ClP(Cl)(Cl)(Cl)Cl', 'trigonal bipyramidal', [90, 90, 90, 90, 90, 90, 120, 120, 120, 180], 5],
    ['sulfur hexafluoride', 'FS(F)(F)(F)(F)F', 'octahedral', [...Array(12).fill(90), 180, 180, 180], 4],
  ])('%s is right from any start', (_, s, name, want, tol) => {
    expect(shapeAt(read(s), 1)?.name).toBe(name);
    for (let seed = 1; seed <= 40; seed++) {
      const m = read(s), body = new Body(m, dice(seed));
      for (let i = 0; i < 1500; i++) body.step(0.02, 0.93);
      body.settle();
      anglesAt(m, 1).forEach((a, i) => expect(Math.abs(a - want[i]), `start ${seed}: ${anglesAt(m, 1).map(Math.round)}`).toBeLessThan(tol));
    }
  });
  const height = (m: Mol, r: number[]) => Math.max(...r.map((_, k) => { // how far a ring is from flat
    const p = [0, 1, 2, 3].map((j) => m.atoms[r[(k + j) % r.length]].p!), d = (a: P3, b: P3) => a.map((x, i) => x - b[i]) as P3;
    const [x, y, z] = [d(p[0], p[1]), d(p[2], p[1]), d(p[3], p[1])];
    return Math.abs(x[0] * (y[1] * z[2] - y[2] * z[1]) + x[1] * (y[2] * z[0] - y[0] * z[2]) + x[2] * (y[0] * z[1] - y[1] * z[0]));
  }));
  it('makes benzene flat and cyclohexane puckered', () => {
    expect(height(fold(read('C1=CC=CC=C1')), [0, 1, 2, 3, 4, 5])).toBeLessThan(0.15);
    expect(height(fold(read('C1CCCCC1')), [0, 1, 2, 3, 4, 5])).toBeGreaterThan(0.6);
  });
  it.each(['CC(=O)OC1=CC=CC=C1C(=O)O', 'CN1C=NC2=C1C(=O)N(C)C(=O)N2C', 'OCC1OC(O)C(O)C(O)C1O'])('folds %s without tangles', (s) => {
    const t = performance.now(), m = fold(read(s));
    expect(new Body(m).strain()).toBeLessThan(0.12);
    console.log(s, new Body(m).strain().toFixed(3), `${(performance.now() - t).toFixed(0)} ms`);
  });
});

describe('pH', () => {
  it('strong acid and base', () => {
    expect(pH({ litres: 1, minus: 0.001 })).toBeCloseTo(3, 3);
    expect(pH({ litres: 1, plus: 0.01 })).toBeCloseTo(12, 3);
    expect(pH({ litres: 1 })).toBeCloseTo(7, 3);
  });
  it('0.1 M ethanoic acid is 2.88', () => expect(pH({ litres: 1, weak: [{ mol: 0.1, pKa: [4.76], q: 0 }] })).toBeCloseTo(2.88, 1));
  it('equal amounts give the pKa', () => expect(pH({ litres: 0.5, plus: 0.05, weak: [{ mol: 0.1, pKa: [4.76], q: 0 }] })).toBeCloseTo(4.76, 2));
  it('halfway, half of it has let go', () => expect(forms([4.76], 4.76)).toEqual([0.5, 0.5]));
});

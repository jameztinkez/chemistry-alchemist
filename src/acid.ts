// The pH of a mixture, from first principles: find the H⁺ concentration that makes all the charges cancel.

export const KW = 1e-14; // [H⁺][OH⁻] in water at 25 °C

/** An acid that lets go of H⁺ in steps. `q` is its charge before it has lost any. */
export interface Weak { mol: number; pKa: number[]; q: number }
export interface Mix {
  litres: number;
  /** Moles of positive charge that only watches, such as Na⁺ from sodium hydroxide or a sodium salt. */
  plus?: number;
  /** Moles of negative charge that only watches, such as Cl⁻ from hydrochloric acid. */
  minus?: number;
  weak?: Weak[];
}

/** The share of an acid in each form at this pH, from "nothing lost" to "all lost". */
export function forms(pKa: number[], pH: number): number[] {
  const parts = [1];
  for (const k of pKa) parts.push(parts.at(-1)! * 10 ** (pH - k));
  const sum = parts.reduce((a, b) => a + b);
  return parts.map((p) => p / sum);
}
export const meanCharge = (w: { pKa: number[]; q: number }, pH: number) => forms(w.pKa, pH).reduce((s, f, i) => s + f * (w.q - i), 0);

export function pH(m: Mix): number {
  const extra = (x: number) => {
    const h = 10 ** -x;
    let q = h - KW / h + ((m.plus ?? 0) - (m.minus ?? 0)) / m.litres;
    for (const w of m.weak ?? []) q += (w.mol / m.litres) * meanCharge(w, x);
    return q;
  };
  // The total charge only ever falls as pH rises, so halving the gap always finds the answer.
  let lo = -2, hi = 16;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (extra(mid) > 0) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

const STOPS: [number, [number, number, number]][] = [
  [0, [200, 30, 50]], [2, [226, 54, 46]], [4, [240, 126, 40]], [5.5, [246, 178, 44]], [6.5, [222, 204, 50]], [7, [104, 178, 74]],
  [8, [44, 156, 112]], [9.5, [32, 128, 168]], [11, [44, 92, 184]], [12.5, [84, 62, 168]], [14, [74, 30, 118]],
];
/** The colour universal indicator turns. */
export function indicator(pH: number): string {
  const x = Math.min(14, Math.max(0, pH));
  const i = Math.max(1, STOPS.findIndex(([s]) => s >= x));
  const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], k = (x - a) / (b - a);
  return `rgb(${ca.map((c, j) => Math.round(c + (cb[j] - c) * k)).join(' ')})`;
}

// The elements the game uses. Sizes are covalent radii in ångströms (1 Å is a ten-billionth of a metre).

export interface Element {
  z: number;
  sym: string;
  name: string;
  /** Mass of one mole of atoms, in grams. */
  mass: number;
  /** How many bonds it makes when it has no charge, usual number first. Empty for metals, which the bench doesn't bond. */
  bonds: number[];
  /** Electrons in the outer shell. */
  outer: number;
  r: number;
  /** Size of the ball in the picture. */
  ball: number;
  colour: string;
}

const E = (z: number, sym: string, name: string, mass: number, bonds: number[], outer: number, r: number, ball: number, colour: string): Element =>
  ({ z, sym, name, mass, bonds, outer, r, ball: ball * (bonds.length ? 0.88 : 1), colour });

export const ELEMENTS: Record<string, Element> = Object.fromEntries([
  E(1, 'H', 'hydrogen', 1.008, [1], 1, 0.31, 0.3, '#ffffff'),
  E(5, 'B', 'boron', 10.81, [3], 3, 0.84, 0.42, '#f3b69c'),
  E(6, 'C', 'carbon', 12.011, [4], 4, 0.76, 0.42, '#4d5561'),
  E(7, 'N', 'nitrogen', 14.007, [3], 5, 0.71, 0.42, '#3f6fe0'),
  E(8, 'O', 'oxygen', 15.999, [2], 6, 0.66, 0.42, '#e2382f'),
  E(9, 'F', 'fluorine', 18.998, [1], 7, 0.57, 0.38, '#a8e05a'),
  E(11, 'Na', 'sodium', 22.99, [], 1, 1.02, 0.55, '#b98be8'),
  E(12, 'Mg', 'magnesium', 24.305, [], 2, 0.72, 0.5, '#7fc97a'),
  E(13, 'Al', 'aluminium', 26.982, [], 3, 0.54, 0.48, '#c3ccd6'),
  E(14, 'Si', 'silicon', 28.085, [4], 4, 1.11, 0.5, '#d9b98c'),
  E(15, 'P', 'phosphorus', 30.974, [3, 5], 5, 1.07, 0.5, '#f2933a'),
  E(16, 'S', 'sulfur', 32.06, [2, 4, 6], 6, 1.05, 0.5, '#f5d327'),
  E(17, 'Cl', 'chlorine', 35.45, [1], 7, 1.02, 0.48, '#35b54a'),
  E(19, 'K', 'potassium', 39.098, [], 1, 1.38, 0.6, '#a86fd6'),
  E(20, 'Ca', 'calcium', 40.078, [], 2, 1.0, 0.56, '#8fd0c0'),
  E(25, 'Mn', 'manganese', 54.938, [7], 7, 1.19, 0.52, '#a46bc2'),
  E(26, 'Fe', 'iron', 55.845, [], 8, 0.78, 0.52, '#d9703a'),
  E(29, 'Cu', 'copper', 63.546, [], 11, 0.73, 0.52, '#d08a4e'),
  E(35, 'Br', 'bromine', 79.904, [1], 7, 1.2, 0.5, '#a5402d'),
  E(47, 'Ag', 'silver', 107.868, [], 11, 1.15, 0.56, '#cdd3da'),
  E(53, 'I', 'iodine', 126.904, [1], 7, 1.39, 0.54, '#7a3fa0'),
  E(54, 'Xe', 'xenon', 131.293, [2, 4, 6], 8, 1.4, 0.55, '#5bb7c9'),
].map((e) => [e.sym, e]));

export const el = (sym: string): Element => {
  const e = ELEMENTS[sym];
  if (!e) throw new Error(`No such element: ${sym}`);
  return e;
};

// The ions that make salts.
import { charge, read } from './molecule';

export interface Ion { key: string; name: string; smiles: string; q: number; colour: string }
const I = (key: string, name: string, smiles: string, colour: string): [string, Ion] => [key, { key, name, smiles, q: charge(read(smiles)), colour }];

export const IONS: Record<string, Ion> = Object.fromEntries([
  I('Na^+', 'sodium', '[Na+]', '#b98be8'), I('Mg^2+', 'magnesium', '[Mg+2]', '#7fc97a'), I('Ca^2+', 'calcium', '[Ca+2]', '#8fd0c0'), I('Al^3+', 'aluminium', '[Al+3]', '#c3ccd6'),
  I('Fe^2+', 'iron(II)', '[Fe+2]', '#9ec27f'), I('Fe^3+', 'iron(III)', '[Fe+3]', '#d9703a'), I('NH4^+', 'ammonium', '[NH4+]', '#86a6ee'),
  I('Cl^-', 'chloride', '[Cl-]', '#35b54a'), I('F^-', 'fluoride', '[F-]', '#a8e05a'), I('O^2-', 'oxide', '[O-2]', '#e2382f'), I('OH^-', 'hydroxide', '[OH-]', '#ef7d76'),
  I('NO3^-', 'nitrate', '[O-][N+](=O)[O-]', '#7f9ff0'), I('CO3^2-', 'carbonate', '[O-]C(=O)[O-]', '#8b929d'), I('SO4^2-', 'sulfate', '[O-]S(=O)(=O)[O-]', '#f5d327'), I('PO4^3-', 'phosphate', '[O-]P(=O)([O-])[O-]', '#f2933a'),
]);

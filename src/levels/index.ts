import acids from './acids';
import chains from './chains';
import first from './first';
import great from './great';
import groups from './groups';
import reactions from './reactions';
import salts from './salts';
import shapes from './shapes';
import type { Level } from './types';

/** Each branch wears the colour of a real compound. */
export const BRANCHES = [
  { id: 'first', title: 'First bonds', about: 'Three small molecules that everything else grows from.', colour: '#5b1c6e', of: 'permanganate purple' },
  { id: 'shapes', title: 'Shapes', about: 'Lone pairs, charges and molecules that bend.', colour: '#8a6a00', of: 'sulfur yellow' },
  { id: 'chains', title: 'Carbon chains', about: 'Chains, branches and rings: the bones of organic chemistry.', colour: '#3d4653', of: 'graphite' },
  { id: 'groups', title: 'Working groups', about: 'The parts that make a vinegar, a perfume or a protein.', colour: '#b8430f', of: 'dichromate orange' },
  { id: 'acids', title: 'Acids and buffers', about: 'pH, from sour to steady.', colour: '#b3204f', of: 'litmus red' },
  { id: 'salts', title: 'Salts and crystals', about: 'Opposite charges, locked together.', colour: '#1166a8', of: 'copper sulfate blue' },
  { id: 'reactions', title: 'Reactions', about: 'Every atom that goes in has to come out.', colour: '#1c7550', of: 'malachite green' },
  { id: 'great', title: 'The great work', about: 'Read a real chemist’s drawing, and build a medicine.', colour: '#5b1c6e', of: 'permanganate purple' },
];

export const LEVELS: Level[] = [...first, ...shapes, ...chains, ...groups, ...acids, ...salts, ...reactions, ...great];
export const levelById = (id: string): Level => LEVELS.find((l) => l.id === id)!;
export type { Level };

import { branch, type Balance } from './types';

/** Every substance in the equations, and how its atoms are joined. A dot separates ions. */
export const SPECIES: Record<string, { smiles: string; name: string }> = {
  H2: { smiles: '[H][H]', name: 'hydrogen' }, O2: { smiles: 'O=O', name: 'oxygen' }, H2O: { smiles: 'O', name: 'water' },
  N2: { smiles: 'N#N', name: 'nitrogen' }, NH3: { smiles: 'N', name: 'ammonia' }, CH4: { smiles: 'C', name: 'methane' }, CO2: { smiles: 'O=C=O', name: 'carbon dioxide' },
  CO: { smiles: '[C-]#[O+]', name: 'carbon monoxide' }, C4H10: { smiles: 'CCCC', name: 'butane' },
  C6H12O6: { smiles: 'OCC1OC(O)C(O)C(O)C1O', name: 'glucose' }, C2H5OH: { smiles: 'CCO', name: 'ethanol' },
  Fe: { smiles: '[Fe]', name: 'iron' }, Fe2O3: { smiles: '[Fe+3].[Fe+3].[O-2].[O-2].[O-2]', name: 'iron(III) oxide' },
  Cu: { smiles: '[Cu]', name: 'copper' }, Ag: { smiles: '[Ag]', name: 'silver' },
  AgNO3: { smiles: '[Ag+].[O-][N+](=O)[O-]', name: 'silver nitrate' }, 'Cu(NO3)2': { smiles: '[Cu+2].[O-][N+](=O)[O-].[O-][N+](=O)[O-]', name: 'copper(II) nitrate' },
  'MnO4^-': { smiles: '[O-][Mn](=O)(=O)=O', name: 'permanganate' }, 'H^+': { smiles: '[H+]', name: 'hydrogen ion' },
  'Fe^2+': { smiles: '[Fe+2]', name: 'iron(II)' }, 'Fe^3+': { smiles: '[Fe+3]', name: 'iron(III)' }, 'Mn^2+': { smiles: '[Mn+2]', name: 'manganese(II)' },
};

export default branch<Balance>('reactions', 'balance', 'co2', [
  {
    id: 'rocket', title: 'Rocket fuel', stars: 1, left: ['H2', 'O2'], right: ['H2O'], answer: [2, 1, 2],
    mission: 'Hydrogen burns in oxygen to make water. Balance it, so that no atom appears or vanishes.',
    hints: ['Oxygen comes in twos, but each water holds only one.', 'So make two waters. How many hydrogens is that?'],
    why: 'Atoms never appear or vanish in a reaction; they only change partners. The big numbers say how many of each molecule you need. The small ones are part of the molecule, so you can’t change them.',
    quiz: {
      ask: 'Why not balance it by writing {H2O2}?',
      right: { text: 'That’s a different substance', why: '{H2O2} is hydrogen peroxide, a bleach. Changing a small number changes what you’ve made.' },
      wrong: [{ text: 'It has too many atoms', why: 'It would balance perfectly well. It just isn’t water.' }, { text: 'You could, it’s the same thing', why: 'Try building both in the Lab. They’re quite different molecules.' }],
    },
  },
  {
    id: 'burn', title: 'Blue flame', stars: 1, left: ['CH4', 'O2'], right: ['CO2', 'H2O'], answer: [1, 2, 1, 2],
    mission: 'Methane burns on a gas cooker. Balance it.',
    hints: ['Do carbon first, then hydrogen, and leave oxygen for last.', 'Four hydrogens make two waters.', 'Now count the oxygens on the right.'],
    why: 'Leaving oxygen until last works for nearly all burning, because {O2} is on its own: changing it upsets nothing else.',
    quiz: {
      ask: 'With too little oxygen, what dangerous gas can form instead?',
      right: { text: 'Carbon monoxide', why: '{CO} needs only half as much oxygen. It has no smell, which is why homes need alarms for it.' },
      wrong: [{ text: 'Ammonia', why: 'That needs nitrogen from somewhere, and it isn’t made by burning.' }, { text: 'Chlorine', why: 'There’s no chlorine here to begin with.' }],
    },
  },
  {
    id: 'haber', title: 'Bread from air', stars: 2, left: ['N2', 'H2'], right: ['NH3'], answer: [1, 3, 2],
    mission: 'The Haber process turns air into fertiliser, and helps to feed about half the world. Balance it.',
    hints: ['Nitrogen comes in twos, so you need two ammonias.', 'That’s six hydrogens.'],
    why: 'Four molecules of gas become two, so squeezing the gases pushes the reaction towards ammonia. Factories use around 200 times normal air pressure, with iron to speed it up.',
    quiz: {
      ask: 'How many molecules of {H2} go with 10 of {N2}?',
      right: { text: '30', why: 'Three for every nitrogen.' },
      wrong: [{ text: '10', why: 'The big numbers are a recipe: 1 to 3, not 1 to 1.' }, { text: '20', why: 'You’d make 20 ammonias, but you need 30 hydrogens.' }],
    },
  },
  {
    id: 'furnace', title: 'Iron from stone', stars: 2, left: ['Fe2O3', 'CO'], right: ['Fe', 'CO2'], answer: [1, 3, 2, 3],
    mission: 'In a blast furnace, carbon monoxide pulls the oxygen out of iron ore. Balance it.',
    hints: ['Each {CO} can carry off just one oxygen.', 'There are three oxygens to carry off.'],
    why: 'The iron ions gain electrons and become metal: that’s reduction. The carbon loses its hold on some: that’s oxidation. Always together, so it’s called redox.',
    quiz: {
      ask: 'What happens to {Fe^3+} when it becomes iron metal?',
      right: { text: 'It gains 3 electrons', why: 'Reduction is gain. OIL RIG: oxidation is loss, reduction is gain.' },
      wrong: [{ text: 'It loses 3 electrons', why: 'It’s already short of three. It has to get them back.' }, { text: 'It gains 3 protons', why: 'Protons never move in a chemical reaction. That would make it a different element.' }],
    },
  },
  {
    id: 'butane', title: 'The odd one out', stars: 3, left: ['C4H10', 'O2'], right: ['CO2', 'H2O'], answer: [2, 13, 8, 10],
    mission: 'Butane burns in a camping stove. Balance it. Something will come out odd.',
    hints: ['Start with one butane: 4{CO2} and 5{H2O}. That’s 13 oxygens.', '13 is odd and oxygen comes in twos.', 'Double everything.'],
    why: 'When you need half a molecule of oxygen, double the lot. 6½ × 2 = 13.',
    quiz: {
      ask: 'You balance an equation as 4, 6 → 2, 8. What should you do?',
      right: { text: 'Halve it, to 2, 3 → 1, 4', why: 'It’s balanced, but we use the smallest whole numbers.' },
      wrong: [{ text: 'Leave it', why: 'It’s balanced, but not in its simplest form.' }, { text: 'Divide by 4', why: 'Then you’d have one and a half of something.' }],
    },
  },
  {
    id: 'leaf', title: 'What a leaf does', stars: 3, left: ['CO2', 'H2O'], right: ['C6H12O6', 'O2'], answer: [6, 6, 1, 6],
    mission: 'Sunlight lets a leaf turn air and water into sugar. Balance photosynthesis.',
    hints: ['One glucose needs six carbons.', 'And twelve hydrogens, which is six waters.', 'Now count the oxygens on the left, take away glucose’s six, and halve what’s left.'],
    why: 'Run it backwards and it’s breathing: glucose and oxygen in, carbon dioxide and water out. The energy that came from sunlight comes out again.',
    quiz: {
      ask: 'Where do most of the atoms in a tree come from?',
      right: { text: 'The air', why: 'All of its carbon, and most of its oxygen, came from {CO2}.' },
      wrong: [{ text: 'The soil', why: 'Only a small part: minerals such as nitrogen and potassium. The rest is air and water.' }, { text: 'Sunlight', why: 'Light brings energy, not atoms.' }],
    },
  },
  {
    id: 'silver', title: 'Grow a silver tree', stars: 4, left: ['Cu', 'AgNO3'], right: ['Cu(NO3)2', 'Ag'], answer: [1, 2, 1, 2],
    mission: 'Alchemists called this Diana’s tree. Copper goes into silver nitrate and silver crystals grow on it. Balance it.',
    hints: ['Treat {NO3} as one lump: it doesn’t change.', 'Two {NO3} on the right need two {AgNO3} on the left.'],
    why: 'Each copper gives up two electrons and each silver ion takes one, so it’s one copper to two silvers. The solution slowly turns blue as copper ions go in.',
    quiz: {
      ask: 'Would a silver wire in copper nitrate grow copper crystals?',
      right: { text: 'No, silver holds its electrons more tightly', why: 'Copper gives electrons to silver, not the other way round.' },
      wrong: [{ text: 'Yes, it works both ways', why: 'Only one way runs by itself: the more reactive metal ends up as ions.' }, { text: 'Yes, but slower', why: 'It wouldn’t go at all without a battery to push it.' }],
    },
  },
  {
    id: 'permanganate', title: 'The purple test', stars: 5, left: ['MnO4^-', 'Fe^2+', 'H^+'], right: ['Mn^2+', 'Fe^3+', 'H2O'], answer: [1, 5, 8, 1, 5, 4],
    mission: 'Purple permanganate fades as it turns iron(II) into iron(III). Balance the atoms and the charge.',
    hints: ['One {MnO4^-} has four oxygens, so it makes four waters. How many {H^+} is that?', 'Manganese goes from +7 to +2, so it takes five electrons.', 'Each iron gives one electron, so you need five irons.'],
    why: 'Count the electrons first: five taken, five given. Then the atoms fall into place. Chemists drip this in until the purple stops fading, and that tells them how much iron there was.',
    quiz: {
      ask: 'What is the total charge on each side?',
      right: { text: '17+', why: 'Left: −1 + 10 + 8. Right: 2 + 15. They have to match, but they needn’t be zero.' },
      wrong: [{ text: '0', why: 'The two sides have to match, but they don’t have to be neutral. Other ions in the beaker cancel it.' }, { text: '19+', why: 'Don’t forget that permanganate is 1−.' }],
    },
  },
]);

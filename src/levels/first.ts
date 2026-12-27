import { branch, type Build } from './types';

export default branch<Build>('first', 'build', null, [
  {
    id: 'hydrogen', title: 'The smallest molecule', stars: 1,
    mission: 'Build hydrogen gas, {H2}: two hydrogen atoms sharing one bond.',
    tray: ['H'], targets: ['[H][H]'], names: ['hydrogen'],
    hints: ['Press the H tile to put an atom on the bench.', 'The purple ring is a bond that hasn’t been used yet. Hydrogen has just one.', 'Tap the ring to join a second hydrogen there.'],
    why: 'A bond is a pair of electrons shared by two atoms. Each hydrogen brings one electron, so they can share one pair.',
    quiz: {
      ask: 'What is the stick between the two atoms?',
      right: { text: 'A shared pair of electrons', why: 'Both atoms are pulled towards the same two electrons, and that holds them together.' },
      wrong: [
        { text: 'A tiny solid rod', why: 'The stick is only how we draw it. There’s nothing solid there, just electrons.' },
        { text: 'A third atom', why: 'There are only two atoms in {H2}.' },
      ],
    },
  },
  {
    id: 'water', title: 'Water', stars: 1,
    mission: 'Build water, {H2O}.',
    tray: ['H', 'O'], targets: ['O'], names: ['water'],
    near: [['OO', 'That’s hydrogen peroxide, which is a bleach. Water has just one oxygen.']],
    hints: ['Oxygen makes 2 bonds, so it has two rings to fill.', 'Put the oxygen down first, then a hydrogen on each of its rings.'],
    why: 'Look at the bend. The dots on oxygen are two lone pairs: electrons it isn’t sharing. They push the bonds together, so water is bent at 104.5° and not straight.',
    quiz: {
      ask: 'Why is water bent and not straight?',
      right: { text: 'Lone pairs on oxygen push the bonds down', why: 'Two bonds and two lone pairs all keep apart from each other, and the pairs take up the most room.' },
      wrong: [
        { text: 'The hydrogens attract each other', why: 'They push each other apart if anything. The bend comes from oxygen’s lone pairs.' },
        { text: 'Gravity pulls the hydrogens down', why: 'Gravity is far too weak to matter to a molecule.' },
      ],
    },
  },
  {
    id: 'co2', title: 'The fizz', stars: 1,
    mission: 'Build carbon dioxide, {CO2}: the gas that makes drinks fizzy.',
    tray: ['H', 'C', 'O'], targets: ['O=C=O'], names: ['carbon dioxide'],
    hints: ['Carbon makes 4 bonds and oxygen makes 2. Two single bonds aren’t enough.', 'Tap a bond to turn it into a double bond.', 'Put an oxygen on each side of the carbon, then make both bonds double.'],
    why: 'Atoms can share more than one pair. Here carbon shares two pairs with each oxygen. It has no lone pairs, so the two sides sit straight across from each other.',
    quiz: {
      ask: 'Carbon dioxide is straight but water is bent. What’s different?',
      right: { text: 'The middle atom has no lone pairs', why: 'All of carbon’s outer electrons are in bonds, so nothing pushes the two sides out of line.' },
      wrong: [
        { text: 'Double bonds are always straight', why: 'Ozone and sulfur dioxide have double bonds and both are bent, because their middle atom has a lone pair.' },
        { text: 'Carbon is heavier than oxygen', why: 'It’s lighter, and weight doesn’t set the shape. Electrons do.' },
      ],
    },
  },
]);

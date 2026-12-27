import { branch, type Build } from './types';

export default branch<Build>('chains', 'build', 'co2', [
  {
    id: 'propane', title: 'Camping gas', stars: 1,
    mission: 'Build propane, {C3H8}: three carbons in a row, with hydrogen everywhere else.',
    tray: ['H', 'C', 'O'], targets: ['CCC'], names: ['propane'], fill: true,
    hints: ['Join three carbons first.', 'Press Fill with H to finish every empty bond at once.'],
    why: 'Carbon’s trick is joining to itself. Chains with only single bonds are called alkanes, and they follow {C_(n)H_(2n+2)}. Meth-, eth-, prop- and but- mean 1, 2, 3 and 4 carbons.',
    quiz: {
      ask: 'An alkane has 8 carbons. How many hydrogens does it have?',
      right: { text: '18', why: 'Twice 8 is 16, plus one more for each end of the chain.' },
      wrong: [{ text: '16', why: 'Each carbon has two, but the two ends have one extra each.' }, { text: '32', why: 'Four each would leave no bonds to hold the carbons together.' }],
    },
  },
  {
    id: 'ethene', title: 'The ripener', stars: 2,
    mission: 'Build ethene, {C2H4}. Bananas give it off to ripen each other.',
    tray: ['H', 'C', 'O'], targets: ['C=C'], names: ['ethene'], fill: true,
    near: [['CC', 'That’s ethane, {C2H6}. It has too many hydrogens. What could use up two bonds?']],
    hints: ['Two carbons and only four hydrogens means the carbons share more.', 'Tap the bond between the carbons to make it double.'],
    why: 'The -ene ending means a C=C double bond. The molecule is flat and can’t twist about that bond. Open the double bond and thousands of these link up into polythene.',
    quiz: {
      ask: 'What can a C–C single bond do that a C=C double bond can’t?',
      right: { text: 'Spin round freely', why: 'Twisting a double bond would mean breaking half of it.' },
      wrong: [{ text: 'Join two carbons', why: 'Both of them do that.' }, { text: 'Hold hydrogens on the carbons', why: 'The carbons in both have hydrogens.' }],
    },
  },
  {
    id: 'ethyne', title: 'The hottest flame', stars: 2,
    mission: 'Build ethyne, {C2H2}. Burnt in oxygen, it’s hot enough to weld steel.',
    tray: ['H', 'C', 'N'], targets: ['C#C'], names: ['ethyne'], fill: true,
    hints: ['One hydrogen on each carbon leaves three bonds to share.', 'Make the bond between the carbons triple.'],
    why: 'The -yne ending means a triple bond. Each carbon has just two neighbours, so the whole molecule is a straight line. Welders call it acetylene.',
    quiz: {
      ask: 'Which has the shortest bond between its carbons?',
      right: { text: 'Ethyne', why: 'More shared electrons pull the atoms closer: about 1.20 Å, against 1.34 and 1.54.' },
      wrong: [{ text: 'Ethane', why: 'A single bond is the longest of the three.' }, { text: 'They’re all the same', why: 'Try building all three. The more bonds, the closer the atoms.' }],
    },
  },
  {
    id: 'isobutane', title: 'Same atoms, new shape', stars: 2,
    mission: 'Butane, {C4H10}, is four carbons in a row. Build the other molecule with the same formula.',
    tray: ['H', 'C', 'O'], targets: ['CC(C)C'], names: ['2-methylpropane'], fill: true,
    near: [['CCCC', 'That’s butane itself, however you bend it. The carbons can’t all be in one line this time.']],
    hints: ['It needs a branch.', 'Make a chain of three carbons, then put the fourth on the middle one.'],
    why: 'Molecules with the same formula joined up differently are isomers. This one boils at −12 °C and butane at −1 °C, because a ball-shaped molecule has less surface to cling with.',
    quiz: {
      ask: 'What has to be the same in two isomers?',
      right: { text: 'The number of each kind of atom', why: 'Same formula, different arrangement.' },
      wrong: [{ text: 'The boiling point', why: 'It’s usually different, because the shape is.' }, { text: 'The order the atoms are joined in', why: 'If that were the same too, they’d be the same molecule.' }],
    },
  },
  {
    id: 'cyclohexane', title: 'Close the loop', stars: 3,
    mission: 'Build cyclohexane, {C6H12}: six carbons in a ring, all with single bonds.',
    tray: ['H', 'C', 'O'], targets: ['C1CCCCC1'], names: ['cyclohexane'], fill: true,
    hints: ['Make a chain of six carbons.', 'To close it, drag from the first carbon to the last.', 'Then fill with hydrogen.'],
    why: 'It isn’t flat. A flat six-sided ring would need 120° corners, and carbon likes 109.5°, so the ring puckers.',
    quiz: {
      ask: 'Hexane is {C6H14} but cyclohexane is {C6H12}. Where did two hydrogens go?',
      right: { text: 'The two ends joined to each other instead', why: 'Every ring costs two hydrogens, and so does every double bond.' },
      wrong: [{ text: 'There’s a double bond', why: 'That would cost two as well, but every bond here is single.' }, { text: 'It has fewer carbons', why: 'They both have six.' }],
    },
  },
  {
    id: 'pentanes', title: 'Find all three', stars: 3,
    mission: 'There are exactly three molecules with the formula {C5H12}. Build them all.',
    tray: ['H', 'C'], targets: ['CCCCC', 'CCC(C)C', 'CC(C)(C)C'], names: ['pentane', '2-methylbutane', '2,2-dimethylpropane'], all: true, fill: true,
    near: [['C1CCCC1', 'A ring has two hydrogens too few.']],
    hints: ['Start with all five in a row.', 'Next, four in a row with one branch.', 'Last, one carbon in the middle joined to the other four.'],
    why: 'The number of isomers shoots up with size. {C10H22} has 75, and {C20H42} has 366,319. That’s part of why there are millions of carbon compounds.',
    quiz: {
      ask: 'You put the branch on the second carbon from the left, and a friend puts it second from the right. What have you got?',
      right: { text: 'The same molecule', why: 'Turn one round and it’s the other. What counts is what’s joined to what.' },
      wrong: [{ text: 'Two isomers', why: 'Flip one over and they match exactly.' }, { text: 'Two different formulas', why: 'Both are {C5H12}.' }],
    },
  },
  {
    id: 'benzene', title: 'The snake’s dream', stars: 4,
    mission: 'Build benzene, {C6H6}. Kekulé said the answer came to him in a dream of a snake biting its tail.',
    tray: ['H', 'C', 'O'], targets: ['C1=CC=CC=C1'], names: ['benzene'], fill: true,
    hints: ['Six carbons in a ring, with one hydrogen each.', 'Each carbon needs 4 bonds. It has two in the ring and one to hydrogen, so it’s one short.', 'Go round making every other bond double.'],
    why: 'The doubles aren’t really in fixed places. Six electrons are shared round the whole ring, so every bond is the same length and the ring is flat. Rings like this are called aromatic.',
    quiz: {
      ask: 'Single C–C bonds are 1.54 Å and doubles 1.34 Å. What would you measure in benzene?',
      right: { text: 'All six about 1.39 Å', why: 'In between, because the electrons are shared evenly.' },
      wrong: [{ text: 'Three of 1.54 and three of 1.34', why: 'That’s what the drawing suggests, but X-rays show six equal sides.' }, { text: 'All six 1.54 Å', why: 'Then there would be no double bonding at all.' }],
    },
  },
]);

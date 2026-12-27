import { branch, type Build } from './types';

export default branch<Build>('great', 'build', 'glycine', [
  {
    id: 'dipeptide', title: 'Link two bricks', stars: 4,
    mission: 'Two glycines have joined and lost a water. Read the skeletal formula and build glycylglycine, {C4H8N2O3}.',
    tray: ['H', 'C', 'N', 'O'], targets: ['NCC(=O)NCC(=O)O'], names: ['glycylglycine'], fill: true,
    card: [[0, 0], [0.87, 0.5], [1.73, 0], [1.73, -1], [2.6, 0.5], [3.46, 0], [4.33, 0.5], [4.33, 1.5], [5.2, 0]],
    hints: ['In a skeletal formula every corner is a carbon, and hydrogens on carbon aren’t drawn.', 'Build the backbone first: N–C–C–N–C–C.', 'The third atom along has a double-bonded oxygen. The last carbon is an acid.'],
    why: 'The new –CO–NH– link is a peptide bond. The nitrogen’s lone pair spreads into the C=O, so the link is flat and stiff. That stiffness helps proteins fold into exact shapes.',
    quiz: {
      ask: 'The nitrogen in the link has three neighbours and a lone pair. Why isn’t it a pyramid, like ammonia?',
      right: { text: 'Its lone pair is shared with the C=O', why: 'A lone pair that spreads into a double bond next door no longer pushes the others down.' },
      wrong: [{ text: 'Carbon is bigger than hydrogen', why: 'Amines with carbon on them are still pyramids.' }, { text: 'It has a + charge', why: 'It’s neutral here.' }],
    },
  },
  {
    id: 'paracetamol', title: 'Headache cure', stars: 5,
    mission: 'Read the skeletal formula and build paracetamol, {C8H9NO2}. The ring is there to start you off.',
    tray: ['H', 'C', 'N', 'O'], targets: ['CC(=O)NC1=CC=C(O)C=C1'], names: ['paracetamol'], fill: true, start: 'C1=CC=CC=C1',
    card: [[-3.5, 0.87], [-2.5, 0.87], [-2, 1.73], [-2, 0], [-1, 0], [-0.5, 0.87], [0.5, 0.87], [1, 0], [2, 0], [0.5, -0.87], [-0.5, -0.87]],
    near: [['CC(=O)NC1=CC=CC=C1O', 'So close! The two groups are next to each other. They should be on opposite sides of the ring.'], ['CC(=O)NC1=CC=CC(O)=C1', 'So close! Count three carbons round the ring, so the groups are exactly opposite.']],
    hints: ['Put an oxygen on one ring carbon and a nitrogen on the one directly opposite.', 'The nitrogen joins to a carbon with a double-bonded oxygen: an amide.', 'That carbon also holds one last carbon. Then fill with hydrogen.'],
    why: 'It has three groups you know: an aromatic ring, a phenol and an amide. Being on opposite sides of the ring is called para, and that’s where the first four letters of its name come from.',
    quiz: {
      ask: 'Which group joins the ring to the {CH3} end?',
      right: { text: 'An amide', why: 'A nitrogen next to a C=O, like the link in a protein.' },
      wrong: [{ text: 'An ester', why: 'That would have an oxygen where the nitrogen is.' }, { text: 'An ether', why: 'That’s an oxygen between two carbons, with no C=O.' }],
    },
  },
  {
    id: 'aspirin', title: 'Willow bark', stars: 5,
    mission: 'Read the skeletal formula and build aspirin, {C9H8O4}. It began as a medicine from willow trees.',
    tray: ['H', 'C', 'N', 'O'], targets: ['CC(=O)OC1=CC=CC=C1C(=O)O'], names: ['aspirin'], fill: true, start: 'C1=CC=CC=C1',
    card: [[3.46, 1], [2.6, 0.5], [2.6, -0.5], [1.73, 1], [0.87, 0.5], [0.87, -0.5], [0, -1], [-0.87, -0.5], [-0.87, 0.5], [0, 1], [0, 2], [-0.87, 2.5], [0.87, 2.5]],
    near: [['CC(=O)OC1=CC=C(C(=O)O)C=C1', 'All the right parts, but they should be on carbons next to each other.'], ['CC(=O)OC1=CC=CC(C(=O)O)=C1', 'All the right parts, but they should be on carbons next to each other.'], ['OC1=CC=CC=C1C(=O)O', 'That’s salicylic acid, the willow-bark medicine. Turn its –OH into an ester to make aspirin.']],
    hints: ['The two groups are on ring carbons next to each other.', 'One is an acid: a carbon with =O and –OH.', 'The other is an ester: ring–O–C(=O)–C.'],
    why: 'The willow’s own medicine, salicylic acid, was hard on the stomach. Turning its phenol into an ester made it gentler. Chemists still improve medicines by changing one group at a time.',
    quiz: {
      ask: 'An old bottle of aspirin smells of vinegar. What happened?',
      right: { text: 'Damp split the ester, giving ethanoic acid', why: 'Water undoes an ester. That gives back an acid and the –OH it came from.' },
      wrong: [{ text: 'The ring broke open', why: 'Aromatic rings are very hard to break. The ester goes first.' }, { text: 'The aspirin evaporated', why: 'Then it would smell of aspirin, and it hardly evaporates at all.' }],
    },
  },
  {
    id: 'caffeine', title: 'The philosopher’s cup', stars: 5,
    mission: 'The last great work: read the skeletal formula and build caffeine, {C8H10N4O2}.',
    tray: ['H', 'C', 'N', 'O'], targets: ['CN1C=NC2=C1C(=O)N(C)C(=O)N2C'], names: ['caffeine'], fill: true, also: ['benzene'],
    card: [[2.13, 1.76], [1.82, 0.81], [2.41, 0], [1.82, -0.81], [0.87, -0.5], [0.87, 0.5], [0, 1], [0, 2], [-0.87, 0.5], [-1.73, 1], [-0.87, -0.5], [-1.73, -1], [0, -1], [0, -2]],
    near: [['N1C=NC2=C1C(=O)N(C)C(=O)N2C', 'That’s theophylline, which is in tea. One nitrogen is missing its {CH3}.'], ['CN1C=NC2=C1C(=O)NC(=O)N2C', 'That’s theobromine, which is in chocolate! One nitrogen is missing its {CH3}.']],
    hints: ['Start with the six-sided ring: C, C, C, N, C, N. Drag to close it.', 'The five-sided ring shares two carbons with it, and there’s a double bond where they meet.', 'Then add two =O and three {CH3}. Three of the four nitrogens hold a {CH3}.'],
    why: 'Caffeine keeps you awake by fitting into the place where adenosine, your body’s “I’m tired” signal, should go. Its two joined rings are the same pair found in the A and G of DNA.',
    quiz: {
      ask: 'Take one {CH3} off a nitrogen and you get theobromine, from chocolate. What does that show?',
      right: { text: 'Small changes to a molecule can change what it does', why: 'Theobromine is a much weaker stimulant for people, though it’s poisonous to dogs.' },
      wrong: [{ text: '{CH3} groups are what taste of coffee', why: 'Caffeine tastes bitter. The coffee smell comes from hundreds of other molecules.' }, { text: 'They’re isomers', why: 'They have different formulas, so they can’t be.' }],
    },
  },
]);

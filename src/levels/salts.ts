import { branch, type Salt } from './types';

export default branch<Salt>('salts', 'salt', 'hydrogen', [
  {
    id: 'nacl', title: 'Table salt', stars: 1, formula: 'NaCl', want: { 'Na^+': 1, 'Cl^-': 1 }, crystal: 'rock',
    mission: 'Make sodium chloride. Add ions until the charges cancel out.',
    tray: ['Na^+', 'Cl^-'],
    hints: ['Sodium is 1+ and chloride is 1−.', 'One of each.'],
    why: 'Sodium gives an electron away and chlorine takes it. There’s no single NaCl molecule: every ion is held by all its neighbours, in a crystal that goes on and on. The formula is just the ratio.',
    quiz: {
      ask: 'In this crystal, how many chlorides touch each sodium?',
      right: { text: '6', why: 'Above, below, left, right, front and back. Turn the crystal to check.' },
      wrong: [{ text: '1', why: 'That’s the ratio in the formula. In the crystal each ion has many neighbours.' }, { text: '4', why: 'Don’t forget the ones in front and behind.' }],
    },
  },
  {
    id: 'mgo', title: 'Bright burn', stars: 1, formula: 'MgO', want: { 'Mg^2+': 1, 'O^2-': 1 }, crystal: 'rock',
    mission: 'Magnesium burns with a blinding white light. Make the ash: magnesium oxide.',
    tray: ['Na^+', 'Mg^2+', 'Cl^-', 'O^2-'],
    hints: ['Magnesium is in group 2, so it’s 2+. Oxygen is in group 6, so it’s 2−.', 'The formula is the simplest ratio.'],
    why: 'It’s the same crystal pattern as table salt, but with double charges on both sides the pull is about four times stronger. It melts at about 2850 °C, against 801 °C for salt.',
    quiz: {
      ask: 'Why does {MgO} melt so much hotter than {NaCl}?',
      right: { text: 'Its ions have bigger charges', why: 'The pull goes up with the two charges multiplied: 2 × 2 against 1 × 1.' },
      wrong: [{ text: 'It has more atoms', why: 'Both have two in the formula, and crystals of either can be any size.' }, { text: 'Magnesium is a stronger metal', why: 'The metal has gone. It’s the ions that count now.' }],
    },
  },
  {
    id: 'caf2', title: 'The glowing stone', stars: 2, formula: 'CaF2', want: { 'Ca^2+': 1, 'F^-': 2 }, crystal: 'fluorite',
    mission: 'Fluorescence was named after this mineral. Make fluorite: calcium fluoride.',
    tray: ['Na^+', 'Ca^2+', 'F^-', 'O^2-'],
    hints: ['Calcium is 2+ but fluoride is only 1−.', 'One calcium needs two fluorides.'],
    why: 'Two small charges cancel one big one, so the formula is {CaF2}. The crystal fits twice as many fluorides as calciums: each calcium touches eight, and each fluoride touches four.',
    quiz: {
      ask: 'What does the small 2 in {CaF2} tell you?',
      right: { text: 'There are two fluorides for every calcium', why: 'It’s a ratio, and it only counts the thing just before it.' },
      wrong: [{ text: 'Fluoride has a 2− charge', why: 'Fluoride is 1−. That’s why you need two.' }, { text: 'There are two of everything', why: 'That would be written with a big 2 in front.' }],
    },
  },
  {
    id: 'lime', title: 'Slaked lime', stars: 2, formula: 'Ca(OH)2', want: { 'Ca^2+': 1, 'OH^-': 2 },
    mission: 'Builders have used this in mortar since Roman times. Make calcium hydroxide.',
    tray: ['Na^+', 'Ca^2+', 'OH^-', 'O^2-', 'Cl^-'],
    hints: ['Hydroxide is {OH^-}: two atoms that travel together with one charge.', 'Calcium is 2+, so it needs two hydroxides.'],
    why: 'The brackets in {Ca(OH)2} mean two of the whole OH group. Without them, {CaOH2} would say one oxygen and two hydrogens. In water it’s limewater, which {CO2} turns cloudy.',
    quiz: {
      ask: 'How many atoms are there in one {Ca(OH)2}?',
      right: { text: '5', why: 'One calcium, two oxygens and two hydrogens.' },
      wrong: [{ text: '4', why: 'The 2 counts everything in the brackets, so there are two oxygens as well.' }, { text: '3', why: 'Count the OH group twice.' }],
    },
  },
  {
    id: 'sapphire', title: 'Sapphire', stars: 3, formula: 'Al2O3', want: { 'Al^3+': 2, 'O^2-': 3 },
    mission: 'Sapphires and rubies are aluminium oxide with a trace of colour. Make it.',
    tray: ['Mg^2+', 'Al^3+', 'O^2-', 'F^-'],
    hints: ['Aluminium is 3+ and oxide is 2−. Neither goes into the other.', 'What’s the smallest number that both 2 and 3 go into?', 'Six plus and six minus: two aluminiums and three oxides.'],
    why: 'When the charges are 3 and 2, you need the lowest number they share: 6. A trace of iron and titanium makes it a blue sapphire, and chromium makes it a red ruby.',
    quiz: {
      ask: 'An ion {X^3+} pairs with {SO4^2-}. What’s the formula?',
      right: { text: '{X2(SO4)3}', why: 'Two lots of 3+ and three lots of 2−, just like {Al2O3}.' },
      wrong: [{ text: '{X3(SO4)2}', why: 'That’s 9+ against 4−. The numbers are swapped.' }, { text: '{XSO4}', why: 'That’s 3+ against 2−, so 1+ is left over.' }],
    },
  },
  {
    id: 'rust', title: 'The red planet', stars: 3, formula: 'Fe2O3', want: { 'Fe^3+': 2, 'O^2-': 3 },
    mission: 'Mars is red with iron(III) oxide. Make it, and pick the right iron.',
    tray: ['Fe^2+', 'Fe^3+', 'O^2-', 'OH^-'],
    hints: ['The Roman numeral is the charge on the iron.', 'Iron(III) is {Fe^3+}.', 'Then it works out just like sapphire.'],
    why: 'Metals in the middle of the periodic table can lose different numbers of electrons, so the name has to say which. Iron(II) oxide, {FeO}, is black. Rust is iron(III) oxide with water in it.',
    quiz: {
      ask: 'What is the charge on copper in copper(I) oxide, {Cu2O}?',
      right: { text: '1+', why: 'The (I) says so, and two of them cancel the oxide’s 2−.' },
      wrong: [{ text: '2+', why: 'That’s copper(II), which gives {CuO}.' }, { text: '0', why: 'That would be copper metal.' }],
    },
  },
  {
    id: 'fertiliser', title: 'Feed the fields', stars: 3, formula: '(NH4)2SO4', want: { 'NH4^+': 2, 'SO4^2-': 1 },
    mission: 'Make ammonium sulfate, a common fertiliser. Both of its ions are groups of atoms.',
    tray: ['Na^+', 'NH4^+', 'SO4^2-', 'CO3^2-', 'NO3^-'],
    hints: ['Ammonium is {NH4^+} and sulfate is {SO4^2-}.', 'It takes two ammoniums to cancel one sulfate.'],
    why: 'Inside each group the atoms are held by shared electrons. Between the groups it’s opposite charges pulling. So this one salt has both kinds of bonding, and no metal at all.',
    quiz: {
      ask: 'Which one is sulfate?',
      right: { text: '{SO4^2-}', why: 'Endings help: -ate has oxygen in it, and -ide usually doesn’t.' },
      wrong: [{ text: '{S^2-}', why: 'That’s sulfide: just sulfur.' }, { text: '{SO3^2-}', why: 'That’s sulfite, with one oxygen fewer.' }],
    },
  },
  {
    id: 'bone', title: 'Bone ash', stars: 4, formula: 'Ca3(PO4)2', want: { 'Ca^2+': 3, 'PO4^3-': 2 },
    mission: 'In 1771, Scheele got phosphorus out of burnt bones. Make their main ingredient: calcium phosphate.',
    tray: ['Na^+', 'Ca^2+', 'Al^3+', 'PO4^3-', 'SO4^2-', 'CO3^2-'],
    hints: ['Phosphate is {PO4^3-}, and calcium is 2+.', 'Aim for six plus and six minus.', 'Three calciums and two phosphates.'],
    why: 'The mineral in your bones and teeth is a close relative with some hydroxide mixed in. Fluoride can swap with that hydroxide, which makes teeth harder to dissolve.',
    quiz: {
      ask: 'How many oxygens are there in one {Ca3(PO4)2}?',
      right: { text: '8', why: 'Four in each phosphate, and two phosphates.' },
      wrong: [{ text: '4', why: 'That’s one phosphate. The 2 outside the brackets doubles it.' }, { text: '6', why: 'Multiply the 4 by the 2, don’t add them.' }],
    },
  },
]);

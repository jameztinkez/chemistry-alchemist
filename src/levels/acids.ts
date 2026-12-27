import { KW, forms, meanCharge, pH, type Mix, type Weak } from '../acid';
import { fmt } from '../text';
import { branch, type Flask, type Part, type Vals } from './types';

const ACID = '#e8603c', BASE = '#3a78d8', HPLUS = '#c8203a', OHMINUS = '#6b46b8', SALT = '#9aa3b2';
const range = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => Number((from + i * step).toFixed(4)));
const STRENGTHS = [0.0001, 0.0002, 0.0005, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5];
const m = 1e-3;

/** Weak acids with the salts that make them into buffers. Amounts are in moles. */
const PAIRS = [
  { acid: 'CH3COOH', base: 'CH3COO^-', name: 'ethanoic acid', pKa: 4.76, mix: (a: number, b: number, litres: number): Mix => ({ litres, plus: b, weak: [{ mol: a + b, pKa: [4.76], q: 0 }] }) },
  { acid: 'H2PO4^-', base: 'HPO4^2-', name: 'phosphate', pKa: 7.21, mix: (a: number, b: number, litres: number): Mix => ({ litres, plus: a + 2 * b, weak: [{ mol: a + b, pKa: [2.15, 7.21, 12.32], q: 0 }] }) },
  { acid: 'NH4^+', base: 'NH3', name: 'ammonium', pKa: 9.25, mix: (a: number, b: number, litres: number): Mix => ({ litres, minus: a, weak: [{ mol: a + b, pKa: [9.25], q: 1 }] }) },
];
const pairParts = (p: { acid: string; base: string }, a: number, b: number, per: number): Part[] => [
  { label: p.acid, colour: ACID, n: Math.round(a / per) }, { label: p.base, colour: BASE, n: Math.round(b / per) },
];

const UNKNOWNS = [
  { name: 'chloroethanoic acid', pKa: 2.86 }, { name: 'methanoic acid', pKa: 3.75 }, { name: 'benzoic acid', pKa: 4.2 },
  { name: 'ethanoic acid', pKa: 4.76 }, { name: 'hypochlorous acid', pKa: 7.54 },
];
const AMINO: { name: string; pKa: number[]; q: number; pI: number; text: string }[] = [
  { name: 'glycine', pKa: [2.34, 9.6], q: 1, pI: 5.97, text: 'Its pKa values are 2.34 (the acid end) and 9.60 (the amine end).' },
  { name: 'aspartic acid', pKa: [1.88, 3.65, 9.6], q: 1, pI: 2.77, text: 'It has an extra acid group. Its pKa values are 1.88, 3.65 and 9.60, and it starts at 1+.' },
  { name: 'lysine', pKa: [2.18, 8.95, 10.53], q: 2, pI: 9.74, text: 'It has an extra amine group. Its pKa values are 2.18, 8.95 and 10.53, and it starts at 2+.' },
];

export default branch<Flask>('acids', 'flask', 'water', [
  {
    id: 'sour', title: 'The sour scale', stars: 1, goes: [{ x: 3 }, { x: 2 }, { x: 4 }],
    mission: (q) => `Hydrochloric acid lets go of every {H^+} it has. Choose how strong to mix it so that the pH is ${q.x}.`,
    dials: [{ id: 'c', label: 'Hydrochloric acid', unit: 'mol/L', at: STRENGTHS, start: 0.5 }],
    answer: (q) => ({ c: 10 ** -q.x }), goal: (q) => q.x, tol: 0.08,
    mix: (v) => ({ litres: 1, minus: v.c }), full: () => 0.6,
    parts: (_, __, ph) => [{ label: 'H^+', colour: HPLUS, n: Math.round(Math.max(1, 28 - ph * 6)) }],
    hints: ['pH = −log [H⁺]. The square brackets mean “how many moles in each litre”.', 'pH 1 is 0.1 mol/L and pH 2 is 0.01 mol/L. Carry on the pattern.', 'pH 3 is 0.001 mol/L.'],
    why: 'pH counts powers of ten. Each step down the scale is ten times more {H^+}, so pH 3 isn’t a bit sourer than pH 4: it’s ten times as strong.',
    quiz: {
      ask: 'Lemon juice is about pH 2 and black coffee is about pH 5. How much more {H^+} is in the lemon juice?',
      right: { text: '1000 times', why: 'Three steps, each worth ten: 10 × 10 × 10.' },
      wrong: [{ text: '3 times', why: 'Each step multiplies by ten; it doesn’t add one.' }, { text: '30 times', why: 'Multiply the tens together, don’t add them.' }],
    },
  },
  {
    id: 'dilute', title: 'Just add water', stars: 2, goes: [{ v: 10, x: 2 }, { v: 20, x: 2 }, { v: 2, x: 3 }],
    mission: (q) => `You have ${q.v} mL of hydrochloric acid at pH 1. How much water brings it to pH ${q.x}?`,
    dials: [{ id: 'w', label: 'Water added', unit: 'mL', at: range(0, 250, 2), start: 0 }],
    answer: (q) => ({ w: q.v * 10 ** (q.x - 1) - q.v }), goal: (q) => q.x, tol: 0.025,
    mix: (v, q) => ({ litres: (q.v + v.w) * m, minus: 0.1 * q.v * m }), full: (v, q) => 0.12 + ((q.v + v.w) / 270) * 0.75,
    parts: () => [{ label: 'H^+', colour: HPLUS, n: 14 }],
    missed: (v, q) => `You had ${fmt(q.v + v.w)} mL in all, which is ${fmt((q.v + v.w) / q.v, 1)} times the volume you started with.`,
    hints: ['Up by one pH step means ten times weaker, so ten times the volume.', 'You already have some of that volume. Take it away to find the water.'],
    why: 'Water doesn’t destroy the acid. The same {H^+} just spreads through more room. (With real acid, always add the acid to the water: the other way round can boil and spit.)',
    quiz: {
      ask: 'You keep adding water to the acid, for ever. Where does the pH end up?',
      right: { text: 'It gets close to 7 and stops', why: 'Water makes a little {H^+} and {OH^-} of its own, so you can’t dilute past neutral.' },
      wrong: [{ text: 'It climbs past 7 to 14', why: 'Water can’t turn an acid into an alkali. There’s nothing in it to remove the {H^+}.' }, { text: 'It stays at 1', why: 'The {H^+} does get more spread out, so the pH does rise.' }],
    },
  },
  {
    id: 'bitter', title: 'The other end', stars: 2, goes: [{ x: 12 }, { x: 11 }, { x: 13 }],
    mission: (q) => `Sodium hydroxide gives off {OH^-}. Mix it so that the pH is ${q.x}.`,
    dials: [{ id: 'c', label: 'Sodium hydroxide', unit: 'mol/L', at: STRENGTHS, start: 0.0001 }],
    answer: (q) => ({ c: 10 ** (q.x - 14) }), goal: (q) => q.x, tol: 0.08,
    mix: (v) => ({ litres: 1, plus: v.c }), full: () => 0.6,
    parts: (_, __, ph) => [{ label: 'OH^-', colour: OHMINUS, n: Math.round(Math.max(1, 28 - (14 - ph) * 6)) }],
    hints: ['First find pOH = −log [OH⁻]. At 25 °C, pH + pOH = 14.', 'So pOH is 14 take away the pH you want.', 'pOH 2 is 0.01 mol/L, and pOH 3 is 0.001 mol/L.'],
    why: 'In water, {H^+} and {OH^-} are on a see-saw: multiply them and you always get 10⁻¹⁴ at 25 °C. More of one means less of the other. An alkali still has {H^+} in it, just very little.',
    quiz: {
      ask: 'What’s true of pure water at pH 7?',
      right: { text: 'It has equal amounts of {H^+} and {OH^-}', why: '10⁻⁷ mol/L of each. That’s what neutral means.' },
      wrong: [{ text: 'It has no {H^+} at all', why: 'It has a little, matched by the same amount of {OH^-}.' }, { text: 'It’s a weak acid, so it has more {H^+}', why: 'Every {H^+} that water lets go leaves an {OH^-} behind, so they always match.' }],
    },
  },
  {
    id: 'cancel', title: 'Cancel it out', stars: 2, goes: [{ va: 25, ca: 0.1, cb: 0.125 }, { va: 30, ca: 0.1, cb: 0.15 }, { va: 20, ca: 0.15, cb: 0.1 }],
    mission: (q) => `Make this neutral. The beaker holds ${q.va} mL of ${q.ca} mol/L hydrochloric acid. How much ${q.cb} mol/L sodium hydroxide do you add?`,
    dials: [{ id: 'v', label: 'Sodium hydroxide', unit: 'mL', at: range(0, 50, 0.5), start: 0 }],
    answer: (q) => ({ v: (q.va * q.ca) / q.cb }), goal: () => 7, tol: 0.5,
    mix: (v, q) => ({ litres: (q.va + v.v) * m, minus: q.va * q.ca * m, plus: v.v * q.cb * m }), full: (v, q) => 0.25 + ((q.va + v.v) / 80) * 0.6,
    parts: (v, q) => { const d = q.va * q.ca - v.v * q.cb; return [{ label: 'H^+', colour: HPLUS, n: Math.round(Math.max(0, d) * 8) }, { label: 'OH^-', colour: OHMINUS, n: Math.round(Math.max(0, -d) * 8) }]; },
    missed: (v, q) => { const d = q.va * q.ca - v.v * q.cb; return `There’s ${fmt(Math.abs(d), 3)} mmol of ${d > 0 ? 'acid' : 'alkali'} left over.`; },
    hints: ['Each {OH^-} cancels one {H^+}, and makes water. So you need equal moles.', 'Moles = volume × concentration. Work out the acid first.', 'Then volume = moles of acid ÷ concentration of the alkali.'],
    why: '{H^+} + {OH^-} → {H2O}. Near the end one drop swings the pH by several steps, because there’s hardly any acid or alkali left to hold it steady. Remember that when you get to buffers.',
    quiz: {
      ask: 'You’re half a millilitre short of neutral. Is the pH close to 7?',
      right: { text: 'No, it’s still about 3', why: 'Even 1% of the acid left over is plenty of {H^+}.' },
      wrong: [{ text: 'Yes, about 6.9', why: 'pH counts powers of ten, so the last few drops do nearly all the work.' }, { text: 'It’s past 7', why: 'You’re short of alkali, so it’s still acidic.' }],
    },
  },
  {
    id: 'weak', title: 'A weaker grip', stars: 3, goes: [{ x: 3, c: 0.06 }, { x: 2.9, c: 0.09 }, { x: 2.6, c: 0.36 }],
    mission: (q) => `Ethanoic acid only lets go of a few of its {H^+}. How strong must it be for a pH of ${q.x}? (pKa = 4.76, so Ka = 1.74 × 10⁻⁵.)`,
    dials: [{ id: 'c', label: 'Ethanoic acid', unit: 'mol/L', at: [0.001, 0.0025, 0.005, 0.01, 0.02, 0.04, 0.06, 0.09, 0.15, 0.25, 0.36, 0.6, 1], start: 0.001 }],
    answer: (q) => ({ c: q.c }), goal: (q) => q.x, tol: 0.05,
    mix: (v) => ({ litres: 1, weak: [{ mol: v.c, pKa: [4.76], q: 0 }] }), full: () => 0.6,
    parts: (v) => [{ label: 'CH3COOH', colour: ACID, n: Math.round(12 + v.c * 16) }, { label: 'CH3COO^-', colour: BASE, n: 1 }, { label: 'H^+', colour: HPLUS, n: 1 }],
    hints: ['Ka = [H⁺][A⁻] ÷ [HA]. The acid makes equal amounts of {H^+} and {A^-}.', 'So Ka ≈ [H⁺]² ÷ c. Turn it round: c ≈ [H⁺]² ÷ Ka.', 'For pH 3, [H⁺] is 0.001, so c ≈ 0.000001 ÷ 0.0000174 ≈ 0.06.'],
    why: 'Hydrochloric acid would need just 0.001 mol/L to reach pH 3. Ethanoic acid needs about sixty times that, because fewer than 2 in every 100 molecules let go. The rest wait in reserve.',
    quiz: {
      ask: 'What makes an acid weak?',
      right: { text: 'Only some of its molecules let go of {H^+}', why: 'Weak means it holds on. That’s different from dilute, which means there isn’t much of it.' },
      wrong: [{ text: 'There’s only a little of it in the water', why: 'That’s dilute. You can have strong acid that’s dilute, and weak acid that’s concentrated.' }, { text: 'It’s always safe', why: 'Hydrofluoric acid is weak, and it’s one of the most dangerous acids there is.' }],
    },
  },
  {
    id: 'pair', title: 'The matching pair', stars: 3, goes: [{ x: 7.2, p: 1 }, { x: 4.8, p: 0 }, { x: 9.2, p: 2 }],
    mission: (q) => `Make your first buffer, at pH ${q.x}. Pick a weak acid with its partner base, then mix them in equal amounts.`,
    dials: [
      { id: 'p', label: 'Pair', unit: '', at: [0, 1, 2], start: 0, names: PAIRS.map((p) => `{${p.acid}} and {${p.base}}, pKa ${p.pKa}`) },
      { id: 'a', label: 'Weak acid', unit: 'mmol', at: range(0, 100, 5), start: 80 }, { id: 'b', label: 'Partner base', unit: 'mmol', at: range(0, 100, 5), start: 10 },
    ],
    answer: (q) => ({ p: q.p, a: 50, b: 50 }), goal: (q) => q.x, tol: 0.1,
    rule: (v) => (v.a < 20 || v.b < 20 ? 'A buffer needs a good amount of both partners: at least 20 mmol of each.' : null),
    mix: (v) => PAIRS[v.p].mix(v.a * m, v.b * m, 0.5), full: () => 0.6, parts: (v) => pairParts(PAIRS[v.p], v.a, v.b, 7),
    missed: (v, q) => (v.p === q.p ? 'Right pair. Now look at the amounts: are they equal?' : `That pair sits around its pKa, ${PAIRS[v.p].pKa}. Which one is nearest to ${q.x}?`),
    hints: ['With equal amounts, pH = pKa.', 'So pick the pair with the pKa nearest your target.', 'Then set both amounts the same, such as 50 and 50.'],
    why: 'A buffer is a weak acid and its partner base together. Add acid and the base soaks it up. Add alkali and the acid soaks that up. The pair works best within about one pH step of its pKa.',
    quiz: {
      ask: 'Why can’t you make a buffer from hydrochloric acid and its partner, {Cl^-}?',
      right: { text: '{Cl^-} won’t take {H^+} back', why: 'A strong acid lets go for good, so its partner can’t soak up any acid.' },
      wrong: [{ text: 'Chloride is poisonous', why: 'You eat it in table salt.' }, { text: 'You can, it works well', why: 'Try adding acid: with nothing to soak it up, the pH drops straight away.' }],
    },
  },
  {
    id: 'ratio', title: 'Tip the balance', stars: 3, goes: [{ x: 5.06, a: 20, b: 40 }, { x: 4.46, a: 40, b: 20 }, { x: 5.36, a: 20, b: 80 }],
    mission: (q) => `The beaker holds ${q.a} mmol of ethanoic acid (pKa 4.76). How much ethanoate makes it pH ${q.x.toFixed(2)}?`,
    dials: [{ id: 'b', label: 'Ethanoate', unit: 'mmol', at: range(2, 100, 2), start: 2 }],
    answer: (q) => ({ b: q.b }), goal: (q) => q.x, tol: 0.03,
    mix: (v, q) => PAIRS[0].mix(q.a * m, v.b * m, 0.5), full: () => 0.6, parts: (v, q) => pairParts(PAIRS[0], q.a, v.b, 5),
    missed: (v, q) => `You had ${fmt(v.b / q.a)} times as much base as acid.`,
    hints: ['Use pH = pKa + log([base] ÷ [acid]).', 'Take pKa away from the target pH to get the log.', 'log 2 = 0.30, log 4 = 0.60 and log ½ = −0.30.'],
    why: 'That’s the Henderson–Hasselbalch equation. More base than acid tips the pH above the pKa, and less tips it below. Only the ratio matters, so adding water hardly changes a buffer’s pH.',
    quiz: {
      ask: 'A buffer has ten times as much base as acid. Where is its pH?',
      right: { text: 'One above the pKa', why: 'log 10 = 1.' },
      wrong: [{ text: 'Ten above the pKa', why: 'It’s the log of the ratio that counts, and log 10 is 1.' }, { text: 'At the pKa', why: 'That’s when the two are equal, because log 1 is 0.' }],
    },
  },
  {
    id: 'attack', title: 'Under attack', stars: 4, goes: [{ x: 4.76 }],
    mission: () => 'Make a buffer at pH 4.76 from 100 mmol at most. Then 10 mmol of strong acid gets tipped in, and the pH may move by only 0.2.',
    dials: [{ id: 'a', label: 'Ethanoic acid', unit: 'mmol', at: range(5, 100, 5), start: 10 }, { id: 'b', label: 'Ethanoate', unit: 'mmol', at: range(5, 100, 5), start: 10 }],
    answer: () => ({ a: 50, b: 50 }), goal: (q) => q.x, tol: 0.06,
    rule: (v) => (v.a + v.b > 100 ? `That’s ${v.a + v.b} mmol in all. You only have 100.` : null),
    attack: { mol: 10 * m, tol: 0.2, label: '10 mmol of strong acid' },
    mix: (v) => PAIRS[0].mix(v.a * m, v.b * m, 0.5), full: () => 0.6, parts: (v) => pairParts(PAIRS[0], v.a, v.b, 4),
    hints: ['Each {H^+} turns one ethanoate into one ethanoic acid. So 10 mmol of acid moves 10 from one side to the other.', 'If you have n of each, the new pH is 4.76 + log((n − 10) ÷ (n + 10)).', 'Bigger amounts move less. Use all you’ve got, in equal shares.'],
    why: 'pH depends on the ratio, but toughness depends on the amount. That’s called buffer capacity. In plain water, the same acid would have taken the pH from 7 down to 1.7.',
    quiz: {
      ask: 'Two buffers are both at pH 4.76. One has ten times as much in it. What’s different?',
      right: { text: 'It can soak up about ten times as much acid', why: 'Same ratio, so same pH, but far more in reserve.' },
      wrong: [{ text: 'It’s more acidic', why: 'The pH is the same. Only the reserve is bigger.' }, { text: 'Nothing', why: 'Attack them both and see: the thin one gives way first.' }],
    },
  },
  {
    id: 'blood', title: 'Blood', stars: 4, goes: [{ b: 24 }, { b: 12 }, { b: 30 }],
    mission: (q) => `Blood has to stay close to pH 7.40. This litre has ${q.b} mmol of {HCO3^-}. How much dissolved {CO2} keeps it there? (pKa = 6.10.)`,
    dials: [{ id: 'c', label: 'Dissolved carbon dioxide', unit: 'mmol', at: range(0.2, 4, 0.1), start: 4 }],
    answer: (q) => ({ c: q.b / 20 }), goal: () => 7.4, tol: 0.04,
    mix: (v, q) => ({ litres: 1, plus: q.b * m, weak: [{ mol: (q.b + v.c) * m, pKa: [6.1], q: 0 }] }), full: () => 0.7,
    parts: (v, q) => [{ label: 'CO2', colour: ACID, n: Math.max(1, Math.round(v.c)) }, { label: 'HCO3^-', colour: BASE, n: Math.round(q.b) }],
    missed: (v, q) => `Your ratio was ${fmt(q.b / v.c, 1)} to 1. ${q.b / v.c < 20 ? 'Too much {CO2} makes blood acidic: this person needs to breathe faster.' : 'Too little {CO2} makes blood alkaline: this person is breathing too fast.'}`,
    hints: ['pH = pKa + log([{HCO3^-}] ÷ [{CO2}]), so the log has to be 7.40 − 6.10.', 'The log is 1.30, and 10 to the power 1.30 is 20.', 'So you need one {CO2} for every twenty {HCO3^-}.'],
    why: 'You run this buffer with your lungs and kidneys. Breathing faster clears {CO2} and raises the pH within minutes. Your kidneys adjust the {HCO3^-} over days. Below 7.35 or above 7.45, doctors start to worry.',
    quiz: {
      ask: 'You hold your breath. What happens to your blood’s pH?',
      right: { text: 'It drops a little', why: '{CO2} builds up, and it’s the acid half of the buffer. That’s also what makes you desperate to breathe.' },
      wrong: [{ text: 'It rises a little', why: 'That’s what fast, deep breathing does, by clearing out {CO2}.' }, { text: 'Nothing, because it’s buffered', why: 'A buffer slows a change, but doesn’t stop it.' }],
    },
  },
  {
    id: 'mystery', title: 'The unlabelled bottle', stars: 4, goes: [{ i: 3 }, { i: 1 }, { i: 2 }, { i: 4 }, { i: 0 }],
    mission: () => 'What’s in this bottle? The beaker holds 25 mL of an unknown weak acid at 0.1 mol/L. Add 0.1 mol/L sodium hydroxide, watch the curve and name the acid.',
    dials: [{ id: 'v', label: 'Sodium hydroxide', unit: 'mL', at: range(0, 40, 0.5), start: 0 }, { id: 'who', label: 'It’s', unit: '', at: UNKNOWNS.map((_, i) => i), start: -1, names: UNKNOWNS.map((u) => `${u.name}, pKa ${u.pKa.toFixed(2)}`) }],
    answer: (q) => ({ v: 12.5, who: q.i }), goal: () => NaN, tol: 0, meter: 'on', curve: 'v',
    mix: (v, q) => ({ litres: (25 + v.v) * m, plus: v.v * 0.1 * m, weak: [{ mol: 2.5 * m, pKa: [UNKNOWNS[q.i].pKa], q: 0 }] }), full: (v) => 0.3 + (v.v / 40) * 0.45,
    parts: (v, q, ph) => { const [a, b] = forms([UNKNOWNS[q.i].pKa], ph); return [{ label: 'HA', colour: ACID, n: Math.round(a * 20) }, { label: 'A^-', colour: BASE, n: Math.round(b * 20) }, { label: 'OH^-', colour: OHMINUS, n: Math.round(Math.max(0, v.v - 25) / 1.5) }]; },
    asks: {
      dial: 'who', right: (v, q) => v.who === q.i, yes: (q) => `It’s ${UNKNOWNS[q.i].name}.`,
      no: (v) => v.who < 0 ? 'Pick a name first. The curve will tell you which.' : `It isn’t ${UNKNOWNS[v.who].name}. Read the pH when exactly half the acid has been used up.`,
    },
    hints: ['The curve jumps when all the acid is used up. How many mL is that?', 'Halfway there, half of the acid has turned into its partner base.', 'Equal amounts means pH = pKa. So read the pH at 12.5 mL.'],
    why: 'The flat stretch is the buffer zone, where acid and partner base are both there. At its middle, pH = pKa. The steep jump is the equivalence point, and it’s above 7 because the partner base is left behind.',
    quiz: {
      ask: 'Why is the pH above 7 when all the acid has been used up?',
      right: { text: 'What’s left is the partner base, and it takes some {H^+} from water', why: 'That leaves a little spare {OH^-}.' },
      wrong: [{ text: 'You’ve added too much alkali', why: 'At that point it’s exactly enough.' }, { text: 'It isn’t, it’s exactly 7', why: 'That’s only for a strong acid with a strong alkali. Look at the curve at 25 mL.' }],
    },
  },
  {
    id: 'zero', title: 'Perfectly balanced', stars: 5, goes: [{ i: 0 }, { i: 1 }, { i: 2 }],
    mission: (q) => `Amino acids carry + and − charges at the same time. Set the pH where ${AMINO[q.i].name} has no charge overall. ${AMINO[q.i].text}`,
    dials: [{ id: 'x', label: 'pH', unit: '', at: range(1, 12, 0.1), start: 1 }],
    answer: (q) => ({ x: Number(AMINO[q.i].pI.toFixed(1)) }), goal: (q) => AMINO[q.i].pI, tol: 0.25, meter: 'on',
    mix: (v, q) => {
      const h = 10 ** -v.x, weak: Weak = { mol: 0.01, pKa: AMINO[q.i].pKa, q: AMINO[q.i].q };
      return { litres: 1, weak: [weak], plus: -(h - KW / h + weak.mol * meanCharge(weak, v.x)) }; // just enough alkali to get here
    },
    full: () => 0.6,
    parts: (_, q, ph) => forms(AMINO[q.i].pKa, ph).map((f, k) => { const z = AMINO[q.i].q - k; return { label: z > 0 ? `charge ${z}+` : z < 0 ? `charge ${-z}−` : 'no overall charge', colour: z > 0 ? (z > 1 ? HPLUS : ACID) : z < 0 ? (z < -1 ? OHMINUS : BASE) : SALT, n: Math.round(f * 24) }; }),
    missed: (v, q) => { const z = meanCharge(AMINO[q.i], v.x); return `At this pH the average charge is ${z > 0 ? '+' : ''}${fmt(z, 3)}. You want the exact middle of the neutral stretch.`; },
    hints: ['Start at its most positive form. Each pKa is where it loses one more {H^+}, so its charge drops by one.', 'Find the two pKa values on either side of the form with no charge.', 'The answer is halfway between those two: add them and divide by 2.'],
    why: 'This pH is called the isoelectric point. Charges no longer push the molecules apart, so proteins clump there. That’s how acid turns milk into curds: casein’s is at about pH 4.6.',
    quiz: {
      ask: 'Which way does lysine drift in an electric field at pH 7?',
      right: { text: 'Towards the negative side', why: 'Its extra amine is still holding an {H^+}, so it’s positive overall. This is how labs separate proteins.' },
      wrong: [{ text: 'Towards the positive side', why: 'That’s for negative ions. Lysine doesn’t lose its spare + until about pH 10.' }, { text: 'It stays still', why: 'It only does that at its isoelectric point, 9.74.' }],
    },
  },
] satisfies Parameters<typeof branch<Flask>>[3]);

/** The pH a set of dials gives, before and after any attack. */
export function test(l: Flask, v: Vals, q: Vals) {
  const mix = l.mix(v, q), first = pH(mix);
  const after = l.attack ? pH({ ...mix, minus: (mix.minus ?? 0) + l.attack.mol }) : null;
  const goal = l.goal(q);
  if (l.asks) return { first, after, ok: l.asks.right(v, q), text: l.asks.right(v, q) ? l.asks.yes(q) : l.asks.no(v, q) };
  const rule = l.rule?.(v, q);
  if (rule) return { first, after, ok: false, text: rule, stopped: true };
  if (Math.abs(first - goal) > l.tol + 1e-9) return { first, after, ok: false, stopped: false, text: `pH ${first.toFixed(2)}: too ${first < goal ? 'low' : 'high'}. ${l.missed?.(v, q, first) ?? ''}`.trim() };
  if (after !== null && Math.abs(after - first) > l.attack!.tol) return { first, after, ok: false, text: `It started at pH ${first.toFixed(2)}, but the acid knocked it to ${after.toFixed(2)}. That’s a move of ${Math.abs(after - first).toFixed(2)}, and 0.2 is the limit. It needs more in reserve.` };
  return { first, after, ok: true, text: after === null ? `pH ${first.toFixed(2)}. Spot on.` : `pH ${first.toFixed(2)}, and only ${after.toFixed(2)} after the acid. It held.` };
}

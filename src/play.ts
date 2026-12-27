// The controls for each kind of puzzle. Each one fills the panel, owns its picture, and can say if it's solved.
import { indicator } from './acid';
import { el } from './elements';
import { IONS } from './ions';
import { test } from './levels/acids';
import { SPECIES } from './levels/reactions';
import type { Balance, Build, Flask, Salt, Vals } from './levels/types';
import { LIBRARY, identify, isomers } from './library';
import { bare, charge, formula, gaps, groups, happy, links, mass, read, same, shapeAt, tally, type Mol } from './molecule';
import { bestFor, discover, discovered } from './progress';
import { Bench, type Tool } from './scenes/bench';
import { Beaker, Sides, Towers } from './scenes/others';
import type { Scene } from './stage';
import { chem, fmt, list, prose } from './text';

export interface Result { ok: boolean; text: string }
export interface Game {
  scene: Scene;
  mission: string;
  check(): Promise<Result>;
  /** Called once it's solved, before the question. */
  done(): void;
  /** Extra buttons: only pH levels have one, for the meter. */
  meter?(): void;
  tick?(): void;
  key?(e: KeyboardEvent): boolean;
  opening: string;
  verb: string;
  label: string;
}
interface Host { work: HTMLElement; over: HTMLElement; say(text: string, tone?: 'miss' | 'hit'): void; busy(on: boolean): void; /** False once the player has left this level. */ here(): boolean }

const q = <T extends HTMLElement>(root: HTMLElement, s: string) => [...root.querySelectorAll<T>(s)];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- building

const dots = (sym: string) => { const n = el(sym).bonds; return n.length > 1 ? `${n.join(', ')} bonds` : `${n[0]} bond${n[0] > 1 ? 's' : ''}`; };
const dark = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 150; };

/** What to say about a molecule that isn't the answer. */
export function verdict(l: Build, m: Mol, found: string[] = []): Result {
  const targets = l.targets.map(read), hit = targets.findIndex((t) => same(t, m));
  if (hit >= 0) return found.includes(l.names[hit]) ? { ok: false, text: `You’ve already found ${l.names[hit]}. There’s another one.` } : { ok: true, text: l.names[hit] };
  if (!m.atoms.length) return { ok: false, text: 'The bench is empty. Pick an atom to start.' };
  const ls = links(m), over = m.atoms.findIndex((_, i) => !happy(m, i, ls[i]) && gaps(m, i, ls[i]) <= 0);
  if (over >= 0) { const a = m.atoms[over]; return { ok: false, text: `The ${el(a.el).name} with the red ring has too many bonds${a.q ? ' for its charge' : l.charges ? ' unless you change its charge' : ''}.` }; }
  const bonded = l.near?.find(([s]) => same(read(s), m)); // says more than any of the general advice
  if (bonded) return { ok: false, text: bonded[1] };
  const open = m.atoms.flatMap((_, i) => (gaps(m, i, ls[i]) > 0 ? [i] : []));
  if (open.length) {
    const names = [...new Set(open.map((i) => el(m.atoms[i].el).name))];
    return { ok: false, text: `There are still empty bonds on ${list(names)}. Every ring has to be used up.` };
  }
  const want = targets[0], a = tally(m), b = tally(want), sayEl = (e: string, n: number) => `${n} ${el(e).name}${n > 1 ? 's' : ''}`;
  const more = Object.keys(b).filter((e) => (a[e] ?? 0) < b[e]).map((e) => sayEl(e, b[e] - (a[e] ?? 0)));
  const less = Object.keys(a).filter((e) => a[e] > (b[e] ?? 0)).map((e) => sayEl(e, a[e] - (b[e] ?? 0)));
  const known = identify(m), is = known ? `That’s ${known.name}, {${formula(m)}}. ` : `That’s {${formula(m)}}. `;
  if (more.length || less.length) return { ok: false, text: `${is}You need ${[more.length ? `${list(more)} more` : '', less.length ? `${list(less)} fewer` : ''].filter(Boolean).join(', and ')}.` };
  if (charge(m) !== charge(want)) return { ok: false, text: 'Right atoms, but the charge isn’t right yet.' };
  return { ok: false, text: `${known ? is : ''}Right atoms, but they’re joined up differently. ${l.all ? '' : 'It’s an isomer of what you want.'}`.trim() };
}

/** A skeletal formula: corners are carbon, and hydrogens on carbon aren't drawn. */
function skeleton(l: Build): string {
  const full = read(l.targets[0]), m = bare(full), at = l.card!, S = 34;
  const xs = at.map((p) => p[0]), ys = at.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs) - 0.7, Math.max(...xs) + 0.7, Math.min(...ys) - 0.55, Math.max(...ys) + 0.55];
  const X = (i: number) => (at[i][0] - x0) * S, Y = (i: number) => (y1 - at[i][1]) * S;
  const ls = links(m), hs = links(full).map((x) => x.filter((k) => full.atoms[k.to].el === 'H').length);
  const cx = xs.reduce((a, b) => a + b) / xs.length, cy = ys.reduce((a, b) => a + b) / ys.length;
  let out = '';
  for (const b of m.bonds) {
    const [ax, ay, bx, by] = [X(b.a), Y(b.a), X(b.b), Y(b.b)], d = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / d, uy = (by - ay) / d;
    const cut = (i: number) => (m.atoms[i].el === 'C' ? 0 : 10), [s, e] = [cut(b.a), cut(b.b)];
    out += `<path d="M${ax + ux * s} ${ay + uy * s}L${bx - ux * e} ${by - uy * e}"/>`;
    if (b.n === 2) {
      // The second line goes on the side with more neighbours, so in a ring it's on the inside.
      const near = [...ls[b.a], ...ls[b.b]].filter((k) => k.to !== b.a && k.to !== b.b).map((k) => k.to);
      const mx = near.length ? near.reduce((t, i) => t + X(i), 0) / near.length : (cx - x0) * S, my = near.length ? near.reduce((t, i) => t + Y(i), 0) / near.length : (y1 - cy) * S;
      const way = Math.sign((mx - ax) * -uy + (my - ay) * ux) || 1, ox = -uy * 5 * way, oy = ux * 5 * way;
      out += `<path d="M${ax + ox + ux * (s || 5)} ${ay + oy + uy * (s || 5)}L${bx + ox - ux * (e || 5)} ${by + oy - uy * (e || 5)}"/>`;
    }
  }
  m.atoms.forEach((a, i) => {
    if (a.el === 'C') return;
    const h = hs[i], left = h && ls[i].length === 1 && at[ls[i][0].to][0] > at[i][0];
    const H = h ? `H${h > 1 ? `<tspan dy="3" font-size="9">${h}</tspan>` : ''}` : '';
    out += `<text x="${X(i)}" y="${Y(i) + 5}" text-anchor="${h ? (left ? 'end' : 'start') : 'middle'}" dx="${h ? (left ? 6 : -6) : 0}">${left ? `${H}<tspan dy="${h > 1 ? -3 : 0}">${a.el}</tspan>` : a.el + H}</text>`;
  });
  return `<figure class="card"><svg viewBox="0 0 ${(x1 - x0) * S} ${(y1 - y0) * S}" role="img" aria-label="Skeletal formula of ${l.names[0]}">${out}</svg><figcaption>Every corner and end is a carbon</figcaption></figure>`;
}

const LAB_TRAY = ['H', 'C', 'N', 'O', 'F', 'Cl', 'Br', 'I', 'S', 'P', 'B', 'Si', 'Xe'];

/** With no level, this is the Lab: everything's in the tray and anything goes. */
export function buildGame(l: Build | null, host: Host): Game & { bench: Bench } {
  const bench = new Bench(), tray = l?.tray ?? LAB_TRAY, found: string[] = [], charges = !l || l.charges, fill = !l || l.fill;
  bench.held = !l || l.start ? 'C' : tray[0];
  host.over.innerHTML = l?.card ? skeleton(l) : l ? '' : '<div class="ident" id="ident" role="status"></div>';
  host.work.innerHTML = `
    <div class="tray" role="group" aria-label="Atoms">${tray.map((s) => `<button class="tile ${dark(el(s).colour) ? 'dark' : ''}" data-el="${s}" style="--c:${el(s).colour}" aria-label="${el(s).name}, makes ${dots(s)}"><small>${el(s).z}</small><b>${s}</b><span>${el(s).name}</span></button>`).join('')}</div>
    <div class="tools">
      ${fill ? '<button class="btn small" data-do="fill">Fill with H</button>' : ''}
      ${charges ? '<button class="btn small" data-tool="charge">Charge ±</button>' : ''}
      <button class="btn small" data-tool="remove">Remove</button>
      <button class="btn small" data-do="undo">Undo</button>
      <button class="btn small" data-do="clear">Start again</button>
    </div>
    <p class="status" id="status"></p>`;
  const status = host.work.querySelector('#status')!;
  let shown = '';
  const sayStatus = () => {
    const m = bench.mol, i = bench.looking(), s = i >= 0 && i < m.atoms.length ? shapeAt(m, i) : null;
    const open = m.atoms.reduce((n, _, k) => n + Math.max(0, gaps(m, k)), 0);
    const text = !m.atoms.length ? 'The bench is empty.' : `<b>${chem(formula(m))}</b><span>${open ? `${open} empty bond${open > 1 ? 's' : ''}` : 'No empty bonds'}</span>${s ? `<span>${el(m.atoms[i].el).name}: ${s.name}, ${s.angle}</span>` : ''}`;
    if (text !== shown) status.innerHTML = shown = text;
  };
  const draw = () => {
    q(host.work, '[data-el]').forEach((b) => b.setAttribute('aria-pressed', String(bench.tool === 'add' && b.dataset.el === bench.held)));
    q(host.work, '[data-tool]').forEach((b) => b.setAttribute('aria-pressed', String(bench.tool === b.dataset.tool)));
    q<HTMLButtonElement>(host.work, '[data-do="undo"]').forEach((b) => (b.disabled = !bench.canUndo));
    sayStatus();
  };
  const pick = (s: string) => { bench.held = s; bench.tool = 'add'; if (!bench.mol.atoms.length) bench.put(s); draw(); };
  const tool = (t: Tool) => { bench.tool = bench.tool === t ? 'add' : t; draw(); if (bench.tool === 'charge') host.say('Tap an atom to change its charge.'); if (bench.tool === 'remove') host.say('Tap an atom or a bond to take it away.'); };
  q(host.work, '[data-el]').forEach((b) => (b.onclick = () => pick(b.dataset.el!)));
  q(host.work, '[data-tool]').forEach((b) => (b.onclick = () => tool(b.dataset.tool as Tool)));
  q(host.work, '[data-do]').forEach((b) => (b.onclick = () => { if (b.dataset.do === 'undo') bench.undo(); else if (b.dataset.do === 'fill') bench.fill(); else if (l?.start) bench.load(bare(read(l.start))); else bench.clear(); }));

  /** The Lab says what you've made as soon as you've made it. */
  const spot = () => {
    const box = host.over.querySelector('#ident');
    if (!box) return;
    const m = bench.mol, k = identify(m), whole = m.atoms.length > 1 && !bench.split && m.atoms.every((_, i) => happy(m, i));
    const fams = whole ? groups(m) : [];
    if (k) {
      const isNew = discover(k.name), others = isomers(m).filter((x) => discovered().includes(x.name));
      box.innerHTML = `${isNew ? '<em>New discovery</em>' : ''}<b>${k.name}</b><p>${k.fact}</p><small>${chem(k.formula)} · ${fmt(mass(m), 1)} g/mol${fams.length ? ` · ${fams.join(', ')}` : ''}</small>${others.length ? `<small>Same atoms as ${list(others.map((x) => x.name))}</small>` : ''}<small>${discovered().length} of ${LIBRARY.length} discovered</small>`;
      if (matchMedia('(max-width: 799px)').matches) host.say(k.fact); // no room for it over the picture
    } else if (whole) box.innerHTML = `<b>${chem(formula(m))}</b><p>The bonds all work, but this one isn’t in the game’s book.</p><small>${fmt(mass(m), 1)} g/mol${fams.length ? ` · ${fams.join(', ')}` : ''}</small>`;
    else box.innerHTML = '';
  };
  bench.onSay = (t) => host.say(t, 'miss');
  bench.onChange = () => { draw(); spot(); };
  if (l?.start) bench.load(bare(read(l.start)));
  draw();
  const label = '3D bench. Arrow keys move between atoms, a letter adds that atom, 2 or 3 makes a double or triple bond, J joins two atoms and Backspace removes one.';
  let joinFrom = -1;
  return {
    bench, scene: bench, mission: l ? l.mission : 'Build anything you like. If it’s in the book, you’ll find out what it is.', label, verb: 'Check',
    opening: l?.start ? 'The ring is already there. Pick an atom, then tap a purple ring on a carbon to add it.' : l?.id === 'hydrogen' ? 'Press the H tile to put an atom on the bench. Then tap the purple ring to add another.' : 'Pick an atom, then tap a purple ring to join it on. Tap a bond to make it double' + (l && !/[A-Z]1/.test(l.targets[0]) ? '.' : ', and drag from one atom to another to join them.'),
    async check() {
      const v = verdict(l!, bench.mol, found);
      if (!v.ok) return v;
      discover(v.text);
      if (l!.all) {
        found.push(v.text);
        if (found.length < l!.targets.length) { const left = l!.targets.length - found.length; bench.load({ atoms: [], bonds: [] }); return { ok: false, text: `+Yes: that’s ${v.text}. ${left} more to find.` }; }
        return { ok: true, text: `That’s all ${found.length}: ${list(found)}.` };
      }
      return { ok: true, text: `You’ve made ${v.text}.` };
    },
    done() { bench.celebrate(); },
    tick() { sayStatus(); },
    key(e) {
      const n = bench.mol.atoms.length, k = e.key;
      if (e.ctrlKey || e.metaKey) { if (k === 'z') { bench.undo(); return true; } return false; }
      if (k.startsWith('Arrow')) { if (n) { bench.focus = (bench.focus + (k === 'ArrowLeft' || k === 'ArrowUp' ? n - 1 : 1) + (bench.focus < 0 && k !== 'ArrowRight' && k !== 'ArrowDown' ? 1 : 0)) % n; host.say(`${el(bench.mol.atoms[bench.focus].el).name}, atom ${bench.focus + 1} of ${n}.`); } return true; }
      const sym = tray.find((s) => s.toLowerCase() === k.toLowerCase()) ?? tray.find((s) => s.length > 1 && s[0].toLowerCase() === k.toLowerCase());
      if (k.toLowerCase() === 'j' && bench.focus >= 0) { if (joinFrom < 0) { joinFrom = bench.focus; host.say('Now move to the other atom and press J again.'); } else { bench.join(joinFrom, bench.focus); joinFrom = -1; } return true; }
      if (sym) { bench.held = sym; bench.tool = 'add'; if (!n) bench.put(sym); else if (bench.focus >= 0) bench.attach(bench.focus, sym); draw(); return true; }
      if ('123'.includes(k) && bench.focus >= 0) {
        const at = bench.mol.bonds.map((b, i) => ({ b, i })).filter(({ b }) => (b.a === bench.focus || b.b === bench.focus) && bench.mol.atoms[b.a].el !== 'H' && bench.mol.atoms[b.b].el !== 'H').at(-1);
        if (at) for (let t = 0; t < 3 && bench.mol.bonds[at.i].n !== Number(k); t++) if (!bench.raise(at.i)) break;
        return true;
      }
      if ((k === '+' || k === '-') && charges && bench.focus >= 0) { bench.recharge(bench.focus); return true; }
      if ((k === 'Backspace' || k === 'Delete') && bench.focus >= 0) { bench.remove(bench.focus); return true; }
      return false;
    },
  };
}

// ---------------------------------------------------------------- number buttons shared by salts and reactions

const stepper = (id: string, name: string) => `<span class="step"><button data-less="${id}" aria-label="One fewer ${name}">−</button><output data-n="${id}">0</output><button data-more="${id}" aria-label="One more ${name}">+</button></span>`;
function bindSteps(work: HTMLElement, n: Record<string, number>, min: number, max: number, changed: () => void) {
  const show = () => q(work, '[data-n]').forEach((o) => (o.textContent = String(n[o.dataset.n!])));
  const by = (id: string, d: number) => { n[id] = Math.min(max, Math.max(min, n[id] + d)); show(); changed(); };
  q(work, '[data-less]').forEach((b) => (b.onclick = () => by(b.dataset.less!, -1)));
  q(work, '[data-more]').forEach((b) => (b.onclick = () => by(b.dataset.more!, 1)));
  show();
}

// ---------------------------------------------------------------- salts

/** Na^+ becomes Na, and OH^- becomes (OH)2 when there are two. */
const unit = (key: string, n: number) => { const f = key.split('^')[0]; return n > 1 ? (/[A-Z].*[A-Z]|\d/.test(f) ? `(${f})${n}` : f + n) : f; };

export function checkSalt(l: Salt, n: Record<string, number>): Result {
  const used = l.tray.filter((k) => n[k] > 0), sum = used.reduce((s, k) => s + n[k] * IONS[k].q, 0), want = Object.keys(l.want);
  if (!used.length) return { ok: false, text: 'Nothing there yet. Add some ions.' };
  const wrong = used.find((k) => !want.includes(k));
  if (wrong) return { ok: false, text: `{${wrong}} is ${IONS[wrong].name}, and this salt doesn’t have any.` };
  const missing = want.find((k) => !n[k]);
  if (missing) return { ok: false, text: `Every salt needs a positive ion and a negative one. You only have ${IONS[used[0]].name}.` };
  if (sum) return { ok: false, text: `The charges add up to ${Math.abs(sum)}${sum > 0 ? '+' : '−'}. They have to cancel to zero.` };
  if (want.some((k) => n[k] !== l.want[k])) return { ok: false, text: 'The charges cancel, but a formula uses the smallest numbers that work. Can you make them smaller?' };
  return { ok: true, text: `{${l.formula}}: the charges cancel.` };
}

export function saltGame(l: Salt, host: Host): Game {
  const scene = new Towers(), ions = l.tray.map((k) => IONS[k]), n: Record<string, number> = Object.fromEntries(l.tray.map((k) => [k, 0]));
  host.over.innerHTML = '';
  host.work.innerHTML = `<div class="ions">${ions.map((i) => `<div class="ion" style="--c:${i.colour}"><b>${chem(i.key)}</b><span>${i.name}</span>${stepper(i.key, `${i.name} ion`)}</div>`).join('')}</div><p class="status" id="status"></p>`;
  const changed = () => {
    scene.set(ions, n);
    const on = ions.filter((i) => n[i.key]).sort((a, b) => b.q - a.q), sum = on.reduce((s, i) => s + i.q * n[i.key], 0);
    host.work.querySelector('#status')!.innerHTML = on.length ? `<b>${on.map((i) => chem(unit(i.key, n[i.key]))).join('')}</b><span>${sum ? `charge ${Math.abs(sum)}${sum > 0 ? '+' : '−'}` : 'no charge left over'}</span>` : 'No ions yet.';
  };
  bindSteps(host.work, n, 0, 9, changed);
  changed();
  return {
    scene, mission: l.mission, verb: 'Check', label: 'Two towers of blocks, one for positive charge and one for negative. The numbers below say the same.',
    opening: 'Each block is as tall as its charge. Make the two towers level.',
    check: async () => checkSalt(l, n), done() { scene.build(l, IONS); },
  };
}

// ---------------------------------------------------------------- reactions

export function atomsOn(fs: string[], n: number[]) {
  const t: Record<string, number> = {}; let c = 0;
  fs.forEach((f, i) => { const m = read(SPECIES[f].smiles); for (const [e, k] of Object.entries(tally(m))) t[e] = (t[e] ?? 0) + k * n[i]; c += charge(m) * n[i]; });
  return { t, c };
}
export function checkBalance(l: Balance, n: number[]): Result {
  const a = atomsOn(l.left, n), b = atomsOn(l.right, n.slice(l.left.length));
  if (n.some((x) => !x)) return { ok: false, text: 'Everything in the equation needs at least 1.' };
  const off = Object.keys(a.t).find((e) => a.t[e] !== b.t[e]);
  if (off) return { ok: false, text: `${el(off).name[0].toUpperCase()}${el(off).name.slice(1)} doesn’t match: ${a.t[off]} going in and ${b.t[off]} coming out.` };
  if (a.c !== b.c) return { ok: false, text: 'The atoms balance, but the charges don’t. They have to match too.' };
  if (n.some((x, i) => x !== l.answer[i])) return { ok: false, text: 'It balances, but smaller numbers would do. Divide them all by the same thing.' };
  return { ok: true, text: 'Balanced: everything that goes in comes out.' };
}
export function balanceGame(l: Balance, host: Host): Game {
  const scene = new Sides(), all = [...l.left, ...l.right], n: Record<string, number> = Object.fromEntries(all.map((f) => [f, 1]));
  host.over.innerHTML = '';
  const term = (f: string) => `<span class="term">${stepper(f, SPECIES[f].name)}<span class="f">${chem(f)}<small>${SPECIES[f].name}</small></span></span>`;
  const els = Object.keys(atomsOn(l.left, l.left.map(() => 1)).t), charged = all.some((f) => f.includes('^'));
  host.work.innerHTML = `<div class="equation">${l.left.map(term).join('<i>+</i>')}<i class="to" aria-label="makes">→</i>${l.right.map(term).join('<i>+</i>')}</div>
    <table class="tally"><thead><tr><th></th>${els.map((e) => `<th scope="col" title="${el(e).name}"><i style="--c:${el(e).colour}"></i>${e}</th>`).join('')}${charged ? '<th scope="col">charge</th>' : ''}</tr></thead><tbody></tbody></table>`;
  const nums = () => all.map((f) => n[f]);
  const changed = () => {
    const side = (fs: string[]) => fs.map((f) => ({ f, smiles: SPECIES[f].smiles, n: n[f] }));
    scene.set(side(l.left), side(l.right));
    const a = atomsOn(l.left, nums()), b = atomsOn(l.right, nums().slice(l.left.length)), z = (x: number) => (x > 0 ? `${x}+` : x < 0 ? `${-x}−` : '0');
    const row = (name: string, x: typeof a, y: typeof a) => `<tr><th scope="row">${name}</th>${els.map((e) => `<td class="${x.t[e] === y.t[e] ? 'ok' : 'off'}">${x.t[e]}</td>`).join('')}${charged ? `<td class="${x.c === y.c ? 'ok' : 'off'}">${z(x.c)}</td>` : ''}</tr>`;
    host.work.querySelector('tbody')!.innerHTML = row('In', a, b) + row('Out', b, a);
  };
  bindSteps(host.work, n, 0, 20, changed);
  changed();
  return {
    scene, mission: l.mission, verb: 'Check', label: 'The molecules going in on the left, and coming out on the right. The table below counts their atoms.',
    opening: 'Change the big numbers until each kind of atom has the same count going in and coming out.',
    check: async () => checkBalance(l, nums()), done() { scene.celebrate(); },
  };
}

// ---------------------------------------------------------------- flasks

const strip = () => `<div class="ph" aria-hidden="true"><div class="ph-bar" style="background:linear-gradient(90deg, ${Array.from({ length: 29 }, (_, i) => indicator(i / 2)).join(', ')})"></div>${[0, 2, 4, 6, 8, 10, 12, 14].map((i) => `<span style="left:${(i / 14) * 100}%">${i}</span>`).join('')}<b class="want" hidden></b><b class="got" hidden></b></div>`;

export function flaskGame(l: Flask, host: Host): Game {
  const scene = new Beaker(), go = l.goes[Math.floor(Math.random() * (bestFor(l.id) ? l.goes.length : 1))]; // the first go is always the friendliest
  const v: Vals = Object.fromEntries(l.dials.map((d) => [d.id, d.start]));
  let meter = l.meter === 'on', seen = 0;
  const dial = (d: Flask['dials'][number]) => (d.names
    ? `<fieldset class="choice"><legend>${d.label}</legend>${d.names.map((nm, i) => `<label><input type="radio" name="d-${d.id}" value="${d.at[i]}" ${d.at[i] === d.start ? 'checked' : ''}><span>${prose(nm)}</span></label>`).join('')}</fieldset>`
    : `<label class="dial"><span>${d.label}</span><input type="range" data-dial="${d.id}" min="0" max="${d.at.length - 1}" step="1" value="${d.at.indexOf(d.start)}"><output></output></label>`);
  // The curve goes beside the beaker if there's room, and with the controls on a phone.
  const beside = !!l.curve && matchMedia('(min-width: 800px) and (min-height: 521px)').matches, graph = '<div class="chart" id="chart"></div>';
  host.over.innerHTML = `<div class="readout" id="readout" role="status"></div><ul class="legend" id="legend"></ul>${beside ? graph : ''}`;
  host.work.innerHTML = `<div class="dials">${l.dials.map((d) => dial(d) + (d.id === l.curve && !beside ? graph : '')).join('')}</div>${l.curve ? '' : strip()}`;
  const want = host.work.querySelector<HTMLElement>('.want'), got = host.work.querySelector<HTMLElement>('.got'), goal = l.goal(go);
  if (want && Number.isFinite(goal)) { want.hidden = false; want.style.left = `${(goal / 14) * 100}%`; want.textContent = l.id === 'zero' ? '' : 'target'; if (l.id === 'zero') want.hidden = true; }

  const read1 = (ph: number | null) => {
    host.over.querySelector('#readout')!.innerHTML = ph === null ? '' : `pH <b>${ph.toFixed(2)}</b>`;
    if (got) { got.hidden = ph === null; if (ph !== null) got.style.left = `${(Math.min(14, Math.max(0, ph)) / 14) * 100}%`; }
    scene.tint(ph === null ? null : indicator(ph));
  };
  const chart = () => {
    const box = (beside ? host.over : host.work).querySelector<HTMLElement>('#chart');
    if (!box || !l.curve) return;
    const d = l.dials.find((x) => x.id === l.curve)!, W = 420, H = 190, L = 34, B = 34, T = 10, Rr = 12, top = d.at.at(-1)!;
    const X = (x: number) => L + (x / top) * (W - L - Rr), Y = (y: number) => T + (1 - y / 14) * (H - T - B);
    const ph = (x: number) => test(l, { ...v, [d.id]: x }, go).first;
    // Only what's been poured so far is drawn.
    const pts = d.at.filter((x) => x <= seen).map((x) => [x, ph(x)]);
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="pH against ${d.label.toLowerCase()} added. Now ${v[d.id]} mL, pH ${ph(v[d.id]).toFixed(2)}.">
      ${[0, 7, 14].map((y) => `<path class="grid" d="M${L} ${Y(y)}H${W - Rr}"/><text x="${L - 7}" y="${Y(y) + 4}" text-anchor="end">${y}</text>`).join('')}
      ${[0, 10, 20, 30, 40].map((x) => `<text x="${X(x)}" y="${H - B + 15}" text-anchor="middle">${x}</text>`).join('')}
      <text class="axis" x="${(L + W - Rr) / 2}" y="${H - 3}" text-anchor="middle">${d.label} added, mL</text><text class="axis" x="${L + 5}" y="${T + 10}">pH</text>
      <path class="line" d="M${pts.map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('L')}"/>
      <circle cx="${X(v[d.id])}" cy="${Y(ph(v[d.id]))}" r="5"/><g class="cross" hidden><path/><circle r="4"/></g></svg><output class="tip" hidden></output>`;
    const svg = box.querySelector('svg')!, cross = box.querySelector<SVGGElement>('.cross')!, tip = box.querySelector<HTMLElement>('.tip')!;
    svg.onpointermove = (e) => {
      const r = svg.getBoundingClientRect(), x = Math.min(seen, Math.max(0, Math.round((((e.clientX - r.left) / r.width) * W - L) / (W - L - Rr) * top * 2) / 2)), y = ph(x);
      cross.removeAttribute('hidden'); tip.hidden = false;
      cross.querySelector('path')!.setAttribute('d', `M${X(x)} ${T}V${H - B}`);
      cross.querySelector('circle')!.setAttribute('cx', String(X(x))); cross.querySelector('circle')!.setAttribute('cy', String(Y(y)));
      tip.textContent = `${fmt(x, 1)} mL, pH ${y.toFixed(2)}`;
      tip.style.left = `${(X(x) / W) * 100}%`;
      tip.classList.toggle('flip', x > top * 0.6);
    };
    svg.onpointerleave = () => { cross.setAttribute('hidden', ''); tip.hidden = true; };
  };
  const changed = () => {
    q<HTMLInputElement>(host.work, '[data-dial]').forEach((i) => {
      const d = l.dials.find((x) => x.id === i.dataset.dial)!;
      v[d.id] = d.at[Number(i.value)];
      const say = `${fmt(v[d.id], 4)}${d.unit ? ` ${d.unit}` : ''}`;
      i.nextElementSibling!.textContent = say;
      i.setAttribute('aria-valuetext', say);
    });
    l.dials.filter((d) => d.names).forEach((d) => { v[d.id] = Number(host.work.querySelector<HTMLInputElement>(`[name="d-${d.id}"]:checked`)?.value ?? d.start); }); // none is picked if it starts at -1
    if (l.curve) seen = Math.max(seen, v[l.curve]);
    const ph = test(l, v, go).first, parts = l.parts(v, go, ph);
    scene.fill(l.full(v, go));
    // While the meter's off, nothing in the picture may give the pH away.
    const blind = !meter && ['sour', 'bitter', 'cancel'].includes(l.id);
    scene.parts(blind ? [] : parts);
    host.over.querySelector('#legend')!.innerHTML = blind ? '' : parts.filter((p) => p.n || l.dials.length > 1).map((p) => `<li><i style="--c:${p.colour}"></i>${p.label.startsWith('charge') || p.label.startsWith('no ') ? p.label : chem(p.label)}</li>`).join('');
    read1(meter ? ph : null);
    chart();
  };
  q<HTMLInputElement>(host.work, 'input').forEach((i) => (i.oninput = changed));
  changed();
  return {
    scene, mission: l.mission(go), verb: l.asks ? 'Name it' : 'Test it', label: 'A beaker. The controls below set what goes in it.',
    opening: l.curve ? 'Slide to add sodium hydroxide, and watch the curve grow.' : meter ? 'Slide to change the pH, and watch the charges change.' : 'Work it out, set the amounts, then test it. The liquid only shows its colour once you do.',
    meter: l.meter === 'on' ? undefined : () => { meter = true; changed(); },
    async check() {
      const r = test(l, v, go);
      if (l.asks || r.stopped) return r;
      host.busy(true);
      const land = () => new Promise<void>((ok) => scene.drip(1, '#4f8a3c', ok));
      await land();
      if (!host.here()) return r;
      scene.parts(l.parts(v, go, r.first));
      read1(r.first);
      await wait(700);
      if (!host.here()) return r;
      if (r.after !== null && Math.abs(r.first - goal) <= l.tol) {
        host.say(`pH ${r.first.toFixed(2)}. Now for the attack…`);
        await wait(700);
        await new Promise<void>((ok) => scene.drip(6, '#c8203a', ok));
        if (!host.here()) return r;
        read1(r.after);
        await wait(900);
        if (!host.here()) return r;
      }
      host.busy(false);
      return r;
    },
    done() { /* the colour says it all */ },
  };
}


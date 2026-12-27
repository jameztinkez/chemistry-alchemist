import { el } from './elements';
import { BRANCHES, LEVELS, type Level } from './levels';
import { LIBRARY } from './library';
import type { Mol } from './molecule';
import { FULL, bestFor, discovered, isOpen, total, waitsFor } from './progress';
import { shaped } from './scenes/others';
import { chem } from './text';

export const stars = (n: number) => `<span class="stars" role="img" aria-label="${n} out of 5 for difficulty">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;

/** A small flat picture of a molecule. */
function thumb(m: Mol): string {
  const at = m.atoms.map((a) => a.p!); // already lying flat: see lay() in shape.ts
  const reach = Math.max(...at.map((q, i) => Math.hypot(q[0], q[1]) + el(m.atoms[i].el).ball)), s = 21 / Math.max(1.1, reach);
  const place = (i: number) => [32 + at[i][0] * s, 32 - at[i][1] * s];
  return m.bonds.map((b) => { const [a, c] = [place(b.a), place(b.b)]; return `<path d="M${a.map((x) => x.toFixed(1)).join(' ')}L${c.map((x) => x.toFixed(1)).join(' ')}" stroke-width="${Math.max(1.4, s * 0.16 * b.n)}"/>`; }).join('')
    + m.atoms.map((a, i) => { const [x, y] = place(i); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(el(a.el).ball * s).toFixed(1)}" fill="${el(a.el).colour}"/>`; }).join('');
}

const HEX = '<path class="hex" d="M32 2.5L57.5 17.2V46.8L32 61.5L6.5 46.8V17.2Z"/>';
const SIGNS: Record<Level['kind'], string> = {
  build: '<path d="M22 38L32 26L43 36"/><circle cx="21" cy="39" r="5"/><circle cx="32" cy="25" r="6"/><circle cx="44" cy="37" r="5"/>',
  salt: '<rect x="19" y="19" width="12" height="12"/><circle cx="39" cy="25" r="6"/><rect x="33" y="33" width="12" height="12"/><circle cx="25" cy="39" r="6"/>',
  balance: '<path d="M32 17V46M23 46H41M17 24H47M17 24L12.5 36H21.5ZM47 24L42.5 36H51.5Z"/>',
  flask: '<path d="M27 16H37M29 16V28L19 45H45L35 28V16M24 37H40"/>',
};
/** Until a level is done, its picture only says what kind of puzzle it is. */
const icon = (l: Level, done: boolean) => (done && l.kind === 'build' ? thumb(shaped(l.targets.at(-1)!)) : `<g class="sign">${SIGNS[l.kind]}</g>`);

export const nextLevel = (after?: string) => {
  const i = after ? LEVELS.findIndex((l) => l.id === after) : -1;
  const todo = [...LEVELS.slice(i + 1), ...LEVELS.slice(0, i + 1)].filter((l) => isOpen(l) && !bestFor(l.id));
  // Carry on along this branch if you can. Otherwise, the easiest one that's open.
  return todo.find((l) => i >= 0 && l.branch === LEVELS[i].branch) ?? todo.sort((a, b) => a.stars - b.stars)[0];
};

export function drawMap(tree: HTMLElement, open: (id: string) => void) {
  const put = (id: string, n: number) => (document.getElementById(id)!.textContent = String(n));
  put('map-score', total()); put('map-max', LEVELS.length * FULL); put('map-found', discovered().length); put('map-known', LIBRARY.length);
  const next = nextLevel();
  const go = document.getElementById('next') as HTMLButtonElement;
  go.hidden = !next;
  if (next) { go.textContent = total() ? `Next: ${next.title}` : 'Start building'; go.onclick = () => open(next.id); }

  // The last molecule you found hangs at the top. Before that, it's caffeine: something to aim for.
  const last = LIBRARY.find((k) => k.name === discovered().at(-1));
  document.getElementById('latest')!.innerHTML = `<svg viewBox="8 8 48 48" aria-hidden="true">${thumb(shaped((last ?? LIBRARY.find((k) => k.name === 'caffeine')!).smiles))}</svg><figcaption>${last ? `Your latest find: ${last.name}` : 'By the end, you’ll build this one'}</figcaption>`;

  tree.innerHTML = '';
  for (const b of BRANCHES) {
    const levels = LEVELS.filter((l) => l.branch === b.id), done = levels.filter((l) => bestFor(l.id)).length;
    const box = document.createElement('section');
    box.className = `branch ${b.id === 'first' ? 'trunk' : ''}`;
    box.style.setProperty('--b', b.colour);
    box.innerHTML = `<h2>${b.title} <small>${done} of ${levels.length}</small></h2><p>${b.about}</p>`;
    const list = document.createElement('div');
    list.className = 'nodes';
    levels.forEach((l) => {
      const pts = bestFor(l.id), waits = waitsFor(l);
      const far = waits.map((id) => LEVELS.find((x) => x.id === id)!).filter((x) => x.branch !== l.branch);
      const say = waits.length ? (far.length ? `After ${far.map((x) => x.title).join(' and ')}` : 'Locked') : pts ? `${pts} of ${FULL}` : 'Play';
      const e = document.createElement('button');
      e.className = `node ${waits.length ? 'locked' : pts >= FULL ? 'full' : pts ? 'part' : l === next ? 'open next' : 'open'}`;
      e.dataset.id = l.id;
      const f = pts && l.kind === 'salt' ? chem(l.formula) : '';
      e.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${HEX}${icon(l, pts > 0)}</svg><span class="what"><b>${l.title}</b>${stars(l.stars)}<span class="say">${f ? `${f} · ` : ''}${say}</span></span>`;
      if (waits.length) e.disabled = true; else e.onclick = () => open(l.id);
      list.append(e);
    });
    box.append(list);
    tree.append(box);
  }
}

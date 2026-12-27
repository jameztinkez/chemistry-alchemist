// Plays every level in a real browser: a wrong go, a right one built atom by atom, and the question. For development only.
// With the dev server running, open http://127.0.0.1:5198/?all and paste this into the console. Progress is in window.report.
// It saves scores as it goes, so use an address you don't play on.
(async () => {
  const { read, bare, links } = await import('/src/molecule.ts');
  const nap = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (q) => document.querySelector(q), all = (q) => [...document.querySelectorAll(q)];
  const out = (window.report = { done: 0, bad: [], finished: false });
  addEventListener('error', (e) => out.bad.push(`error: ${e.message}`));
  addEventListener('unhandledrejection', (e) => out.bad.push(`error: ${e.reason}`));
  const steps = (n) => { for (let i = 0; i < n; i++) stage.step(0.05); };
  const press = async () => {
    $('#actions .primary').click();
    for (let i = 0; i < 200 && (i < 2 || $('#actions .btn')?.disabled); i++) { steps(6); await nap(30); }
  };
  /** Build a molecule the way a player would: one atom at a time, then close rings, then make doubles. */
  const build = (l, smiles) => {
    const b = game().bench, full = read(smiles), t = bare(full).atoms.length ? bare(full) : full, to = new Map();
    b.clear();
    const queue = [0], seen = new Set([0]), ls = links(t);
    const act = (what, ok) => { if (ok === false) out.bad.push(`${l.id}: could not ${what}: ${$('#note').textContent}`); };
    b.put(t.atoms[0].el); to.set(0, 0);
    for (let k = 0; k < Math.abs(t.atoms[0].q) * 3 && b.mol.atoms[0].q !== t.atoms[0].q; k++) b.recharge(0);
    for (const i of queue) for (const x of ls[i]) if (!seen.has(x.to)) {
      seen.add(x.to); queue.push(x.to);
      act(`add ${t.atoms[x.to].el}`, b.attach(to.get(i), t.atoms[x.to].el));
      const j = b.mol.atoms.length - 1;
      to.set(x.to, j);
      for (let k = 0; k < 3 && b.mol.atoms[j].q !== t.atoms[x.to].q; k++) b.recharge(j);
      steps(1);
    }
    for (const { a, b: c, n } of t.bonds) {
      const find = () => b.mol.bonds.findIndex((y) => (y.a === to.get(a) && y.b === to.get(c)) || (y.b === to.get(a) && y.a === to.get(c)));
      if (find() < 0) act('close the ring', b.join(to.get(a), to.get(c)));
      for (let k = 1; k < n; k++) act('raise a bond', b.raise(find()));
    }
    const open = () => b.body.nodes.find((n) => n.kind === 'gap');
    for (let k = 0; k < 40 && open(); k++) b.attach(open().owner, 'H');
    steps(4);
  };
  const more = async (id, n) => { for (let i = 0; i < Math.abs(n); i++) $(`[data-${n > 0 ? 'more' : 'less'}="${CSS.escape(id)}"]`).click(); };
  for (const l of LEVELS.filter((x) => !window.only || window.only.includes(x.id) || window.only.includes(x.branch))) {
    if ($('#app').dataset.screen === 'play') $('#to-map').click();
    $(`[data-id="${l.id}"]`).click();
    await nap(20);
    const say = (m) => out.bad.push(`${l.id}: ${m} | ${$('#note').textContent}`), hit = () => $('#app').dataset.solved !== undefined;
    await press();
    if (hit()) { say('won without doing anything'); continue; }
    if (!$('#note').classList.contains('miss')) say('a wrong answer wasn’t called one');
    for (let h = 0; h < l.hints.length; h++) all('#actions .btn').find((b) => b.textContent.startsWith('Hint')).click();
    if (all('#note li').length !== l.hints.length) say('hints missing');
    if (l.kind === 'build') for (const s of l.all ? l.targets : [l.targets[0]]) { build(l, s); await press(); }
    else if (l.kind === 'salt') { for (const k in l.want) await more(k, l.want[k]); await press(); } else if (l.kind === 'balance') { const f = [...l.left, ...l.right]; for (let i = 0; i < f.length; i++) await more(f[i], l.answer[i] - 1); await press(); } else {
      if (l.asks) { // which acid it is stays secret, so name each one until it's right
        for (const r of all(`[name="d-${l.asks.dial}"]`)) { if (hit()) break; r.click(); await press(); }
        if (!hit()) say('no name won');
      } else {
      const q = l.goes.find((g) => $('#mission').textContent.replaceAll('\u00a0', ' ') === Object.assign(document.createElement('p'), { innerHTML: l.mission(g).replace(/\{([^}]+)\}/g, (_, f) => f.replace('^', '').replace('-', '−')) }).textContent);
      if (!q) { say('no version of the question matches the one on screen'); continue; }
      const a = l.answer(q);
      for (const d of l.dials) {
        const i = d.at.findIndex((x) => Math.abs(x - a[d.id]) < 1e-9);
        if (d.names) $(`[name="d-${d.id}"][value="${d.at[i]}"]`).click();
        else { const r = $(`[data-dial="${d.id}"]`); r.value = i; r.dispatchEvent(new Event('input', { bubbles: true })); }
      }
      await press();
      }
    }
    if (!hit()) { say('the answer did not win'); continue; }
    const wide = document.documentElement.scrollWidth > innerWidth + 1 || $('.panel').scrollWidth > $('.panel').clientWidth + 1;
    if (wide) say('something is too wide');
    for (const b of all('[data-c]')) b.click(); // once the right one is found, the rest do nothing
    if (all('[data-c].yes').length !== 1) say('the question went wrong');
    if (!all('#actions .btn').some((b) => b.textContent === 'Map')) say('no way on');
    if (/undefined|NaN|\{|\}/.test($('.play').textContent)) say('odd words on screen');
    steps(10);
    out.done++;
  }
  out.finished = true;
})();

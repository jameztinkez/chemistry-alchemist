// Where molecules get built. Tap a ring to add an atom, tap a bond to change it, drag between atoms to join them.
import * as THREE from 'three';
import { INK, MARK, MolView, SPHERE, flat } from '../draw';
import { el } from '../elements';
import { copy, gaps, happy, links, pieces, room, wants, used, type Mol, type P3 } from '../molecule';
import { Body, fold } from '../shape';
import type { Pointer, Scene } from '../stage';

export type Tool = 'add' | 'charge' | 'remove';
type Hit = { atom: number; at?: P3 } | { bond: number };

const RING = new THREE.TorusGeometry(0.24, 0.028, 8, 28), STUB = new THREE.CylinderGeometry(0.03, 0.03, 1, 8);
const v = new THREE.Vector3(), w = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const lower = (sym: string) => el(sym).name;
const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export class Bench implements Scene {
  root = new THREE.Group();
  mol: Mol = { atoms: [], bonds: [] };
  held = 'H';
  tool: Tool = 'add';
  locked = false;
  onChange: () => void = () => {};
  onSay: (text: string) => void = () => {};
  /** The atom the keyboard and the shape readout are on. */
  focus = -1;

  private past: Mol[] = [];
  private body = new Body(this.mol);
  private drawn = new MolView(this.mol);
  private extras: { mesh: THREE.Object3D; stub?: THREE.Mesh; node: number }[] = [];
  private calm = 0;
  private size = 2;
  private spin = 0;
  /** Someone who has turned the picture is left to it. */
  private turned = false;
  /** Just loaded, so it can be turned to face the camera before anyone sees it. */
  private fresh = true;
  private hit: Hit | null = null;
  private hover: Hit | null = null;
  private halo = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 8, 40), flat(MARK));
  private wire = new THREE.Mesh(STUB, flat(INK));
  private camera: THREE.PerspectiveCamera | null = null;
  /** On the way out of a knot: where each atom was, and where it belongs. */
  private glide: { from: P3[]; to: P3[]; t: number } | null = null;
  private checked = false;
  private age = 0;

  constructor() { this.root.add(this.halo, this.wire); this.halo.visible = this.wire.visible = false; this.rebuild(); }

  // ------------------------------------------------------------ changing the molecule

  load(m: Mol) { this.fresh = true; this.past = []; this.focus = -1; this.spin = 0; this.turned = false; this.root.rotation.set(0, 0, 0); this.mol = m.atoms.length && !m.atoms[0].p ? fold(m) : copy(m); this.rebuild(); this.onChange(); }
  get canUndo() { return this.past.length > 0; }
  undo() { const m = this.past.pop(); if (m) { this.mol = m; this.focus = Math.min(this.focus, m.atoms.length - 1); this.rebuild(); this.onChange(); } }
  clear() { if (this.mol.atoms.length) this.change(() => { this.mol = { atoms: [], bonds: [] }; this.focus = -1; }); }

  private change(f: () => void) {
    if (this.locked) return;
    this.past.push(copy(this.mol));
    if (this.past.length > 100) this.past.shift();
    f();
    this.rebuild();
    this.onChange();
  }

  /** Put the first atom down, or start a separate piece. */
  put(sym: string) { this.change(() => { this.mol.atoms.push({ el: sym, q: 0, p: this.mol.atoms.length ? [this.size + 0.6, 0, 0] : [0, 0, 0] }); this.focus = this.mol.atoms.length - 1; }); }

  attach(i: number, sym = this.held, at?: P3): boolean {
    const a = this.mol.atoms[i];
    if (!room(this.mol, i, 1, sym)) { this.onSay(this.full(i)); return false; }
    const open = this.body.nodes.find((n) => n.kind === 'gap' && n.owner === i);
    const p = at ?? open?.p ?? (a.p!.map((x) => x + (Math.random() - 0.5) * 1.6) as P3);
    this.change(() => { this.mol.bonds.push({ a: i, b: this.mol.atoms.push({ el: sym, q: 0, p: [...p] }) - 1, n: 1 }); this.focus = i; });
    return true;
  }
  /** Why an atom won't take any more. */
  private full(i: number): string {
    const a = this.mol.atoms[i], n = Math.max(...wants(a.el, a.q)), name = lower(a.el), all = links(this.mol)[i];
    if (used(all) < n) return `That ${name} can go past its usual bonds, but only without hydrogen on it.`;
    return n ? `That ${name} is full: ${a.q ? 'with this charge ' : ''}it makes ${many(n, 'bond')}.` : `That ${name} can’t make any bonds with this charge.`;
  }
  /** Join two atoms, or add another bond between them. */
  join(i: number, j: number): boolean {
    if (i === j) return false;
    const old = this.mol.bonds.findIndex((b) => (b.a === i && b.b === j) || (b.a === j && b.b === i));
    if (old >= 0) return this.raise(old, false);
    for (const [x, y] of [[i, j], [j, i]]) if (!room(this.mol, x, 1, this.mol.atoms[y].el)) { this.onSay(this.full(x)); return false; }
    this.change(() => { this.mol.bonds.push({ a: i, b: j, n: 1 }); this.focus = i; });
    return true;
  }
  /** Single, double, triple, and round again. */
  raise(k: number, wrap = true): boolean {
    const b = this.mol.bonds[k], ok = b.n < 3 && room(this.mol, b.a, 1, this.mol.atoms[b.b].el) && room(this.mol, b.b, 1, this.mol.atoms[b.a].el);
    if (!ok && (b.n === 1 || !wrap)) {
      const stuck = [b.a, b.b].find((i, x) => !room(this.mol, i, 1, this.mol.atoms[x ? b.a : b.b].el));
      this.onSay(stuck === undefined ? 'Three is the most.' : `A bigger bond needs a free place at both ends. ${this.full(stuck)}`);
      return false;
    }
    this.change(() => { this.mol.bonds[k].n = ok ? b.n + 1 : 1; });
    return true;
  }
  recharge(i: number) {
    this.change(() => {
      const a = this.mol.atoms[i], order = el(a.el).outer > 5 ? [0, -1, 1] : [0, 1, -1];
      a.q = order[(order.indexOf(a.q) + 1) % 3];
      this.focus = i;
    });
  }
  remove(i: number) {
    this.change(() => {
      this.mol.atoms.splice(i, 1);
      this.mol.bonds = this.mol.bonds.filter((b) => b.a !== i && b.b !== i).map((b) => ({ ...b, a: b.a - (b.a > i ? 1 : 0), b: b.b - (b.b > i ? 1 : 0) }));
      this.focus = -1;
    });
  }
  /** Hydrogen on every empty bond. */
  fill() {
    if (!this.body.nodes.some((n) => n.kind === 'gap')) return this.onSay('There are no empty bonds to fill.');
    this.change(() => {
      for (const n of this.body.nodes) if (n.kind === 'gap') this.mol.bonds.push({ a: n.owner, b: this.mol.atoms.push({ el: 'H', q: 0, p: [...n.p] }) - 1, n: 1 });
    });
  }

  private rebuild() {
    this.root.remove(this.drawn.root);
    for (const x of this.extras) { this.root.remove(x.mesh); if (x.stub) this.root.remove(x.stub); }
    this.extras = [];
    this.hit = this.hover = null;
    this.body = new Body(this.mol);
    this.drawn = new MolView(this.mol);
    this.root.add(this.drawn.root);
    const ls = links(this.mol);
    this.drawn.warn(new Set(this.mol.atoms.flatMap((_, i) => (!happy(this.mol, i, ls[i]) && gaps(this.mol, i, ls[i]) <= 0 ? [i] : []))));
    this.body.nodes.forEach((n, i) => {
      if (n.kind === 'gap') {
        const mesh = new THREE.Mesh(RING, flat('#8a5a9c')), stub = new THREE.Mesh(STUB, flat('#8a5a9c'));
        this.root.add(mesh, stub);
        this.extras.push({ mesh, stub, node: i });
      } else if (n.kind === 'pair') {
        const mesh = new THREE.Group();
        for (const s of [-1, 1]) { const d = new THREE.Mesh(SPHERE, flat(INK)); d.scale.setScalar(0.05); d.position.x = s * 0.09; mesh.add(d); }
        this.root.add(mesh);
        this.extras.push({ mesh, node: i });
      }
    });
    this.calm = 0;
    this.glide = null;
    this.checked = false;
    this.age = 0;
  }

  /** Closing a ring can leave everything in a knot that pushing and pulling won't undo. If so, fold it afresh. */
  private untangle() {
    this.checked = true;
    if (this.body.strain() < 0.13) return;
    const clean = fold(this.mol);
    if (new Body(copy(clean)).strain() > this.body.strain() * 0.7) return;
    const b = new Body(copy(clean));
    if (!this.turned && this.camera) { v.copy(this.camera.position); this.root.worldToLocal(v); for (let k = 0; k < 200; k++) b.face([v.x, v.y, v.z], 0.15); }
    this.glide = { from: this.mol.atoms.map((_, i) => [...this.body.nodes[i].p]), to: this.mol.atoms.map((_, i) => [...b.nodes[i].p]), t: 0 };
  }
  private slide(dt: number) {
    const g = this.glide!;
    g.t = Math.min(1, g.t + dt / 0.7);
    const k = g.t * g.t * (3 - 2 * g.t);
    const at = g.from.map((p, i) => p.map((x, j) => x + (g.to[i][j] - x) * k) as P3);
    this.mol.atoms.forEach((a, i) => { a.p = at[i]; this.body.nodes[i].p = [...at[i]]; });
    if (g.t < 1) return;
    const f = this.focus;
    this.rebuild();
    this.focus = f;
    this.checked = true;
  }

  /** Show off a finished molecule. */
  celebrate() { this.locked = true; this.focus = -1; if (!this.checked) this.untangle(); this.spin = 1; }

  // ------------------------------------------------------------ pointer

  private place(p: P3, at: Pointer): { x: number; y: number; z: number } {
    v.set(...p).applyMatrix4(this.root.matrixWorld);
    const z = v.distanceTo(at.camera.position);
    v.project(at.camera);
    return { x: ((v.x + 1) / 2) * at.w, y: ((1 - v.y) / 2) * at.h, z };
  }
  private find(at: Pointer): Hit | null {
    const perUnit = at.h / 2 / Math.tan((at.camera.fov * Math.PI) / 360);
    let best: Hit | null = null, near = Infinity;
    const shot = this.mol.atoms.map((_, i) => this.place(this.body.nodes[i].p, at));
    this.body.nodes.forEach((n, i) => {
      if (n.kind === 'pair' || (n.kind === 'gap' && this.tool !== 'add')) return;
      const s = n.kind === 'atom' ? shot[i] : this.place(n.p, at), r = ((n.kind === 'atom' ? el(this.mol.atoms[i].el).ball : 0.28) * perUnit) / s.z;
      const d = Math.hypot(s.x - at.x, s.y - at.y);
      // Small things on a phone get a fingertip's worth of room, but a direct hit always wins.
      const score = d < r ? s.z : d < Math.max(r, at.touch ? 24 : 12) ? s.z + 100 + d : Infinity;
      if (score < near) { near = score; best = n.kind === 'atom' ? { atom: i } : { atom: n.owner, at: [...n.p] }; }
    });
    if (near < 100) return best;
    let close = at.touch ? 18 : 10, found = -1;
    this.mol.bonds.forEach((b, k) => {
      const [p, q] = [shot[b.a], shot[b.b]], dx = q.x - p.x, dy = q.y - p.y;
      const t = Math.max(0.15, Math.min(0.85, ((at.x - p.x) * dx + (at.y - p.y) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(p.x + dx * t - at.x, p.y + dy * t - at.y);
      if (d < close) { close = d; found = k; }
    });
    return found >= 0 ? { bond: found } : best;
  }
  down(at: Pointer) { this.hit = this.locked ? null : this.find(at); return !!this.hit; }
  move(at: Pointer) {
    const over = this.locked ? null : this.find(at);
    this.hover = over;
    if (this.hit && 'atom' in this.hit && at.moved && this.camera) {
      // A line from the atom to the pointer, at the atom's own depth.
      const from = this.body.nodes[this.hit.atom].p;
      v.set(...from).applyMatrix4(this.root.matrixWorld).project(at.camera);
      v.set((at.x / at.w) * 2 - 1, 1 - (at.y / at.h) * 2, v.z).unproject(at.camera);
      this.root.worldToLocal(v);
      this.stretch(this.wire, w.set(...from), v);
      this.wire.visible = true;
    }
  }
  up(at: Pointer) {
    this.wire.visible = false;
    const hit = this.hit;
    this.hit = null;
    if (this.locked) return;
    if (at.moved) {
      if (!hit) this.turned = true;
      const end = hit && 'atom' in hit ? this.find(at) : null;
      if (hit && 'atom' in hit && end && 'atom' in end && end.atom !== hit.atom) this.join(hit.atom, end.atom);
      return;
    }
    if (!hit) { if (!this.mol.atoms.length && this.tool === 'add') this.put(this.held); return; }
    if ('bond' in hit) { if (this.tool === 'remove') this.change(() => { this.mol.bonds.splice(hit.bond, 1); }); else this.raise(hit.bond); return; }
    if (this.tool === 'remove') this.remove(hit.atom);
    else if (this.tool === 'charge') this.recharge(hit.atom);
    else this.attach(hit.atom, this.held, hit.at);
  }
  cursor(): string { return this.hover ? 'pointer' : ''; }
  /** The atom under the pointer, or the last one changed. */
  looking(): number { return this.hover && 'atom' in this.hover ? this.hover.atom : this.focus; }

  // ------------------------------------------------------------ frame

  private stretch(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
    const l = a.distanceTo(b) || 1e-6;
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).divideScalar(l));
    m.scale.set(1, l, 1);
  }
  frame() { return { w: this.size + 0.35, h: this.size + 0.35 }; }

  tick(dt: number, camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    if (this.glide) this.slide(dt);
    else if (this.calm < 40 && dt) {
      let speed = 0;
      for (let k = 0; k < 4; k++) speed = this.body.step(0.02, 0.88);
      this.body.settle();
      let turning = 0;
      if (!this.turned && !this.spin) {
        v.copy(camera.position); this.root.worldToLocal(v);
        for (let k = this.fresh ? 200 : 1; k > 0; k--) turning = this.body.face([v.x, v.y, v.z], 0.15);
        this.fresh = false;
      }
      this.calm = speed < 0.01 && turning < 0.001 ? this.calm + 1 : 0;
      this.age++;
      if ((this.calm > 12 || this.age > 45) && !this.checked) this.untangle(); // some knots never stop wriggling
      this.size = Math.max(1.15, ...this.body.nodes.map((n) => Math.hypot(...n.p) + 0.45));
    }
    if (this.spin && !matchMedia('(prefers-reduced-motion: reduce)').matches) this.root.rotation.y += dt * 0.5;
    this.root.updateMatrixWorld();
    const eye = this.root.worldToLocal(camera.position.clone());
    const turn = this.root.quaternion.clone().invert().multiply(camera.quaternion);
    this.drawn.sync(camera, (i) => this.body.nodes[i].p);
    for (const x of this.extras) {
      x.mesh.visible = !this.glide;
      if (x.stub) x.stub.visible = !this.glide;
      const n = this.body.nodes[x.node], from = this.body.nodes[n.owner].p;
      x.mesh.position.set(...n.p);
      x.mesh.quaternion.copy(turn);
      if (x.stub) {
        const on = !!this.hover && 'at' in this.hover && !!this.hover.at && this.hover.atom === n.owner && Math.hypot(...n.p.map((c, k) => c - (this.hover as { at: P3 }).at[k])) < 0.35;
        x.mesh.scale.setScalar(on ? 1.3 : 1);
        v.set(...from); w.set(...n.p);
        w.addScaledVector(w.clone().sub(v).normalize(), -0.24);
        this.stretch(x.stub, v, w);
      }
    }
    const f = this.hit && 'atom' in this.hit ? this.hit.atom : this.focus;
    this.halo.visible = f >= 0 && f < this.mol.atoms.length && !this.locked;
    if (this.halo.visible) {
      const r = el(this.mol.atoms[f].el).ball + 0.1;
      this.halo.position.set(...this.body.nodes[f].p);
      this.halo.position.addScaledVector(eye.sub(this.halo.position).normalize(), -0.02);
      this.halo.quaternion.copy(turn);
      this.halo.scale.setScalar(r);
    }
  }
  get split() { return pieces(this.mol).length > 1; }
}

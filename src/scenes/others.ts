// The pictures for salts, reactions and flasks.
import * as THREE from 'three';
import { INK, MolView, MARK, SPHERE, STICK, ball, flat, label, outline, toon } from '../draw';
import { el } from '../elements';
import type { Ion } from '../ions';
import type { Part, Salt } from '../levels/types';
import { read, type Mol, type P3 } from '../molecule';
import { fold, lay } from '../shape';
import type { Scene } from '../stage';

const folded = new Map<string, Mol>();
/** A molecule in its proper shape. Working it out takes a moment, so it's only done once. */
export const shaped = (smiles: string): Mol => {
  let m = folded.get(smiles);
  if (!m) folded.set(smiles, (m = lay(fold(read(smiles)))));
  return m;
};
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- salts: two towers of charge

const BOX = new THREE.BoxGeometry(1, 1, 1);
export class Towers implements Scene {
  root = new THREE.Group();
  view: [number, number, number] = [0.12, 0.12, 1];
  private blocks = new THREE.Group();
  private crystal: { g: THREE.Object3D; to: THREE.Vector3; from: THREE.Vector3 }[] = [];
  private mols: MolView[] = [];
  private rods: THREE.Object3D[] = [];
  private high = 2;
  private t = 0;
  private wide = 3;

  constructor() { this.root.add(this.blocks); }

  /** Each ion is a block as tall as its charge. Level towers mean the charges cancel. */
  set(ions: Ion[], n: Record<string, number>) {
    this.blocks.clear();
    const top = { p: 0, m: 0 };
    const put = (x: number, i: Ion, y: number) => {
      const h = Math.abs(i.q), a = new THREE.Mesh(BOX, toon(i.colour)), b = new THREE.Mesh(BOX, outline);
      a.scale.set(1.9, h - 0.08, 1); b.scale.set(1.98, h, 1.08);
      a.position.set(x, y + h / 2, 0); b.position.copy(a.position);
      const t = label(i.key, 0.62, INK, { formula: true });
      t.position.set(x, y + h / 2, 0.6);
      this.blocks.add(a, b, t);
    };
    for (const i of ions) for (let k = 0; k < (n[i.key] ?? 0); k++) {
      if (i.q > 0) { put(-1.35, i, top.p); top.p += i.q; } else { put(1.35, i, top.m); top.m -= i.q; }
    }
    this.high = Math.max(3, top.p, top.m);
    const floor = new THREE.Mesh(BOX, toon('#d9d3e2')), edge = new THREE.Mesh(BOX, outline);
    floor.scale.set(5.6, 0.16, 1.6); edge.scale.set(5.68, 0.24, 1.68);
    floor.position.y = edge.position.y = -0.12;
    this.blocks.add(floor, edge);
    for (const [x, text] of [[-1.35, `${top.p}+`], [1.35, `${top.m}−`]] as const) {
      const s = label(text, 0.7); s.position.set(x, -0.7, 0.3); this.blocks.add(s);
    }
    // A line across from the taller tower shows what's missing.
    if (top.p !== top.m) {
      const y = Math.max(top.p, top.m), line = new THREE.Mesh(BOX, flat(INK));
      line.scale.set(4.9, 0.04, 0.04); line.position.set(0, y, 0.55);
      this.blocks.add(line);
    } else if (top.p) {
      const line = new THREE.Mesh(BOX, flat(MARK)); line.scale.set(4.9, 0.12, 0.12); line.position.set(0, top.p, 0.55); this.blocks.add(line);
    }
    this.blocks.position.y = -(this.high - 0.8) / 2;
  }

  /** The finished salt: its real crystal where we have one, or a cluster of its ions. */
  build(l: Salt, ions: Record<string, Ion>) {
    this.root.remove(this.blocks);
    const add = (g: THREE.Object3D, p: P3, k: number) => {
      const to = new THREE.Vector3(...p), from = to.clone().normalize().multiplyScalar(9 + (k % 7));
      if (!Number.isFinite(from.x) || !to.length()) from.set(0, 9, 0);
      this.crystal.push({ g, to, from }); this.root.add(g);
    };
    const [plus, minus] = Object.keys(l.want).map((k) => ions[k]);
    if (l.crystal === 'rock') {
      let k = 0;
      for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) for (let z = 0; z < 4; z++) {
        const i = (x + y + z) % 2 ? minus : plus;
        add(ball(i.q > 0 ? 0.4 : 0.62, i.colour), [(x - 1.5) * 1.05, (y - 1.5) * 1.05, (z - 1.5) * 1.05], k++);
      }
      this.wide = 3.1;
    } else if (l.crystal === 'fluorite') {
      const s = 1.35;
      let k = 0;
      for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) if ((x + y + z) % 2 === 0) add(ball(0.42, plus.colour), [(x - 1) * s, (y - 1) * s, (z - 1) * s], k++);
      for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) add(ball(0.5, minus.colour), [x * s, y * s, z * s], k++);
      // A line from each fluoride to the four calciums it touches.
      for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) for (const [i, j, h] of [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]) {
        const sign = Math.sign(x * y * z), d = new THREE.Vector3(i, j, h).multiplyScalar(sign), rod = new THREE.Mesh(STICK, toon('#9a93a6'));
        rod.scale.set(0.05, (Math.sqrt(3) / 2) * s, 0.05);
        rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
        rod.position.set(x, y, z).addScaledVector(d, 0.25).multiplyScalar(s);
        rod.visible = false;
        this.rods.push(rod); this.root.add(rod);
      }
      this.wide = 2.8;
    } else {
      const parts = Object.entries(l.want).flatMap(([k, n]) => Array<string>(n * (n + (l.want[plus.key] ?? 0) > 5 ? 1 : 2)).fill(ions[k].smiles));
      const m = shaped(parts.join('.')), v = new MolView(m);
      this.mols.push(v); this.root.add(v.root);
      this.wide = v.reach() + 0.4;
    }
    this.t = 0;
  }
  frame() { return this.crystal.length || this.mols.length ? { w: this.wide, h: this.wide } : { w: 3.4, h: (this.high + 1.8) / 2 + 0.3, d: 0.6 }; }
  tick(dt: number, camera: THREE.PerspectiveCamera) {
    this.t += dt;
    if (this.crystal.length || this.mols.length) { if (!still()) this.root.rotation.y += dt * 0.35; }
    this.crystal.forEach((c, i) => {
      const k = still() ? 1 : Math.min(1, Math.max(0, this.t * 1.4 - i * 0.012));
      c.g.position.lerpVectors(c.from, c.to, 1 - (1 - k) ** 3);
    });
    for (const r of this.rods) r.visible = this.t > 1 || still();
    for (const m of this.mols) m.sync(camera);
  }
}

// ---------------------------------------------------------------- reactions: what goes in and what comes out

export class Sides implements Scene {
  root = new THREE.Group();
  view: [number, number, number] = [0, 0.12, 1];
  private views: MolView[] = [];
  private w = 6;
  private h = 3;
  private glow = 0;

  set(left: { f: string; smiles: string; n: number }[], right: { f: string; smiles: string; n: number }[]) {
    this.root.clear();
    this.views = [];
    const half = (list: typeof left) => list.map((s) => {
      const mol = shaped(s.smiles), r = Math.max(...mol.atoms.map((a) => Math.hypot(...a.p!) + el(a.el).ball));
      // Big numbers of big molecules would only be a blur, so stop drawing at some point.
      const n = Math.min(s.n, Math.max(4, Math.floor(200 / mol.atoms.length)));
      const across = Math.max(1, Math.ceil(Math.sqrt(n * 0.8))), down = Math.max(1, Math.ceil(n / across)), step = r * 2 + 0.25;
      return { ...s, mol, n, across, down, step, w: across * step, h: down * step };
    });
    const L = half(left), R = half(right), tall = Math.max(...[...L, ...R].map((s) => s.h));
    const width = (list: typeof L) => list.reduce((x, s) => x + s.w + 0.9, 0);
    const a = width(L), b = width(R), all = a + b + 1.4, big = Math.max(0.72, all / 24); // words stay readable when there's a lot to fit in
    const place = (list: typeof L, x0: number) => {
      let x = x0;
      list.forEach((s, k) => {
        if (k) { const p = label('+', 0.9); p.position.set(x - 0.45, 0, 0); this.root.add(p); }
        for (let i = 0; i < s.n; i++) {
          const v = new MolView(s.mol, s.mol.atoms.length < 14);
          v.root.position.set(x + ((i % s.across) + 0.5) * s.step, s.h / 2 - (Math.floor(i / s.across) + 0.5) * s.step, 0);
          this.root.add(v.root); this.views.push(v);
        }
        const name = label(s.f, big, s.n ? INK : '#8b8296', { formula: true });
        name.position.set(x + s.w / 2, -tall / 2 - big * 0.8, 0);
        this.root.add(name);
        x += s.w + 0.9;
      });
    };
    place(L, -all / 2 + 0.45);
    place(R, -all / 2 + a + 1.4 + 0.45);
    const arrow = new THREE.Group(), shaft = new THREE.Mesh(BOX, flat(INK)), head = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 3), flat(INK));
    shaft.scale.set(0.9, 0.08, 0.08); head.position.x = 0.5; head.rotation.z = -Math.PI / 2;
    arrow.add(shaft, head); arrow.position.x = -all / 2 + a + 0.6;
    this.root.add(arrow);
    this.w = all / 2 + 0.2; this.h = tall / 2 + big * 1.4;
  }
  celebrate() { this.glow = 1; }
  frame() { return { w: this.w, h: this.h, d: 0.8 }; }
  tick(dt: number, camera: THREE.PerspectiveCamera) {
    if (this.glow && !still()) for (const v of this.views) v.root.rotation.y += dt * 0.9;
    for (const v of this.views) v.sync(camera);
  }
}

// ---------------------------------------------------------------- flasks

const R = 1.5, H = 3.2;
const PLAIN = new THREE.Color('#d3dbe8');
/** Drawn after the liquid, so what's floating in it keeps its own colour. */
const afloat = new Map<string, THREE.Material>();
const floating = (key: string, m: THREE.Material) => { let c = afloat.get(key); if (!c) { c = m.clone(); c.transparent = true; afloat.set(key, c); } return c; };
export class Beaker implements Scene {
  root = new THREE.Group();
  view: [number, number, number] = [0, 0.28, 1];
  private liquid: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>;
  private top: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>;
  private level = 0.5;
  private want = 0.5;
  private colour = PLAIN.clone();
  private goal = PLAIN.clone();
  private bits: { m: THREE.Group; p: THREE.Vector3; v: THREE.Vector3 }[] = [];
  private drops: { m: THREE.Object3D; wait: number; y: number; land?: () => void }[] = [];

  constructor() {
    const points = [[0, 0], [R, 0], [R + 0.03, 0.08], [R + 0.03, H], [R + 0.16, H + 0.1]].map(([x, y]) => new THREE.Vector2(x, y));
    const glass = new THREE.Mesh(new THREE.LatheGeometry(points, 48), new THREE.MeshBasicMaterial({ color: '#b9c6da', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }));
    glass.renderOrder = 5;
    this.liquid = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.05, R - 0.05, 1, 48, 1, true), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false }));
    this.top = new THREE.Mesh(new THREE.CircleGeometry(R - 0.05, 48), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false }));
    this.top.rotation.x = -Math.PI / 2;
    this.liquid.renderOrder = 3; this.top.renderOrder = 4;
    const ring = (y: number, r: number, t = 0.03) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 64), flat(INK)); m.rotation.x = Math.PI / 2; m.position.y = y; return m; };
    this.root.add(glass, this.liquid, this.top, ring(0, R), ring(H + 0.1, R + 0.16, 0.035));
    for (let i = 1; i < 6; i++) { const t = new THREE.Mesh(BOX, flat(INK)); t.scale.set(i % 2 ? 0.22 : 0.4, 0.025, 0.02); t.position.set(-0.4 - (i % 2 ? 0.09 : 0), (i * H) / 6.4, R + 0.02); this.root.add(t); }
    this.root.children.forEach((c) => (c.position.y -= H / 2));
  }
  fill(k: number) { this.want = k; }
  /** Colour of the liquid, or null for plain water. */
  tint(c: string | null) { if (c) this.goal.set(c.replace(/(\d) (?=\d)/g, '$1,')); else this.goal.copy(PLAIN); }

  parts(list: Part[]) {
    const want = list.flatMap((p) => Array<string>(Math.min(40, p.n)).fill(p.colour));
    while (this.bits.length > want.length) this.root.remove(this.bits.pop()!.m);
    want.forEach((c, i) => {
      if (!this.bits[i]) {
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (R - 0.3);
        const s = 0.5;
        const m = ball(0.11, c);
        this.root.add(m);
        this.bits.push({ m, p: new THREE.Vector3(Math.cos(a) * r, Math.random(), Math.sin(a) * r), v: new THREE.Vector3(Math.random() - 0.5, (Math.random() - 0.5) * 0.4, Math.random() - 0.5).multiplyScalar(s) });
      }
      const [a, b] = this.bits[i].m.children as THREE.Mesh[];
      a.material = floating(c, toon(c)); b.material = floating('edge', outline);
      a.renderOrder = b.renderOrder = 6;
    });
  }
  /** Drops fall in one after another. */
  drip(n: number, colour: string, land: () => void) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Group(), a = new THREE.Mesh(SPHERE, toon(colour)), b = new THREE.Mesh(SPHERE, outline);
      a.scale.set(0.13, 0.17, 0.13); b.scale.set(0.165, 0.205, 0.165);
      m.add(a, b); m.visible = false;
      this.root.add(m);
      this.drops.push({ m, wait: i * 0.18, y: H / 2 + 1.3, land: i === n - 1 ? land : undefined });
    }
  }
  frame() { return { w: R + 0.7, h: H / 2 + 0.65, d: 0.9 }; }
  tick(dt: number) {
    this.level += (this.want - this.level) * (1 - Math.exp(-dt * 6));
    this.colour.lerp(this.goal, 1 - Math.exp(-dt * 3));
    const h = Math.max(0.05, this.level * H);
    this.liquid.scale.y = h; this.liquid.position.y = -H / 2 + h / 2;
    this.top.position.y = -H / 2 + h;
    this.liquid.material.color.copy(this.colour); this.top.material.color.copy(this.colour);
    for (const b of this.bits) {
      if (!still()) b.p.addScaledVector(b.v, dt);
      const r = Math.hypot(b.p.x, b.p.z), most = R - 0.22;
      if (r > most) { const nx = b.p.x / r, nz = b.p.z / r, d = b.v.x * nx + b.v.z * nz; if (d > 0) { b.v.x -= 2 * d * nx; b.v.z -= 2 * d * nz; } }
      if (b.p.y > 1) b.v.y = -Math.abs(b.v.y); else if (b.p.y < 0) b.v.y = Math.abs(b.v.y);
      b.m.position.set(b.p.x, -H / 2 + 0.16 + b.p.y * Math.max(0, h - 0.32), b.p.z);
    }
    for (const d of [...this.drops]) {
      if ((d.wait -= dt) > 0) continue;
      d.m.visible = true;
      d.y -= dt * (still() ? 20 : 5.5);
      d.m.position.set(0, d.y, 0);
      if (d.y < -H / 2 + h) { this.root.remove(d.m); this.drops.splice(this.drops.indexOf(d), 1); d.land?.(); }
    }
  }
}

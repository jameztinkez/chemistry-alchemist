// The look of the 3D pictures: flat colours with an ink outline, like a textbook drawing.
import * as THREE from 'three';
import { el } from './elements';
import type { Mol, P3 } from './molecule';

export const INK = '#2a1233', PAPER = '#f3f1f7', MARK = '#f5d327', PEN = '#c8203a';

const ramp = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 225, 225, 225, 255, 255, 255, 255, 255]), 3, 1);
ramp.needsUpdate = true;
const toons = new Map<string, THREE.MeshToonMaterial>();
export const toon = (colour: string) => {
  let m = toons.get(colour);
  if (!m) toons.set(colour, (m = new THREE.MeshToonMaterial({ color: colour, gradientMap: ramp })));
  return m;
};
export const flat = (colour: string, opacity = 1) => new THREE.MeshBasicMaterial({ color: colour, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
export const outline = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
const alarm = new THREE.MeshBasicMaterial({ color: PEN, side: THREE.BackSide });

export const SPHERE = new THREE.SphereGeometry(1, 28, 20);
export const STICK = new THREE.CylinderGeometry(1, 1, 1, 14);
const EDGE = 0.035;

/** A ball with an outline. */
export function ball(r: number, colour: string): THREE.Group {
  const g = new THREE.Group();
  const a = new THREE.Mesh(SPHERE, toon(colour)), b = new THREE.Mesh(SPHERE, outline);
  a.scale.setScalar(r); b.scale.setScalar(r + EDGE);
  g.add(a, b);
  return g;
}

// ---------------------------------------------------------------- words

const words = new Map<string, { map: THREE.CanvasTexture; w: number }>();
/** Text on a card facing the camera. Understands the same formulas as text.ts: SO4^2-. */
function word(text: string, colour: string, asFormula: boolean) {
  const key = `${text}|${colour}|${asFormula}`;
  const old = words.get(key);
  if (old) return old;
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  const [body, q] = asFormula ? text.split('^') : [text, undefined];
  const parts = asFormula ? [...body.matchAll(/([A-Za-z()]+|×|\s+|[+→])|(\d+)/g)].map((m, i) => ({ t: m[0], sub: !!m[2] && i > 0 })) : [{ t: body, sub: false }];
  const all = [...parts.map((p) => ({ t: p.t, size: p.sub ? 56 : 88, dy: p.sub ? 20 : 0 })), ...(q ? [{ t: q.replace('-', '−'), size: 58, dy: -34 }] : [])];
  const font = (s: number) => `700 ${s}px Lexend, system-ui, sans-serif`;
  let w = 8;
  for (const p of all) { g.font = font(p.size); w += g.measureText(p.t).width; }
  c.width = Math.ceil(w); c.height = 128;
  let x = 4;
  g.fillStyle = colour; g.textBaseline = 'middle';
  for (const p of all) { g.font = font(p.size); g.fillText(p.t, x, 68 + p.dy); x += g.measureText(p.t).width; }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const made = { map, w: c.width / 128 };
  words.set(key, made);
  return made;
}
/** Words drawn before the font arrived would keep the wrong one. */
export const forgetWords = () => words.clear();

export function label(text: string, height: number, colour = INK, o: { formula?: boolean; over?: boolean } = {}): THREE.Sprite {
  const { map, w } = word(text, colour, o.formula ?? false);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: !o.over, depthWrite: false }));
  s.scale.set(height * w, height, 1);
  s.renderOrder = o.over ? 10 : 2;
  return s;
}

// ---------------------------------------------------------------- molecules

const light = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150; };
const symbol = (sym: string, q: number) => sym + (q ? `^${Math.abs(q) > 1 ? Math.abs(q) : ''}${q > 0 ? '+' : '-'}` : '');

const V = THREE.Vector3;
const a = new V(), b = new V(), dir = new V(), side = new V(), eye = new V(), UP = new V(0, 1, 0);

/** Balls and sticks for one molecule. Call `sync` whenever an atom or the camera moves. */
export class MolView {
  root = new THREE.Group();
  private atoms: { g: THREE.Group; edge: THREE.Mesh; text: THREE.Sprite; r: number }[] = [];
  private bonds: { i: number; j: number; sticks: THREE.Mesh[][]; n: number }[] = [];

  constructor(public mol: Mol, letters = true) {
    for (const atom of mol.atoms) {
      const e = el(atom.el), r = e.ball * (atom.q > 0 && !e.bonds.length ? 0.9 : 1), g = ball(r, e.colour);
      const text = label(symbol(atom.el, atom.q), r * (atom.el.length + (atom.q ? 1 : 0) > 1 ? 0.95 : 1.15), light(e.colour) ? INK : '#ffffff', { formula: true });
      text.visible = letters;
      this.atoms.push({ g, edge: g.children[1] as THREE.Mesh, text, r });
      this.root.add(g, text);
    }
    for (const bond of mol.bonds) {
      const sticks: THREE.Mesh[][] = [];
      for (let k = 0; k < bond.n; k++) {
        const pair = [new THREE.Mesh(STICK, toon('#9a93a6')), new THREE.Mesh(STICK, outline)];
        sticks.push(pair);
        this.root.add(...pair);
      }
      this.bonds.push({ i: bond.a, j: bond.b, sticks, n: bond.n });
    }
  }
  /** Red outlines for atoms with too many bonds. */
  warn(bad: Set<number>) { this.atoms.forEach((x, i) => { x.edge.material = bad.has(i) ? alarm : outline; x.edge.scale.setScalar(x.r + (bad.has(i) ? EDGE * 2.6 : EDGE)); }); }

  /** `camera` is in the world; the molecule's own group may be moved and turned. */
  sync(camera: THREE.Camera, at: (i: number) => P3 = (i) => this.mol.atoms[i].p!) {
    eye.copy(camera.position);
    this.root.updateWorldMatrix(true, false);
    this.root.worldToLocal(eye);
    this.atoms.forEach((x, i) => {
      x.g.position.set(...at(i));
      a.copy(eye).sub(x.g.position).normalize();
      x.text.position.copy(x.g.position).addScaledVector(a, x.r * 1.13 + 0.03);
    });
    for (const s of this.bonds) {
      a.set(...at(s.i)); b.set(...at(s.j));
      dir.copy(b).sub(a);
      const l = dir.length() || 1e-6;
      dir.divideScalar(l);
      // Double and triple bonds always turn their flat side to you, so you can count them.
      side.copy(eye).sub(a).cross(dir).normalize();
      const r = s.n === 1 ? 0.085 : 0.055, gap = s.n === 3 ? 0.17 : 0.105;
      s.sticks.forEach((pair, k) => pair.forEach((m, edge) => {
        m.position.copy(a).add(b).multiplyScalar(0.5).addScaledVector(side, (k - (s.n - 1) / 2) * 2 * gap * (s.n === 3 ? 0.5 : 1) * (s.n === 3 ? 2 : 1) * 0.9);
        m.quaternion.setFromUnitVectors(UP, dir);
        const w = r + (edge ? EDGE * 0.8 : 0);
        m.scale.set(w, l, w);
      }));
    }
  }
  /** Distance from the middle to the furthest edge. */
  reach() { return Math.max(...this.mol.atoms.map((x, i) => Math.hypot(...x.p!) + this.atoms[i].r)); }
}

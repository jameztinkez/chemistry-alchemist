// The camera, the light and the frame loop. What's in the picture comes from a Scene.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PAPER } from './draw';

export interface Scene {
  root: THREE.Object3D;
  /** Half the width and height that has to fit on screen, centred on the origin. */
  frame(): { w: number; h: number; d?: number };
  tick(dt: number, camera: THREE.PerspectiveCamera): void;
  /** Where the camera starts, as a direction. */
  view?: [number, number, number];
  /** Return true to keep the camera still while the pointer is down. */
  down?(at: Pointer): boolean;
  move?(at: Pointer): void;
  up?(at: Pointer): void;
}
export interface Pointer { x: number; y: number; w: number; h: number; camera: THREE.PerspectiveCamera; touch: boolean; moved: boolean }

export class Stage {
  private renderer: THREE.WebGLRenderer;
  private world = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, 1, 0.1, 400);
  private controls: OrbitControls;
  private scene: Scene | null = null;
  private last = 0;
  private from = { x: 0, y: 0 };
  private held = false;
  private moved = false;
  /** Someone who has zoomed keeps their distance. */
  private zoomed = 1;
  active = false;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.world.background = new THREE.Color(PAPER);
    const sun = new THREE.DirectionalLight('#ffffff', 2.4);
    sun.position.set(-0.6, 1, 0.8);
    this.camera.add(sun, sun.target); // the light comes from over your shoulder, whichever way you turn
    sun.target.position.set(0, 0, -1);
    this.world.add(new THREE.AmbientLight('#ffffff', 1.5), this.camera);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enablePan = false;
    this.controls.enableDamping = true;
    canvas.addEventListener('wheel', () => requestAnimationFrame(() => (this.zoomed = this.distance() / this.wanted())), { passive: true });

    const at = (e: PointerEvent): Pointer => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height, camera: this.camera, touch: e.pointerType === 'touch', moved: this.moved };
    };
    // Runs before the camera controls see it, so grabbing an atom never turns the view.
    canvas.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button) return;
      this.moved = false;
      this.from = { x: e.clientX, y: e.clientY };
      this.held = true;
      if (this.scene?.down?.(at(e))) { this.controls.enabled = false; canvas.setPointerCapture(e.pointerId); }
    }, { capture: true });
    canvas.addEventListener('pointermove', (e) => {
      if (this.held && Math.hypot(e.clientX - this.from.x, e.clientY - this.from.y) > (e.pointerType === 'touch' ? 12 : 6)) this.moved = true;
      this.scene?.move?.(at(e));
    });
    const drop = (e: PointerEvent, cancel = false) => {
      if (!this.held) return;
      this.held = false;
      if (cancel) this.moved = true;
      this.scene?.up?.(at(e));
      this.controls.enabled = true;
      this.zoomed = this.distance() / this.wanted();
    };
    canvas.addEventListener('pointerup', (e) => drop(e));
    canvas.addEventListener('pointercancel', (e) => drop(e, true));
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement!);
    requestAnimationFrame((t) => this.loop(t));
  }

  /** Pixels on the left that something else is using. The picture is centred in what's left. */
  private left = 0;
  show(scene: Scene, left = 0) {
    this.left = left;
    if (this.scene) this.world.remove(this.scene.root);
    this.scene = scene;
    this.world.add(scene.root);
    this.zoomed = 1;
    this.resize();
    this.controls.target.set(0, 0, 0);
    this.camera.position.set(...(scene.view ?? [0.25, 0.3, 1])).normalize().multiplyScalar(this.wanted());
    this.controls.update();
  }

  private distance() { return this.camera.position.distanceTo(this.controls.target); }
  private wanted() {
    const f = this.scene?.frame() ?? { w: 3, h: 3 }, t = Math.tan((this.camera.fov * Math.PI) / 360);
    return Math.max(f.h / t, f.w / t / this.camera.aspect) * 1.08 + (f.d ?? 0);
  }

  private loop(now: number) {
    requestAnimationFrame((t) => this.loop(t));
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (this.active) this.step(dt);
  }
  /** Move everything on by dt seconds and draw it. */
  step(dt: number) {
    if (!this.scene) return;
    if (!this.held) { // drift to where everything fits
      const goal = this.wanted() * this.zoomed, d = this.distance();
      this.camera.position.sub(this.controls.target).multiplyScalar((d + (goal - d) * (1 - Math.exp(-dt * 5))) / d).add(this.controls.target);
    }
    this.controls.update();
    this.camera.updateMatrixWorld();
    this.scene.tick(dt, this.camera);
    this.renderer.render(this.world, this.camera);
  }
  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement!;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    const free = Math.max(80, w - this.left);
    this.camera.aspect = free / h;
    this.camera.setViewOffset(free, h, free - w, 0, w, h);
    this.camera.updateProjectionMatrix();
    if (this.active) this.step(0);
  }
}

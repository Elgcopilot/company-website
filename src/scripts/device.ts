/**
 * The ELG unit: one procedural 3D object that explains the company.
 * Five layers (sensor board, controller, Linux board, radio, screen) in a
 * white enclosure, standing on a giant circuit board. No model files: all
 * geometry and board textures are generated here. On the home page a cloud
 * of dots (dots.ts) shares this scene and turns into the unit.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { BIRD_PATH } from '@/data/bird';
import { breathe, pacer } from './gpu';

export interface Pose {
  /** 0 closed, 1 fully open */
  open: number;
  /** weight of the featured layer: sensors, controller, linux, radio, screen */
  focus: [number, number, number, number, number];
  yaw: number;
  pitch: number;
  /** camera distance and the height it looks at */
  dist: number;
  look: number;
  floor: number;
  signal: number;
  /** dot cloud: 0 hummingbird, 1 race car, 2 the unit, 3 the dashboard */
  shape: number;
  /** 0 the unit is only dots, 1 it is solid */
  solid: number;
  screen: number;
}

const F = (i: number): Pose['focus'] => [0, 1, 2, 3, 4].map((k) => (k === i ? 1 : 0)) as Pose['focus'];
export const POSES: Record<string, Pose> = {
  bird: { open: 0, focus: F(-1), yaw: -0.3, pitch: 0.05, dist: 14.6, look: 2.62, floor: 0, signal: 0, shape: 0, solid: 0, screen: 0 },
  car: { open: 0, focus: F(-1), yaw: 0.66, pitch: 0.2, dist: 15, look: 1.5, floor: 0.45, signal: 0, shape: 1, solid: 0, screen: 0 },
  unit: { open: 0, focus: F(-1), yaw: -0.62, pitch: 0.34, dist: 12.8, look: 1.35, floor: 0.7, signal: 0, shape: 2, solid: 1, screen: 0 },
  whole: { open: 0, focus: F(-1), yaw: -0.62, pitch: 0.4, dist: 12.2, look: 1.62, floor: 0.85, signal: 1, shape: 2, solid: 1, screen: 1 },
  opened: { open: 1, focus: F(-1), yaw: -0.5, pitch: 0.3, dist: 14.6, look: 2.5, floor: 0.4, signal: 0, shape: 2, solid: 1, screen: 1 },
  sensors: { open: 1, focus: F(0), yaw: -0.28, pitch: 0.62, dist: 10.2, look: 0.9, floor: 0.2, signal: 0, shape: 2, solid: 1, screen: 1 },
  controller: { open: 1, focus: F(1), yaw: 0.1, pitch: 0.62, dist: 10, look: 1.8, floor: 0.1, signal: 0, shape: 2, solid: 1, screen: 1 },
  linux: { open: 1, focus: F(2), yaw: 0.42, pitch: 0.6, dist: 10, look: 2.75, floor: 0, signal: 0, shape: 2, solid: 1, screen: 1 },
  radio: { open: 1, focus: F(3), yaw: 0.16, pitch: 0.46, dist: 10.6, look: 3.95, floor: 0, signal: 0.6, shape: 2, solid: 1, screen: 1 },
  screen: { open: 0, focus: F(4), yaw: -0.34, pitch: 0.2, dist: 11.2, look: 2.05, floor: 0.6, signal: 1, shape: 3, solid: 1, screen: 1 },
};

export function mixPose(a: Pose, b: Pose, t: number): Pose {
  const m = (x: number, y: number) => x + (y - x) * t;
  return {
    open: m(a.open, b.open), yaw: m(a.yaw, b.yaw), pitch: m(a.pitch, b.pitch), dist: m(a.dist, b.dist),
    look: m(a.look, b.look), floor: m(a.floor, b.floor), signal: m(a.signal, b.signal),
    shape: m(a.shape, b.shape), solid: m(a.solid, b.solid), screen: m(a.screen, b.screen),
    focus: a.focus.map((v, i) => m(v, b.focus[i])) as Pose['focus'],
  };
}

// ---------------------------------------------------------------- textures
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
type Line = [number, number][];

/** Buses of parallel traces with 45° turns, the way a router lays them. */
function routeBuses(w: number, h: number, count: number, pitch: number, rand: () => number): Line[] {
  const lines: Line[] = [];
  for (let b = 0; b < count; b++) {
    const n = 2 + Math.floor(rand() * 5);
    const horizontal = rand() > 0.45;
    const L = horizontal ? w : h;
    const x0 = rand() * w, y0 = rand() * h;
    const a = L * (0.08 + rand() * 0.22), d = L * (0.03 + rand() * 0.12) * (rand() > 0.5 ? 1 : -1), c = L * (0.06 + rand() * 0.26);
    const dir = rand() > 0.5 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const o = i * pitch, k = Math.sign(d) * dir * o * 0.41;
      lines.push(
        horizontal
          ? [[x0, y0 + o], [x0 + dir * a - k, y0 + o], [x0 + dir * (a + Math.abs(d)) - k, y0 + o + d], [x0 + dir * (a + Math.abs(d) + c), y0 + o + d]]
          : [[x0 + o, y0], [x0 + o, y0 + dir * a - k], [x0 + o + d, y0 + dir * (a + Math.abs(d)) - k], [x0 + o + d, y0 + dir * (a + Math.abs(d) + c)]],
      );
    }
  }
  return lines;
}
const strokeLine = (c: CanvasRenderingContext2D, l: Line) => {
  c.beginPath(); l.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
};
function canvas(w: number, h: number) {
  const el = document.createElement('canvas'); el.width = w; el.height = h;
  return [el, el.getContext('2d')!] as const;
}

function boardTextures(seed: number, label: string) {
  const W = 1024, H = 704, rand = rng(seed);
  const [cEl, c] = canvas(W, H), [oEl, o] = canvas(W, H);
  c.fillStyle = '#06533a'; c.fillRect(0, 0, W, H);
  o.fillStyle = 'rgb(0,110,0)'; o.fillRect(0, 0, W, H); // g: roughness, b: metalness
  c.lineJoin = c.lineCap = 'round';
  c.fillStyle = '#054a33';
  for (let i = 0; i < 6; i++) c.fillRect(rand() * W, rand() * H, 120 + rand() * 260, 80 + rand() * 200);
  const lines = routeBuses(W, H, 34, 9, rand);
  c.strokeStyle = '#0f7a56'; c.lineWidth = 3.4; lines.forEach((l) => strokeLine(c, l));
  const pad = (x: number, y: number, r: number, hole = true) => {
    c.fillStyle = '#e2b45a'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    o.fillStyle = 'rgb(0,70,255)'; o.beginPath(); o.arc(x, y, r, 0, 7); o.fill();
    if (hole) { c.fillStyle = '#08241b'; c.beginPath(); c.arc(x, y, r * 0.45, 0, 7); c.fill(); }
  };
  lines.forEach((l) => { const e = l[3]; pad(l[0][0], l[0][1], 5.5); pad(e[0], e[1], 5.5); });
  for (let i = 0; i < 90; i++) pad(rand() * W, rand() * H, 3.6);
  // plated edge and corner mounting holes
  c.strokeStyle = '#e2b45a'; c.lineWidth = 5; c.strokeRect(9, 9, W - 18, H - 18);
  for (const [x, y] of [[44, 44], [W - 44, 44], [44, H - 44], [W - 44, H - 44]]) pad(x, y, 25);
  c.strokeStyle = c.fillStyle = 'rgba(240,248,244,.9)'; c.lineWidth = 2.4;
  for (let i = 0; i < 16; i++) { const w = 30 + rand() * 70; c.strokeRect(60 + rand() * (W - 200), 60 + rand() * (H - 170), w, w * 0.6); }
  c.font = '600 27px Archivo Variable, sans-serif'; c.fillText(label, 92, H - 32);
  const map = new THREE.CanvasTexture(cEl), orm = new THREE.CanvasTexture(oEl);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return { map, orm };
}

export class Device {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  readonly root = new THREE.Group();
  private layers: THREE.Group[] = [];
  private lid = new THREE.Group();
  readonly screen = new THREE.Group();
  /** outer parts: what the dots draw when they gather into the unit */
  readonly shell: THREE.Object3D[] = [];
  private cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 99);
  private screenParts: THREE.Material[] = [];
  cloud?: { update(p: Pose, time: number, dt: number, cut: number, pointer: { x: number; y: number }): void };
  private floor!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private shade!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private pulses!: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private routes: { line: THREE.Vector3[]; len: number; t: number; v: number }[] = [];
  private signal!: THREE.Mesh<THREE.TubeGeometry, THREE.ShaderMaterial>;
  private led!: THREE.MeshStandardMaterial;
  private screenMat!: THREE.MeshBasicMaterial;
  private pose: Pose = { ...POSES.whole };
  private goal: Pose = { ...POSES.whole };
  private pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  private spin = { v: 0, a: 0, down: false, x: 0 };
  /** 0..1: one full turn after the live scene has replaced the still render */
  private hello = 0;
  private age = 0;
  private shift = { x: 0, y: 0 };
  private raf = 0;
  private last = 0;
  private visible = true;
  private still: boolean;
  private cleanups: (() => void)[] = [];
  /** 1 is full resolution; drops on devices that can't keep up */
  sharp = 1;
  private begun = false;
  /** parts not drawn yet, grouped by material: each group costs one shader and its textures */
  private cold: THREE.Object3D[][] = [];
  private frame = 0;
  private pace = pacer(() => { if (this.sharp > 0.6) { this.sharp -= 0.2; this.resize(); } });

  /** Same scene, set up in short pieces so the page never freezes. Call start() when it should appear. */
  static async create(host: HTMLElement, opts: { still?: boolean; pose?: Pose; greet?: boolean } = {}) {
    const d = new Device(host, opts, false), steps = d.setup();
    await breathe(); while (!steps.next().done) await breathe();
    return d;
  }
  async start() {
    const groups = new Map<THREE.Material, THREE.Object3D[]>();
    this.root.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      const key = m.material as THREE.Material; groups.set(key, [...(groups.get(key) ?? []), m]); m.visible = false;
    });
    this.cold = [...groups.values()];
    // With dots, the bird needs none of these: they warm up one by one while it flies.
    if (!this.cloud || this.still) while (this.warm()) { this.draw(0); await breathe(); }
    this.begun = true;
    if (this.still) this.draw(0); else this.wake();
  }

  constructor(private host: HTMLElement, opts: { still?: boolean; pose?: Pose; greet?: boolean } = {}, now = true) {
    this.still = !!opts.still;
    if (opts.greet === false) this.hello = 1;
    if (opts.pose) { this.pose = structuredClone(opts.pose); this.goal = structuredClone(opts.pose); }
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.debug.checkShaderErrors = false; // the check waits for every shader
    this.renderer.toneMappingExposure = 1.02;
    host.appendChild(this.renderer.domElement);
    if (!now) return;
    for (const _ of this.setup());
    this.begun = true;
    if (this.still) this.draw(0); else this.wake();
  }

  private *setup() {
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.78;
    pm.dispose(); yield;
    const key = new THREE.DirectionalLight('#ffffff', 1.9); key.position.set(-4, 9, 6);
    const rim = new THREE.DirectionalLight('#dfe9f2', 1.2); rim.position.set(6, 4, -7);
    this.scene.add(key, rim, this.root);
    yield* this.build();
    this.bind();
    this.resize();
  }

  // -------------------------------------------------------------- geometry
  private *build() {
    const alu = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.08, roughness: 0.4 });
    const dark = new THREE.MeshStandardMaterial({ color: '#15201d', metalness: 0.35, roughness: 0.5 });
    const chip = new THREE.MeshStandardMaterial({ color: '#121716', metalness: 0.1, roughness: 0.42 });
    const gold = new THREE.MeshStandardMaterial({ color: '#ff5226', metalness: 0.3, roughness: 0.34 });
    const steel = new THREE.MeshStandardMaterial({ color: '#dfe5e2', metalness: 1, roughness: 0.28 });
    const tan = new THREE.MeshStandardMaterial({ color: '#8d6f45', roughness: 0.55 });
    const terminal = new THREE.MeshStandardMaterial({ color: '#0b7a3c', roughness: 0.5 });
    const add = (g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
      const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); g.add(mesh); return mesh;
    };
    const box = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, r);
    const rect = (w: number, d: number, r: number) => {
      const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
      s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r);
      s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
      s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
    };

    // Enclosure base: floor plate and a milled wall
    const base = new THREE.Group();
    add(base, box(4, 0.14, 2.9, 0.06), alu, 0, 0.07);
    const wall = rect(4, 2.9, 0.22); wall.holes.push(rect(3.76, 2.66, 0.14) as unknown as THREE.Path);
    const wallGeo = new THREE.ExtrudeGeometry(wall, { depth: 0.86, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 10 });
    wallGeo.rotateX(-Math.PI / 2); add(base, wallGeo, alu, 0, 0.14);
    // front ports, sealed connectors and mounting ears
    add(base, box(0.72, 0.34, 0.1, 0.05), dark, -1.1, 0.58, 1.47);
    add(base, box(0.44, 0.24, 0.1, 0.04), dark, -0.22, 0.58, 1.47);
    for (const x of [0.62, 1.22]) {
      const c = add(base, new THREE.CylinderGeometry(0.21, 0.21, 0.24, 28), dark, x, 0.58, 1.54); c.rotation.x = Math.PI / 2;
      const r = add(base, new THREE.TorusGeometry(0.2, 0.035, 10, 32), gold, x, 0.58, 1.66); r.rotation.x = 0;
    }
    for (const sx of [-1, 1]) for (const z of [-0.95, 0.95]) {
      add(base, box(0.42, 0.09, 0.5, 0.04), alu, sx * 2.15, 0.05, z);
      add(base, new THREE.CylinderGeometry(0.1, 0.1, 0.05, 20), gold, sx * 2.2, 0.11, z);
    }
    this.led = new THREE.MeshStandardMaterial({ color: '#ff7a55', emissive: '#ff4b1f', emissiveIntensity: 2 });
    add(base, new THREE.SphereGeometry(0.045, 16, 12), this.led, 1.68, 0.62, 1.47);
    this.root.add(base); this.shell.push(base);

    yield;
    // Boards
    const boardGeo = box(3.5, 0.075, 2.4, 0.03);
    const seeds: [number, string][] = [[7, 'ELG SENSOR I/O'], [23, 'ELG CONTROL'], [41, 'ELG LINUX'], [77, 'ELG RADIO']];
    const passives = new THREE.BoxGeometry(0.062, 0.034, 0.036);
    for (const [i, [seed, label]] of seeds.entries()) {
      const g = new THREE.Group(), { map, orm } = boardTextures(seed, label), rand = rng(seed * 13);
      const face = new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, metalness: 1, roughness: 1, color: '#c4d6cd', envMapIntensity: 0.75 });
      const edge = new THREE.MeshStandardMaterial({ color: '#0b5a40', roughness: 0.6 });
      add(g, boardGeo, edge);
      const top = add(g, new THREE.PlaneGeometry(3.46, 2.36), face, 0, 0.039); top.rotation.x = -Math.PI / 2;
      const under = add(g, new THREE.PlaneGeometry(3.46, 2.36), face, 0, -0.039); under.rotation.x = Math.PI / 2;
      const small = new THREE.InstancedMesh(passives, i % 2 ? tan : chip, 120), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
      for (let k = 0; k < 120; k++) {
        q.setFromAxisAngle(up, rand() > 0.5 ? Math.PI / 2 : 0);
        m.compose(new THREE.Vector3((rand() - 0.5) * 3.1, 0.06, (rand() - 0.5) * 2.05), q, new THREE.Vector3(1, 1, 1)); small.setMatrixAt(k, m);
      }
      g.add(small);
      this.layers.push(g); this.root.add(g); yield;
    }
    const pins = (g: THREE.Group, n: number, x: number, z: number, rows = 2) => {
      add(g, box(n * 0.1 + 0.04, 0.1, rows * 0.1 + 0.04, 0.01), chip, x, 0.09, z);
      const p = new THREE.InstancedMesh(new THREE.BoxGeometry(0.032, 0.3, 0.032), gold, n * rows), m = new THREE.Matrix4();
      for (let k = 0; k < n * rows; k++) { m.makeTranslation(x + (Math.floor(k / rows) - (n - 1) / 2) * 0.1, 0.16, z + ((k % rows) - (rows - 1) / 2) * 0.1); p.setMatrixAt(k, m); }
      g.add(p);
    };
    const ic = (g: THREE.Group, w: number, d: number, h: number, x: number, z: number) => {
      add(g, box(w, h, d, 0.015), chip, x, 0.04 + h / 2, z);
      const n = Math.floor(w / 0.075), legs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.032, 0.025, 0.11), steel, n * 2), m = new THREE.Matrix4();
      for (let k = 0; k < n; k++) for (const s of [0, 1]) { m.makeTranslation(x + (k - (n - 1) / 2) * 0.073, 0.055, z + (s ? 1 : -1) * (d / 2 + 0.03)); legs.setMatrixAt(k * 2 + s, m); }
      g.add(legs);
    };
    const [io, ctl, lin, rad] = this.layers;
    // 1 sensor board: terminals, serial port, capacitors
    for (let k = 0; k < 5; k++) { add(io, box(0.3, 0.3, 0.34, 0.03), terminal, -1.35 + k * 0.32, 0.19, 0.95); add(io, new THREE.CylinderGeometry(0.07, 0.07, 0.02, 16), steel, -1.35 + k * 0.32, 0.345, 0.95); }
    add(io, box(0.9, 0.3, 0.34, 0.04), steel, 1.05, 0.19, 0.95);
    for (const x of [0.75, 1.3]) { add(io, new THREE.CylinderGeometry(0.23, 0.23, 0.42, 32), new THREE.MeshStandardMaterial({ color: '#0f3f8f', roughness: 0.35 }), x, 0.25, -0.62); add(io, new THREE.CylinderGeometry(0.2, 0.2, 0.012, 32), steel, x, 0.465, -0.62); }
    ic(io, 0.62, 0.36, 0.09, -0.9, -0.1); ic(io, 0.5, 0.32, 0.09, 0.05, 0.1); pins(io, 14, -0.85, -0.95);
    // 2 controller: one processor, crystal, headers
    add(ctl, box(0.95, 0.1, 0.95, 0.02), chip, -0.15, 0.09); ic(ctl, 0.5, 0.3, 0.08, 1.15, -0.35); ic(ctl, 0.5, 0.3, 0.08, 1.15, 0.35);
    add(ctl, box(0.36, 0.1, 0.15, 0.05), steel, -1.15, 0.09, 0.15); pins(ctl, 16, 0, -0.98); pins(ctl, 16, 0, 0.98); ic(ctl, 0.4, 0.3, 0.08, -1.15, -0.4);
    yield;
    // 3 Linux board: heat spreader, memory, Ethernet and USB
    add(lin, box(1.12, 0.09, 1.12, 0.02), chip, -0.2, 0.085); add(lin, box(0.86, 0.1, 0.86, 0.05), gold, -0.2, 0.165);
    for (const z of [-0.36, 0.36]) add(lin, box(0.42, 0.09, 0.56, 0.015), chip, 0.82, 0.085, z);
    add(lin, box(0.52, 0.46, 0.6, 0.03), steel, -1.4, 0.27, -0.7); add(lin, box(0.52, 0.46, 0.5, 0.03), steel, -1.4, 0.27, 0.05); add(lin, box(0.4, 0.2, 0.4, 0.03), steel, -1.44, 0.14, 0.75); pins(lin, 20, 0.5, 0.98);
    // 4 radio: shielded modules, SIM, antenna feeds
    add(rad, box(0.98, 0.15, 0.98, 0.03), steel, -0.75, 0.115, 0.1); add(rad, box(0.66, 0.13, 0.86, 0.03), steel, 0.5, 0.105, 0.2);
    add(rad, box(0.5, 0.06, 0.42, 0.02), gold, 1.28, 0.07, 0.5);
    for (const x of [-0.9, 0.9]) add(rad, new THREE.CylinderGeometry(0.075, 0.075, 0.14, 20), gold, x, 0.1, -0.92);
    const feed = new THREE.CatmullRomCurve3([[-0.9, 0.17, -0.92], [-0.6, 0.19, -0.78], [-0.15, 0.13, -0.72], [0.35, 0.12, -0.2]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
    add(rad, new THREE.TubeGeometry(feed, 30, 0.028, 8), dark);

    yield;
    // Lid with cooling ribs and the mark plated in gold
    const lidGeo = new THREE.ExtrudeGeometry(rect(4, 2.9, 0.22), { depth: 0.1, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 10 });
    lidGeo.rotateX(-Math.PI / 2); add(this.lid, lidGeo, alu);
    for (let k = 0; k < 9; k++) add(this.lid, box(1.5, 0.1, 0.055, 0.02), alu, 0.98, 0.16, -1.05 + k * 0.262);
    const [mEl, mc] = canvas(512, 512); mc.scale(4.9, 4.9); mc.translate(6, -21); mc.fillStyle = '#fff'; mc.fill(new Path2D(BIRD_PATH));
    const mark = new THREE.CanvasTexture(mEl); mark.anisotropy = 8;
    const markMesh = add(this.lid, new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshStandardMaterial({ color: '#ff4b1f', metalness: 0.1, roughness: 0.4, alphaMap: mark, transparent: true }), -0.95, 0.125, 0.05);
    markMesh.rotation.x = -Math.PI / 2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(this.lid, new THREE.CylinderGeometry(0.075, 0.075, 0.03, 20), gold, sx * 1.82, 0.13, sz * 1.27);
    this.root.add(this.lid); this.shell.push(this.lid);
    // antennas travel with the radio board
    for (const x of [-0.9, 0.9]) {
      const a = new THREE.Group();
      add(a, new THREE.CylinderGeometry(0.095, 0.095, 0.24, 6), gold, 0, 0, 0); add(a, new THREE.CylinderGeometry(0.075, 0.1, 0.34, 20), dark, 0, 0.27); add(a, new THREE.CapsuleGeometry(0.068, 1.35, 6, 18), dark, 0, 1.05);
      a.position.set(x, 0.05, -1.62); a.rotation.z = x > 0 ? -0.12 : 0.12; rad.add(a); this.shell.push(a);
    }

    yield;
    // Screen: ELG's own race dashboard
    const tex = new THREE.TextureLoader().load('/textures/dashboard.webp', () => this.still && this.draw(0));
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    this.screenMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    add(this.screen, box(4.5, 2.66, 0.1, 0.05), dark); add(this.screen, new THREE.PlaneGeometry(4.36, 2.52), this.screenMat, 0, 0, 0.056);
    add(this.screen, box(4.56, 0.03, 0.12, 0.014), gold, 0, -1.34, 0);
    this.root.add(this.screen);

    this.screen.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { const c = (m.material as THREE.Material).clone(); c.transparent = true; m.material = c; this.screenParts.push(c); } });
    this.screenMat = this.screenParts[1] as THREE.MeshBasicMaterial;
    // everything solid is revealed from the ground up by one clipping plane
    this.renderer.localClippingEnabled = true;
    this.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !this.screenParts.includes(m.material as THREE.Material)) (m.material as THREE.Material).clippingPlanes = [this.cut]; });
    yield; yield* this.buildFloor(); this.buildSignal();
  }

  private *buildFloor() {
    const S = 2048, SIZE = 46, rand = rng(5), [el, c] = canvas(S, S);
    c.lineCap = c.lineJoin = 'round';
    const lines = routeBuses(S, S, 90, 13, rand);
    c.strokeStyle = '#cbd3da'; c.lineWidth = 4; lines.forEach((l) => strokeLine(c, l)); yield;
    // power feeds that run straight to the unit
    const feeds: Line[] = [];
    for (let i = 0; i < 9; i++) { const x = S * 0.462 + i * 19; feeds.push([[x - 420 + i * 6, S], [x - 420 + i * 6, S * 0.8], [x, S * 0.8 - 420 + i * 6], [x, S * 0.54]]); }
    for (let i = 0; i < 7; i++) { const y = S * 0.47 + i * 19; feeds.push([[S, y + 260], [S * 0.76, y + 260], [S * 0.76 - 260, y], [S * 0.55, y]]); }
    for (let i = 0; i < 6; i++) { const y = S * 0.48 + i * 19; feeds.push([[0, y - 200], [S * 0.22, y - 200], [S * 0.22 + 200, y], [S * 0.45, y]]); }
    c.strokeStyle = '#b9c3cc'; c.lineWidth = 6; feeds.forEach((l) => strokeLine(c, l));
    lines.forEach((l) => { for (const [x, y] of [l[0], l[3]]) { c.fillStyle = '#a9b4be'; c.beginPath(); c.arc(x, y, 5.5, 0, 7); c.fill(); c.fillStyle = '#eef1f4'; c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); } });
    c.strokeStyle = '#ff4b1f'; c.lineWidth = 6; c.strokeRect(S * 0.446, S * 0.458, S * 0.108, S * 0.084);
    c.globalCompositeOperation = 'destination-in';
    const g = c.createRadialGradient(S / 2, S / 2, S * 0.05, S / 2, S / 2, S * 0.5);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.45, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, S, S);
    const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
    this.floor.rotation.x = -Math.PI / 2; this.floor.position.y = -0.03; this.root.add(this.floor);

    yield;
    const [sEl, sc] = canvas(256, 256), sg = sc.createRadialGradient(128, 128, 10, 128, 128, 128);
    sg.addColorStop(0, 'rgba(30,40,52,.5)'); sg.addColorStop(0.5, 'rgba(30,40,52,.24)'); sg.addColorStop(1, 'rgba(30,40,52,0)'); sc.fillStyle = sg; sc.fillRect(0, 0, 256, 256);
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 5.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sEl), transparent: true, depthWrite: false }));
    this.shade.rotation.x = -Math.PI / 2; this.shade.position.y = -0.015; this.root.add(this.shade);

    // light running along the feeds towards the unit
    const at = ([x, y]: [number, number]) => new THREE.Vector3((x / S - 0.5) * SIZE, 0.02, (y / S - 0.5) * SIZE);
    [...feeds, ...lines.filter((_, i) => i % 7 === 0)].forEach((l) => {
      const line = l.map(at); let len = 0; for (let i = 1; i < line.length; i++) len += line[i].distanceTo(line[i - 1]);
      this.routes.push({ line, len, t: rand(), v: 1.8 + rand() * 2.6 });
    });
    const [dEl, dc] = canvas(64, 64), dg = dc.createRadialGradient(32, 32, 0, 32, 32, 32);
    dg.addColorStop(0, '#ff4b1f'); dg.addColorStop(0.42, '#ff4b1f'); dg.addColorStop(0.5, 'rgba(255,75,31,0)'); dc.fillStyle = dg; dc.fillRect(0, 0, 64, 64);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.routes.length * 12), 3));
    this.pulses = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.2, map: new THREE.CanvasTexture(dEl), transparent: true, depthWrite: false, toneMapped: false }));
    this.pulses.frustumCulled = false; this.root.add(this.pulses);
  }

  private buildSignal() {
    const curve = new THREE.CatmullRomCurve3([[0.95, 2.55, -1.75], [1.9, 3.5, -1.4], [2.75, 3.3, -1.0], [2.28, 2.6, -0.85]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
    this.signal = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 90, 0.022, 8),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, amount: { value: 1 } },
        vertexShader: 'varying float u; void main(){ u = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader: 'varying float u; uniform float time, amount; void main(){ float p = fract(u*3. - time*.9); float a = smoothstep(.0,.9,p)*smoothstep(1.,.93,p); gl_FragColor = vec4(mix(vec3(.62,.67,.72),vec3(1.,.29,.12),a), (.3+a)*amount); }',
      }),
    );
    this.root.add(this.signal);
  }

  // ------------------------------------------------------------- behaviour
  private bind() {
    const on = <T extends EventTarget>(t: T, e: string, f: (ev: any) => void, o?: AddEventListenerOptions) => { t.addEventListener(e, f, o); this.cleanups.push(() => t.removeEventListener(e, f, o)); };
    const ro = new ResizeObserver(() => this.resize()); ro.observe(this.host); this.cleanups.push(() => ro.disconnect());
    const io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.wake(); }); io.observe(this.host); this.cleanups.push(() => io.disconnect());
    on(document, 'visibilitychange', () => this.wake());
    if (this.still) return;
    if (matchMedia('(hover: hover) and (pointer: fine)').matches)
      on(window, 'pointermove', (e: PointerEvent) => {
        this.pointer.x = e.clientX / innerWidth - 0.5; this.pointer.y = e.clientY / innerHeight - 0.5;
        if (this.spin.down) { this.spin.v = (e.clientX - this.spin.x) * 0.006; this.spin.a += this.spin.v; this.spin.x = e.clientX; }
      }, { passive: true });
    const drag = this.host.closest('[data-device-area]') ?? this.host;
    on(drag, 'pointerdown', (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.button || (e.target as Element).closest('a,button,input,p,h1,h2')) return;
      this.spin.down = true; this.spin.x = e.clientX; document.documentElement.classList.add('is-spinning');
    });
    on(window, 'pointerup', () => { this.spin.down = false; document.documentElement.classList.remove('is-spinning'); });
  }

  /** Move the unit off centre: -0.5..0.5 of the canvas. */
  place(x: number, y: number) { this.shift = { x, y }; this.resize(); }
  to(p: Pose) { this.goal = p; if (this.still) { this.pose = structuredClone(p); this.draw(0); } }

  private resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.6 : 1.75) * this.sharp);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // hold the unit's width on narrow screens
    this.camera.fov = w / h < 1 ? 30 * Math.min(1.95, 1.04 / (w / h) - 0.1) : 30;
    this.camera.setViewOffset(w, h, -this.shift.x * w, -this.shift.y * h, w, h);
    this.camera.updateProjectionMatrix();
    if (this.still) this.draw(0);
  }
  private warm() { const next = this.cold.shift(); next?.forEach((o) => { o.visible = true; }); return !!next; }

  private wake() { if (this.begun && !this.still && this.visible && !document.hidden && !this.raf) { this.last = 0; this.raf = requestAnimationFrame(this.loop); } }

  private loop = (now: number) => {
    this.raf = 0;
    if (!this.visible || document.hidden) return;
    if (this.last) this.pace(now - this.last);
    const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 0.016); this.last = now;
    this.age += dt;
    if (this.age > 1.1 && this.hello < 1) this.hello = Math.min(1, this.hello + dt / 2.8);
    this.pose = mixPose(this.pose, this.goal, 1 - Math.exp(-dt * 6.5));
    const k = 1 - Math.exp(-dt * 4);
    this.pointer.sx += (this.pointer.x - this.pointer.sx) * k; this.pointer.sy += (this.pointer.y - this.pointer.sy) * k;
    if (!this.spin.down) { this.spin.a += this.spin.v; this.spin.v *= Math.exp(-dt * 3); const rest = Math.round(this.spin.a / (Math.PI * 2)) * Math.PI * 2; this.spin.a += (rest - this.spin.a) * (1 - Math.exp(-dt * 1.4)); }
    this.draw(now / 1000, dt);
    this.raf = requestAnimationFrame(this.loop);
  };

  private draw(time: number, dt = 0) {
    const p = this.pose, turn = this.hello < 0.5 ? 8 * this.hello ** 4 : 1 - (-2 * this.hello + 2) ** 4 / 2;
    // stack heights: closed inside the case, or fanned out with room above the featured layer
    let y = 0.24;
    this.layers.forEach((g, i) => {
      const w = p.focus[i];
      g.position.y = y + p.open * (0.34 + i * 0.72) + w * 0.06;
      g.rotation.x = w * 0.24; g.position.z = w * 0.5;
      y += 0.17 + (w * 0.55 + p.focus.slice(0, i).reduce((a, b) => a + b, 0) * 0.05) * p.open;
    });
    this.lid.position.y = 1.03 + p.open * 4.15 + p.focus[3] * 0.5; this.lid.rotation.x = -p.open * 0.1; this.lid.position.z = -p.open * 0.2;
    const s = p.focus[4], hide = THREE.MathUtils.clamp(p.open * 1.15 - 0.1, 0, 1);
    this.screen.position.set(0.1 - s * 0.1, 2.72 + p.open * 4.2 - s * 0.35 + Math.sin(time * 0.8) * 0.035, -1.15 + s * 1.7);
    this.screen.rotation.x = -0.1 + s * 0.04; this.screen.scale.setScalar(1 - hide * 0.5 + s * 0.08); this.screen.visible = hide < 0.98;
    this.screenMat.color.setScalar(1 - hide);
    this.signal.visible = p.signal > 0.02 && p.open < 0.4 && p.screen > 0.98 && p.shape > (this.cloud ? 2.98 : 1); this.signal.material.uniforms.time.value = time; this.signal.material.uniforms.amount.value = p.signal * (1 - s);
    this.led.emissiveIntensity = 1.6 + Math.sin(time * 5) * 1.2;
    const solid = p.solid * THREE.MathUtils.smoothstep(p.shape, 1.55, 2), cut = solid > 0.985 ? 99 : -0.4 + solid * 4.2;
    this.cut.constant = cut;
    const glass = p.screen * (this.cloud ? THREE.MathUtils.smoothstep(p.shape, 2.84, 3) : 1);
    this.screenParts.forEach((m) => { m.opacity = glass; m.depthWrite = glass > 0.99; }); this.screen.visible &&= glass > 0.01;
    this.floor.material.opacity = p.floor; this.shade.material.opacity = Math.min(1, p.floor * 1.5) * (p.shape < 0.5 ? 0 : 1);
    this.cloud?.update(p, time, dt, cut, this.pointer);
    // Skip what can't be seen: before the unit appears, only the dots are drawn.
    const solidOn = !this.cloud || solid > 0.001;
    if (this.cold.length) { if (solidOn) while (this.warm()); else if (++this.frame % 6 === 0) this.warm(); }
    else { [...this.layers, ...this.shell].forEach((g) => { g.visible = solidOn; }); this.floor.visible = this.shade.visible = p.floor > 0.004; this.pulses.visible = this.floor.visible; }

    const pos = this.pulses.geometry.attributes.position as THREE.BufferAttribute; let n = 0;
    for (const r of this.routes) {
      r.t += (dt * r.v) / r.len; if (r.t > 1.05) r.t = 0;
      for (let tail = 0; tail < 4; tail++) {
        let d = Math.max(0, r.t * r.len - tail * 0.13), i = 1;
        while (i < r.line.length - 1 && d > r.line[i].distanceTo(r.line[i - 1])) { d -= r.line[i].distanceTo(r.line[i - 1]); i++; }
        const seg = r.line[i].distanceTo(r.line[i - 1]) || 1, a = r.line[i - 1], b = r.line[i], f = Math.min(1, d / seg);
        pos.setXYZ(n++, a.x + (b.x - a.x) * f, 0.02, a.z + (b.z - a.z) * f);
      }
    }
    pos.needsUpdate = true; this.pulses.material.opacity = p.floor;

    this.root.rotation.y = p.yaw + turn * Math.PI * 2 + this.pointer.sx * 0.35 + this.spin.a + (this.still ? 0 : Math.sin(time * 0.32) * 0.05);
    const pitch = p.pitch + this.pointer.sy * 0.12, dist = p.dist;
    this.camera.position.set(0, p.look + Math.sin(pitch) * dist, Math.cos(pitch) * dist); this.camera.lookAt(0, p.look, 0);
    this.renderer.render(this.scene, this.camera);
  }

  destroy() { cancelAnimationFrame(this.raf); this.cleanups.forEach((f) => f()); this.renderer.dispose(); this.renderer.domElement.remove(); }
}

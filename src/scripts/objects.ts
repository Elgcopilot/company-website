/**
 * What the dots turn into: one object per subject, so the picture says the same
 * thing as the heading next to it. Everything is built from simple solids here;
 * dots.ts only takes their surfaces. Objects stand on the ground at y = 0 and
 * fit a space about 5 wide and 4 high.
 */
import * as THREE from 'three';

export type RGB = [number, number, number];
/** Greys are powder under the light, darker or lighter than 128. Anything with more red than 200 is plain paint. */
export const POWDERED: RGB = [128, 128, 128], BODY: RGB = [112, 111, 109], CHIP: RGB = [97, 96, 94], SHINY: RGB = [138, 138, 138], SIGNAL: RGB = [255, 75, 31];
export const isPowder = (c: RGB) => c[0] < 200;
export interface Part { id?: number; /** no dots on the outline */ bare?: boolean; keep?: (u: number, v: number) => boolean; geo: THREE.BufferGeometry; at?: THREE.Matrix4; weight?: number; warp?: (v: THREE.Vector3) => void; paint?: (v: THREE.Vector3, n: THREE.Vector3) => RGB | null; }

const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const tone = (c: RGB) => () => c;
type V3 = [number, number, number];
/** A rod between two points. */
const rod = (a: V3, b: V3, r: number, c: RGB = BODY, weight = 1): Part => {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length();
  return { geo: new THREE.CylinderGeometry(r, r, l, 8, 1, true), at: new THREE.Matrix4().compose(A.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), weight, paint: tone(c) };
};
const ball = (x: number, y: number, z: number, r: number, c: RGB = BODY, weight = 1): Part => ({ geo: new THREE.SphereGeometry(r, 20, 14), at: at(x, y, z), weight, paint: tone(c) });

/** Lets dots land only where the drawing has ink. The drawing is 200 by 200. */
function ink(draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas'); el.width = el.height = 200; const c = el.getContext('2d', { willReadFrequently: true })!;
  c.lineWidth = 17; c.lineCap = c.lineJoin = 'round'; draw(c); const px = c.getImageData(0, 0, 200, 200).data;
  return (u: number, v: number) => px[(Math.min(199, ((1 - v) * 200) | 0) * 200 + Math.min(199, (u * 200) | 0)) * 4 + 3] > 128;
}
const strokes = (...lines: number[][][]) => ink((c) => lines.forEach((l) => { c.beginPath(); l.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }));

/** A processor lying flat, legs on all four sides, with a sign on top. */
function chip(w: number, x: number, z: number, sign: Part['keep']): Part[] {
  const parts: Part[] = [{ geo: box(w, 0.3, w), at: at(x, 0.34, z), paint: tone(CHIP) }], n = Math.round(w / 0.24);
  for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
    const o = (k - (n - 1) / 2) * 0.24;
    parts.push({ geo: box(0.1, 0.06, 0.34), at: at(x + o, 0.3, z + s * (w / 2 + 0.15)), weight: 1.4, paint: tone(SIGNAL) }, { geo: box(0.34, 0.06, 0.1), at: at(x + s * (w / 2 + 0.15), 0.3, z + o), weight: 1.4, paint: tone(SIGNAL) });
  }
  parts.push({ geo: new THREE.PlaneGeometry(w * 0.72, w * 0.72), at: at(x, 0.5, z, -Math.PI / 2), weight: 7, paint: tone(SIGNAL), keep: sign });
  return parts;
}

/** Firmware: code on a chip, and signals that all switch on the same beat. */
function firmware(): Part[] {
  const parts = chip(2.5, 0, 0.55, strokes([[62, 58], [18, 100], [62, 142]], [[138, 58], [182, 100], [138, 142]], [[116, 40], [84, 160]]));
  const beats = [[1, 0, 1, 0, 1, 0, 1, 0], [1, 1, 0, 0, 1, 1, 0, 0], [0, 1, 1, 1, 0, 0, 1, 0]], step = 0.62, high = 0.52;
  beats.forEach((row, k) => {
    const y = 1.35 + (2 - k) * 0.88, z = -1.15, x = (i: number) => (i - 4) * step, c = k ? BODY : SIGNAL;
    row.forEach((on, i) => {
      parts.push({ geo: box(step, 0.07, 0.16), at: at(x(i) + step / 2, y + on * high, z), weight: 2.6, paint: tone(c) });
      if (i && row[i - 1] !== on) parts.push({ geo: box(0.07, high, 0.16), at: at(x(i), y + high / 2, z), weight: 2.6, paint: tone(c) });
    });
  });
  for (const i of [2, 4, 6]) parts.push(rod([(i - 4) * step, 1.1, -1.15], [(i - 4) * step, 3.85, -1.15], 0.012, SHINY, 3));
  return parts;
}

/** Linux: a penguin. */
function penguin(): Part[] {
  const body = new THREE.LatheGeometry([[0, 0.12], [0.62, 0.16], [0.98, 0.5], [1.1, 1.0], [1.02, 1.55], [0.8, 2.1], [0.66, 2.45], [0.68, 2.8], [0.62, 3.15], [0.4, 3.42], [0, 3.52]].map(([x, y]) => new THREE.Vector2(x, y)), 40);
  const front = (v: THREE.Vector3) => { const y = v.y, a = Math.abs(v.x); return v.z > 0.1 && ((y < 2.2 && y > 0.2 && a < 0.76 * Math.sqrt(Math.max(0, 1 - ((y - 1.1) / 1.12) ** 2))) || (y >= 2.5 && y < 3.22 && Math.hypot(a - 0.24, (y - 2.94) * 0.85) < 0.26)); };
  const parts: Part[] = [{ geo: body, warp: (v) => { v.z *= 0.9; }, paint: (v) => (front(v) ? (Math.random() < 0.2 ? SHINY : null) : CHIP) }];
  for (const s of [-1, 1]) {
    parts.push(
      { geo: new THREE.SphereGeometry(1, 20, 14), at: at(s * 1.13, 1.45, 0, 0, 0, s * 0.3).multiply(new THREE.Matrix4().makeScale(0.15, 0.85, 0.42)), paint: tone(CHIP) },
      { geo: new THREE.SphereGeometry(1, 20, 14), at: at(s * 0.5, 0.1, 0.62, 0, s * 0.25).multiply(new THREE.Matrix4().makeScale(0.42, 0.13, 0.62)), weight: 1.8, paint: tone(SIGNAL) },
      ball(s * 0.22, 2.97, 0.58, 0.085, CHIP, 9),
    );
  }
  parts.push({ geo: new THREE.SphereGeometry(1, 20, 14), at: at(0, 2.66, 0.72, 0.12).multiply(new THREE.Matrix4().makeScale(0.3, 0.13, 0.36)), weight: 4, paint: tone(SIGNAL) });
  return parts;
}

/** AI: a network of nodes standing on the chip that runs it. */
function network(): Part[] {
  const parts = chip(2.3, 0, 0.85, strokes([[24, 152], [62, 48], [100, 152]], [[40, 114], [84, 114]], [[152, 48], [152, 152]]));
  const cols = [3, 5, 5, 2].map((n, i) => Array.from({ length: n }, (_, k): V3 => [(i - 1.5) * 1.42, 2.35 + (k - (n - 1) / 2) * 0.62, -0.75 + (k % 2 ? 0.28 : -0.28)]));
  const path = [1, 3, 2, 1]; // the one decision that comes out
  cols.forEach((col, i) => col.forEach((a, k) => {
    const hot = path[i] === k; parts.push(ball(...a, hot ? 0.2 : 0.165, hot ? SIGNAL : BODY, 2.6));
    cols[i + 1]?.forEach((b, m) => { const live = hot && path[i + 1] === m; parts.push(rod(a, b, live ? 0.035 : 0.014, live ? SIGNAL : SHINY, live ? 4 : 2.2)); });
  }));
  return parts;
}

/** Rings of a radio signal, opening to one side. */
const waves = (x: number, y: number, z: number, side: 1 | -1, radii: number[]): Part[] => radii.map((r) => ({ geo: new THREE.TorusGeometry(r, 0.035, 6, 30, 1.5), at: at(x, y, z, 0, 0, (side > 0 ? 0 : Math.PI) - 0.75), weight: 3.4, paint: tone(SIGNAL) }));

/** Connectivity: a mast that reaches a cloud. */
function mast(): Part[] {
  const parts: Part[] = [], X = -1.15, half = (y: number) => 0.62 - y * 0.15, levels = [0, 0.75, 1.42, 2.02, 2.55, 3.0], corner = (y: number, k: number): V3 => [X + half(y) * (k === 0 || k === 3 ? -1 : 1), y, half(y) * (k < 2 ? -1 : 1)];
  for (let k = 0; k < 4; k++) {
    parts.push(rod(corner(0, k), corner(3, k), 0.045, BODY, 1.8));
    levels.slice(1).forEach((y, i) => { parts.push(rod(corner(y, k), corner(y, (k + 1) % 4), 0.022, BODY, 1.8), rod(corner(levels[i], k), corner(y, (k + 1) % 4), 0.018, SHINY, 1.8), rod(corner(levels[i], (k + 1) % 4), corner(y, k), 0.018, SHINY, 1.8)); });
    const a = (k * Math.PI) / 2 + 0.4; if (k < 3) parts.push({ geo: box(0.2, 0.62, 0.09), at: at(X + Math.sin(a * 1.33) * 0.32, 2.85, Math.cos(a * 1.33) * 0.32, 0, a * 1.33), weight: 1.6, paint: tone(CHIP) });
  }
  parts.push(rod([X, 3, 0], [X, 3.65, 0], 0.03, BODY, 2), ball(X, 3.7, 0, 0.09, SIGNAL, 6), ...waves(X, 3.7, 0, 1, [0.42, 0.72, 1.02]), ...waves(X, 3.7, 0, -1, [0.42, 0.72, 1.02]));
  const puffs: [number, number, number, number][] = [[1.0, 2.3, 0, 0.5], [1.55, 2.68, 0, 0.66], [2.2, 2.5, 0, 0.56], [2.62, 2.22, 0, 0.4], [1.75, 2.2, 0.1, 0.52]];
  puffs.forEach(([x, y, z, r], k) => parts.push({ geo: new THREE.SphereGeometry(r, 24, 16), at: at(x, y, z), weight: 0.8, paint: (v) => (v.y < 1.88 || puffs.some(([a, b, c, q], m) => m !== k && Math.hypot(v.x - a, v.y - b, v.z - c) < q * 0.97) ? null : BODY) }));
  for (const x of [1.35, 1.8, 2.25]) parts.push(rod([x, 0.35, 0], [x, 1.72, 0], 0.02, SIGNAL, 3), { geo: new THREE.ConeGeometry(0.09, 0.2, 12), at: at(x, 1.72, 0), weight: 3, paint: tone(SIGNAL) });
  parts.push({ geo: box(1.7, 0.34, 1.1), at: at(1.8, 0.2, 0), paint: tone(CHIP) });
  return parts;
}

/** A remote site: solar rows, a gas tank, and the gateway that reports for both. */
function site(): Part[] {
  const parts: Part[] = [];
  for (const [x, z] of [[-1.75, 0.95], [-0.35, 0.95], [-1.75, -0.55], [-0.35, -0.55]]) {
    const m = at(x, 0.78, z, 0.62), on = (g: THREE.BufferGeometry, dx: number, dy: number, dz: number, weight: number, c: RGB): Part => ({ geo: g, at: m.clone().multiply(at(dx, dy, dz)), weight, paint: tone(c) });
    parts.push(on(box(1.28, 0.05, 1.15), 0, 0, 0, 2.6, SHINY));
    for (let k = -2; k <= 2; k++) parts.push(on(box(0.025, 0.03, 1.15), k * 0.32, 0.04, 0, 3, CHIP)); for (let k = -1; k <= 1; k++) parts.push(on(box(1.28, 0.03, 0.025), 0, 0.04, k * 0.38, 3, CHIP));
    for (const s of [-0.5, 0.5]) parts.push(rod([x + s, 0, z], [x + s, 0.75, z], 0.03));
  }
  parts.push({ geo: new THREE.CapsuleGeometry(0.62, 1.5, 10, 28), at: at(1.75, 1.0, -0.75, 0, 0, Math.PI / 2), weight: 0.9, paint: (v) => (Math.abs(v.x - 1.75) < 0.09 ? SIGNAL : BODY) });
  for (const x of [1.2, 2.3]) parts.push({ geo: box(0.14, 0.5, 0.9), at: at(x, 0.25, -0.75), paint: tone(CHIP) });
  parts.push({ geo: box(0.62, 0.85, 0.36), at: at(1.45, 0.75, 1.0), weight: 1.3, paint: tone(CHIP) }, rod([1.45, 0, 1.0], [1.45, 0.4, 1.0], 0.05), rod([1.45, 1.17, 1.0], [1.45, 2.75, 1.0], 0.035, BODY, 2.4), ball(1.45, 2.82, 1.0, 0.09, SIGNAL, 6), ...waves(1.45, 2.82, 1.0, 1, [0.34, 0.6, 0.86]), ...waves(1.45, 2.82, 1.0, -1, [0.34, 0.6, 0.86]));
  return parts;
}

/** Dashboard: the ISUZU race screen, redrawn with its main parts: standing, track map, speed, car and live traces. */
function dashboard(): Part[] {
  const W = 5.3, H = 3.06, Y = 2.14, parts: Part[] = [], P = (x: number, y: number, z = 0.1): V3 => [(x / 1280 - 0.5) * W, Y + (0.5 - y / 740) * H, z]; // laid out in the real screen's pixels
  const line = (pts: number[][], c: RGB, r = 0.018, weight = 3) => pts.slice(1).forEach(([x, y], i) => parts.push(rod(P(pts[i][0], pts[i][1]), P(x, y), r, c, weight)));
  const panel = (x: number, y: number, w: number, h: number) => line([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], BODY, 0.011, 2.4);
  const word = (t: string, x: number, y: number, size: number, c: RGB, weight = 5) => { const [a, b, z] = P(x, y, 0.12), k = (size / 740) * H; parts.push({ bare: true, geo: new THREE.PlaneGeometry(k * 2, k * 2), at: at(a, b, z), weight, paint: tone(c), keep: ink((g) => { g.font = 'italic 800 96px "Hanken Grotesk", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 100, 104, 190); }) }); };
  // frame, back, stand
  for (const s of [-1, 1]) parts.push({ geo: box(W + 0.2, 0.1, 0.16), at: at(0, Y + s * (H / 2 + 0.05), 0), weight: 1.8, paint: tone(CHIP) }, { geo: box(0.1, H, 0.16), at: at(s * (W / 2 + 0.05), Y, 0), weight: 1.8, paint: tone(CHIP) });
  parts.push({ geo: new THREE.PlaneGeometry(W, H), at: at(0, Y, 0), weight: 0.22, paint: tone(SHINY) }, { geo: box(0.5, 0.56, 0.1), at: at(0, 0.32, -0.1), weight: 1.2, paint: tone(BODY) }, { geo: box(1.9, 0.07, 0.85), at: at(0, 0.04, 0), weight: 1.2, paint: tone(CHIP) }, { geo: box(W + 0.2, 0.035, 0.17), at: at(0, Y - H / 2 - 0.12, 0.01), weight: 3, paint: tone(SIGNAL) });
  // menu
  line([[172, 14], [172, 726]], BODY, 0.011, 2); [84, 150, 216, 282, 348, 414].forEach((y, i) => { line([[52, y], [i % 2 ? 128 : 146, y]], i === 1 ? SIGNAL : BODY, 0.022); parts.push(ball(...P(28, y), 0.03, i === 1 ? SIGNAL : BODY, 4)); });
  // live traces
  [40, 266, 492].forEach((y, k) => {
    panel(198, y, 262, 206); line([[222, y + 34], [330, y + 34]], BODY, 0.02);
    line(Array.from({ length: 27 }, (_, i) => { const beat = [0, 0, 0, -58, 34, 0, 0, 0, 0][i % 9]; return [222 + i * 8.2, y + 126 + (k ? Math.sin(i * (k === 1 ? 0.62 : 1.15)) * (k === 1 ? 36 : 20) + (k === 2 ? 22 - i * 1.7 : 0) : beat)]; }), k ? BODY : SIGNAL, 0.02, 3.6);
  });
  // standing and track map
  panel(482, 40, 262, 172); word('P1', 613, 128, 138, SIGNAL);
  panel(482, 232, 262, 466);
  const track = new THREE.CatmullRomCurve3([[530, 290], [610, 300], [700, 322], [716, 356], [640, 356], [566, 372], [540, 420], [560, 452], [640, 436], [704, 470], [702, 528], [650, 520], [618, 500], [588, 540], [640, 580], [600, 624], [508, 612], [506, 460], [512, 330]].map(([x, y]) => new THREE.Vector3(...P(x, y))), true);
  parts.push({ geo: new THREE.TubeGeometry(track, 150, 0.026, 6, true), weight: 4, paint: tone(SIGNAL) }); for (const t of [0.12, 0.43, 0.78]) { const v = track.getPointAt(t); parts.push(ball(v.x, v.y, v.z + 0.04, 0.062, CHIP, 6)); }
  // speed and car from above
  panel(766, 40, 494, 432); word('197', 900, 140, 138, SIGNAL); line([[812, 236], [988, 236]], BODY, 0.026); line([[812, 236], [940, 236]], SIGNAL, 0.034);
  [286, 326, 366, 406].forEach((y, i) => line([[812, y], [i % 2 ? 930 : 968, y]], BODY, 0.02));
  const car = [[1076, 108], [1096, 76], [1146, 76], [1166, 108], [1170, 240], [1172, 410], [1158, 438], [1084, 438], [1070, 410], [1072, 240], [1076, 108]]; line(car, CHIP, 0.024, 3.4);
  line([[1088, 196], [1154, 196], [1146, 156], [1096, 156], [1088, 196]], BODY, 0.018); line([[1090, 262], [1152, 262]], BODY, 0.018); line([[1090, 300], [1152, 300], [1152, 418], [1090, 418], [1090, 300]], BODY, 0.018);
  for (const x of [1056, 1186]) for (const y of [136, 366]) parts.push({ geo: box(0.085, 0.27, 0.1), at: at(...P(x, y)), weight: 3, paint: tone(SIGNAL) });
  // speed over the lap
  panel(766, 492, 494, 206); [40, 66, 58, 88, 104, 78, 112, 128, 96, 120, 138, 110, 74, 98, 124].forEach((h, i) => parts.push({ geo: box(0.075, (h / 740) * H, 0.07), at: at(...P(800 + i * 30.5, 676 - h / 2)), weight: 1.7, paint: tone(i === 10 ? SIGNAL : BODY) }));
  return parts;
}

/** Each object with the share of its dots that go on edges. */
export const OBJECTS: Record<string, { build: () => Part[]; edges: number }> = {
  car: { build: carParts, edges: 0.4 },
  firmware: { build: firmware, edges: 0.3 },
  linux: { build: penguin, edges: 0 },
  ai: { build: network, edges: 0.18 },
  connect: { build: mast, edges: 0.15 },
  site: { build: site, edges: 0.3 },
  dashboard: { build: dashboard, edges: 0.12 },
};

function carParts(): Part[] {
  const poly = (pts: number[][], arches: [number, number, number][] = []) => {
    const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(([x, y]) => s.lineTo(x, y));
    // wheel arches along the sill, rear to front
    arches.forEach(([x, y, r]) => { s.lineTo(x + r, 0.36); s.absarc(x, y, r, Math.asin((0.36 - y) / r), Math.PI - Math.asin((0.36 - y) / r), false); });
    s.closePath(); return s;
  };
  const slab = (s: THREE.Shape, d: number) => { const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 18, steps: 1 }); g.translate(0, 0, -d / 2); return g; };
  const plan = (v: THREE.Vector3) => { const t = Math.max(0, (Math.abs(v.x) - 1.9) / 1.5); v.z *= 1 - t * t * 0.26 - Math.max(0, v.y - 0.9) * 0.1; };
  const roof = (v: THREE.Vector3) => { v.z *= 1 - Math.max(0, v.y - 1.3) * 0.36; };
  const stripe = (v: THREE.Vector3, n: THREE.Vector3): RGB => (n.y > 0.35 && Math.abs(v.z) < 0.34 ? SIGNAL : BODY);
  const body = poly([[-3.05, 0.36], [-3.42, 0.5], [-3.46, 0.78], [-3.2, 1.0], [-2.3, 1.2], [-1.15, 1.36], [1.8, 1.46], [3.0, 1.46], [3.3, 1.26], [3.32, 0.62], [3.05, 0.36]], [[2.08, 0.62, 0.74], [-2.12, 0.62, 0.74]]);
  const cabin = poly([[-1.2, 1.34], [-0.2, 2.06], [0.95, 2.14], [1.7, 1.98], [2.75, 1.44]]);
  const parts: Part[] = [
    { geo: slab(body, 2.6), warp: plan, paint: (v, n) => (Math.abs(n.z) > 0.7 && Math.hypot(v.x - 0.35, v.y - 0.92) < 0.33 ? SIGNAL : stripe(v, n)) },
    { geo: slab(cabin, 2.05), warp: roof, paint: (v, n) => (Math.abs(n.z) > 0.7 || (n.y < 0.8 && n.x < -0.3) ? (Math.random() < 0.3 ? SHINY : null) : stripe(v, n)) },
    { geo: new THREE.BoxGeometry(0.72, 0.05, 2.5), at: at(3.05, 2.24, 0), weight: 1.5, paint: () => SIGNAL },
    { geo: new THREE.BoxGeometry(0.8, 0.42, 0.05), at: at(3.05, 2.12, 1.27) }, { geo: new THREE.BoxGeometry(0.8, 0.42, 0.05), at: at(3.05, 2.12, -1.27) },
    { geo: new THREE.BoxGeometry(0.14, 0.8, 0.05), at: at(2.95, 1.84, 0.55) }, { geo: new THREE.BoxGeometry(0.14, 0.8, 0.05), at: at(2.95, 1.84, -0.55) },
    { geo: new THREE.BoxGeometry(0.62, 0.05, 2.5), at: at(-3.42, 0.3, 0) },
  ];
  for (const x of [-2.12, 2.08]) for (const z of [-1.18, 1.18]) {
    parts.push({ geo: new THREE.CylinderGeometry(0.62, 0.62, 0.42, 40, 1, true), at: at(x, 0.62, z, Math.PI / 2), weight: 1.7 }, { geo: new THREE.TorusGeometry(0.44, 0.035, 6, 40), at: at(x, 0.62, z + Math.sign(z) * 0.22), weight: 3, paint: () => SIGNAL });
    for (let k = 0; k < 6; k++) parts.push({ geo: new THREE.BoxGeometry(0.84, 0.05, 0.04), at: new THREE.Matrix4().makeRotationZ((k * Math.PI) / 6).setPosition(x, 0.62, z + Math.sign(z) * 0.2), weight: 1.2 });
  }
  return parts;
}

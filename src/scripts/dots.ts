/**
 * The signal cloud: thousands of dots that keep turning into something you
 * can recognise. Hummingbird, race car, the ELG unit, a live dashboard.
 * It stays dust the whole way: when the unit opens, most of the dots stream to
 * the board the text is about, and only the dashboard becomes a real screen, so
 * it can be read. Every shape is a page in a few textures on the GPU; scrolling
 * moves one number that says which two pages to blend.
 */
import * as THREE from 'three';
import { BIRD_LIFE, BIRD_PATH, HINGE, isWing as onWing } from '@/data/bird';
import type { Device, Pose } from './device';
import { breathe } from './gpu';
import { relief, SILVER } from './silver';

type RGB = [number, number, number];
/** Greys are silver under the light, darker or lighter than 128. Anything with more red than 200 is plain paint. */
const METAL: RGB = [128, 128, 128], BODY: RGB = [92, 94, 97], CHIP: RGB = [74, 78, 84], SHINY: RGB = [138, 138, 138], SIGNAL: RGB = [255, 75, 31];
const isMetal = (c: RGB) => c[0] < 200;
/** p: x, y, z and which moving part it rides on. c: r, g, b, size. n: direction (128 is zero), and 255 for metal. */
interface Cloud { p: Float32Array; c: Uint8Array; n: Uint8Array; }
interface Part { id?: number; keep?: (u: number, v: number) => boolean; geo: THREE.BufferGeometry; at?: THREE.Matrix4; weight?: number; warp?: (v: THREE.Vector3) => void; paint?: (v: THREE.Vector3, n: THREE.Vector3) => RGB | null; }

/** Marks dots that are still streaming in and do not belong to the bird yet. */
const LOOSE = 9;
const LIGHT = new THREE.Vector3(-0.45, 0.8, 0.5).normalize();

const aim = (x: number, y: number, z: number, metal: boolean) => [128 + x * 127, 128 + y * 127, 128 + z * 127, metal ? 255 : 0];

/** Even dots over the surfaces of a set of parts, plus denser dots on their edges. */
function scatter(parts: Part[], count: number, edgeShare: number): Cloud {
  const out: Cloud = { p: new Float32Array(count * 4), c: new Uint8Array(count * 4), n: new Uint8Array(count * 4) };
  const tris: { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; n: THREE.Vector3; uv: number[]; part: Part }[] = [], area: number[] = [];
  const segs: { a: THREE.Vector3; b: THREE.Vector3; n: THREE.Vector3; part: Part }[] = [], len: number[] = [];
  let A = 0, L = 0;
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo.clone(); if (part.at) g.applyMatrix4(part.at);
    const pos = g.attributes.position, uv = g.attributes.uv, mid = new THREE.Box3().setFromBufferAttribute(pos as THREE.BufferAttribute).getCenter(new THREE.Vector3()), v = (i: number) => new THREE.Vector3().fromBufferAttribute(pos, i);
    for (let i = 0; i < pos.count; i += 3) {
      const a = v(i), b = v(i + 1), c = v(i + 2), n = b.clone().sub(a).cross(c.clone().sub(a)), s = n.length() / 2; if (!s) continue;
      tris.push({ a, b, c, n: n.normalize(), uv: part.keep ? [0, 1, 2].flatMap((k) => [uv.getX(i + k), uv.getY(i + k)]) : [], part }); area.push((A += s * (part.weight ?? 1)));
    }
    const e = new THREE.EdgesGeometry(g, 28).attributes.position;
    for (let i = 0; i < e.count; i += 2) { const a = new THREE.Vector3().fromBufferAttribute(e, i), b = new THREE.Vector3().fromBufferAttribute(e, i + 1); segs.push({ a, b, n: a.clone().add(b).multiplyScalar(0.5).sub(mid).normalize(), part }); len.push((L += a.distanceTo(b) * (part.weight ?? 1))); }
  }
  const find = (list: number[], x: number) => { let lo = 0, hi = list.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; list[m] < x ? (lo = m + 1) : (hi = m); } return lo; };
  const q = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0, guard = 0; i < count && guard < count * 12; guard++) {
    let n = up, part: Part, edge = Math.random() < edgeShare, lit = 0;
    if (edge) { const s = segs[find(len, Math.random() * L)]; part = s.part; n = s.n; q.lerpVectors(s.a, s.b, Math.random()); }
    else {
      const t = tris[find(area, Math.random() * A)]; part = t.part; n = t.n;
      let u = Math.random(), w = Math.random(); if (u + w > 1) { u = 1 - u; w = 1 - w; }
      if (part.keep && !part.keep(t.uv[0] + (t.uv[2] - t.uv[0]) * u + (t.uv[4] - t.uv[0]) * w, t.uv[1] + (t.uv[3] - t.uv[1]) * u + (t.uv[5] - t.uv[1]) * w)) continue;
      q.copy(t.a).addScaledVector(t.b.clone().sub(t.a), u).addScaledVector(t.c.clone().sub(t.a), w); lit = Math.max(0, n.dot(LIGHT));
      if (Math.random() < lit * 0.5) continue; // fewer dots where light falls: the shape reads as shaded
    }
    const col = part.paint ? part.paint(q, n) : BODY; if (!col) continue;
    part.warp?.(q); out.p.set([q.x, q.y, q.z, part.id ?? 0], i * 4);
    out.c.set([...col, edge ? 160 : 175 - lit * 60], i * 4); out.n.set(aim(n.x, n.y, n.z, isMetal(col)), i * 4); i++;
  }
  return out;
}

function carParts(): Part[] {
  const poly = (pts: number[][], arches: [number, number, number][] = []) => {
    const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(([x, y]) => s.lineTo(x, y));
    // wheel arches along the sill, rear to front
    arches.forEach(([x, y, r]) => { s.lineTo(x + r, 0.36); s.absarc(x, y, r, Math.asin((0.36 - y) / r), Math.PI - Math.asin((0.36 - y) / r), false); });
    s.closePath(); return s;
  };
  const slab = (s: THREE.Shape, d: number) => { const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 18, steps: 1 }); g.translate(0, 0, -d / 2); return g; };
  const at = (x: number, y: number, z: number, rx = 0) => new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z);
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

/** Bird points in mark units: x/y/z for the body; for wings, distance along and out from the hinge. */
function bird(count: number) {
  const S = 6, W = 96 * S, H = 104 * S, el = document.createElement('canvas'); el.width = W; el.height = H;
  const c = el.getContext('2d', { willReadFrequently: true })!, draw = (blur: number) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.filter = blur ? `blur(${blur}px)` : 'none'; c.setTransform(S, 0, 0, S, 0, -24 * S); c.fill(new Path2D(BIRD_PATH)); return c.getImageData(0, 0, W, H).data; };
  const hard = draw(0), soft = draw(22), face = relief(soft, W, H);
  const A = HINGE.a, B = HINGE.b, L = Math.hypot(B[0] - A[0], B[1] - A[1]), ax = (B[0] - A[0]) / L, ay = (B[1] - A[1]) / L;
  const p = new Float32Array(count * 4), col = new Uint8Array(count * 4), n = new Uint8Array(count * 4), wing = new Float32Array(count), loose = Math.floor(count * 0.2);
  for (let i = 0; i < count; ) {
    if (i < loose) { // signals still streaming in from the left, on a grid that loosens near the bird
      const t = Math.pow(Math.random(), 0.75), g = 0.21, a = Math.random(), j = t * t * 0.32;
      const x = Math.round((-13 + t * 14.4) / g) * g + (Math.random() - 0.5) * j, y = Math.round((-1.5 + a * 2.6 + t * t * 2.1 + Math.sin(t * 7 + a * 3) * 0.32) / g) * g + (Math.random() - 0.5) * j;
      p.set([x, y, -1.2 + (Math.random() - 0.5) * 1.4], i * 4); wing[i] = LOOSE; const hot = Math.random() < 0.1; col.set([...(hot ? SIGNAL : METAL), 26 + t * 74], i * 4); n.set(aim(0, 0.25, 0.95, !hot), i * 4); i++; continue;
    }
    const px = (Math.random() * W) | 0, py = (Math.random() * H) | 0, k = (py * W + px) * 4 + 3; if (hard[k] < 128) continue;
    const x = px / S, y = py / S + 24, thick = Math.pow(soft[k] / 255, 1.6) * 9, isWing = onWing(x, y);
    if (isWing) { const rx = x - A[0], ry = y - A[1]; p.set([rx * ax + ry * ay, rx * ay - ry * ax, 0], i * 4); wing[i] = Math.random() > 0.5 ? 1 : -1; }
    else p.set([x, y, (Math.random() + Math.random() - 1) * thick], i * 4);
    const hot = Math.random() < (isWing ? 0.42 : 0.06 * Math.min(1, Math.max(0, (y - 62) / 26))), d = face(px, py);
    col.set([...(hot ? SIGNAL : METAL), 120 + Math.random() * 110], i * 4); n.set(aim(...d, !hot), i * 4); i++;
  }
  return { p, c: col, n, wing, hinge: new THREE.Vector4(A[0], A[1], ax, ay) };
}

/** Two clouds as one. */
function join(a: Cloud, b: Cloud): Cloud {
  const both = <T extends Float32Array | Uint8Array>(x: T, y: T, all: T) => { all.set(x); all.set(y, x.length); return all; };
  return { p: both(a.p, b.p, new Float32Array(a.p.length + b.p.length)), c: both(a.c, b.c, new Uint8Array(a.c.length + b.c.length)), n: both(a.n, b.n, new Uint8Array(a.n.length + b.n.length)) };
}

/** Which spots on a board carry copper: dots gather on the tracks, with a light scatter between them. */
function tracks(art: HTMLCanvasElement) {
  const W = 512, H = Math.round((512 * art.height) / art.width), el = document.createElement('canvas'); el.width = W; el.height = H;
  const c = el.getContext('2d', { willReadFrequently: true })!; c.drawImage(art, 0, 0, W, H); const px = c.getImageData(0, 0, W, H).data;
  const light = (i: number) => px[i] * 0.4 + px[i + 1] * 0.4 + px[i + 2] * 0.2, all = Array.from({ length: 4000 }, () => light(((Math.random() * W * H) | 0) * 4)).sort((a, b) => a - b), bar = all[2800] + 1;
  return (u: number, v: number) => light((Math.min(H - 1, ((1 - v) * H) | 0) * W + Math.min(W - 1, (u * W) | 0)) * 4) > bar || Math.random() < 0.06;
}

/** This share of the dots stays with the unit while the rest go up to draw the dashboard. */
const STAY = 0.34;
/** With the unit open, this share outlines the whole stack; all others draw the board in question. */
const OUTLINE = 0.24;
/** Dots per texture row. */
const ROW = 256;

export class Dots {
  private mat: THREE.RawShaderMaterial;
  private born = 0;

  static async create(device: Device, count: number) {
    const img = new Image(); img.src = '/textures/dashboard.webp'; await img.decode();
    const seed = new Float32Array(count).map(() => Math.random()), few = Math.floor(count * OUTLINE);
    const b = bird(count); await breathe(); const shapes: Cloud[] = [b, scatter(carParts(), count, 0.4)]; await breathe();
    const closed = scatter(Dots.parts(device, false), count, 0.42); shapes.push(closed); await breathe();
    const parts = Dots.parts(device, true), outline = scatter(parts, few, 0.8); await breathe();
    for (const g of device.layers) { shapes.push(join(outline, scatter(parts.filter((p) => p.id === device.moving.indexOf(g)), count - few, 0.42))); await breathe(); }
    shapes.push(Dots.dashboard(seed, img, closed)); await breathe();
    return new Dots(device, seed, b, shapes);
  }
  private constructor(private device: Device, seed: Float32Array, b: ReturnType<typeof bird>, shapes: Cloud[]) {
    const geo = new THREE.BufferGeometry(), own = new Float32Array(seed.length * 3); seed.forEach((s, i) => own.set([s, b.wing[i], 0], i * 3));
    geo.setAttribute('position', new THREE.BufferAttribute(own, 3));
    const rows = Math.ceil(seed.length / ROW), pages = <T extends Float32Array | Uint8Array>(all: T, pick: (s: Cloud) => T, type: THREE.TextureDataType) => {
      shapes.forEach((s, i) => all.set(pick(s), i * ROW * rows * 4)); const t = new THREE.DataArrayTexture(all as unknown as BufferSource, ROW, rows, shapes.length); t.type = type; t.format = THREE.RGBAFormat; t.needsUpdate = true; return { value: t };
    }, room = ROW * rows * shapes.length * 4;
    this.mat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, transparent: true, depthWrite: false,
      uniforms: {
        spots: pages(new Float32Array(room), (s) => s.p, THREE.FloatType), paint: pages(new Uint8Array(room), (s) => s.c, THREE.UnsignedByteType), dirs: pages(new Uint8Array(room), (s) => s.n, THREE.UnsignedByteType),
        time: { value: 0 }, shape: { value: 0 }, born: { value: 0 }, dpr: { value: 1 }, glass: { value: 0 }, aspect: { value: 1 }, mouse: { value: new THREE.Vector2(9, 9) }, hinge: { value: b.hinge },
        part: { value: device.moving.map((g) => g.matrix) },
      },
      vertexShader: `
        precision highp float; precision highp int; precision highp sampler2DArray;
        #define LAST ${shapes.length - 1}
        uniform mat4 modelViewMatrix, projectionMatrix, part[${device.moving.length}]; uniform sampler2DArray spots, paint, dirs;
        uniform float time, shape, born, dpr, glass, aspect; uniform vec2 mouse; uniform vec4 hinge;
        in vec3 position; out vec4 tint; // position: seed, wing
        ${BIRD_LIFE}
        ${SILVER}
        struct Dot { vec3 at, dir; vec4 c; float metal; };
        Dot read(int i){
          ivec3 k = ivec3(gl_VertexID % ${ROW}, gl_VertexID / ${ROW}, i); vec4 p = texelFetch(spots, k, 0), n = texelFetch(dirs, k, 0);
          Dot o; o.at = p.xyz; o.dir = n.xyz*2. - 1.; o.c = texelFetch(paint, k, 0); o.metal = n.w;
          if (i > 1) { mat4 m = part[int(p.w + .5)]; o.at = (m*vec4(p.xyz, 1.)).xyz; o.dir = mat3(m)*o.dir; }
          return o;
        }
        void fly_(inout Dot o, float wing){ // the bird is alive: wings, head, tail, and a stream of loose signals
          vec3 p = o.at;
          if (wing > 2.) { o.at += vec3(sin(time*.9 + p.y*1.4), sin(time*1.1 + p.x*.55)*1.6, 0.)*.09; return; }
          if (wing != 0.) {
            float beat = .42 + sin(time*10. - o.at.y*.045)*.43, r = o.at.y*1.12;
            p = vec3(hinge.x + hinge.z*o.at.x + hinge.w*r*cos(beat), hinge.y + hinge.w*o.at.x - hinge.z*r*cos(beat), r*sin(beat)*wing + wing*1.6);
            // the light slides over the wing as it beats, broken up by the feathers
            vec3 along = vec3(hinge.z, -hinge.w, 0.); o.dir = cross(along, vec3(hinge.w*cos(beat), hinge.z*cos(beat), sin(beat)*wing));
            o.dir *= sign(o.dir.z + 1e-4); o.dir += along*.6*sin(o.at.x*1.7 + o.at.y*.12);
          } else p = birdLife(p, time);
          p = birdHover(p, time); o.at = vec3((p.x - 47.)*.064, (76. - p.y)*.064 + 2.35, p.z*.064);
        }
        void main(){
          float seed = position.x, w = seed*40.; int i = min(int(shape), LAST - 1);
          float t = smoothstep(seed*.4, .6 + seed*.4, shape - float(i)), f0 = smoothstep(seed*.5, .5 + seed*.5, born);
          Dot a = read(i), b = read(i + 1); if (i == 0) fly_(a, position.y);
          vec3 far = vec3(-15. + fract(seed*7.)*9., fract(seed*31.)*9. - 3., fract(seed*53.)*6. - 3.);
          vec3 q = mix(mix(far, a.at, f0), b.at, t); vec4 c = mix(a.c, b.c, t); float metal = mix(a.metal, b.metal, t);
          if (i == LAST - 1 && b.metal < .5) { float late = smoothstep(.72, 1., t); metal = 1. - late; c.rgb = mix(vec3(.44), b.c.rgb, late); } // silver until it lands on the screen
          // in flight the dots swing out in a loose current; between two boards they take a tighter path
          float between = i > 2 && i < LAST - 1 ? .45 : 1., fly = max(t*(1. - t)*between, f0*(1. - f0))*4., still = smoothstep(1.5, 2., shape);
          q += fly*vec3(sin(w + q.y*.9 + time*.6), cos(w*1.3 + q.x*.7 + time*.5), sin(w*1.7 + time*.4))*(.35 + seed*.55);
          q += still*.012*vec3(sin(time*1.3 + w), cos(time*1.1 + w*1.7), sin(time*.9 + w*2.3)); // settled dust never sits quite still
          vec4 mv = modelViewMatrix*vec4(q,1.); gl_Position = projectionMatrix*mv;
          vec2 d = gl_Position.xy/gl_Position.w - mouse; d.x *= aspect;
          // once the real screen is there, the dots that drew it have done their work
          float up = i == LAST - 1 ? t*step(${STAY}, seed) : 0., here = 1. - glass*up;
          gl_Position.xy += normalize(d + 1e-4)*vec2(1./aspect,1.)*exp(-dot(d,d)*38.)*.075*gl_Position.w*here;
          vec3 n = normalize(mat3(modelViewMatrix)*mix(a.dir, b.dir, t) + 1e-4);
          // dots on the far side step back, so a shape made of dust still reads as solid
          float front = mix(1., mix(.1, 1., smoothstep(-.2, .25, dot(n, normalize(-mv.xyz)))), smoothstep(.4, 1., shape)*(1. - up)*(1. - min(1., fly)));
          // the rest of the stack stays in the background while one board has the dots
          float stack = float(gl_VertexID < ${Math.floor(seed.length * OUTLINE)})*smoothstep(2.3, 3., shape)*(1. - smoothstep(6., 6.6, shape));
          gl_PointSize = max(1.2, dpr*(.9 + c.a*5.2)*mix(1., 1.35, up)*(1. - .3*stack)*(11.5/-mv.z));
          vec3 col = mix(c.rgb, silver(n, q, fract(seed*91.7), time)*c.rgb*2., metal);
          tint = vec4(col, clamp(.35 + c.a*1.15, 0., 1.)*front*f0*here*(1. - .5*stack));
        }`,
      fragmentShader: `precision mediump float; in vec4 tint; out vec4 colour; void main(){ float d = length(gl_PointCoord-.5); if (d > .5 || tint.a < .01) discard; colour = vec4(tint.rgb, tint.a*smoothstep(.5,.38,d)); }`,
    });
    const pts = new THREE.Points(geo, this.mat); pts.frustumCulled = false; pts.renderOrder = 5; device.root.add(pts); device.cloud = this; device.moving.forEach((g) => { g.visible = false; });
  }
  /** The unit's real 3D parts, each in the space of the group that moves it. Closed, only the outside counts. */
  private static parts(device: Device, open: boolean): Part[] {
    const parts: Part[] = [], rel = new THREE.Matrix4(); device.root.updateWorldMatrix(true, true);
    device.moving.forEach((g, id) => {
      const board = device.layers.includes(g as THREE.Group), inv = g.matrixWorld.clone().invert();
      g.traverse((o) => {
        const m = o as THREE.InstancedMesh; if (!m.isMesh || (!open && board && o.parent === g)) return;
        const mat = m.material as THREE.MeshStandardMaterial, hex = mat.color.getHexString(), hot = /^ff[3-7]/.test(hex);
        rel.copy(inv).multiply(m.matrixWorld);
        if (mat.map) { if (m.position.y > 0) parts.push({ id, geo: m.geometry, at: rel.clone(), weight: 1.1, paint: () => METAL, keep: tracks(mat.map!.image as HTMLCanvasElement) }); return; }
        const tone = hot ? SIGNAL : mat.metalness > 0.9 ? SHINY : board ? CHIP : BODY, paint = () => tone, weight = board ? (m.isInstancedMesh ? (hot ? 0.34 : 0.16) : mat.color.getHexString() === '0b5a40' ? 0.8 : 3) : hot ? 2.5 : 1;
        if (!m.isInstancedMesh) { parts.push({ id, geo: m.geometry, at: rel.clone(), weight, paint }); return; }
        const one = new THREE.Matrix4(); for (let k = 0; k < m.count; k++) { m.getMatrixAt(k, one); parts.push({ id, geo: m.geometry, at: rel.clone().multiply(one), weight, paint }); }
      });
    });
    return parts;
  }
  /** One dot per pixel block of the real dashboard, placed on the screen. Dots that stay behind keep drawing the unit. */
  private static dashboard(seed: Float32Array, img: HTMLImageElement, closed: Cloud): Cloud {
    const go = [...seed.keys()].filter((i) => seed[i] >= STAY), cols = Math.floor(Math.sqrt(go.length * (4.36 / 2.52))), rows = Math.floor(go.length / cols), el = document.createElement('canvas'); el.width = cols; el.height = rows;
    const c = el.getContext('2d')!; c.drawImage(img, 0, 0, cols, rows); const px = c.getImageData(0, 0, cols, rows).data, p = closed.p.slice(), col = closed.c.slice(), n = closed.n.slice();
    const at = new THREE.Matrix4().compose(new THREE.Vector3(0, 2.37, 0.55), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.06, 0, 0)), new THREE.Vector3(1.08, 1.08, 1.08)), v = new THREE.Vector3(), order = Array.from({ length: cols * rows }, (_, i) => i).sort(() => Math.random() - 0.5);
    go.forEach((i, j) => { const k = order[j % order.length], x = k % cols, y = Math.floor(k / cols); v.set(((x + 0.5) / cols - 0.5) * 4.36, (0.5 - (y + 0.5) / rows) * 2.52, 0.06).applyMatrix4(at); p.set([v.x, v.y, v.z, 0], i * 4); col.set([px[k * 4], px[k * 4 + 1], px[k * 4 + 2], 170], i * 4); n.set(aim(0, 0, 1, false), i * 4); });
    return { p, c: col, n };
  }
  /** Skip the opening flight, for still renders and reduced motion. */
  settle() { this.born = 1; }
  update(p: Pose, time: number, dt: number, pointer: { x: number; y: number }) {
    const u = this.mat.uniforms; this.born = Math.min(1, this.born + dt / 2.6); this.device.moving.forEach((g) => g.updateMatrix());
    u.time.value = time; u.shape.value = p.shape; u.born.value = this.born; u.dpr.value = Math.min(devicePixelRatio, 1.75) * this.device.sharp; u.glass.value = THREE.MathUtils.smoothstep(p.shape, 6.84, 7) * p.screen;
    u.aspect.value = this.device.camera.aspect; const over = pointer.x || pointer.y;
    (u.mouse.value as THREE.Vector2).set(over ? pointer.x * 2 : 9, over ? -pointer.y * 2 : 9);
  }
}

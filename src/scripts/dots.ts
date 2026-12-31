/**
 * The signal cloud: thousands of dots that keep turning into something you
 * can recognise. Hummingbird, race car, the ELG unit, a live dashboard.
 * Every shape is stored on the GPU; scrolling only moves one number.
 */
import * as THREE from 'three';
import { BIRD_LIFE, BIRD_PATH, HINGE, isWing as onWing } from '@/data/bird';
import type { Device, Pose } from './device';
import { breathe } from './gpu';

type RGB = [number, number, number];
const INK: RGB = [20, 24, 29], SIGNAL: RGB = [255, 75, 31], GREY: RGB = [120, 132, 144];
interface Cloud { p: Float32Array; c: Uint8Array; } // c: r, g, b, size
interface Part { geo: THREE.BufferGeometry; at?: THREE.Matrix4; weight?: number; warp?: (v: THREE.Vector3) => void; paint?: (v: THREE.Vector3, n: THREE.Vector3) => RGB | null; }

/** Marks dots that are still streaming in and do not belong to the bird yet. */
const LOOSE = 9;
const LIGHT = new THREE.Vector3(-0.45, 0.8, 0.5).normalize();

/** Even dots over the surfaces of a set of parts, plus denser dots on their edges. */
function scatter(parts: Part[], count: number, edgeShare: number): Cloud {
  const out: Cloud = { p: new Float32Array(count * 3), c: new Uint8Array(count * 4) };
  const tris: { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; n: THREE.Vector3; part: Part }[] = [], area: number[] = [];
  const segs: { a: THREE.Vector3; b: THREE.Vector3; part: Part }[] = [], len: number[] = [];
  let A = 0, L = 0;
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo.clone(); if (part.at) g.applyMatrix4(part.at);
    const pos = g.attributes.position, v = (i: number) => new THREE.Vector3().fromBufferAttribute(pos, i);
    for (let i = 0; i < pos.count; i += 3) {
      const a = v(i), b = v(i + 1), c = v(i + 2), n = b.clone().sub(a).cross(c.clone().sub(a)), s = n.length() / 2; if (!s) continue;
      tris.push({ a, b, c, n: n.normalize(), part }); area.push((A += s * (part.weight ?? 1)));
    }
    const e = new THREE.EdgesGeometry(g, 28).attributes.position;
    for (let i = 0; i < e.count; i += 2) { const a = new THREE.Vector3().fromBufferAttribute(e, i), b = new THREE.Vector3().fromBufferAttribute(e, i + 1); segs.push({ a, b, part }); len.push((L += a.distanceTo(b) * (part.weight ?? 1))); }
  }
  const find = (list: number[], x: number) => { let lo = 0, hi = list.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; list[m] < x ? (lo = m + 1) : (hi = m); } return lo; };
  const q = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0, guard = 0; i < count && guard < count * 12; guard++) {
    let n = up, part: Part, edge = Math.random() < edgeShare, lit = 0;
    if (edge) { const s = segs[find(len, Math.random() * L)]; part = s.part; q.lerpVectors(s.a, s.b, Math.random()); }
    else {
      const t = tris[find(area, Math.random() * A)]; part = t.part; n = t.n;
      let u = Math.random(), w = Math.random(); if (u + w > 1) { u = 1 - u; w = 1 - w; }
      q.copy(t.a).addScaledVector(t.b.clone().sub(t.a), u).addScaledVector(t.c.clone().sub(t.a), w); lit = Math.max(0, n.dot(LIGHT));
      if (Math.random() < lit * 0.72) continue; // fewer dots where light falls: the shape reads as shaded
    }
    const col = part.paint ? part.paint(q, n) : INK; if (!col) continue;
    part.warp?.(q); q.toArray(out.p, i * 3);
    out.c.set([...col, edge ? 150 : 175 - lit * 90], i * 4); i++;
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
  const stripe = (v: THREE.Vector3, n: THREE.Vector3): RGB => (n.y > 0.35 && Math.abs(v.z) < 0.34 ? SIGNAL : INK);
  const body = poly([[-3.05, 0.36], [-3.42, 0.5], [-3.46, 0.78], [-3.2, 1.0], [-2.3, 1.2], [-1.15, 1.36], [1.8, 1.46], [3.0, 1.46], [3.3, 1.26], [3.32, 0.62], [3.05, 0.36]], [[2.08, 0.62, 0.74], [-2.12, 0.62, 0.74]]);
  const cabin = poly([[-1.2, 1.34], [-0.2, 2.06], [0.95, 2.14], [1.7, 1.98], [2.75, 1.44]]);
  const parts: Part[] = [
    { geo: slab(body, 2.6), warp: plan, paint: (v, n) => (Math.abs(n.z) > 0.7 && Math.hypot(v.x - 0.35, v.y - 0.92) < 0.33 ? SIGNAL : stripe(v, n)) },
    { geo: slab(cabin, 2.05), warp: roof, paint: (v, n) => (Math.abs(n.z) > 0.7 || (n.y < 0.8 && n.x < -0.3) ? (Math.random() < 0.3 ? GREY : null) : stripe(v, n)) },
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
  const hard = draw(0), soft = draw(22);
  const A = HINGE.a, B = HINGE.b, L = Math.hypot(B[0] - A[0], B[1] - A[1]), ax = (B[0] - A[0]) / L, ay = (B[1] - A[1]) / L;
  const p = new Float32Array(count * 3), col = new Uint8Array(count * 4), wing = new Float32Array(count), loose = Math.floor(count * 0.2);
  for (let i = 0; i < count; ) {
    if (i < loose) { // signals still streaming in from the left, on a grid that loosens near the bird
      const t = Math.pow(Math.random(), 0.75), g = 0.21, a = Math.random(), j = t * t * 0.32;
      const x = Math.round((-13 + t * 14.4) / g) * g + (Math.random() - 0.5) * j, y = Math.round((-1.5 + a * 2.6 + t * t * 2.1 + Math.sin(t * 7 + a * 3) * 0.32) / g) * g + (Math.random() - 0.5) * j;
      p.set([x, y, -1.2 + (Math.random() - 0.5) * 1.4], i * 3); wing[i] = LOOSE; col.set([...(Math.random() < 0.1 ? SIGNAL : INK), 26 + t * 74], i * 4); i++; continue;
    }
    const px = (Math.random() * W) | 0, py = (Math.random() * H) | 0, k = (py * W + px) * 4 + 3; if (hard[k] < 128) continue;
    const x = px / S, y = py / S + 24, thick = Math.pow(soft[k] / 255, 1.6) * 9, isWing = onWing(x, y);
    if (isWing) { const rx = x - A[0], ry = y - A[1]; p.set([rx * ax + ry * ay, rx * ay - ry * ax, 0], i * 3); wing[i] = Math.random() > 0.5 ? 1 : -1; }
    else p.set([x, y, (Math.random() + Math.random() - 1) * thick], i * 3);
    col.set([...(Math.random() < (isWing ? 0.42 : 0.06 * Math.min(1, Math.max(0, (y - 62) / 26))) ? SIGNAL : INK), 110 + Math.random() * 110], i * 4); i++;
  }
  return { p, c: col, wing, hinge: new THREE.Vector4(A[0], A[1], ax, ay) };
}

export class Dots {
  private mat: THREE.ShaderMaterial;
  private born = 0;

  static async create(device: Device, count: number) {
    const img = new Image(); img.src = '/textures/dashboard.webp'; await img.decode();
    const b = bird(count); await breathe(); const car = scatter(carParts(), count, 0.4); await breathe();
    const unit = scatter(Dots.shell(device), count, 0.42); await breathe(); const dash = Dots.dashboard(count, img); await breathe();
    return new Dots(device, count, b, car, unit, dash);
  }
  private constructor(private device: Device, count: number, b: ReturnType<typeof bird>, car: Cloud, unit: Cloud, dash: Cloud) {
    const geo = new THREE.BufferGeometry(), seed = new Float32Array(count).map(() => Math.random());
    // read each shape in a random order, so no part of one always becomes the same part of the next
    geo.setAttribute('position', new THREE.BufferAttribute(b.p, 3));
    [car, unit, dash].forEach((s, i) => geo.setAttribute(`p${i + 1}`, new THREE.BufferAttribute(s.p, 3)));
    [b, car, unit, dash].forEach((s, i) => geo.setAttribute(`c${i}`, new THREE.BufferAttribute(s.c, 4, true)));
    geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1)); geo.setAttribute('wing', new THREE.BufferAttribute(b.wing, 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { time: { value: 0 }, shape: { value: 0 }, born: { value: 0 }, cut: { value: 0 }, dpr: { value: 1 }, glass: { value: 0 }, aspect: { value: 1 }, mouse: { value: new THREE.Vector2(9, 9) }, hinge: { value: b.hinge } },
      vertexShader: `
        attribute vec3 p1, p2, p3; attribute vec4 c0, c1, c2, c3; attribute float seed, wing;
        uniform float time, shape, born, cut, dpr, glass, aspect; uniform vec2 mouse; uniform vec4 hinge; varying vec4 tint;
        ${BIRD_LIFE}
        float turn(float t){ return smoothstep(seed*.4, .6 + seed*.4, t); }
        void main(){
          vec3 p0 = position;
          if (wing > 2.) {
            p0 += vec3(sin(time*.9 + p0.y*1.4), sin(time*1.1 + p0.x*.55)*1.6, 0.)*.09; // the stream drifts
          } else {
            if (wing != 0.) {
              float beat = .42 + sin(time*10. - position.y*.045)*.43, r = position.y*1.12;
              p0 = vec3(hinge.x + hinge.z*position.x + hinge.w*r*cos(beat), hinge.y + hinge.w*position.x - hinge.z*r*cos(beat), r*sin(beat)*wing + wing*1.6);
            } else p0 = birdLife(p0, time);
            p0 = birdHover(p0, time);
            p0 = vec3((p0.x - 47.)*.064, (76. - p0.y)*.064 + 2.35, p0.z*.064);
          }
          float f1 = turn(shape), f2 = turn(shape-1.), f3 = turn(shape-2.), f0 = smoothstep(seed*.5, .5+seed*.5, born);
          vec3 a = vec3(-15. + fract(seed*7.)*9., fract(seed*31.)*9. - 3., fract(seed*53.)*6. - 3.);
          vec3 q = mix(mix(mix(mix(a, p0, f0), p1, f1), p2, f2), p3, f3);
          vec4 c = mix(mix(mix(c0, c1, f1), c2, f2), c3, f3);
          // in flight the dots swing out in a loose current
          float fly = max(max(f1*(1.-f1), f2*(1.-f2)), max(f3*(1.-f3), f0*(1.-f0)))*4., w = seed*40.;
          q += fly*vec3(sin(w + q.y*.9 + time*.6), cos(w*1.3 + q.x*.7 + time*.5), sin(w*1.7 + time*.4))*(.35 + seed*.55);
          // below the rising line the solid unit has taken over from the dots
          float inUnit = f2*(1.-f3), live = 1. - step(q.y, cut)*step(.999, inUnit);
          vec4 mv = modelViewMatrix*vec4(q,1.); gl_Position = projectionMatrix*mv;
          vec2 d = gl_Position.xy/gl_Position.w - mouse; d.x *= aspect;
          gl_Position.xy += normalize(d + 1e-4)*vec2(1./aspect,1.)*exp(-dot(d,d)*38.)*.075*gl_Position.w*(1.-glass);
          float grow = mix(1., 1.35, f3);
          gl_PointSize = max(1.2, dpr*(.9 + c.a*5.2)*grow*(11.5/-mv.z))*(live > 0. ? 1. : 0.);
          tint = vec4(c.rgb, clamp(.35 + c.a*1.15, 0., 1.)*f0*live*(1.-glass));
        }`,
      fragmentShader: `varying vec4 tint; void main(){ float d = length(gl_PointCoord-.5); if (d > .5 || tint.a < .01) discard; gl_FragColor = vec4(tint.rgb, tint.a*smoothstep(.5,.38,d)); }`,
    });
    const pts = new THREE.Points(geo, this.mat); pts.frustumCulled = false; pts.renderOrder = 5; device.root.add(pts); device.cloud = this;
  }
  /** The closed unit, read from the real 3D parts so dots and solid line up. */
  private static shell(device: Device): Part[] {
    const { root, shell } = device; root.updateWorldMatrix(true, true); const inv = root.matrixWorld.clone().invert(), parts: Part[] = [];
    shell.forEach((g) => g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh) return; const hot = (m.material as THREE.MeshStandardMaterial).color?.getHexString().startsWith('ff') && !(m.material as THREE.MeshStandardMaterial).color.equals(new THREE.Color('#fff')); parts.push({ geo: m.geometry, at: inv.clone().multiply(m.matrixWorld), weight: hot ? 2.5 : 1, paint: () => (hot ? SIGNAL : INK) }); }));
    return parts;
  }
  /** One dot per pixel block of the real dashboard, placed on the screen. */
  private static dashboard(count: number, img: HTMLImageElement): Cloud {
    const cols = Math.floor(Math.sqrt(count * (4.36 / 2.52))), rows = Math.floor(count / cols), el = document.createElement('canvas'); el.width = cols; el.height = rows;
    const c = el.getContext('2d')!; c.drawImage(img, 0, 0, cols, rows); const px = c.getImageData(0, 0, cols, rows).data, p = new Float32Array(count * 3), col = new Uint8Array(count * 4);
    const at = new THREE.Matrix4().compose(new THREE.Vector3(0, 2.37, 0.55), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.06, 0, 0)), new THREE.Vector3(1.08, 1.08, 1.08)), v = new THREE.Vector3(), order = Array.from({ length: cols * rows }, (_, i) => i).sort(() => Math.random() - 0.5);
    for (let i = 0; i < count; i++) { const k = order[i % order.length], x = k % cols, y = Math.floor(k / cols); v.set(((x + 0.5) / cols - 0.5) * 4.36, (0.5 - (y + 0.5) / rows) * 2.52, 0.06).applyMatrix4(at).toArray(p, i * 3); col.set([px[k * 4], px[k * 4 + 1], px[k * 4 + 2], 170], i * 4); }
    return { p, c: col };
  }
  /** Skip the opening flight, for still renders and reduced motion. */
  settle() { this.born = 1; }
  update(p: Pose, time: number, dt: number, cut: number, pointer: { x: number; y: number }) {
    const u = this.mat.uniforms; this.born = Math.min(1, this.born + dt / 2.6);
    u.time.value = time; u.shape.value = p.shape; u.born.value = this.born; u.cut.value = cut; u.dpr.value = Math.min(devicePixelRatio, 1.75) * this.device.sharp; u.glass.value = THREE.MathUtils.smoothstep(p.shape, 2.84, 3) * p.screen;
    u.aspect.value = this.device.camera.aspect; const over = pointer.x || pointer.y;
    (u.mouse.value as THREE.Vector2).set(over ? pointer.x * 2 : 9, over ? -pointer.y * 2 : 9);
  }
}

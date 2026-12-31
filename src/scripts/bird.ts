/** The ELG hummingbird, assembled from ash, sand and signal dots, wings beating. */
import * as THREE from 'three';
import { pacer } from './gpu';
import { POWDER, powderPaint, relief } from './powder';
import { BIRD_LIFE, BIRD_PATH, HINGE, isWing as onWing } from '@/data/bird';

export function mountBird(host: HTMLElement) {
  const S = 6, W = 96 * S, H = 104 * S;
  const el = document.createElement('canvas'); el.width = W; el.height = H;
  const c = el.getContext('2d', { willReadFrequently: true })!;
  c.setTransform(S, 0, 0, S, 0, -24 * S); c.fill(new Path2D(BIRD_PATH));
  const solid = c.getImageData(0, 0, W, H).data;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.filter = 'blur(22px)';
  c.setTransform(S, 0, 0, S, 0, -24 * S); c.fill(new Path2D(BIRD_PATH));
  const soft = c.getImageData(0, 0, W, H).data, face = relief(soft, W, H);

  // wing hinge, in mark units
  const A = HINGE.a, B = HINGE.b, L = Math.hypot(B[0] - A[0], B[1] - A[1]), ax = (B[0] - A[0]) / L, ay = (B[1] - A[1]) / L;
  const target: number[] = [], start: number[] = [], wing: number[] = [], seed: number[] = [], dir: number[] = [];
  const small = host.clientWidth < 700, want = small ? 7000 : 15000;
  for (let tries = 0; target.length / 3 < want && tries < 900000; tries++) {
    const px = (Math.random() * W) | 0, py = (Math.random() * H) | 0, i = (py * W + px) * 4 + 3;
    if (solid[i] < 128) continue;
    const x = px / S, y = py / S + 24, thick = Math.pow(soft[i] / 255, 1.6) * 9;
    const isWing = onWing(x, y);
    if (isWing) {
      const rx = x - A[0], ry = y - A[1];
      target.push(rx * ax + ry * ay, rx * ay - ry * ax, 0); wing.push(Math.random() > 0.5 ? 1 : -1);
    } else { target.push(x, y, (Math.random() + Math.random() - 1) * thick); wing.push(0); }
    dir.push(...face(px, py));
    // start as pads on a board grid
    start.push(Math.round((Math.random() - 0.5) * 60) * 4, Math.round((Math.random() - 0.5) * 34) * 4, (Math.random() - 0.5) * 40); seed.push(Math.random());
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(target, 3)); geo.setAttribute('start', new THREE.Float32BufferAttribute(start, 3));
  geo.setAttribute('dir', new THREE.Float32BufferAttribute(dir, 3)); geo.setAttribute('wing', new THREE.Float32BufferAttribute(wing, 1)); geo.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { ...powderPaint, time: { value: 0 }, form: { value: 0 }, scale: { value: 1 }, hinge: { value: new THREE.Vector4(A[0], A[1], ax, ay) } },
    vertexShader: `
      attribute vec3 start, dir; attribute float wing, seed; uniform float time, form, scale; uniform vec4 hinge; varying vec3 tone; varying float f;
      ${BIRD_LIFE}
      ${POWDER}
      void main(){
        float hot = step(wing != 0. ? .6 : 1. - .06*clamp((position.y - 62.)/26., 0., 1.), fract(seed*91.7));
        vec3 p = position, n = dir;
        if (wing != 0.) {
          float beat = .42 + sin(time*11. - position.y*.05)*.43, b = position.y*1.16;
          float inPlane = b*cos(beat), z = b*sin(beat)*wing;
          p = vec3(hinge.x + hinge.z*position.x + hinge.w*inPlane, hinge.y + hinge.w*position.x - hinge.z*inPlane, z + wing*2.);
          n = cross(vec3(hinge.z, -hinge.w, 0.), vec3(hinge.w*cos(beat), hinge.z*cos(beat), sin(beat)*wing)); n *= sign(n.z + 1e-4);
          n += vec3(hinge.z, -hinge.w, 0.)*.6*sin(position.x*1.7 + position.y*.12);
        } else p = birdLife(p, time);
        p = birdHover(p, time);
        p = vec3(p.x - 46., -(p.y - 72.), p.z);
        f = smoothstep(seed*.45, .55 + seed*.45, form);
        vec3 q = mix(start, p, f);
        q += (1.-f)*vec3(sin(time*.5+seed*20.), cos(time*.4+seed*30.), 0.)*2.;
        vec4 mv = modelViewMatrix*vec4(q,1.); gl_Position = projectionMatrix*mv;
        tone = mix(powder(normalize(mat3(modelViewMatrix)*n), fract(seed*7.3)), vec3(1.,.294,.122), hot);
        gl_PointSize = scale*(1.5+seed*2.3)*(260./-mv.z);
      }`,
    fragmentShader: `
      varying vec3 tone; varying float f;
      void main(){ float d = length(gl_PointCoord-.5); if(d>.5) discard;
        gl_FragColor = vec4(tone, smoothstep(.5,.36,d)*mix(.3,.95,f));
      }`,
  });
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 1, 900), pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let on = false, raf = 0, last = 0, tx = 0, ty = 0, near = 0, sharp = 1;
  const pace = pacer(() => { if (sharp > 0.6) { sharp -= 0.2; size(); } });
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; const dpr = Math.min(devicePixelRatio, 1.75) * sharp;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; mat.uniforms.scale.value = dpr;
    camera.position.z = w < 900 ? 330 : 262; const off = w < 900 ? 0 : -0.2; camera.setViewOffset(w, h, off * w, w < 900 ? h * 0.2 : 0, w, h); camera.updateProjectionMatrix();
    if (reduced) draw(1);
  };
  const draw = (t: number) => {
    mat.uniforms.time.value = reduced ? 0.9 : t; mat.uniforms.form.value = reduced ? 1 : near;
    pts.rotation.y = -0.3 + tx * 0.45; pts.rotation.x = ty * 0.35; renderer.render(scene, camera);
  };
  const loop = (now: number) => {
    raf = 0; if (!on || document.hidden) return; if (last) pace(now - last); const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    const r = host.getBoundingClientRect(), goal = THREE.MathUtils.clamp((innerHeight * 0.92 - r.top) / (innerHeight * 0.75), 0, 1);
    near += (goal - near) * (1 - Math.exp(-dt * 3)); draw(now / 1000); raf = requestAnimationFrame(loop);
  };
  new ResizeObserver(size).observe(host); size();
  if (reduced && __TINT__) addEventListener('elg-powder', () => requestAnimationFrame(() => draw(1)));
  if (reduced) return;
  const wake = () => { if (on && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; wake(); }).observe(host); document.addEventListener('visibilitychange', wake);
  let mx = 0, my = 0; addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; tx += (mx - tx) * 0.12; ty += (my - ty) * 0.12; }, { passive: true });
}

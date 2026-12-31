/** The powder everything is made of, shared by the home page cloud and the closing bird, and its colours. */
type Tone = [number, number, number];

/**
 * The look, as the colour panel of the preview copies it: body grain 1 and 2,
 * wings and tail, accent, page background, then in percent how much of the body
 * is grain 2 and how much of the wings is accent. If the code ends in -site, the
 * buttons and the page follow too: set --signal and --mist in styles/global.css.
 */
const LOOK = 'bdbab6-a5a29d-bdbab6-ff4b1f-f3f5f7-45-42';

const read = (code: string) => {
  const [a, b, wing, accent, , share, tips] = code.split('-'), tone = (h: string) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Tone;
  return { a: tone(a), b: tone(b), wing: tone(wing), accent: tone(accent), share: +share / 100, tips: +tips / 100 };
};
const now = () => read((__TINT__ && (window as unknown as { elgLook?: string }).elgLook) || LOOK), first = now();

/** Uniforms for any material that uses POWDER. Shared, so a new colour reaches all of them. */
export const powderPaint = { grainA: { value: first.a }, grainB: { value: first.b }, wingTone: { value: first.wing }, accent: { value: first.accent }, share: { value: first.share }, tips: { value: first.tips } };

/** Runs f after a colour change in the panel. Does nothing in a live build. */
export const onLook = (f: () => void) => { if (__TINT__) addEventListener('elg-look', () => requestAnimationFrame(f)); };
if (__TINT__) addEventListener('elg-look', () => { const l = now(), u = powderPaint; u.grainA.value = l.a; u.grainB.value = l.b; u.wingTone.value = l.wing; u.accent.value = l.accent; u.share.value = l.share; u.tips.value = l.tips; });

/**
 * GLSL. n is the surface direction in view space, s a random number per dot
 * that decides which grain it is, gild 1 for wings and tail. Matte, like powder:
 * soft light from the upper left, no shine. The shaded side is a deeper tone of
 * the same colour, never black.
 */
export const POWDER = /* glsl */ `
  uniform vec3 grainA, grainB, wingTone, accent; uniform float share, tips;
  vec3 powder(vec3 n, float s, float gild){
    float light = smoothstep(-.7, .95, dot(n, normalize(vec3(-.4,.7,.5)))), grain = fract(s*57.3) - .5;
    vec3 lit = mix(mix(grainA, grainB, step(1. - share, s)), wingTone, gild), deep = max(lit*lit*.83, vec3(.24));
    return min(mix(deep, lit, light) + grain*.1, vec3(.95));
  }
  /** The wing colour runs into the tail grain by grain. y in mark units. */
  float tail(float y, float s){ return step(fract(s*13.1) + .001, smoothstep(80., 104., y)); }
`;

/** Surface directions for the flat bird mark, read from its blurred silhouette as if it were a rounded body. */
export function relief(soft: Uint8ClampedArray, W: number, H: number) {
  const at = (x: number, y: number) => soft[(Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4 + 3];
  return (px: number, py: number): [number, number, number] => {
    const d = 7, x = (at(px - d, py) - at(px + d, py)) / 34, y = (at(px, py + d) - at(px, py - d)) / 34, l = Math.hypot(x, y, 1);
    return [x / l, y / l, 1 / l];
  };
}

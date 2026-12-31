/** The powder everything is made of, shared by the home page cloud and the closing bird: two colours of grain mixed together. */
type Tone = [number, number, number];
export interface Powder { a: Tone; b: Tone; share: number }

/** Lit colour of each grain, 0 to 1 per channel, and how much of the mix is the second one. The one place that sets the colour: ash grey and dry sand. */
const PAINT: Powder = { a: [0.74, 0.73, 0.715], b: [0.89, 0.79, 0.63], share: 0.46 };

/** Uniforms for any material that uses POWDER. Shared, so a new colour reaches all of them. */
export const powderPaint = { grainA: { value: PAINT.a }, grainB: { value: PAINT.b }, share: { value: PAINT.share } };

if (__TINT__) { // the colour panel of the preview (components/PowderPanel.astro)
  const take = () => { const p = (window as unknown as { elgPowder?: Powder }).elgPowder ?? PAINT; powderPaint.grainA.value = p.a; powderPaint.grainB.value = p.b; powderPaint.share.value = p.share; };
  take(); addEventListener('elg-powder', take);
}

/**
 * GLSL. n is the surface direction in view space, s a random number per dot
 * that decides which of the two grains it is. Matte, like powder: soft light
 * from the upper left, no shine. The shaded side is a deeper tone of the same colour, never black.
 */
export const POWDER = /* glsl */ `
  uniform vec3 grainA, grainB; uniform float share;
  vec3 powder(vec3 n, float s){
    float light = smoothstep(-.7, .95, dot(n, normalize(vec3(-.4,.7,.5)))), grain = fract(s*57.3) - .5;
    vec3 lit = mix(grainA, grainB, step(1. - share, s)), deep = max(lit*lit*.83, vec3(.24));
    return min(mix(deep, lit, light) + grain*.1, vec3(.95));
  }
`;

/** Surface directions for the flat bird mark, read from its blurred silhouette as if it were a rounded body. */
export function relief(soft: Uint8ClampedArray, W: number, H: number) {
  const at = (x: number, y: number) => soft[(Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4 + 3];
  return (px: number, py: number): [number, number, number] => {
    const d = 7, x = (at(px - d, py) - at(px + d, py)) / 34, y = (at(px, py + d) - at(px, py - d)) / 34, l = Math.hypot(x, y, 1);
    return [x / l, y / l, 1 / l];
  };
}

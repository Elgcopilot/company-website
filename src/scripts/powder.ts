/** The powder everything is made of, shared by the home page cloud and the closing bird: ash grey mixed with dry sand. */

/**
 * GLSL. n is the surface direction in view space, s a random number per dot
 * that decides whether the grain is ash or sand. Matte, like powder: soft light
 * from the upper left, no shine. The darkest tone stays a warm mid grey, never black.
 */
export const POWDER = /* glsl */ `
  vec3 powder(vec3 n, float s){
    float light = smoothstep(-.7, .95, dot(n, normalize(vec3(-.4,.7,.5)))), grain = fract(s*57.3) - .5;
    vec3 ash = mix(vec3(.43,.42,.41), vec3(.74,.73,.715), light), sand = mix(vec3(.68,.55,.385), vec3(.89,.79,.63), light);
    return min(mix(ash, sand, step(.54, s)) + grain*.1, vec3(.95));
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

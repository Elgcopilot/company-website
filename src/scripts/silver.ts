/** The silver the dots are made of, shared by the home page cloud and the closing bird. */

/**
 * GLSL. n is the surface direction in view space, p a position to run the sheen
 * over, s a random number per dot. The darkest tone stays a mid steel, never black.
 */
export const SILVER = /* glsl */ `
  vec3 silver(vec3 n, vec3 p, float s, float t){
    vec3 r = reflect(vec3(0.,0.,-1.), n);
    float sky = smoothstep(-.55, .75, r.y*.8 + r.x*-.35), edge = smoothstep(.02, .16, r.y)*(1. - smoothstep(.16, .5, r.y));
    vec3 c = mix(vec3(.43,.485,.545), vec3(.75,.79,.83), sky);
    c = mix(c, vec3(.49,.545,.61), edge*.6);                                   // the dark horizon that makes metal look like metal
    c += .34*pow(max(dot(n, normalize(vec3(-.4,.65,.65))), 0.), 14.);         // the lamp
    c += .20*smoothstep(.86, 1., sin(p.x*.55 + p.y*.9 - t*.9));               // a sheen travelling across
    c += (s - .5)*.12 + .3*pow(.5 + .5*sin(t*2.2 + s*620.), 40.);             // grain, and single dots catching the light
    return min(c, vec3(.95,.965,.98));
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

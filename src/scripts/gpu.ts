/**
 * Can this device draw 3D with a graphics chip? Without one the browser draws
 * every frame on the processor, which freezes the page, so those visitors get
 * the still renders. Add ?3d to the address to force the live scene (tests).
 */
export function has3D() {
  if (new URLSearchParams(location.search).has('3d')) return true;
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return false;
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  // Some browsers hand out a processor-drawn context anyway; its name gives it away.
  const info = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

/** Hands the main thread back between pieces of set-up, so taps and scrolling get in. */
export const breathe = () => new Promise<void>((done) => setTimeout(done, 0));

/**
 * Runs once the browser has laid out and drawn a frame. Asking for a position or
 * size before that makes it lay out the whole page on the spot, which costs more.
 */
export const afterPaint = (fn: () => void) => requestAnimationFrame(() => setTimeout(fn, 0));

/** Watches frame times and asks for a lower resolution when a device can't keep up. */
export function pacer(lower: () => void) {
  let slow = 0;
  return (ms: number) => { slow = ms > 40 && ms < 1000 ? slow + 1 : Math.max(0, slow - 2); if (slow > 14) { slow = 0; lower(); } };
}

/** Client logo lines: drag or swipe to move them, rest the pointer on them to stop. */
let halted = false; const all: (() => void)[] = [];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!calm) document.querySelectorAll<HTMLElement>('[data-run]').forEach((box) => {
  const track = box.querySelector<HTMLElement>('[data-track]')!, move = track.getAnimations()[0];
  if (!move) return;
  const length = Number(move.effect!.getComputedTiming().duration);
  let hover = false, focus = false, held = false, moved = 0, x = 0, last = 0, speed = 0, frame = 0, seen = true;
  // One set of logos is one lap. Moving by pixels is moving the lap's clock.
  const shift = (px: number) => { const lap = track.offsetWidth / 3; move.currentTime = (((Number(move.currentTime) - (px / lap) * length) % length) + length) % length; };
  const normal = () => track.offsetWidth / 3 / length; // px per ms when running by itself
  // Speed glides to what it should be: running, or stopped under the pointer. A thrown line slows down the same way.
  const glide = () => {
    cancelAnimationFrame(frame); let t0 = performance.now();
    const step = (t: number) => {
      const dt = Math.min(40, t - t0), goal = halted || hover || focus ? 0 : -normal(); t0 = t;
      speed += (goal - speed) * (1 - Math.exp(-dt / 260));
      if (Math.abs(goal - speed) < 0.002) { speed = goal; if (goal) { if (seen) move.play(); } return; }
      shift(speed * dt); frame = requestAnimationFrame(step);
    };
    move.pause(); frame = requestAnimationFrame(step);
  };
  speed = -normal(); all.push(glide);
  box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = true; if (!held) glide(); } });
  box.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hover = false; if (!held) glide(); } });
  box.addEventListener('pointerdown', (e) => { if (e.button) return; held = true; moved = 0; x = e.clientX; last = e.timeStamp; speed = 0; cancelAnimationFrame(frame); move.pause(); });
  addEventListener('pointermove', (e) => {
    if (!held) return; const dx = e.clientX - x, dt = Math.max(1, e.timeStamp - last); x = e.clientX; last = e.timeStamp; moved += Math.abs(dx);
    if (moved > 5 && !box.hasAttribute('data-drag')) { box.setAttribute('data-drag', ''); box.setPointerCapture(e.pointerId); }
    shift(dx); speed = speed * 0.7 + (dx / dt) * 0.3;
  });
  const drop = (e: PointerEvent) => { if (!held) return; held = false; if (e.timeStamp - last > 90) speed = 0; setTimeout(() => box.removeAttribute('data-drag')); glide(); };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  box.addEventListener('click', (e) => { if (moved > 5) { e.preventDefault(); e.stopPropagation(); } }, true);
  box.addEventListener('dragstart', (e) => e.preventDefault());
  // Tabbing to a client brings its logo into view and holds the line still.
  box.addEventListener('focusin', (e) => {
    const a = e.target as HTMLElement; if (!a.matches(':focus-visible')) return; focus = true; cancelAnimationFrame(frame); move.pause(); speed = 0; box.scrollLeft = 0;
    const r = a.getBoundingClientRect(), b = box.getBoundingClientRect(); shift(b.left + b.width / 2 - (r.left + r.width / 2));
  });
  box.addEventListener('focusout', () => { if (focus) { focus = false; glide(); } });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (held || hover || focus || halted) return; if (seen) move.play(); else { cancelAnimationFrame(frame); speed = -normal(); move.pause(); } }).observe(box);
});
const halt = document.querySelector<HTMLButtonElement>('[data-run-halt]');
if (halt) { if (calm) halt.hidden = true; halt.addEventListener('click', () => { halted = !halted; halt.setAttribute('aria-pressed', String(halted)); all.forEach((f) => f()); }); }
export {};

/** Project page: photo strip, full-screen viewer, architecture stack. */
import { afterPaint } from './gpu';
const strip = document.querySelector<HTMLElement>('[data-strip]')!, nudge = document.querySelector<HTMLElement>('[data-nudge]')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fits = () => (nudge.hidden = strip.scrollWidth <= strip.clientWidth + 8); afterPaint(fits); addEventListener('load', () => afterPaint(fits)); addEventListener('resize', fits);
nudge.querySelectorAll<HTMLElement>('[data-dir]').forEach((b) => b.addEventListener('click', () => strip.scrollBy({ left: Number(b.dataset.dir) * strip.clientWidth * 0.7, behavior: calm ? 'auto' : 'smooth' })));
// drag the strip with a mouse
let down = false, x0 = 0, s0 = 0, moved = 0;
strip.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button) return; down = true; moved = 0; x0 = e.clientX; s0 = strip.scrollLeft; });
addEventListener('pointermove', (e) => { if (!down) return; moved = Math.abs(e.clientX - x0); if (moved > 5) { strip.style.scrollSnapType = 'none'; strip.scrollLeft = s0 - (e.clientX - x0); } });
addEventListener('pointerup', () => { if (!down) return; down = false; strip.style.scrollSnapType = ''; });
strip.addEventListener('dragstart', (e) => e.preventDefault());

const viewer = document.querySelector<HTMLDialogElement>('[data-viewer]')!, img = viewer.querySelector<HTMLImageElement>('[data-view-img]')!;
const data: { src: string; cap: string }[] = JSON.parse(viewer.querySelector('[data-view-data]')!.textContent!);
let at = 0, token = 0;
const show = async (i: number, animate = true) => {
  at = (i + data.length) % data.length; const mine = ++token, next = new Image(); next.src = data[at].src;
  await next.decode().catch(() => {}); if (mine !== token) return;
  img.src = data[at].src; img.alt = data[at].cap; viewer.querySelector('[data-view-cap]')!.textContent = data[at].cap; viewer.querySelector('[data-view-n]')!.textContent = `${at + 1} of ${data.length}`;
  if (animate && !calm) img.animate([{ opacity: 0.2, transform: 'scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
  new Image().src = data[(at + 1) % data.length].src;
};
document.querySelectorAll<HTMLElement>('[data-zoom]').forEach((b) => b.addEventListener('click', () => { if (moved > 5) { moved = 0; return; } viewer.showModal(); document.documentElement.classList.add('is-locked'); show(Number(b.dataset.zoom)); }));
viewer.querySelectorAll<HTMLElement>('[data-view]').forEach((b) => b.addEventListener('click', () => show(at + Number(b.dataset.view))));
viewer.querySelector('[data-view-close]')!.addEventListener('click', () => viewer.close());
viewer.addEventListener('close', () => document.documentElement.classList.remove('is-locked'));
viewer.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(at + 1, false); if (e.key === 'ArrowLeft') show(at - 1, false); });
let tx = 0; viewer.addEventListener('touchstart', (e) => (tx = e.touches[0].clientX), { passive: true }); viewer.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 45) show(at + (d < 0 ? 1 : -1)); });

// layers: the sheets separate on arrival, and reading a layer slides its sheet out
const arch = document.querySelector<HTMLElement>('[data-arch]');
if (arch) {
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { arch.setAttribute('data-in', ''); o.disconnect(); } }, { threshold: 0.35 }).observe(arch);
  const pick = (i: string | null) => arch.querySelectorAll<HTMLElement>('[data-sheet],[data-layer]').forEach((n) => n.toggleAttribute('data-on', i !== null && (n.dataset.sheet ?? n.dataset.layer) === i));
  arch.querySelectorAll<HTMLElement>('[data-sheet],[data-layer]').forEach((n) => n.addEventListener('pointerenter', () => pick((n.dataset.sheet ?? n.dataset.layer)!)));
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && pick((e.target as HTMLElement).dataset.layer!)), { rootMargin: '-48% 0px -48% 0px' });
  if (matchMedia('(hover: none)').matches) arch.querySelectorAll('[data-layer]').forEach((n) => io.observe(n));
}
export {};

/** Home page: the scroll journey through the unit, plates, picker, process trace. */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Device as DeviceT, Pose } from './device';

gsap.registerPlugin(ScrollTrigger);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = matchMedia('(max-width: 900px)');
const stage = document.querySelector<HTMLElement>('[data-stage-home]')!;
const beats = Array.from(document.querySelectorAll<HTMLElement>('.beat[data-pose]'));
const pads = document.querySelector<HTMLElement>('[data-pads]')!;
const padLinks = Array.from(pads.querySelectorAll('a'));

// --- the unit follows the text: each beat holds a pose, and the pose blends between beats
let device: DeviceT | undefined, POSES: Record<string, Pose>, mix: (a: Pose, b: Pose, t: number) => Pose;
let marks: number[] = [];
const measure = () => { marks = beats.map((b) => { const r = b.getBoundingClientRect(); return r.top + scrollY + r.height / 2; }); };
const track = () => {
  const mid = scrollY + innerHeight / 2; let i = 0;
  while (i < marks.length - 2 && mid > marks[i + 1]) i++;
  const raw = Math.min(1, Math.max(0, (mid - marks[i]) / (marks[i + 1] - marks[i] || 1)));
  const t = Math.min(1, Math.max(0, (raw - 0.2) / 0.6)), ease = t * t * (3 - 2 * t);
  if (device) {
    const from = POSES[beats[i].dataset.pose!], to = POSES[beats[i + 1].dataset.pose!];
    const via = POSES[beats[i + 1].dataset.via ?? ''];
    device.to(calm ? (raw > 0.5 ? to : from) : via ? (ease < 0.5 ? mix(from, via, ease * 2) : mix(via, to, ease * 2 - 1)) : mix(from, to, ease));
  }
  const now = raw > 0.5 ? i + 1 : i;
  pads.toggleAttribute('data-on', now >= 2 && mid < marks[marks.length - 1] + innerHeight * 0.45);
  padLinks.forEach((a, k) => (k === now - 3 ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')));
};
measure(); track();
addEventListener('scroll', track, { passive: true });
addEventListener('resize', () => { measure(); track(); });
addEventListener('load', () => { measure(); track(); });
document.fonts?.ready.then(() => { measure(); track(); });

const start = () => Promise.all([import('./device'), import('./dots')]).then(async ([m, { Dots }]) => {
  POSES = m.POSES; mix = m.mixPose;
  const live = stage.querySelector<HTMLElement>('[data-live]')!;
  device = new m.Device(live, { still: calm, pose: m.POSES.bird, greet: false });
  const dots = await Dots.create(device, narrow.matches ? 13000 : 27000); if (calm) dots.settle();
  const place = () => (narrow.matches ? device!.place(0, -0.25) : device!.place(0.215, 0.03));
  place(); narrow.addEventListener('change', place);
  stage.setAttribute('data-ready', ''); track();
}).catch(() => stage.setAttribute('data-still', ''));
if ((navigator as any).connection?.saveData) stage.setAttribute('data-still', '');
else if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 500 });
else setTimeout(start, 150);

if (!calm) {
  // --- project plates: the covered one settles back, photographs drift
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const plates = gsap.utils.toArray<HTMLElement>('[data-plate]');
    plates.forEach((p, i) => {
      const inner = p.querySelector('.plate-in'), img = p.querySelector('.plate-pic img');
      if (plates[i + 1]) gsap.fromTo(inner, { scale: 1, filter: 'brightness(1)' }, { scale: 0.94, filter: 'brightness(.86)', ease: 'none', scrollTrigger: { trigger: plates[i + 1], start: 'top bottom', end: 'top top', scrub: true } });
      gsap.fromTo(img, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    // --- the process trace draws itself and each pad lands as the current reaches it
    const tl = gsap.timeline({ scrollTrigger: { trigger: '[data-steps]', start: 'top 78%', end: 'top 28%', scrub: 0.6 } });
    tl.fromTo('[data-trace]', { clipPath: 'inset(-20px 100% -20px -10px)' }, { clipPath: 'inset(-20px -10px -20px -10px)', ease: 'none', duration: 1 }, 0);
    gsap.utils.toArray<HTMLElement>('[data-step] i').forEach((d, i) => tl.from(d, { scale: 0.4, opacity: 0, duration: 0.14, ease: 'back.out(2)' }, i * 0.26));
  });
}

// --- project list: the thumbnail leans towards the pointer
document.querySelectorAll<HTMLElement>('[data-peek-list] a').forEach((a) => a.addEventListener('pointermove', (e) => {
  const r = a.getBoundingClientRect(); a.style.setProperty('--px', `${((e.clientX - r.left) / r.width - 0.5) * 90}px`);
}, { passive: true }));

// --- "What do you need to happen?"
const picker = document.querySelector<HTMLElement>('[data-picker]')!;
const tabs = Array.from(picker.querySelectorAll<HTMLButtonElement>('[role=tab]')), mark = picker.querySelector<HTMLElement>('[data-mark]')!;
const select = (i: number, focus = false) => {
  tabs.forEach((t, k) => { const on = k === i; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; document.getElementById(t.getAttribute('aria-controls')!)!.toggleAttribute('data-off', !on); });
  mark.style.transform = `translateY(${tabs[i].offsetTop}px)`; mark.style.height = `${tabs[i].offsetHeight}px`;
  if (focus) tabs[i].focus();
};
tabs.forEach((t, i) => {
  t.addEventListener('click', () => select(i));
  t.addEventListener('keydown', (e) => {
    const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); select((i + k + tabs.length) % tabs.length, true); }
    if (e.key === 'Home') { e.preventDefault(); select(0, true); } if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
  });
});
const sync = () => select(tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'));
sync(); new ResizeObserver(sync).observe(picker);

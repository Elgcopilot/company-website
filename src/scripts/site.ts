/** Behaviour shared by every page: header, site index, reveals, closing scene. */
import { afterPaint, has3D } from './gpu';
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Header steps aside while reading down, returns on the way up.
const head = $('[data-head]')!, dock = $('[data-dock]');
let y0 = 0;
const onScroll = () => {
  const y = scrollY, d = y - y0;
  if (Math.abs(d) > 6) { head.toggleAttribute('data-away', d > 0 && y > 240 && !head.contains(document.activeElement)); y0 = y; }
  dock?.toggleAttribute('data-on', y > innerHeight * 0.7 && y < document.documentElement.scrollHeight - innerHeight * 1.6);
};
afterPaint(() => { y0 = scrollY; onScroll(); addEventListener('scroll', onScroll, { passive: true }); });
head.addEventListener('focusin', () => head.removeAttribute('data-away'));

// Site index: every page two steps away, with a filter.
const index = $<HTMLDialogElement>('#site-index')!, field = $<HTMLInputElement>('[data-index-search]')!, empty = $('[data-index-empty]')!, preview = $('[data-index-preview]')!;
const items = $$('[data-index-item]');
const filter = () => {
  const words = field.value.toLowerCase().split(/\s+/).filter(Boolean); let hits = 0;
  items.forEach((li) => { const ok = words.every((w) => li.dataset.indexItem!.includes(w)); li.hidden = !ok; if (ok) hits++; });
  $$('[data-index-group]').forEach((g) => (g.hidden = !g.querySelector('[data-index-item]:not([hidden])')));
  empty.hidden = hits > 0;
};
const open = () => { index.showModal(); document.documentElement.classList.add('is-locked'); if (matchMedia('(hover: hover)').matches) field.focus(); };
const close = () => { if (!index.open) return; index.classList.add('is-closing'); setTimeout(() => { index.classList.remove('is-closing'); index.close(); }, calm ? 0 : 220); };
$$('[data-index-open]').forEach((b) => b.addEventListener('click', open));
$$('[data-index-close]').forEach((b) => b.addEventListener('click', close));
index.addEventListener('close', () => { document.documentElement.classList.remove('is-locked'); field.value = ''; filter(); });
index.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
index.addEventListener('click', (e) => { if (e.target === index) close(); });
field.addEventListener('input', filter);
field.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); items.find((i) => !i.hidden)?.querySelector('a')?.click(); } });
addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); index.open ? close() : open(); } });
$$('[data-thumb]', index).forEach((a) => {
  const show = () => { $$('img', preview).forEach((i) => i.toggleAttribute('data-on', i.dataset.for === a.dataset.thumb)); };
  a.addEventListener('pointerenter', show); a.addEventListener('focus', show);
});

// One-time reveals. Content is visible without JavaScript.
if (!calm) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.setAttribute('data-in', ''); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('[data-unveil], [data-draw]').forEach((el) => io.observe(el));
} else $$('[data-unveil], [data-draw]').forEach((el) => el.setAttribute('data-in', ''));

// Closing scene loads only when it is close.
const nest = $('[data-bird]');
const still = () => nest!.setAttribute('data-still', '');
if (nest) new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); if (!has3D()) return still(); import('./bird').then((m) => m.mountBird(nest)).catch(still); }, { rootMargin: '600px' }).observe(nest);
export {};

/**
 * Product drawings, made from the same millimetres the spec sheet lists.
 * Orange always marks the end that meets the machine: the sensing face on a
 * sensor, the field connectors on a board. Runs in the build and in the page.
 */
export interface Seg { k: 'tube' | 'thread' | 'hex' | 'body' | 'plug' | 'cable'; len: number; dia: number; tag?: string; dim?: boolean; hot?: boolean }
export interface Part { k: 'chip' | 'can' | 'conn' | 'hot' | 'pins'; x: number; y: number; w: number; h: number; t?: string }
export type Draw =
  | { kind: 'turned'; segs: Seg[] }
  | { kind: 'box'; w: number; h: number; d: number; holes: [number, number, number]; r?: number; glands?: number; window?: number; tag?: string; hot?: 'top' | 'window' | 'base' }
  | { kind: 'board'; w: number; h: number; holes: [number, number]; parts: Part[] };

const INK = '#14181d', MID = '#4c555f', ASH = '#aab1b8', PALE = '#d5dade', DARK = '#7c858e', HOT = '#ff4b1f';
const n = (v: number) => String(Math.round(v * 10) / 10);
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}" fill="${fill}" stroke="${INK}" stroke-width="1.25" ${extra}/>`;
const line = (x1: number, y1: number, x2: number, y2: number, c = MID, w = 1, extra = '') => `<path d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}" stroke="${c}" stroke-width="${w}" fill="none" ${extra}/>`;
const text = (x: number, y: number, s: string, anchor = 'middle', extra = '') => `<text x="${n(x)}" y="${n(y)}" text-anchor="${anchor}" font-size="15" font-weight="560" fill="${INK}" ${extra}>${esc(s)}</text>`;
const tip = (x: number, y: number, a: number) => `<path d="M0 0L8 -3L8 3Z" fill="${MID}" transform="translate(${n(x)} ${n(y)}) rotate(${a})"/>`;
const wide = (s: string) => s.length * 7.9 + 10;

/** A dimension: two witness lines, arrows and the figure in mm. */
const across = (x1: number, x2: number, from: number, y: number, mm: number) => {
  const s = n(mm), room = x2 - x1 > wide(s) + 18, dy = y > from ? 5 : -5;
  return line(x1, from + dy, x1, y + dy) + line(x2, from + dy, x2, y + dy) + line(x1, y, x2, y) + tip(x1, y, 0) + tip(x2, y, 180)
    + (room ? `<rect x="${n((x1 + x2) / 2 - wide(s) / 2)}" y="${n(y - 9)}" width="${n(wide(s))}" height="18" fill="#fff"/>` + text((x1 + x2) / 2, y + 5, s) : text((x1 + x2) / 2, y + 20, s));
};
const down = (y1: number, y2: number, from: number, x: number, mm: number) => {
  const s = n(mm), my = (y1 + y2) / 2;
  return line(from - 5, y1, x - 5, y1) + line(from - 5, y2, x - 5, y2) + line(x, y1, x, y2) + tip(x, y1, 90) + tip(x, y2, -90) + `<rect x="${n(x - wide(s) / 2)}" y="${n(my - 10)}" width="${n(wide(s))}" height="20" fill="#fff"/>` + text(x, my + 5, s);
};

function turned(segs: Seg[], W: number, H: number, dims: boolean) {
  const total = segs.reduce((a, s) => a + s.len, 0), fat = Math.max(...segs.map((s) => s.dia));
  const k = Math.min((W - (dims ? 70 : 24)) / total, (H - (dims ? 210 : 24)) / fat), cy = dims ? H / 2 + 4 : H / 2;
  let x = (W - total * k) / 2, out = '', tags = '', lens = ''; const x0 = x, rows: number[] = [-1e9, -1e9, -1e9], bottom = cy + (fat * k) / 2;
  if (dims) out += line(x0 - 16, cy, x0 + total * k + 16, cy, ASH, 1, 'stroke-dasharray="14 4 3 4"');
  for (const s of segs) {
    const w = s.len * k, h = s.dia * k, y = cy - h / 2;
    const fill = s.hot ? HOT : { tube: PALE, thread: ASH, hex: ASH, body: PALE, plug: DARK, cable: DARK }[s.k];
    out += rect(x, y, w, h, fill, s.k === 'body' ? Math.min(3, w / 6) : 1);
    if (s.k === 'thread') for (let i = x + 4; i < x + w - 2; i += Math.max(4, Math.min(7, 1.5 * k))) out += line(i, y + 1, i - 2, y + h - 1, s.hot ? '#a82a08' : MID, 0.9);
    if (s.k === 'hex') out += line(x, cy - h / 4, x + w, cy - h / 4, INK, 1) + line(x, cy + h / 4, x + w, cy + h / 4, INK, 1);
    if (s.k === 'plug') for (let i = x + 4; i < x + w - 2; i += 6) out += line(i, y + 2, i, y + h - 2, PALE, 0.8);
    if (dims && s.tag) {
      const mid = x + w / 2, half = wide(s.tag) / 2, at = Math.min(W - half - 4, Math.max(half + 4, mid));
      let r = rows.findIndex((e) => e < at - half); if (r < 0) r = 2; rows[r] = at + half;
      const ty = cy - (fat * k) / 2 - 26 - r * 24;
      tags += line(mid, y - 3, mid, ty + 5) + `<circle cx="${n(mid)}" cy="${n(y)}" r="2.4" fill="${INK}"/>` + `<rect x="${n(at - half)}" y="${n(ty - 13)}" width="${n(half * 2)}" height="18" fill="#fff"/>` + text(at, ty, s.tag);
    }
    if (dims && s.dim) lens += across(x, x + w, cy + h / 2, bottom + 30, s.len);
    x += w;
  }
  return out + tags + lens + (dims ? across(x0, x, bottom, bottom + (lens ? 74 : 38), total) : '');
}

function box(d: Extract<Draw, { kind: 'box' }>, W: number, H: number, dims: boolean) {
  const gap = dims ? 92 : 22, g = d.glands ? 13 : 0, k = Math.min((W - gap - (dims ? 120 : 24)) / (d.w + d.d), (H - (dims ? 130 : 24)) / (d.h + g));
  const w = d.w * k, h = d.h * k, dd = d.d * k, x = (W - w - dd - gap) / 2 + (dims ? 30 : 0), y = (H - h - g * k) / 2 - (dims ? 2 : 0), sx = x + w + gap;
  let o = rect(x, y, w, h, PALE, (d.r ?? 3) * k) + rect(x + w * 0.16, y + h * 0.16, w * 0.68, h * 0.68, '#e9ecef', 4);
  const [hx, hy, hd] = d.holes;
  if (hd) for (const a of [-1, 1]) for (const b of [-1, 1]) o += `<circle cx="${n(x + w / 2 + (a * hx * k) / 2)}" cy="${n(y + h / 2 + (b * hy * k) / 2)}" r="${n(Math.max(2.2, (hd * k) / 2))}" fill="#fff" stroke="${INK}" stroke-width="1.25"/>`;
  if (d.window) o += `<circle cx="${n(x + w / 2)}" cy="${n(y + h / 2)}" r="${n((d.window * k) / 2)}" fill="#fff" stroke="${INK}" stroke-width="1.25"/><circle cx="${n(x + w / 2)}" cy="${n(y + h / 2)}" r="${n((d.window * k) / 2 + 4)}" fill="none" stroke="${HOT}" stroke-width="5"/>`;
  if (d.hot === 'top') o += rect(x + w * 0.28, y + h * 0.24, w * 0.44, h * 0.2, HOT, 3);
  if (d.hot === 'base') o += rect(x + w * 0.4, y + h * 0.4, w * 0.2, h * 0.2, HOT, 2);
  for (let i = 0; i < (d.glands ?? 0); i++) o += rect(x + (w * (i + 1)) / (d.glands! + 1) - 7 * k, y + h, 14 * k, 13 * k, DARK, 2);
  o += rect(sx, y, dd, h, ASH, 2) + rect(sx, y + 2, dd * 0.32, h - 4, PALE, 2);
  if (d.glands) o += rect(sx + dd / 2 - 7 * k, y + h, 14 * k, 13 * k, DARK, 2);
  if (!dims) return o;
  const low = y + h + g * k;
  o += down(y, y + h, x, x - 34, d.h) + across(x, x + w, low, low + 32, d.w) + across(sx, sx + dd, low, low + 32, d.d);
  if (hd) o += across(x + w / 2 - (hx * k) / 2, x + w / 2 + (hx * k) / 2, y, y - 28, hx) + down(y + h / 2 - (hy * k) / 2, y + h / 2 + (hy * k) / 2, x + w + 46, x + w + 40, hy);
  return o;
}

function board(d: Extract<Draw, { kind: 'board' }>, W: number, H: number, dims: boolean) {
  const k = Math.min((W - (dims ? 150 : 20)) / d.w, (H - (dims ? 110 : 20)) / d.h), w = d.w * k, h = d.h * k, x = (W - w) / 2 + (dims ? 8 : 0), y = (H - h) / 2 + (dims ? 4 : 0);
  let o = rect(x, y, w, h, '#c3c9cf', 3 * k);
  for (const a of [0, 1]) for (const b of [0, 1]) o += `<circle cx="${n(x + (a ? w - d.holes[0] * k : d.holes[0] * k))}" cy="${n(y + (b ? h - d.holes[1] * k : d.holes[1] * k))}" r="${n(Math.max(2, 1.6 * k))}" fill="#fff" stroke="${INK}" stroke-width="1.25"/>`;
  for (const p of d.parts) {
    const px = x + p.x * k, py = y + p.y * k, pw = p.w * k, ph = p.h * k;
    o += rect(px, py, pw, ph, { chip: '#5d666f', can: '#eceff1', conn: '#f7f8f9', hot: HOT, pins: '#89929b' }[p.k], 2);
    if (p.k === 'pins') for (let i = (pw > ph ? px : py) + 4; i < (pw > ph ? px + pw : py + ph) - 1; i += 5) o += pw > ph ? line(i, py + 2, i, py + ph - 2, '#f3f5f7', 1.4) : line(px + 2, i, px + pw - 2, i, '#f3f5f7', 1.4);
    if (dims && p.t && (pw > wide(p.t) * 0.8 || ph > wide(p.t) * 0.8)) {
      const up = pw <= wide(p.t) * 0.8, cx = px + pw / 2, cy = py + ph / 2, c = p.k === 'chip' ? '#fff' : INK;
      o += `<text x="${n(cx)}" y="${n(cy + 4.5)}" text-anchor="middle" font-size="12.5" font-weight="600" fill="${c}"${up ? ` transform="rotate(-90 ${n(cx)} ${n(cy)})"` : ''}>${esc(p.t)}</text>`;
    }
  }
  if (!dims) return o;
  return o + down(y, y + h, x, x - 34, d.h) + across(x, x + w, y + h, y + h + 32, d.w) + across(x + d.holes[0] * k, x + w - d.holes[0] * k, y, y - 26, d.w - 2 * d.holes[0]) ;
}

export function drawing(d: Draw, dims = false, title = '') {
  const [W, H] = dims ? [680, 420] : [240, 150];
  const inner = d.kind === 'turned' ? turned(d.segs, W, H, dims) : d.kind === 'box' ? box(d, W, H, dims) : board(d, W, H, dims);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="'Hanken Grotesk', Arial, sans-serif" ${title ? `role="img" aria-label="${esc(title).replace(/"/g, '&quot;')}"` : 'aria-hidden="true"'}>${inner}</svg>`;
}

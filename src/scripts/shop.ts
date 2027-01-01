/** The sample catalogue: filters, options, comparison and quote list. Both lists stay in this browser. */
import { drawing, type Draw, type Seg } from './drawing';
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));
const el = (tag: string, props: Record<string, unknown> = {}, ...kids: (Node | string)[]): HTMLElement => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const read = <T>(k: string, or: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? '') ?? or; } catch { return or; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window: lasts for this page */ } };
const json = <T>(s: string): T | null => { const n = $(s); return n ? JSON.parse(n.textContent!) : null; };
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const copy = async (text: string, b: HTMLElement) => { const was = b.textContent; try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { b.textContent = 'Select and copy it'; } setTimeout(() => (b.textContent = was), 1600); };
const save = (name: string, type: string, body: string) => { const a = el('a', { href: URL.createObjectURL(new Blob([body], { type })), download: name }) as HTMLAnchorElement; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };

interface Line { s: string; c: number[]; q: number }
let compare = read<string[]>('elg-compare', []), quote = read<Line[]>('elg-quote', []);
const badge = (s: string, n: number) => $$(s).forEach((b) => { b.textContent = String(n); b.toggleAttribute('data-some', n > 0); });
let drawTray = () => {};
const sync = () => {
  write('elg-compare', compare); write('elg-quote', quote); badge('[data-n-compare]', compare.length); badge('[data-n-quote]', quote.length);
  $$<HTMLInputElement>('input[data-compare]').forEach((b) => { b.checked = compare.includes(b.dataset.compare!); b.disabled = !b.checked && compare.length >= 4; }); drawTray();
};
document.addEventListener('change', (e) => { const b = e.target as HTMLInputElement; if (!b.dataset.compare) return; compare = b.checked ? [...compare, b.dataset.compare].slice(0, 4) : compare.filter((x) => x !== b.dataset.compare); sync(); });

// --- catalogue
const catalog = $('[data-catalog]');
if (catalog) {
  interface Facts { i: number; id: string; name: string; cat: string; type: string[]; io: string[]; use: string[]; brand: string[]; v: [number, number] | null; t: [number, number]; ip: number; words: string }
  const rows = $$<HTMLElement>('[data-p]').map((r) => ({ r, p: JSON.parse(r.dataset.p!) as Facts })), body = rows[0].r.parentElement!;
  const form = $<HTMLFormElement>('[data-filters]')!, q = $<HTMLInputElement>('[data-q]')!, sort = $<HTMLSelectElement>('[data-sort]')!, list = $('[data-list]')!, chips = $('[data-chips]')!;
  const box = (n: string) => form.elements.namedItem(n) as HTMLInputElement, TICKS = ['type', 'io', 'use', 'brand'] as const; let cat = '';
  const state = () => ({ ...(Object.fromEntries(TICKS.map((k) => [k, $$<HTMLInputElement>(`[name=${k}]:checked`, form).map((x) => x.value)])) as Record<(typeof TICKS)[number], string[]>), v: box('v').value, t0: box('t0').value, t1: box('t1').value, ip: box('ip').value, words: q.value.toLowerCase().split(/\s+/).filter(Boolean) });
  // Within one filter any tick is enough; between filters all must hold. `skip` leaves one filter out, to count what each tick would give.
  const fits = (p: Facts, s: ReturnType<typeof state>, skip = '') => (!cat || p.cat === cat) && TICKS.every((k) => k === skip || !s[k].length || s[k].some((v) => p[k].includes(v)))
    && (!s.v || (p.v ? +s.v >= p.v[0] && +s.v <= p.v[1] : s.v === '5')) && (!s.t0 || p.t[0] <= +s.t0) && (!s.t1 || p.t[1] >= +s.t1) && (!s.ip || p.ip >= +s.ip) && s.words.every((w) => p.words.includes(w));
  const ORDER: Record<string, (a: Facts, b: Facts) => number> = { i: (a, b) => a.i - b.i, name: (a, b) => a.name.localeCompare(b.name), t: (a, b) => b.t[1] - b.t[0] - (a.t[1] - a.t[0]), ip: (a, b) => b.ip - a.ip };
  const cross = '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m5.5 5.5 7 7m0-7-7 7"/></svg>';
  const apply = () => {
    const s = state(); let n = 0;
    rows.forEach(({ r, p }) => { const ok = fits(p, s); r.hidden = !ok; if (ok) n++; });
    [...rows].sort((a, b) => ORDER[sort.value](a.p, b.p) || a.p.i - b.p.i).forEach(({ r }) => body.append(r));
    TICKS.forEach((k) => $$<HTMLInputElement>(`[name=${k}]`, form).forEach((x) => { const c = rows.filter(({ p }) => p[k].includes(x.value) && fits(p, s, k)).length, row = x.closest('label')!; row.querySelector('i')!.textContent = String(c); row.toggleAttribute('data-zero', !c && !x.checked); }));
    $$<HTMLElement>('[data-cat-kinds]', form).forEach((f) => (f.hidden = !!cat && f.dataset.catKinds !== cat));
    $$<HTMLElement>('[data-cat]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
    const on: [string, () => void][] = TICKS.flatMap((k) => s[k].map((v) => [v, () => { $$<HTMLInputElement>(`[name=${k}]`, form).find((x) => x.value === v)!.checked = false; }] as [string, () => void]));
    if (s.v) on.push([`${s.v} V supply`, () => (box('v').value = '')]); if (s.t0) on.push([`From ${s.t0.replace('-', '−')} °C`, () => (box('t0').value = '')]); if (s.t1) on.push([`Up to ${s.t1.replace('-', '−')} °C`, () => (box('t1').value = '')]); if (s.ip) on.push([s.ip === '68' ? 'IP68' : `IP${s.ip} or better`, () => (box('ip').value = '')]); if (s.words.length) on.push([`“${q.value.trim()}”`, () => (q.value = '')]);
    chips.replaceChildren(...on.map(([t, off]) => { const b = el('button', { type: 'button', innerHTML: cross, onclick: () => { off(); apply(); } }); b.prepend(t); b.setAttribute('aria-label', `Remove filter ${t}`); return el('li', {}, b); }));
    const nf = $('[data-n-filters]')!; nf.hidden = !on.length; nf.textContent = String(on.length);
    $('[data-count]')!.textContent = plural(n, 'product'); $('[data-sheet-n]')!.textContent = plural(n, 'product');
    list.hidden = !n; $('[data-none]')!.hidden = n > 0; $('[data-none-text]')!.textContent = on.length > 1 ? 'Remove one of the filters above, or tell us what you need and we will look for it.' : 'Try another word, or tell us what you need and we will look for it.';
    const u = new URLSearchParams(); if (cat) u.set('cat', cat); TICKS.forEach((k) => s[k].forEach((v) => u.append(k, v))); (['v', 't0', 't1', 'ip'] as const).forEach((k) => s[k] && u.set(k, s[k])); if (q.value.trim()) u.set('q', q.value.trim()); if (sort.value !== 'i') u.set('sort', sort.value);
    history.replaceState(null, '', `${location.pathname}${u.size ? `?${u}` : ''}`);
  };
  const clear = () => { form.reset(); q.value = ''; apply(); };
  form.addEventListener('input', apply); form.addEventListener('submit', (e) => e.preventDefault()); form.addEventListener('reset', () => { q.value = ''; setTimeout(apply); });
  q.addEventListener('input', apply); sort.addEventListener('change', apply); $('[data-clear]')!.addEventListener('click', clear);
  $$('[data-cat]').forEach((b) => b.addEventListener('click', () => { cat = b.dataset.cat!; $$<HTMLInputElement>('[data-cat-kinds]', form).forEach((f) => { if (cat && f.dataset.catKinds !== cat) $$<HTMLInputElement>('input', f).forEach((x) => (x.checked = false)); }); apply(); }));

  const slim = matchMedia('(max-width: 1240px)'); let view = read('elg-view', 'table');
  const show = () => { list.toggleAttribute('data-cards', slim.matches || view === 'cards'); $$('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view))); };
  $$('[data-view]').forEach((b) => b.addEventListener('click', () => { view = b.dataset.view!; write('elg-view', view); show(); })); slim.addEventListener('change', show); show();

  // Narrow screens: the same form moves into a full-height sheet.
  const sheet = $<HTMLDialogElement>('[data-sheet]')!, narrow = matchMedia('(max-width: 900px)'), home = () => { if (sheet.open) sheet.close(); (narrow.matches ? $('[data-sheet-slot]')! : $('[data-side]')!).append(form); };
  narrow.addEventListener('change', home); home();
  $('[data-open-filters]')!.addEventListener('click', () => { sheet.showModal(); document.documentElement.classList.add('is-locked'); }); $('[data-sheet-close]')!.addEventListener('click', () => sheet.close());
  sheet.addEventListener('close', () => document.documentElement.classList.remove('is-locked'));

  const u = new URLSearchParams(location.search); cat = ['Sensors', 'Boards'].includes(u.get('cat') ?? '') ? u.get('cat')! : ''; q.value = u.get('q') ?? ''; if (ORDER[u.get('sort') ?? '']) sort.value = u.get('sort')!;
  TICKS.forEach((k) => u.getAll(k).forEach((v) => { const x = $$<HTMLInputElement>(`[name=${k}]`, form).find((y) => y.value === v); if (x) x.checked = true; })); (['v', 't0', 't1', 'ip'] as const).forEach((k) => { if (u.get(k)) box(k).value = u.get(k)!; });
  apply();

  const tray = $('[data-tray]')!; $('[data-tray-clear]')!.addEventListener('click', () => { compare = []; sync(); });
  drawTray = () => {
    tray.hidden = !compare.length; const n = compare.length;
    $('[data-tray-list]')!.replaceChildren(...compare.map((id) => { const f = rows.find((x) => x.p.id === id); return el('li', { innerHTML: f?.r.querySelector('.pic')!.innerHTML ?? '', title: f?.p.name ?? '' }); }));
    $('[data-tray-text]')!.textContent = n === 1 ? 'Pick one more to compare' : n === 4 ? '4 products, the most that fit' : `${n} products to compare`;
    $('[data-tray-go]')!.toggleAttribute('aria-disabled', n < 2);
  };
}

// --- one product
interface Opt { label: string; choices: { code: string; label: string; set?: Record<string, string>; seg?: [number, Partial<Seg>] }[] }
const product = json<{ slug: string; pn: string; name: string; options: Opt[]; draw: Draw }>('[data-product-data]');
if (product) {
  const form = $<HTMLFormElement>('[data-options]')!, qty = $<HTMLInputElement>('[data-qty]')!, toast = $('[data-toast]')!;
  const pick = product.options.map(() => 0), number = () => [product.pn, ...product.options.map((o, i) => o.choices[pick[i]].code)].join('-');
  const shape = (): Draw => { const d = structuredClone(product.draw); if (d.kind === 'turned') product.options.forEach((o, i) => { const s = o.choices[pick[i]].seg; if (s) Object.assign(d.segs[s[0]], s[1]); }); return d; };
  const size = (d: Draw) => (d.kind === 'turned' ? `Ø${Math.max(...d.segs.map((s) => s.dia))} × ${d.segs.filter((s) => s.k !== 'cable').reduce((a, s) => a + s.len, 0)} mm` : '');
  const put = (k: string, v: string) => { const c = $(`[data-spec="${CSS.escape(k)}"]`); if (!c || c.textContent === v) return; c.textContent = v; c.removeAttribute('data-changed'); void c.offsetWidth; c.setAttribute('data-changed', ''); };
  const update = () => {
    $$('[data-pn]').forEach((n) => (n.textContent = number()));
    product.options.forEach((o, i) => {
      const c = o.choices[pick[i]]; Object.entries(c.set ?? {}).forEach(([k, v]) => put(k, v)); $(`[data-code="${i}"]`)!.textContent = c.code;
      $$(`[data-set-option="${i}"]`).forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.value! === pick[i]))); $<HTMLInputElement>(`[name=o${i}][value="${pick[i]}"]`, form)!.checked = true;
    });
    const d = shape(); if (d.kind === 'turned') { $('[data-drawing]')!.innerHTML = drawing(d, true, `Dimension drawing of the ${product.name}`); put('Size', size(d)); }
    history.replaceState(null, '', `${location.pathname}${pick.some(Boolean) ? `?c=${pick.join('-')}` : ''}${location.hash}`);
  };
  form.addEventListener('change', (e) => { const x = e.target as HTMLInputElement; pick[+x.name.slice(1)] = +x.value; update(); });
  $$('[data-set-option]').forEach((b) => b.addEventListener('click', () => { pick[+b.dataset.setOption!] = +b.dataset.value!; update(); }));
  (new URLSearchParams(location.search).get('c') ?? '').split('-').forEach((v, i) => { if (v && product.options[i]?.choices[+v]) pick[i] = +v; }); if (pick.some(Boolean)) update();

  const amount = () => Math.min(9999, Math.max(1, Math.round(+qty.value) || 1));
  $$('[data-step]').forEach((b) => b.addEventListener('click', () => { qty.value = String(Math.min(9999, Math.max(1, amount() + +b.dataset.step!))); })); qty.addEventListener('change', () => (qty.value = String(amount())));
  let gone = 0;
  $$('[data-add]').forEach((b) => b.addEventListener('click', () => {
    const same = quote.find((l) => l.s === product.slug && l.c.join() === pick.join()); if (same) same.q = Math.min(9999, same.q + amount()); else quote.push({ s: product.slug, c: [...pick], q: amount() }); sync();
    toast.replaceChildren(`Added ${amount()} × ${number()}`, el('a', { href: '/products/quote', textContent: 'Open quote list' })); toast.hidden = false; clearTimeout(gone); gone = window.setTimeout(() => (toast.hidden = true), 5000);
  }));
  $('[data-copy]')!.addEventListener('click', (e) => copy(number(), e.currentTarget as HTMLElement));
  $('[data-print]')!.addEventListener('click', () => print());
  $('[data-svg]')!.addEventListener('click', () => save(`SAMPLE-${number()}.svg`, 'image/svg+xml', drawing(shape(), true)));
  $('[data-csv]')!.addEventListener('click', () => { const cell = (s: string) => `"${s.replace(/"/g, '""')}"`; save(`SAMPLE-${number()}.csv`, 'text/csv', '\ufeff' + [['Sample, not for sale', number(), product.name], ['Group', 'Specification', 'Value'], ...$$('[data-groups] table').flatMap((t) => $$('tr', t).map((r) => [t.querySelector('caption')!.textContent!, r.children[0].textContent!, r.children[1].textContent!]))].map((r) => r.map(cell).join(',')).join('\r\n')); });
  $('[data-compare-all]')!.addEventListener('click', (e) => { compare = (e.currentTarget as HTMLElement).dataset.compareAll!.split(','); sync(); location.assign('/products/compare'); });

  const find = $<HTMLInputElement>('[data-spec-find]')!, groups = $('[data-groups]')!;
  find.addEventListener('input', () => {
    const w = find.value.toLowerCase().split(/\s+/).filter(Boolean); let n = 0; groups.toggleAttribute('data-searching', !!w.length);
    $$('table', groups).forEach((t) => { const g = t.querySelector('caption')!.textContent!.toLowerCase(); let any = false; $$('tr', t).forEach((r) => { const ok = w.every((x) => `${g} ${r.textContent}`.toLowerCase().includes(x)); r.hidden = !ok; if (ok) { any = true; n++; } }); t.hidden = !any; });
    $('[data-spec-none]')!.hidden = n > 0; $('[data-spec-count]')!.textContent = w.length ? plural(n, 'specification') : '';
  });

  const links = $$<HTMLAnchorElement>('.jump a'), bar = $('.jump')!, stick = $('[data-stick]')!, buy = $('.add')!;
  const onScroll = () => {
    const at = links.filter((a) => $(a.hash)!.getBoundingClientRect().top < 140).pop();
    links.forEach((a) => { if (a === at ? !a.hasAttribute('aria-current') : a.hasAttribute('aria-current')) { a.toggleAttribute('aria-current', a === at); if (a === at) { a.setAttribute('aria-current', 'true'); const w = bar.firstElementChild!; w.scrollTo({ left: a.offsetLeft - 60 }); } } });
    stick.toggleAttribute('data-on', buy.getBoundingClientRect().bottom < 0);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
}

// --- side by side
const sheets = json<{ slug: string; name: string; pn: string; svg: string; rows: [string, [string, string][]][] }[]>('[data-compare-data]');
if (sheets) {
  const out = $('[data-compare-out]')!, only = $<HTMLInputElement>('[data-diff]')!;
  const draw = () => {
    const on = compare.map((s) => sheets.find((x) => x.slug === s)!).filter(Boolean); $('[data-compare-none]')!.hidden = on.length > 0; $('[data-diff-box]')!.hidden = on.length < 2; if (!on.length) { out.replaceChildren(); return; }
    const head = el('tr', {}, el('td', { textContent: 'Default options shown' }), ...on.map((p) => { const b = el('button', { type: 'button', textContent: 'Remove', onclick: () => { compare = compare.filter((x) => x !== p.slug); sync(); draw(); } }); b.setAttribute('aria-label', `Remove ${p.name}`); const th = el('th', { innerHTML: p.svg }, el('a', { href: `/products/${p.slug}`, textContent: p.name }), b); th.setAttribute('scope', 'col'); return th; }));
    const body = el('tbody'), groups = [...new Set(on.flatMap((p) => p.rows.map(([g]) => g)))].sort((a, b) => +(a === 'Ordering') - +(b === 'Ordering'));
    for (const g of groups) {
      const lines = on.map((p) => new Map(p.rows.find(([x]) => x === g)?.[1] ?? [])), names = [...new Set(lines.flatMap((m) => [...m.keys()]))], rows = names.map((k) => {
        const vals = lines.map((m) => m.get(k)), th = el('th', { textContent: k }); th.setAttribute('scope', 'row');
        return el('tr', { className: on.length > 1 && vals.every((v) => v === vals[0]) ? 'same' : '' }, th, ...vals.map((v) => el('td', { textContent: v ?? 'Not listed', className: v ? '' : 'blank' })));
      });
      const title = el('th', { textContent: g, colSpan: on.length + 1 }); title.setAttribute('scope', 'rowgroup');
      body.append(el('tr', { className: `g${rows.every((r) => r.className === 'same') ? ' same' : ''}` }, title), ...rows);
    }
    out.replaceChildren(el('table', {}, el('thead', {}, head), body));
  };
  only.addEventListener('change', () => out.toggleAttribute('data-only', only.checked)); draw();
}

// --- quote list
const stock = json<{ slug: string; name: string; pn: string; svg: string; options: Opt[] }[]>('[data-quote-data]');
if (stock) {
  const full = $('[data-quote-full]')!, none = $('[data-quote-none]')!, form = $<HTMLFormElement>('[data-quote-form]')!, done = $('[data-quote-done]')!, err = $('[data-quote-err]')!;
  const items = () => quote.map((l) => ({ l, p: stock.find((x) => x.slug === l.s)! })).filter((x) => x.p).map(({ l, p }) => { const c = p.options.map((o, i) => o.choices[l.c[i]] ?? o.choices[0]); return { l, p, pn: [p.pn, ...c.map((x) => x.code)].join('-'), text: p.options.map((o, i) => `${o.label}: ${c[i].label}`).join('; ') }; });
  const total = () => { const n = quote.reduce((a, l) => a + l.q, 0); $('[data-total]')!.textContent = `${plural(quote.length, 'product')}, ${plural(n, 'unit')}`; };
  const draw = () => {
    const all = items(); none.hidden = all.length > 0; full.hidden = !all.length;
    $('[data-lines]')!.replaceChildren(...all.map(({ l, p, pn, text }) => {
      const n = el('input', { type: 'number', min: '1', max: '9999', value: String(l.q), inputMode: 'numeric' }) as HTMLInputElement; n.setAttribute('aria-label', `Quantity of ${pn}`); n.onchange = () => { l.q = Math.min(9999, Math.max(1, Math.round(+n.value) || 1)); n.value = String(l.q); sync(); total(); };
      const off = el('button', { type: 'button', textContent: 'Remove', onclick: () => { quote = quote.filter((x) => x !== l); sync(); draw(); } }); off.setAttribute('aria-label', `Remove ${pn}`);
      return el('li', {}, el('div', { innerHTML: p.svg }), el('div', {}, el('a', { href: `/products/${p.slug}${l.c.some(Boolean) ? `?c=${l.c.join('-')}` : ''}`, textContent: p.name }), el('b', { textContent: pn }), el('small', { textContent: text })), el('div', { className: 'end' }, n, off));
    })); total();
  };
  $('[data-copy-list]')!.addEventListener('click', (e) => copy(items().map(({ l, p, pn }) => `${pn}\t${l.q}\t${p.name}`).join('\n'), e.currentTarget as HTMLElement));
  const button = $('[type=submit]', form)!; form.addEventListener('change', () => { button.textContent = { Quote: 'Request a quote', 'Pre-order': 'Request a pre-order', 'One unit to test': 'Request a test unit' }[String(new FormData(form).get('ask'))]!; });
  form.addEventListener('input', (e) => (e.target as HTMLElement).removeAttribute('aria-invalid'));
  form.addEventListener('submit', (e) => {
    e.preventDefault(); err.hidden = true; const bad = $$<HTMLInputElement>('input', form).filter((x) => !x.checkValidity());
    if (bad.length) { bad.forEach((x) => x.setAttribute('aria-invalid', 'true')); err.textContent = bad[0].type === 'email' && bad[0].value ? 'That email address looks incomplete. Check it and try again.' : 'Fill in the marked fields and try again.'; err.hidden = false; bad[0].focus(); return; }
    const d = new FormData(form), t = (k: string) => String(d.get(k) ?? '').trim();
    $('[data-message]')!.textContent = [`Request: ${t('ask')}`, `From: ${t('name')}${t('company') ? `, ${t('company')}` : ''}`, `Email: ${t('email')}`, t('when') && `Needed by: ${t('when')}`, t('notes') && `For: ${t('notes')}`, '', ...items().map(({ l, p, pn, text }) => `${l.q} × ${pn}\n${p.name}\n${text}\n`)].filter((x, i) => x || i === 5).join('\n').trim();
    full.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); scrollTo({ top: 0 });
  });
  $('[data-quote-back]')!.addEventListener('click', () => { done.hidden = true; draw(); });
  addEventListener('elg-quote', () => { if (done.hidden) draw(); });
  draw();
}
/** For the advisor, which fills the same two lists. */
export const addToQuote = (s: string, c: number[]) => { if (!quote.some((l) => l.s === s && l.c.join() === c.join())) quote.push({ s, c, q: 1 }); sync(); dispatchEvent(new Event('elg-quote')); };
export const inQuote = (s: string, c: number[]) => quote.some((l) => l.s === s && l.c.join() === c.join());
export const compareThese = (slugs: string[]) => { compare = slugs.slice(0, 4); sync(); location.assign('/products/compare'); };

sync();
addEventListener('pageshow', (e) => { if (e.persisted) { compare = read('elg-compare', []); quote = read('elg-quote', []); sync(); } });

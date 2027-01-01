/** The product advisor's chat. The conversation lives in this tab only: it follows the visitor between catalogue pages and goes when the tab closes. */
import { drawing } from './drawing';
import { addToQuote, compareThese, inQuote } from './shop';
import { CannotRead, readFile } from './read-file';
import { LIMITS, type Answer, type Card, type Sent, type Turn } from '../data/advisor';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const el = (tag: string, props: Record<string, unknown> = {}, ...kids: (Node | string)[]): HTMLElement => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const panel = $<HTMLDialogElement>('[data-advisor]'), log = $('[data-advisor-log]'), scroll = $('[data-advisor-scroll]'), hello = $('[data-advisor-hello]'), form = $<HTMLFormElement>('[data-advisor-form]'), box = $<HTMLTextAreaElement>('[data-advisor-text]');
const pick = $<HTMLInputElement>('[data-advisor-pick]'), list = $('[data-advisor-files]'), warn = $('[data-advisor-warn]'), send = $<HTMLButtonElement>('[data-advisor-send]'), reset = $('[data-advisor-reset]');
const launch = $('[data-advisor-launch]'), KEY = 'elg-advisor', phone = matchMedia('(max-width: 700px)');
/** The labels around an answer follow the language of the answer. */
const EN = { yes: 'Fits', no: 'Does not fit', ask: 'To check', count: (n: number, of: number) => `Fits ${n} of ${of} requirements`, add: 'Add to quote list', added: 'On your quote list', open: 'Open spec sheet', compare: (n: number) => `Compare all ${n} side by side`, engineer: 'Ask an engineer', missing: 'Not on the spec sheet' };
const TH: typeof EN = { yes: 'ตรง', no: 'ไม่ตรง', ask: 'ต้องเช็ก', count: (n, of) => `ตรงความต้องการ ${n} จาก ${of} ข้อ`, add: 'เพิ่มในรายการขอราคา', added: 'อยู่ในรายการขอราคาแล้ว', open: 'เปิดสเปกเต็ม', compare: (n) => `เทียบ ${n} ตัวข้างกัน`, engineer: 'คุยกับวิศวกร', missing: 'ไม่มีในใบสเปก' };

let turns: Turn[] = [], files: Sent[] = [], reading = 0, busy: AbortController | null = null, from: HTMLElement | null = null;
try { turns = JSON.parse(sessionStorage.getItem(KEY) ?? '[]'); } catch { /* start fresh */ }
const keep = () => {
  const put = (t: Turn[]) => sessionStorage.setItem(KEY, JSON.stringify(t));
  try { put(turns); } catch { /* A large file does not fit: keep the words. */ try { put(turns.map((t) => (t.role === 'user' ? { ...t, files: [] } : t))); } catch { /* lasts for this page */ } }
};
const say = (text = '') => { warn.textContent = text; warn.hidden = !text; };
const end = (n?: HTMLElement) => { const last = n ?? (log.lastElementChild as HTMLElement | null); if (last) scroll.scrollTo({ top: last.offsetTop - scroll.offsetTop - 16, behavior: 'instant' }); };

// --- what was said
const mine = (text: string, names: string[]) => el('div', { className: 'me' }, text, ...names.map((n) => el('small', { textContent: `File: ${n}` })));
function card(p: Card, L: typeof EN) {
  const url = `/products/${p.slug}${p.c.some(Boolean) ? `?c=${p.c.join('-')}` : ''}`, add = el('button', { type: 'button', className: 'btn btn-ink' }) as HTMLButtonElement;
  const mark = () => { const on = inQuote(p.slug, p.c); add.textContent = on ? L.added : L.add; add.setAttribute('aria-disabled', String(on)); };
  add.onclick = () => { addToQuote(p.slug, p.c); mark(); }; mark();
  const fits = p.checks.filter((c) => c.fit === 'yes').length;
  return el('article', { className: 'card' },
    el('div', { className: 'top' }, el('div', { innerHTML: drawing(p.draw) }), el('div', {}, el('a', { href: url, textContent: p.name }), el('b', { textContent: p.pn }), el('small', { textContent: p.options }))),
    el('p', { textContent: p.why }),
    ...(p.checks.length ? [el('div', {}, el('p', { textContent: L.count(fits, p.checks.length) }), el('ul', { className: 'checks' }, ...p.checks.map((c) => { const e = el('em', { textContent: L[c.fit] }); e.dataset.fit = c.fit; return el('li', {}, el('b', { textContent: c.need }), e, el('span', { textContent: `${c.spec}: ${c.value || L.missing}` })); })))] : []),
    el('div', { className: 'do' }, add, el('a', { className: 'btn btn-line', href: url, textContent: L.open })));
}
function theirs(a: Answer, live: boolean, note = '') {
  const L = /[\u0e01-\u0e5b]/.test(a.reply) ? TH : EN, box = el('div', { className: 'ai' }); if (note) box.append(el('p', { className: 'note', textContent: note }));
  box.append(el('p', { textContent: a.reply }), ...a.picks.map((p) => card(p, L)));
  const more: HTMLElement[] = [];
  if (a.picks.length > 1) more.push(el('button', { type: 'button', className: 'btn btn-line', textContent: L.compare(a.picks.length), onclick: () => compareThese(a.picks.map((p) => p.slug)) }));
  if (a.engineer) more.push(el('a', { className: 'btn btn-line', href: '/contact#brief', textContent: L.engineer }));
  if (more.length) box.append(el('div', { className: 'do' }, ...more));
  if (live && a.next.length) box.append(el('div', { className: 'next' }, ...a.next.map((t) => el('button', { type: 'button', textContent: t, onclick: () => ask(t) }))));
  return box;
}
function draw() {
  launch.lastChild!.textContent = turns.length ? 'Back to the advisor' : 'Help me choose';
  hello.hidden = turns.length > 0; reset.hidden = !turns.length;
  log.replaceChildren(...turns.map((t, i) => (t.role === 'user' ? mine(t.text, t.files.map((f) => f.name)) : theirs(t, i === turns.length - 1))));
}

// --- asking
const idle = () => { busy = null; send.textContent = 'Send'; };
const WHY: Record<string, string> = {
  busy: 'The advisor has many questions right now. Wait a minute, then send again.', request: 'That could not be read. Remove the file or shorten the message, then send again.',
  declined: 'The advisor can only help with choosing these products. Try describing what you want to measure.', failed: 'No answer came back. Check your connection and send again.',
};
async function ask(text: string) {
  if (busy) return; text = text.trim(); say();
  if (reading) { say('Still reading your file. Send again in a moment.'); return; }
  if (!text && !files.length) { box.focus(); return; }
  if (turns.length + 1 > LIMITS.turns) { say('This conversation is full. Start over, or ask an engineer from the Contact page.'); return; }
  const turn: Turn = { role: 'user', text, files }, before = files, all = [...turns, turn];
  const body = JSON.stringify({ turns: all }); if (body.length > LIMITS.total) { say('Your files are too large together. Remove one, or send only the pages with the requirements.'); return; }
  turns = all; files = []; showFiles(); box.value = ''; draw(); keep(); rest();
  const wait = el('div', { className: 'wait' }, el('i'), before.length ? 'Reading your file and comparing products' : 'Comparing products'); log.append(wait); end(log.children[log.children.length - 2] as HTMLElement);
  const stop = busy = new AbortController(); send.textContent = 'Stop';
  let why = 'failed';
  try {
    const r = await fetch('/api/advisor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: stop.signal }), a = await r.json().catch(() => ({ error: r.status === 413 ? 'request' : r.status === 404 ? 'off' : 'failed' }));
    if (r.ok && a.reply) { turns = [...turns, { role: 'advisor', ...a }]; idle(); draw(); keep(); end(); return; }
    why = a.error ?? 'failed';
  } catch { if (stop.signal.aborted) why = 'stopped'; }
  if (stop !== busy) return; // Start over was pressed meanwhile.
  // Nothing was answered: give the visitor their message back.
  idle(); turns = turns.slice(0, -1); keep();
  if (why === 'off') { wait.remove(); log.append(off()); end(); box.value = text; files = before; showFiles(); return; }
  draw(); box.value = text; files = before; showFiles(); say(WHY[why]); end(); box.focus();
}
function off() {
  const ex = JSON.parse($('[data-advisor-example]').textContent!) as { ask: string; file: string; answer: Answer };
  return el('div', { className: 'ai' }, el('p', { textContent: 'The AI is not switched on for this preview yet, so it cannot answer.' }),
    el('div', { className: 'do' }, el('button', { type: 'button', className: 'btn btn-line', textContent: 'See an example answer', onclick: () => { log.replaceChildren(mine(ex.ask, [ex.file]), theirs(ex.answer, false, 'Example written by hand, not by the AI.')); hello.hidden = true; reset.hidden = false; end(log.firstElementChild as HTMLElement); rest(); } }), el('a', { className: 'btn btn-line', href: '/contact#brief', textContent: 'Ask an engineer' })));
}

// --- files
function showFiles() {
  list.replaceChildren(...files.map((f) => { const b = el('button', { type: 'button', textContent: 'Remove', onclick: () => { files = files.filter((x) => x !== f); say(); showFiles(); box.focus(); } }); b.setAttribute('aria-label', `Remove ${f.name}`); return el('li', {}, el('span', { textContent: f.name, title: f.name }), b); }), ...(reading ? [el('li', {}, el('span', { textContent: 'Opening the file', style: 'padding:.65rem .9rem .65rem 0' }))] : []));
}
async function take(chosen: File[]) {
  say();
  for (const f of chosen) {
    if (files.length >= LIMITS.files) { say(`You can attach up to ${LIMITS.files} files in one message.`); break; }
    reading++; showFiles();
    try { const { sent, cut } = await readFile(f); files.push(sent); if (cut) say(`${f.name} is long, so only its first part will be read. Point to the section that matters.`); } catch (e) { say(e instanceof CannotRead ? e.message : `${f.name} could not be opened.`); }
    reading--; showFiles();
  }
}
pick.addEventListener('change', () => { const c = Array.from(pick.files ?? []); pick.value = ''; take(c); });
panel.addEventListener('dragover', (e) => e.preventDefault());
panel.addEventListener('drop', (e) => { e.preventDefault(); take(Array.from(e.dataTransfer?.files ?? [])); });
box.addEventListener('paste', (e) => { const c = Array.from(e.clipboardData?.files ?? []); if (c.length) { e.preventDefault(); take(c); } });

// --- opening and closing. On a phone it covers the page; on a larger screen the page stays usable beside it.
/** Where the keyboard goes when the button just used is gone. On a phone the text box would bring up the keyboard, so the conversation takes it. */
const rest = () => (phone.matches ? scroll : box).focus({ preventScroll: true });
function open() {
  if (panel.open) { box.focus(); return; }
  if (phone.matches) { panel.showModal(); document.documentElement.classList.add('is-locked'); } else panel.show();
  launch.hidden = true; end(); rest();
}
document.querySelectorAll<HTMLElement>('[data-advisor-open]').forEach((b) => b.addEventListener('click', () => { from = b; open(); }));
$('[data-advisor-close]').addEventListener('click', () => panel.close());
panel.addEventListener('close', () => { document.documentElement.classList.remove('is-locked'); launch.hidden = false; (from?.isConnected ? from : launch).focus({ preventScroll: true }); });
panel.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); panel.close(); } });
phone.addEventListener('change', () => { if (panel.open) { panel.close(); setTimeout(open); } });
reset.addEventListener('click', () => { const b = busy; idle(); b?.abort(); turns = []; files = []; box.value = ''; say(); showFiles(); draw(); keep(); box.focus(); });
hello.querySelectorAll<HTMLElement>('[data-advisor-say]').forEach((b) => b.addEventListener('click', () => ask(b.textContent!)));
form.addEventListener('submit', (e) => { e.preventDefault(); if (busy) busy.abort(); else ask(box.value); });
// Enter sends on a keyboard. On a phone it makes a new line, and while a Thai or other word is being composed it does neither.
box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover: hover)').matches) { e.preventDefault(); if (!busy) ask(box.value); } });

// A page change while waiting leaves a question without its answer: put it back in the box.
if (turns.at(-1)?.role === 'user') { const t = turns.pop() as Extract<Turn, { role: 'user' }>; box.value = t.text; files = t.files; showFiles(); }
draw();

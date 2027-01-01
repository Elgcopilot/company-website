/**
 * Contact and investor forms. They post to /api/enquiry.php, which emails ELG
 * with any files attached, then the thank-you page says what happens next.
 * Where that script isn't available the visitor's mail app opens with the
 * message written out, and the page says so.
 */
import { COMPANY } from '@/data/company';

const form = document.querySelector<HTMLFormElement>('[data-form]')!, done = document.querySelector<HTMLElement>('[data-done]')!, err = form.querySelector<HTMLElement>('[data-error]')!;
const kind = form.dataset.form as 'brief' | 'investor';

const need = new URLSearchParams(location.search).get('need');
if (need) form.querySelector<HTMLInputElement>(`[data-need="${CSS.escape(need)}"]`)?.click();

const say = (text: string) => { err.textContent = text; err.hidden = false; };

// --- files: chosen in one or more goes, listed by name, removable
const picker = form.querySelector<HTMLInputElement>('[data-files]'), list = form.querySelector<HTMLElement>('[data-file-list]');
const MAX = 10 * 1024 * 1024, OK = /\.(pdf|jpe?g|png|webp|heic|csv|txt|docx|xlsx|pptx|dwg|dxf|step|stp)$/i;
let files: File[] = [];
const size = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
// The browser's own "No file chosen" would contradict the list, so it hides once there is one.
const showFiles = () => { picker!.toggleAttribute('data-has', files.length > 0); list!.replaceChildren(...files.map((f, i) => {
  const li = document.createElement('li'), name = document.createElement('span'), b = document.createElement('button');
  name.textContent = `${f.name}, ${size(f.size)}`; b.type = 'button'; b.textContent = 'Remove'; b.setAttribute('aria-label', `Remove ${f.name}`);
  b.onclick = () => { files.splice(i, 1); err.hidden = true; showFiles(); picker!.focus(); };
  li.append(name, b); return li;
})); };
picker?.addEventListener('change', () => {
  err.hidden = true;
  for (const f of Array.from(picker.files ?? [])) {
    if (files.some((x) => x.name === f.name && x.size === f.size)) continue;
    if (!OK.test(f.name)) { say(`We can't take ${f.name} here. Send it to ${COMPANY.formEmail} instead.`); continue; }
    if (files.length >= 5) { say('You can add up to 5 files. Send the rest by email.'); break; }
    if (files.reduce((n, x) => n + x.size, f.size) > MAX) { say(`${f.name} takes you over 10 MB in total. Send large files to ${COMPANY.formEmail}.`); continue; }
    files.push(f);
  }
  picker.value = ''; showFiles();
});

const fields = () => Array.from(form.elements).filter((e): e is HTMLInputElement => 'name' in e && !!(e as HTMLInputElement).name);
/** What carries the mark when an answer is missing: a set of choices is marked as one. */
const holder = (f: HTMLElement) => ((f as HTMLInputElement).type === 'radio' && f.closest<HTMLElement>('fieldset')) || f;
form.addEventListener('input', (e) => holder(e.target as HTMLElement).removeAttribute('aria-invalid'));
form.addEventListener('submit', async (e) => {
  e.preventDefault(); err.hidden = true;
  const bad = fields().filter((f) => !f.checkValidity());
  if (bad.length) {
    const marked = new Set(bad.map(holder)); marked.forEach((f) => f.setAttribute('aria-invalid', 'true'));
    const f = bad[0]; say(f.type === 'email' && f.value ? 'That email address looks incomplete. Check it and send again.' : `Fill in the marked field${marked.size > 1 ? 's' : ''} and send again.`); f.focus(); return;
  }
  const data = new FormData(form); data.set('kind', kind); files.forEach((f) => data.append('files[]', f));
  const button = form.querySelector<HTMLButtonElement>('[type=submit]')!, label = button.textContent; button.disabled = true; button.textContent = files.length ? 'Sending with files' : 'Sending';
  let why = '';
  try {
    const r = await fetch('/api/enquiry.php', { method: 'POST', body: data }), reply = await r.json().catch(() => null);
    if (r.ok && reply?.ok === true) { location.assign(`/thank-you?for=${kind}`); return; }
    why = reply?.error ?? '';
  } catch { /* offline, or no server script here */ }
  button.disabled = false; button.textContent = label;
  if (why === 'email') { say('That email address looks incomplete. Check it and send again.'); return; }
  if (why === 'too_large' || why === 'type' || why === 'too_many') { say(`Those files didn't go through. Remove them here and send them to ${COMPANY.formEmail} instead.`); return; }
  if (why === 'slow_down') { say(`You have sent several messages in a row. Wait ten minutes, or write to ${COMPANY.formEmail}.`); return; }

  const text = (k: string) => String(data.get(k) ?? '');
  const subject = kind === 'investor' ? `Private investor access request - ${text('name')} - ${text('company')}` : `ELG enquiry - ${text('need') || 'General'} - ${text('name')}`;
  const body = [...data.entries()].filter(([k, v]) => typeof v === 'string' && v && k !== 'kind' && k !== 'website').map(([k, v]) => `${k[0].toUpperCase() + k.slice(1)}: ${v}`).join('\n');
  location.href = `mailto:${COMPANY.formEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  done.querySelector('[data-done-title]')!.textContent = 'One more step: press send in your email app.';
  done.querySelector('[data-done-text]')!.textContent = `Your message is written out and ready.${files.length ? ` Attach your files to it: ${files.map((f) => f.name).join(', ')}.` : ''} If no email window opened, write to ${COMPANY.formEmail}.`;
  form.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'start' });
});

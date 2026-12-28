/**
 * Contact and investor forms. With a Formspree id set in the environment the
 * form posts there; without one it opens the visitor's mail app with the
 * message written out. The confirmation always says which of the two happened.
 */
import { COMPANY } from '@/data/company';

const form = document.querySelector<HTMLFormElement>('[data-form]')!, done = document.querySelector<HTMLElement>('[data-done]')!, err = form.querySelector<HTMLElement>('[data-error]')!;
const kind = form.dataset.form as 'brief' | 'investor';
const env = import.meta.env;
const id = ((kind === 'investor' && env.PUBLIC_INVESTOR_FORMSPREE_ID) || env.PUBLIC_FORMSPREE_ID || '').trim();

const need = new URLSearchParams(location.search).get('need');
if (need) form.querySelector<HTMLInputElement>(`[data-need="${CSS.escape(need)}"]`)?.click();

const fields = () => Array.from(form.elements).filter((e): e is HTMLInputElement => 'name' in e && !!(e as HTMLInputElement).name);
form.addEventListener('input', (e) => (e.target as HTMLElement).removeAttribute('aria-invalid'));
form.addEventListener('submit', async (e) => {
  e.preventDefault(); err.hidden = true;
  const bad = fields().filter((f) => !f.checkValidity());
  if (bad.length) {
    bad.forEach((f) => f.setAttribute('aria-invalid', 'true'));
    const f = bad[0]; err.textContent = f.type === 'email' && f.value ? 'That email address looks incomplete. Check it and send again.' : `Fill in the marked field${bad.length > 1 ? 's' : ''} and send again.`; err.hidden = false; f.focus(); return;
  }
  const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
  const subject = kind === 'investor' ? `Private investor access request - ${data.name} - ${data.company}` : `ELG enquiry - ${data.need || 'General'} - ${data.name}`;
  const body = Object.entries(data).filter(([, v]) => v).map(([k, v]) => `${k[0].toUpperCase() + k.slice(1)}: ${v}`).join('\n');
  const mail = () => { location.href = `mailto:${COMPANY.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`; };
  const button = form.querySelector<HTMLButtonElement>('[type=submit]')!, label = button.textContent; let sent = false;
  if (id) {
    button.disabled = true; button.textContent = 'Sending';
    try {
      const r = await fetch(`https://formspree.io/f/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...data, _subject: subject, _replyTo: data.email, submittedAt: new Date().toISOString() }) });
      sent = r.ok;
    } catch { sent = false; }
    button.disabled = false; button.textContent = label;
  }
  if (!sent) mail();
  done.querySelector('[data-done-title]')!.textContent = sent ? 'Sent. Thank you.' : 'One more step: press send in your email app.';
  done.querySelector('[data-done-text]')!.textContent = sent
    ? kind === 'investor' ? 'We review each request individually and reply by email.' : 'An ELG engineer will read it and reply by email.'
    : `Your message is written out and ready. If no email window opened, write to ${COMPANY.email}.`;
  form.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'start' });
});

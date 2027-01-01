/** Gets a requirement file ready for the advisor, inside the browser: words out of Word, Excel and text files, photos made smaller. */
import { LIMITS, type Sent } from '../data/advisor';

/** Shown to the visitor as it is. */
export class CannotRead extends Error {}

const base64 = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] ?? ''); r.onerror = no; r.readAsDataURL(b); });

/** Reads chosen parts of a .docx or .xlsx, which are zip files of XML. */
async function unzip(buf: ArrayBuffer, want: RegExp): Promise<Map<string, Document>> {
  const v = new DataView(buf), out = new Map<string, Document>(); let end = buf.byteLength - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not a zip');
  let at = v.getUint32(end + 16, true), room = 30_000_000;
  for (let n = v.getUint16(end + 10, true); n > 0; n--) {
    const how = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), full = v.getUint32(at + 24, true), len = v.getUint16(at + 28, true), head = v.getUint32(at + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(buf, at + 46, len)); at += 46 + len + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    if (!want.test(name)) continue;
    room -= full; if (room < 0) throw new Error('too big');
    const start = head + 30 + v.getUint16(head + 26, true) + v.getUint16(head + 28, true), raw = new Blob([new Uint8Array(buf, start, size)]);
    const xml = how ? await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : await raw.text();
    out.set(name, new DOMParser().parseFromString(xml, 'application/xml'));
  }
  return out;
}
const all = (d: Document | Element, tag: string) => Array.from(d.getElementsByTagNameNS('*', tag));

async function word(buf: ArrayBuffer) {
  const d = (await unzip(buf, /^word\/document\.xml$/)).get('word/document.xml'); if (!d) throw new Error('no text');
  const para = (p: Element) => all(p, 't').map((t) => t.textContent).join('');
  // Table rows become one line each, so a requirement stays beside its value.
  return Array.from(all(d, 'body')[0].children).flatMap((n) => (n.localName === 'tbl' ? all(n, 'tr').map((r) => all(r, 'tc').map((c) => all(c, 'p').map(para).join(' ')).join('\t')) : all(n, 'p').length ? all(n, 'p').map(para) : [para(n)])).join('\n');
}
async function excel(buf: ArrayBuffer) {
  const z = await unzip(buf, /^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/), shared = all(z.get('xl/sharedStrings.xml') ?? new Document(), 'si').map((s) => all(s, 't').map((t) => t.textContent).join(''));
  return [...z].filter(([n]) => n.includes('worksheets')).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })).map(([, d], i) => `Sheet ${i + 1}\n${all(d, 'row').map((r) => all(r, 'c').map((c) => { const t = c.getAttribute('t'), v = all(c, 'v')[0]?.textContent ?? ''; return t === 's' ? shared[+v] ?? '' : t === 'inlineStr' ? all(c, 't').map((x) => x.textContent).join('') : v; }).join('\t')).filter((l) => l.trim()).join('\n')}`).join('\n\n');
}
async function photo(f: File) {
  const b = await createImageBitmap(f), k = Math.min(1, 1568 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); b.close();
  return base64(await new Promise<Blob>((ok, no) => c.toBlob((x) => (x ? ok(x) : no(new Error('empty'))), 'image/jpeg', .85)));
}

/** The file ready to send, and whether only its first part fits. */
export async function readFile(f: File): Promise<{ sent: Sent; cut: boolean }> {
  const ext = f.name.split('.').pop()!.toLowerCase(), name = f.name.slice(0, 200);
  if (!/^(pdf|docx|xlsx|csv|txt|jpe?g|png|webp)$/.test(ext)) throw new CannotRead(`${f.name} can't be read here. Use PDF, Word (.docx), Excel (.xlsx), CSV, text or a photo.`);
  if (f.size > 20 * 1024 * 1024 || (ext === 'pdf' && f.size > LIMITS.pdf)) throw new CannotRead(`${f.name} is too large. ${ext === 'pdf' ? 'PDFs can be up to 2.5 MB: try only the pages with the requirements.' : 'Files can be up to 20 MB.'}`);
  try {
    if (ext === 'pdf') return { sent: { name, kind: 'pdf', data: await base64(f) }, cut: false };
    if (/^(jpe?g|png|webp)$/.test(ext)) return { sent: { name, kind: 'image', data: await photo(f) }, cut: false };
    const text = (ext === 'docx' ? await word(await f.arrayBuffer()) : ext === 'xlsx' ? await excel(await f.arrayBuffer()) : await f.text()).replace(/\n{3,}/g, '\n\n').trim();
    if (!text) throw new Error('empty');
    return { sent: { name, kind: 'text', text: text.slice(0, LIMITS.fileText) }, cut: text.length > LIMITS.fileText };
  } catch { throw new CannotRead(`${f.name} could not be opened. It may be empty, damaged or locked with a password.`); }
}

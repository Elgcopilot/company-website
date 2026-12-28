/* node tools/break-ui/audit.cjs <origin> <label> [shotDir]
   Every page at phone and tablet sizes: overflow, clipped text, overlaps, small targets. */
const { chromium } = require('playwright');
const [origin, label, shots] = process.argv.slice(2);
const VIEWS = [['320', 320, 640], ['390', 390, 844], ['land', 844, 390], ['768', 768, 1024], ['820', 820, 1180], ['1024', 1024, 768], ['390-text200', 390, 844, 2], ['768-text200', 768, 1024, 2]];
const probe = () => {
  const W = innerWidth, out = [], name = (e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : ''} "${(e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 44)}"`;
  const add = (k, e, x = '') => out.push(`${k} | ${name(e)} ${x}`);
  const de = document.documentElement; if (de.scrollWidth > W + 1) out.push(`PAGE-OVERFLOW | +${de.scrollWidth - W}px`);
  const vis = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && +s.opacity > .05 && !e.closest('.sr,[hidden],.stack,.skip,dialog:not([open]),details:not([open]) > :not(summary),.dock,[aria-hidden=true]'); };
  const scroller = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 1) return true; };
  const leaves = [];
  for (const e of document.querySelectorAll('body *')) {
    if (/SCRIPT|STYLE|BR|OPTION/.test(e.tagName) || !vis(e)) continue;
    const own = !e.querySelector('.sr') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (own && !scroller(e)) {
      const rg = document.createRange(); rg.selectNodeContents(e); const r = rg.getBoundingClientRect();
      if (r.right > W + 1 || r.left < -1) add('OFF-SCREEN', e, `right ${Math.round(r.right)}/${W}`);
      for (let p = e; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/hidden|clip/.test(s.overflowX + s.overflowY)) { const b = p.getBoundingClientRect(); if (r.right > b.right + 2 || (r.bottom > b.bottom + 3 && !p.matches('.rise')) || (p.matches('.rise') && r.right > b.right + 2)) add('CLIPPED', e, `by ${name(p).slice(0, 20)}`); break; } }
      if (!e.closest('.head,.draftbar') && !/^(B|SPAN|TIME|A)$/.test(e.tagName)) leaves.push([e, r]);
    }
    if (/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && !e.closest('p,li p') && e.type !== 'radio') { const r = e.getBoundingClientRect(); if (r.height < 24) add('SMALL-TARGET', e, `${Math.round(r.width)}x${Math.round(r.height)}`); }
  }
  for (let i = 0; i < leaves.length; i++) for (let j = i + 1; j < leaves.length; j++) { const [a, x] = leaves[i], [b, y] = leaves[j]; if (a.contains(b) || b.contains(a)) continue; const w = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top); if (w > 4 && h > 6) add('OVERLAP', a, `with ${name(b)}`); }
  const hd = document.querySelector('.head'); if (hd) { const r = hd.getBoundingClientRect(); for (const c of hd.querySelectorAll('a,button')) { const q = c.getBoundingClientRect(); if (q.width && (q.right > r.right + 1 || q.bottom > r.bottom + 2)) add('HEADER', c); } }
  return [...new Set(out)];
};
(async () => {
  const xml = await (await fetch(origin + '/sitemap-0.xml')).text();
  const pages = [...xml.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)/g)].map((m) => m[1] || '/').concat('/404', '/login', '/investors', '/insights', '/insights/how-live-race-telemetry-works');
  const jobs = [...new Set(pages)].flatMap((p) => VIEWS.map((v) => [p, v])), found = {}; let n = 0;
  const b = await chromium.launch({ args: ['--disable-gpu'] });
  await Promise.all(Array.from({ length: 6 }, async () => {
    const c = await b.newContext({ reducedMotion: 'reduce' }); await c.route(/calendar\.google/, (r) => r.abort());
    for (let j; (j = jobs.shift());) {
      const [path, [vn, w, h, z]] = j, p = await c.newPage(); await p.setViewportSize({ width: w, height: h });
      try {
        await p.goto(origin + path, { waitUntil: 'load', timeout: 20000 });
        if (z) await p.addStyleTag({ content: `html{font-size:${z * 100}% !important}` });
        await p.evaluate(() => document.querySelectorAll('[data-unveil]').forEach((e) => (e.dataset.in = ''))); await p.waitForTimeout(150);
        for (const f of await p.evaluate(probe)) ((found[f] ??= {})[vn] ??= []).push(path);
        if (shots) await p.screenshot({ path: `${shots}/${label}${path.replace(/\W+/g, '_')}-${vn}.jpg`, type: 'jpeg', quality: 60, fullPage: true });
      } catch (e) { console.log('ERR', path, vn, String(e).slice(0, 120)); }
      await p.close(); n++;
    }
  }));
  await b.close();
  console.log(`${label}: ${n} page views, ${Object.keys(found).length} distinct findings`);
  for (const [f, v] of Object.entries(found).sort()) console.log(f, '=>', Object.entries(v).map(([k, p]) => `${k}(${p.length}${p.length < 3 ? ' ' + p.join(',') : ''})`).join(' '));
})();

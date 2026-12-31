// Renders the still versions of the 3D scenes into public/textures, and the share picture public/og-silver.jpg: dust-* are the home page's dots, unit-* the solid unit.
// Browsers keep these for a year, so give a picture a new name when it changes.
// Usage: npx astro build && npx astro preview --port 4321, then: node tools/render-stills.cjs
const { chromium } = require('playwright'); const fs = require('fs'); const sharp = require('sharp');
(async () => {
  const chunk = fs.readdirSync('dist/_astro').find((f) => /^device\..*\.js$/.test(f)), dots = fs.readdirSync('dist/_astro').find((f) => /^dots\..*\.js$/.test(f));
  const only = process.argv[2]?.split(',');
  const jobs = [['dust-bird', 'bird', 1600, 1000, .215, .03], ['dust-bird-tall', 'bird', 780, 1688, 0, -.25], ...['car', 'unit', 'sensors', 'controller', 'linux', 'radio', 'screen'].map((p) => [`dust-${p}`, p, 1300, 1050, 0, 0]), ...['opened', 'screen', 'radio', 'whole', 'linux'].map((p) => [`unit-${p}`, p, 1300, 1050, 0, 0])].filter((j) => !only || only.includes(j[0]));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all(jobs.map(async ([name, pose, w, h, x, y]) => {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto('http://localhost:4321/404', { waitUntil: 'domcontentloaded' });
    await p.evaluate(async ([chunk, pose, x, y, dots, dust]) => {
      document.head.querySelectorAll('style,link').forEach((n) => n.remove());
      document.documentElement.style.background = 'transparent'; document.body.innerHTML = '<div id=h style="position:fixed;inset:0"></div>'; document.body.style.cssText = 'margin:0;background:transparent';
      const m = await import(`/_astro/${chunk}`); const d = new m.Device(document.getElementById('h'), { still: true, pose: m.POSES[pose] });
      h.firstChild.style.cssText = 'width:100%;height:100%'; await new Promise((r) => setTimeout(r, 2500)); if (dust) { const { Dots } = await import(`/_astro/${dots}`); (await Dots.create(d, 34000)).settle(); } d.place(x, y); d.to(m.POSES[pose]);
    }, [chunk, pose, x, y, dots, name.startsWith('dust')]);
    await p.waitForTimeout(400);
    const png = await p.screenshot({ omitBackground: true });
    await sharp(png).webp(name.startsWith('dust') && pose !== 'bird' ? { quality: 14, alphaQuality: 16, effort: 6 } : { quality: 42, alphaQuality: 50, effort: 6 }).toFile(`public/textures/${name}.webp`); await p.close(); console.log(name);
  }));
  if (!only || only.includes('bird-silver')) {
    // The closing hummingbird, for visitors without 3D.
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); await p.addInitScript(() => localStorage.setItem('elg-cookies', JSON.stringify({ choice: 'no', version: 2, at: Date.now() }))); await p.goto('http://localhost:4321/about?3d');
    await p.locator('.nest').scrollIntoViewIfNeeded(); await p.waitForSelector('.nest canvas'); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: 'html,body,main,.close{background:none!important}.close-in,.head,.foot,.dock,[data-cookie],main>:not(.close){visibility:hidden!important}' });
    const png = await p.locator('.nest').screenshot({ omitBackground: true });
    await sharp(png).trim().webp({ quality: 50, alphaQuality: 60, effort: 6 }).toFile('public/textures/bird-silver.webp'); console.log('bird-silver');
  }
  if (!only || only.includes('og-silver')) {
    // The picture shown when a link is shared.
    const p = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' }); await p.goto('http://localhost:4321/404');
    await p.evaluate(async ([chunk, dots]) => {
      document.body.innerHTML = '<div id=h style="position:fixed;inset:0"></div><div style="position:fixed;left:48px;top:112px;color:#14181d"><p style="font-size:86px;line-height:.96;letter-spacing:-.045em;font-weight:600;margin:0">From sensor<br>to dashboard,<br>built by one team.</p><p style="font-size:26px;line-height:1.3;font-weight:500;margin:26px 0 0;width:340px">Embedded Linux Group, Bangkok. Boards, firmware, embedded Linux and dashboards.</p></div>';
      document.body.style.cssText = 'margin:0;background:#f3f5f7';
      const m = await import(`/_astro/${chunk}`); const d = new m.Device(document.getElementById('h'), { still: true, pose: m.POSES.bird });
      h.firstChild.style.cssText = 'width:100%;height:100%'; await document.fonts.ready; await new Promise((r) => setTimeout(r, 1500)); const { Dots } = await import(`/_astro/${dots}`); (await Dots.create(d, 34000)).settle(); d.place(0.24, 0.02); d.to(m.POSES.bird);
    }, [chunk, dots]);
    await p.waitForTimeout(400); await sharp(await p.screenshot()).jpeg({ quality: 84, mozjpeg: true }).toFile('public/og-silver.jpg'); console.log('og-silver');
  }
  await b.close();
})();

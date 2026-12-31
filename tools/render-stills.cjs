// Renders the still versions of the 3D unit into public/textures and public/og.jpg.
// Usage: npx astro build && npx astro preview --port 4321, then: node tools/render-stills.cjs
const { chromium } = require('playwright'); const fs = require('fs'); const sharp = require('sharp');
(async () => {
  const chunk = fs.readdirSync('dist/_astro').find((f) => /^device\..*\.js$/.test(f)), dots = fs.readdirSync('dist/_astro').find((f) => /^dots\..*\.js$/.test(f));
  const only = process.argv[2]?.split(',');
  const jobs = [['unit-car', 'car', 1300, 1050, 0, 0], ['unit-home', 'bird', 1600, 1000, .215, .03], ['unit-home-tall', 'bird', 780, 1688, 0, -.25], ...['opened', 'screen', 'radio', 'whole', 'linux'].map((p) => [`unit-${p}`, p, 1300, 1050, 0, 0])].filter((j) => !only || only.includes(j[0]));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all(jobs.map(async ([name, pose, w, h, x, y]) => {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto('http://localhost:4321/404', { waitUntil: 'domcontentloaded' });
    await p.evaluate(async ([chunk, pose, x, y, dots]) => {
      document.head.querySelectorAll('style,link').forEach((n) => n.remove());
      document.documentElement.style.background = 'transparent'; document.body.innerHTML = '<div id=h style="position:fixed;inset:0"></div>'; document.body.style.cssText = 'margin:0;background:transparent';
      const m = await import(`/_astro/${chunk}`); const d = new m.Device(document.getElementById('h'), { still: true, pose: m.POSES[pose] });
      h.firstChild.style.cssText = 'width:100%;height:100%'; await new Promise((r) => setTimeout(r, 2500)); if (pose === 'bird' || pose === 'car') { const { Dots } = await import(`/_astro/${dots}`); (await Dots.create(d, 27000)).settle(); } d.place(x, y); d.to(m.POSES[pose]);
    }, [chunk, pose, x, y, dots]);
    await p.waitForTimeout(400);
    const png = await p.screenshot({ omitBackground: true });
    await sharp(png).webp(pose === 'car' ? { quality: 12, alphaQuality: 14, effort: 6 } : { quality: 42, alphaQuality: 50, effort: 6 }).toFile(`public/textures/${name}.webp`); await p.close(); console.log(name);
  }));
  if (!only || only.includes('bird-close')) {
    // The closing hummingbird, for visitors without 3D.
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); await p.goto('http://localhost:4321/about?3d');
    await p.locator('.nest').scrollIntoViewIfNeeded(); await p.waitForSelector('.nest canvas'); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: 'html,body,main,.close{background:none!important}.close-in,.head,.foot,.dock,main>:not(.close){visibility:hidden!important}' });
    const png = await p.locator('.nest').screenshot({ omitBackground: true });
    await sharp(png).trim().webp({ quality: 50, alphaQuality: 60, effort: 6 }).toFile('public/textures/bird-close.webp'); console.log('bird-close');
  }
  await b.close();
})();

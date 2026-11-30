// Full-length screenshots of the demo sites, for the homepage previews that scroll inside their screens
// (assets/shots/full/). Captures PNGs; scripts/shots-convert.py turns them into the web JPEGs.
//
// 1. Serve the repo:   python -m http.server 8000
// 2. Install once:     npm i --no-save playwright && npx playwright install chromium
// 3. Capture:          node scripts/shots-capture.js <png dir> desk salon,restaurant,hotel
//                      node scripts/shots-capture.js <png dir> phone salon,restaurant,hotel,tuition,gym
// 4. Convert:          python scripts/shots-convert.py <png dir> assets/shots/full
//
// "desk" is 1440 wide (top 4500px of the page); "phone" is 390 wide at 2x (four screens tall).
// Another server: BASE=http://127.0.0.1:5500 node scripts/shots-capture.js ...

let pw;
try { pw = require('playwright'); } catch (e) { pw = require('playwright-core'); }
const { chromium } = pw;
const BASE = (process.env.BASE || 'http://127.0.0.1:8000').replace(/\/$/, '');

(async () => {
  const [outDir, mode, list] = process.argv.slice(2);
  if (!outDir || !/^(desk|phone)$/.test(mode || '') || !list) {
    console.error('usage: node scripts/shots-capture.js <png dir> <desk|phone> <slug,slug,...>');
    process.exit(1);
  }
  require('fs').mkdirSync(outDir, { recursive: true });
  const slugs = list.split(',');
  const desk = mode === 'desk';
  const vw = desk ? 1440 : 390, vh = desk ? 900 : 844, dsf = desk ? 1 : 2;
  const maxH = desk ? 4500 : 844 * 4;
  const browser = await chromium.launch();
  for (const slug of slugs) {
    const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: dsf, isMobile: !desk, hasTouch: !desk, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/${slug}/?nointro`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    // hide floating UI that would otherwise sit on top of the capture
    await page.addStyleTag({ content: '.wa-float,.di-progress,.wa,[class*="cookie"]{display:none!important}' });
    // load every image up front (lazy images below the fold would otherwise stay blank)
    await page.evaluate(() => document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; i.decoding = 'sync'; }));
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < Math.min(H, maxH + vh); y += vh / 2) {
      await page.evaluate(y => window.scrollTo(0, y), y);
      await page.waitForTimeout(250);
    }
    await Promise.race([page.waitForLoadState('networkidle'), page.waitForTimeout(8000)]);
    await page.evaluate(() => Promise.race([
      Promise.all(Array.from(document.images).filter(i => !i.complete).map(i => new Promise(r => { i.onload = i.onerror = r; }))),
      new Promise(r => setTimeout(r, 45000))
    ]));
    // retry anything still blank inside the captured area (the image CDN sometimes stalls a request)
    for (let round = 0; round < 3; round++) {
      const n = await page.evaluate(lim => {
        const bad = Array.from(document.images).filter(i => i.offsetParent && i.getBoundingClientRect().top + scrollY < lim && (!i.complete || !i.naturalWidth));
        bad.forEach(i => { const s = i.currentSrc || i.src; i.removeAttribute('srcset'); i.src = s + (s.indexOf('?') > -1 ? '&' : '?') + 'r=' + Math.random().toString(36).slice(2, 6); });
        return bad.length;
      }, maxH);
      if (!n) break;
      console.log('  retry round', round + 1, 'images:', n);
      await page.waitForTimeout(15000);
    }
    const blank = await page.evaluate(lim => Array.from(document.images).filter(i => i.offsetParent && i.getBoundingClientRect().top + scrollY < lim && (!i.complete || !i.naturalWidth)).map(i => i.src.slice(0, 80)), maxH);
    if (blank.length) console.log('  STILL not loaded (re-run this slug):', blank.join(' | '));
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(600);
    const h = Math.min(H, maxH);
    await page.screenshot({ path: `${outDir}/${slug}-${mode}.png`, fullPage: true, clip: { x: 0, y: 0, width: vw, height: h } });
    console.log(slug, mode, 'page', H, 'captured', h);
    await ctx.close();
  }
  await browser.close();
})();

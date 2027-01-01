// Tests for the 1.30.1 PC fixes: the boss's bar never covers yours, class portraits are sharp on wide screens, and the practice card shows your hero's face.
// Run from the repository root:  node tests/pc.cjs     (needs Playwright, e.g. `npm ci` in apps/desktop, and Google Chrome). SHOTS=<folder> keeps screenshots.
const path = require('node:path'), http = require('node:http'), fs = require('node:fs');
const { chromium } = require(require.resolve('playwright', { paths: [path.resolve(__dirname, '../apps/desktop'), __dirname] }));
const ROOT = path.resolve(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const win = (width, height) => ({ viewport: { width, height } }), phone = (w, h) => ({ ...win(w, h), deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const SIZES = { 'full HD': win(1920, 1080), laptop: win(1366, 768), 'smallest wide': win(1200, 600), 'big monitor': win(2560, 1440), 'just under wide': win(1199, 800), 'narrow window': win(520, 1000), 'short window': win(900, 560), phone: phone(390, 844), 'small phone': phone(360, 640) };
const FONTS = `@font-face{font-family:Cinzel;font-weight:600 700;src:url(/apps/shared/fonts/Cinzel.woff2)}@font-face{font-family:Signika;font-weight:300 700;src:url(/apps/shared/fonts/Signika.woff2)}`;
const SHOTS = process.env.SHOTS; let bad = 0, good = 0;
const ok = (c, m) => { if (c) good++; else bad++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };

(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => srv.listen(0, r)); const URL0 = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  const open = async (dev, no512) => {
    const c = await browser.newContext({ ...dev, serviceWorkers: 'block' }), p = await c.newPage(); p.got = []; p.on('pageerror', e => errs.push(e.message)); p.on('request', r => { if (/-512\.webp/.test(r.url())) p.got.push(r.url()); });
    await p.route(/^https:/, r => /fonts\.googleapis/.test(r.request().url()) ? r.fulfill({ contentType: 'text/css', body: FONTS.replace(/url\(/g, `url(${URL0}`) }) : r.abort());
    if (no512) await p.route(/-512\.webp/, r => r.abort());
    await p.goto(URL0 + '/'); await p.waitForFunction(() => typeof SPL !== 'undefined' && (SPL.ready || !SPL.on), null, { timeout: 60000 }); await p.mouse.click(5, 5); await p.waitForTimeout(900);
    await p.evaluate(() => { G.p = newPlayer('lancer'); G.p.matches = 3; G.slot = 0; G.m = null; while (G.p.lvl < 20) gainExp(need(G.p.lvl)); save(); }); await p.addStyleTag({ content: '#achT{display:none!important}' }); return p;
  };
  const shot = (p, n, o) => SHOTS && p.screenshot({ path: path.join(SHOTS, n.replace(/ /g, '-') + '.png'), ...o });

  console.log('your bar and the boss\'s');
  // the bosses of rounds 10, 20 and 30 (alone and with helpers), the Warden, and heroes fought as bosses (the Colosseum, the Hall, the King's Board)
  const FIGHTS = { warden: ['gloop', 'warden', 'gloop'], gatekeeper: ['gatekeeper'], hexarch: ['dart', 'hexarch', 'dart'], tyrant: ['tyrant'], hero: ['h_guardian'] };
  for (const [n, dev] of Object.entries(SIZES)) {
    const p = await open(dev), out = [];
    for (const [f, comp] of Object.entries(FIGHTS)) for (const arena of [0, 1]) {
      const r = await p.evaluate(async ([comp, arena]) => {
        const s = ms => new Promise(r => setTimeout(r, ms)); $('top').classList.toggle('arena', !!arena); $('bYield').classList.toggle('hidden', !arena); battle({ n: 'Test', comp, off: 0 }, { biome: BIOMES[0] }, {}); await s(350);
        const box = id => { const b = $(id).getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }, hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
        const me = box('top'), boss = box('bnp'), rest = ['items', 'bYield', 'spells'].filter(i => $(i).offsetHeight).map(i => [i, box(i)]), bad = [];
        if (!$('bnp').offsetHeight) bad.push('no boss bar'); if (hit(me, boss)) bad.push('bars overlap');
        for (const [i, b] of rest) { if (hit(b, boss)) bad.push(i + ' on the boss'); if (hit(b, me)) bad.push(i + ' on you'); }
        for (const b of [me, boss]) if (b.l < 0 || b.t < 0 || b.r > innerWidth || b.b > innerHeight) bad.push('off the screen');
        const nm = document.querySelector('#bnp .bn1 b'); if (nm.scrollWidth > nm.clientWidth + 1) bad.push('name cut'); return bad;
      }, [comp, arena]);
      if (r.length) out.push(`${f}${arena ? ' in the Colosseum' : ''}: ${r}`);
      if (f === 'warden' && arena && SHOTS) await p.evaluate(async () => { G.p.hp = B.st.maxhp * .55; const w = B.en.find(e => e.b.boss); w.hp = w.maxhp * .6; await new Promise(r => setTimeout(r, 700)); }), await shot(p, 'boss ' + n);
    }
    ok(!out.length, `${n}: five boss fights, on the board and in the Colosseum, both bars whole and apart ${out.join(' | ')}`);
    const after = await p.evaluate(async () => { const s = ms => new Promise(r => setTimeout(r, ms)); battle({ n: 'Test', comp: ['gloop'], off: 0 }, { biome: BIOMES[0] }, {}); await s(200); const b = $('top').getBoundingClientRect(); return Math.abs((b.left + b.right) / 2 - innerWidth / 2); });
    ok(after < 2, `${n}: without a boss your bar is back in the middle`);
    await p.context().close();
  }

  console.log('practice: the portraits and your card');
  for (const n of ['full HD', 'laptop', 'smallest wide', 'big monitor', 'just under wide', 'narrow window', 'phone']) {
    const p = await open(SIZES[n]), wide = await p.evaluate(() => WIDE.on);
    const r = await p.evaluate(async () => { ACT.view('arena'); const im = [...document.querySelectorAll('.pick6 img')]; await new Promise(r => setTimeout(r, 400)); await Promise.all(im.map(i => i.decode())); return im.map(i => ({ s: i.currentSrc.split('/').pop(), need: i.getBoundingClientRect().width * devicePixelRatio, has: i.naturalWidth })); });
    ok(r.length === 6 && (wide ? r.every(i => /-512\.webp/.test(i.s) && i.has >= i.need) : !p.got.length && r.every(i => /\.png$/.test(i.s))), `${n}: ${wide ? 'every portrait has more detail than its tile needs' : 'the phone-size files, as before, and nothing extra fetched'} (${Math.round(r[0].need)}px shown, ${r[0].has}px file)`);
    const cut = [];
    for (const k of ['warrior', 'monk', 'mage', 'ranger', 'lancer', 'guardian']) {
      const f = await p.evaluate(async k => { G.ac.cls = k; renderTitle(); const i = document.querySelector('.vsc img.p'); await i.decode();
        // where the hair (or helmet) starts and the chin ends in each painting, top to bottom, out of 100
        const [a, z] = { warrior: [17, 36], monk: [10, 31], mage: [23, 41], ranger: [11, 34], lancer: [17, 40], guardian: [10, 27] }[k], w = i.clientWidth, h = i.clientHeight, H = i.naturalHeight * Math.max(w / i.naturalWidth, h / i.naturalHeight), off = (H - h) * parseFloat(getComputedStyle(i).objectPosition.split(' ')[1]) / 100;
        return { top: a / 100 * H - off, bot: (z / 100 * H - off) / h }; }, k);
      if (f.top < 0 || f.bot > .86) cut.push(k + JSON.stringify(f)); await p.waitForTimeout(150); if (SHOTS) await p.locator('.vs').screenshot({ path: path.join(SHOTS, `vs-${n.replace(/ /g, '-')}-${k}.png`) });
    }
    ok(!cut.length, `${n}: all six faces are whole on the practice card ${cut}`);
    await p.evaluate(() => { G.ac.cls = 'lancer'; renderTitle(); $('title').scrollTop = 0; }); await p.waitForTimeout(200); await shot(p, 'practice ' + n); if (SHOTS) await p.locator('.pick6').screenshot({ path: path.join(SHOTS, `portraits-${n.replace(/ /g, '-')}.png`) }); await p.context().close();
  }
  {
    const p = await open(SIZES['full HD'], true); const r = await p.evaluate(async () => { ACT.view('arena'); await new Promise(r => setTimeout(r, 900)); return [...document.querySelectorAll('.pick6 img')].map(i => i.naturalWidth); });
    ok(r.every(w => w === 64), `offline before the big files were ever seen: the small ones show instead of gaps (${r})`);
  }
  ok(!errs.length, 'no script errors ' + [...new Set(errs)].join(' | '));
  console.log(`\n${good} passed, ${bad} failed`); await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
})();

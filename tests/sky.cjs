// Tests for the earned Enhance sky (1.30.2): every gem adds something, the same gems give the same sky, names stay readable, and a new gem is born once.
// Run from the repository root:  node tests/sky.cjs     (needs Playwright, e.g. `npm ci` in apps/desktop, and Google Chrome). SHOTS=<folder> keeps screenshots.
const path = require('node:path'), http = require('node:http'), fs = require('node:fs');
const { chromium } = require(require.resolve('playwright', { paths: [path.resolve(__dirname, '../apps/desktop'), __dirname] }));
const ROOT = path.resolve(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const phone = (w, h) => ({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const SIZES = { phone: phone(390, 844), 'small phone': phone(360, 640), laptop: { viewport: { width: 1366, height: 768 } }, 'full HD': { viewport: { width: 1920, height: 1080 } } };
const FONTS = `@font-face{font-family:Cinzel;font-weight:600 700;src:url(/apps/shared/fonts/Cinzel.woff2)}@font-face{font-family:Signika;font-weight:300 700;src:url(/apps/shared/fonts/Signika.woff2)}`;
const SHOTS = process.env.SHOTS; let bad = 0, good = 0;
const ok = (c, m) => { if (c) good++; else bad++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };

(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => srv.listen(0, r)); const URL0 = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' }), errs = [];
  const open = async dev => {
    const c = await browser.newContext({ ...dev, serviceWorkers: 'block' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.route(/^https:/, r => /fonts\.googleapis/.test(r.request().url()) ? r.fulfill({ contentType: 'text/css', body: FONTS.replace(/url\(/g, `url(${URL0}`) }) : r.abort());
    await p.goto(URL0 + '/'); await p.waitForFunction(() => typeof SPL !== 'undefined' && (SPL.ready || !SPL.on), null, { timeout: 60000 }); await p.mouse.click(5, 5); await p.waitForTimeout(900); await p.addStyleTag({ content: '#achT{display:none!important}' });
    await p.evaluate(() => { G.p = newPlayer('lancer'); G.p.matches = 3; G.p.story = 99; G.p.storyV = 2; G.slot = 0; G.m = null; while (G.p.lvl < 20) gainExp(need(G.p.lvl)); save(); newMatch(BOARDS[1]); }); await p.waitForTimeout(700);
    await p.evaluate(() => { window.show = (gems, o = {}) => { closeMenu(); Object.assign(G.p, { gems, ws: [], as: [] }, o); EN = { w: 'w', sel: null }; openMenu('gems'); }; window.nap = ms => new Promise(r => setTimeout(r, ms)); }); return p;
  };

  await Promise.all(Object.entries(SIZES).map(async ([n, dev]) => {
    const p = await open(dev), out = [];
    // names over the brightest sky there is: a hundred of every gem. Each name's backdrop is read from a picture taken without the names.
    for (const [what, k, ws] of [['one gem', 0, []], ['a hundred of each', 100, ['fire', 'elemental', 'cure', 'spread', 'vigor']]]) {
      const spots = await p.evaluate(async ([k, ws]) => { const w = Object.keys(WEAPONS).find(k => layoutOf('w', k).join() === '2,2,1'); G.p.weapons.push(w); show(k ? Object.keys(GEMS).flatMap(g => Array(k).fill(g)) : ['fire'], { weapon: w, ws: ws.slice() }); skBirthEnd(SKY); await nap(300); const sk = $('sky').getBoundingClientRect();
        return [...document.querySelectorAll('#skyO .nm')].filter(e => getComputedStyle(e).visibility !== 'hidden').map(e => { const b = e.getBoundingClientRect(); return { t: e.textContent, x: b.left, y: b.top, w: b.width, h: b.height, c: getComputedStyle(e).color.match(/\d+/g).slice(0, 3).map(Number), out: b.left < sk.left - 1 || b.right > sk.right + 1 || b.top < sk.top - 1 || b.bottom > sk.bottom + 1 }; }); }, [k, ws]);
      { const over = await p.evaluate(() => { const R = e => e.getBoundingClientRect(), st = [...document.querySelectorAll('#skyO .st')].map(e => [e.dataset.g, R(e.querySelector('.sv')), getComputedStyle(e.querySelector('.nm')).visibility === 'hidden' ? null : R(e.querySelector('.nm'))]); return st.flatMap(([g, , b]) => !b ? [] : st.filter(([k, a]) => k !== g && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 6 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 6).map(([k]) => k + ' on ' + g)).join(); }); ok(!over, `${n}, ${what}: no star covers a name ${over}`); }
      if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `sky-${n}-${what}.png`.replace(/ /g, '-')) });
      await p.addStyleTag({ content: '#skyO .nm{color:transparent!important;text-shadow:none!important}#skyO .xn{visibility:hidden}' }).then(h => p.evaluate(e => e.id = 'hid', h)); const png = (await p.screenshot()).toString('base64'); await p.evaluate(() => $('hid').remove());
      const low = await p.evaluate(async ([png, spots]) => { const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const c = document.createElement('canvas'), q = im.width / innerWidth; c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        const L = (r, g, b) => [r, g, b].map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
        return spots.map(s => { const d = x.getImageData(s.x * q + 6 * q, s.y * q, Math.max(1, s.w * q - 12 * q), Math.max(1, s.h * q)).data; let m = 0; for (let i = 0; i < d.length; i += 4) m += L(d[i], d[i + 1], d[i + 2]); m /= d.length / 4; return { t: s.t, r: (L(...s.c) + .05) / (m + .05) }; }).sort((a, b) => a.r - b.r)[0]; }, [png, spots]);
      ok(low.r >= 4.5 && !spots.some(s => s.out), `${n}, ${what}: every name is inside the sky and readable (lowest contrast ${low.r.toFixed(1)}, ${low.t}) ${spots.filter(s => s.out).map(s => s.t)}`);
    }
    const r = await p.evaluate(async () => { const o = {}, nm = () => [...document.querySelectorAll('#skyO .nm')].map(e => e.textContent).sort().join(), tip = () => [...document.querySelectorAll('#skyO .xn')].filter(e => getComputedStyle(e).display !== 'none').map(e => [e.textContent, e.getBoundingClientRect(), $('sky').getBoundingClientRect()]);
      show(['fire', 'cure', 'elemental', 'fire'], { ws: ['fire'] }); skBirthEnd(SKY); o.nm = nm(); o.own = Object.keys(SKY.own).sort().join(); o.no = tip().length + (/×|\d/.test($('skyO').innerText) ? 1 : 0);
      o.tip = []; for (const g of ['fire', 'elemental']) { EN.sel = { g }; skyDraw(); const t = tip(); o.tip.push(t.length + t[0][0]); o.fit = o.fit !== false && t[0][1].left >= t[0][2].left && t[0][1].right <= t[0][2].right && t[0][1].top >= t[0][2].top && t[0][1].bottom <= t[0][2].bottom; } EN.sel = null; return o; });
    ok(r.nm === 'Cure,Elemental,Fire,Fire' && r.own === 'cure,elemental,fire', `${n}: only the gems you hold have a name or a place (${r.nm})`); ok(!r.no && r.tip.join() === '11 spare, 1 in use,11 spare' && r.fit, `${n}: no numbers on show, and a tap gives the exact count (${r.tip})`);
    await p.context().close();
  }));

  console.log('what the sky is made of');
  const p = await open(SIZES.phone);
  const g = await p.evaluate(async () => {
    const o = {}, px = (own, f) => { const c = f(SKY, own, .5), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0, h = 0; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) * d[i + 3]; s += v; h = (h * 31 + v) | 0; } return { s: s / (d.length / 4) / 765 / 255, h }; };
    show(['fire']); skBirthEnd(SKY); const own = {}, ks = Object.keys(GEMS), r = mulberry(12), same = [], dim = []; let a = null, n = 0;
    // 110 gems in a mixed-up order: after each one the sky differs, and its stars never lose any
    for (let i = 0; i < 110; i++) { const k = i < 3 ? ['fire', 'cure', 'elemental'][i] : ks[Math.floor(r() * 10)]; own[k] = (own[k] || 0) + 1; const b = [px(own, skBake), px(own, skDust)]; if (a) { if (b[0].h === a[0].h && b[1].h === a[1].h) same.push(i + k); if (b[1].s < a[1].s) dim.push(i + k); } a = b; n++; }
    o.same = same; o.dim = dim; const again = px(own, skBake); o.again = again.h === a[0].h && px(own, skDust).h === a[1].h; const all = k => Object.fromEntries(ks.map(g => [g, k]));
    o.light = [{ fire: 1 }, { fire: 1, cure: 1, elemental: 1 }, all(1), all(8), all(100)].map(x => px(x, skBake).s); o.order = px(Object.fromEntries(ks.map(g => [g, 2])), skBake).h === px(Object.fromEntries(ks.slice().reverse().map(g => [g, 2])), skBake).h;
    o.sets = [['fire'], ['fire', 'blizzard', 'thunder', 'aero'], ['vigor', 'focus', 'fury'], ['elemental', 'spread'], ks].map(l => skSets(Object.fromEntries(l.map(g => [g, 1]))).join()); return o; });
  ok(!g.same.length, `each of 110 gems found in turn, copies too, changes the sky ${g.same}`); ok(!g.dim.length, `no gem takes stars away ${g.dim}`);
  // the clouds alone: the dark patch behind each name is part of its star now (1.38.1), and took this from 44% to 37% before
  ok(g.again && g.order, 'the same gems give the same sky, whatever order they came in');
  ok(g.light[0] < .05 && g.light[1] > g.light[0] && g.light[2] > g.light[1] && g.light[3] > g.light[2] && g.light[4] === g.light[3] && g.light[4] < .46, `near-dark with one gem, brighter as it grows, capped at eight copies, never white (average brightness ${g.light.map(v => Math.round(v * 100) + '%').join(', ')})`);
  ok(g.sets.join('|') === '|river|veil|heart|river,veil,heart,galaxy', `a full set adds its own larger feature (${g.sets.join(' | ')})`);

  const u = await p.evaluate(async () => { const o = {}, ks = Object.keys(GEMS), L = n => skLum({ fire: n }); o.up = [...Array(60)].every((_, i) => i < 1 || L(i + 1) >= L(i)); o.ends = [L(3), L(20), L(50), L(500)];
    show(ks.slice(0, 10)); skBirthEnd(SKY); const before = SKY.lum; G.p.gems.pop(); closeMenu(); openMenu('gems'); o.less = SKY.lum < before;
    show(['fire', 'cure', 'elemental', 'aero'], { weapon: 'rust', ws: [] }); skBirthEnd(SKY); o.n = SKY.orb.length; const go = async () => { const a = SKY.oa; await nap(400); return SKY.oa - a; }; await nap(300); o.run = await go();
    const at = () => [...document.querySelectorAll('#skyO .st')].map(e => e.style.left + e.style.top).join(); o.homes = at(); await nap(200); o.homes = o.homes === at();
    const e = document.querySelector('#skyO .sk:not(.full)'); o.sock = getComputedStyle(e).backgroundImage; const q = document.querySelector('#skyO .st[data-g=cure]').getBoundingClientRect(); o.at = [q.left + 36, q.top + 20]; return o; });
  const turn = () => p.evaluate(async () => { const a = SKY.oa; await nap(300); return SKY.oa - a; });
  await p.mouse.move(...u.at); await p.mouse.down(); await p.waitForTimeout(40); u.held = await turn(); await p.mouse.up(); await p.evaluate(() => { EN.sel = null; }); await p.waitForTimeout(300); u.again = await turn();
  ok(u.up && u.ends[0] < .4 && u.ends[1] > .6 && u.ends[1] < 1 && u.ends[2] === 1 && u.ends[3] === 1, `the whole sky is dim with three gems and full at fifty (${u.ends.map(v => Math.round(v * 100) + '%').join(', ')})`); ok(u.less, 'giving a gem up dims it');
  ok(u.n === 4 && u.run > 0 && u.homes, `one small gem for each kind circles your gear, and the stars you tap stay put (${u.n}, ${u.run.toFixed(2)})`); ok(u.held === 0 && u.again > 0, `they stop the moment you touch a gem, then carry on (${u.held}, ${u.again.toFixed(2)})`);
  ok(/rgba\(0, 0, 0, 0\)|transparent/.test(u.sock), 'an empty socket is a faint ring you can see the sky through');

  const v = await p.evaluate(async () => { const o = {}, px = f => { const c = f(SKY, SKY.own, .5), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let l = 0, s = 0, h = 0; for (let i = 0; i < d.length; i += 4) { l += d[i] + d[i + 1] + d[i + 2]; s += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]); h = (h * 31 + d[i] + d[i + 3]) | 0; } return { l, s, h }; }, full = Object.keys(GEMS).flatMap(g => [g, g, g]);
    o.off = !SET.calmSky; show(full); skBirthEnd(SKY); const a = px(skBake), b = px(skDust); await nap(150); o.bend = SKY.bend; const A = skVoidAt(SKY), pa = SKY.va; await nap(600); const B = skVoidAt(SKY); o.move = Math.hypot(A[0] - B[0], A[1] - B[1]); o.orb = SKY.orb.some(q => q.g === 'void');
    const ctx = SKY.cv.getContext('2d'), sum = () => { const k = SKY.cv.width / SKY.W, [X, Y] = skVoidAt(SKY), d = ctx.getImageData((X - 2) * k, (Y - 2) * k, 4 * k, 4 * k).data; let m = 0; for (let i = 0; i < d.length; i += 4) m += d[i] + d[i + 1] + d[i + 2]; return m / d.length; }; EN.sel = { g: 'cure' }; await nap(120); const h = SKY.va; o.dark = sum(); await nap(300); o.held = SKY.va - h; EN.sel = null;
    ACT.setTog('calmSky'); o.saved = JSON.parse(localStorage.getItem('cc-settings')).calmSky; show(full); skBirthEnd(SKY); const c = px(skBake), d = px(skDust); await nap(200); o.calm = [c.l / a.l, c.s / a.s, d.h === b.h, SKY.bend, document.querySelectorAll('#skyO .st').length]; skyFlare([9, 9], '#ffffff'); o.parts = SKY.parts.length; ACT.setTog('calmSky'); return o; });
  ok(v.bend && v.move > 1 && !v.orb && v.dark < 12 && v.held === 0, `Void goes round as a black hole that bends the sky, and stops when you touch a gem (${v.move.toFixed(1)} px, middle ${v.dark.toFixed(1)})`);
  ok(v.off && v.saved && v.calm[0] < .6 && v.calm[1] < .45 && v.calm[2] && !v.calm[3] && v.calm[4] === 22 && !v.parts, `Calm Sky is off until you ask; it takes light and colour from the clouds, keeps every star, and drops the bending and sparks (${v.calm})`);

  console.log('a new gem');
  const b = await p.evaluate(async () => {
    const o = {}, t0 = () => performance.now(), ends = async () => { const t = t0(); while (SKY.birth && t0() - t < 4000) await nap(16); return t0() - t; }; closeMenu(); delete G.p.skyBorn; delete G.p.gemSeen;
    show(['fire', 'cure', 'elemental']); o.first = SKY.birth && SKY.birth.nu.length; o.ms = await ends(); closeMenu(); openMenu('gems'); o.twice = !!SKY.birth; ACT.enW('a'); o.tab = !!SKY.birth; ACT.enW('w');
    closeMenu(); G.p.gems.push('aero', 'fire'); openMenu('gems'); o.nu = SKY.birth && SKY.birth.nu.join() + '/' + SKY.birth.up.join(); await nap(200); window.tapAt = (e => { const q = e.getBoundingClientRect(); return [q.left + 36, q.top + 20]; })(document.querySelector('#skyO .st[data-g=cure]')); return Object.assign(o, { tap: window.tapAt }); });
  { const q = await p.evaluate(async () => { skBirthEnd(SKY); show(['fire', 'cure', 'elemental'], { ws: ['fire'] }); skBirthEnd(SKY); const c = SKLAST.sd, [X, Y] = SKY.home.fire, k = c.width / SKY.W, at = (x, y) => { const d = c.getContext('2d').getImageData(x * k, y * k, 9, 9).data; let m = 0; for (let i = 0; i < d.length; i += 4) m += d[i] + d[i + 1] + d[i + 2]; return m / 243; }; return [!document.querySelector('#skyO .st[data-g=fire]'), at(X, Y + 21), at(X, Y + 52)]; }); ok(q[0] && q[1] > q[2] * .6, `a gem in a socket leaves no dark patch where its name was (${q.slice(1).map(v => v.toFixed(1))})`); }
  const gone = await p.evaluate(async () => { skBirthEnd(SKY); const o = {}; show(['fire', 'thunder', 'thunder', 'cure', 'elemental']); skBirthEnd(SKY); closeMenu(); fuseGems(G.p, 'plasma'); openMenu('gems'); const c = SKY.birth; o.a = c.nu.join() + '/' + c.out.join() + '/' + Object.keys(SKY.own).sort().join(); o.lum = SKY.lum; skBirthEnd(SKY); closeMenu(); openMenu('gems'); o.b = !!SKY.birth; closeMenu(); G.p.gems = ['plasma', 'cure', 'elemental']; openMenu('gems'); o.c = SKY.birth.out.join() + SKY.birth.nu.length; skBirthEnd(SKY); closeMenu(); G.p.gems.push('fire'); openMenu('gems'); o.d = SKY.birth.nu.join(); skBirthEnd(SKY); closeMenu(); Object.assign(G.p, { gems: ['fire', 'cure', 'elemental', 'fire', 'aero'], skyBorn: { fire: 1, cure: 1, elemental: 1 } }); openMenu('gems'); await nap(200); return o; });
  ok(gone.a === 'plasma/fire/cure,elemental,plasma,thunder' && !gone.b && gone.c === 'thunder0' && gone.d === 'fire', `using your last Fire puts its star out, once, and a new Fire lights it again (${gone.a})`);
  await p.touchscreen.tap(...b.tap); const b2 = await p.evaluate(() => { const o = { over: !SKY.birth, sel: EN.sel && EN.sel.g, left: document.querySelectorAll('.sd.old,.birth').length, born: Object.keys(JSON.parse(localStorage.getItem('crystal-circuit-heroes')).slots[0].p.skyBorn).join() }; EN.sel = null; return o; });
  ok(b.first === 3 && b.ms > 800 && b.ms < 2000, `your first visit: the three you start with are born together in ${Math.round(b.ms)} ms`); ok(!b.twice && !b.tab, 'not again on the next visit, or when you switch to armour');
  ok(b.nu === 'aero/fire', `a new kind is born, a copy only ripples (${b.nu})`); ok(b2.over && b2.sel === 'cure' && !b2.left && /aero/.test(b2.born), 'a tap skips it, still does what you tapped, and it is saved as seen');

  console.log('sockets and links');
  const l = await p.evaluate(async () => { const o = {}; show(['fire', 'cure', 'elemental', 'vigor'], { weapon: 'rust' }); skBirthEnd(SKY); enPut('fire', 0); o.half = SKY.live.join() + SKY.pulse.join(); enPut('elemental', 1); o.on = SKY.live.join(); o.pulse = SKY.pulse[0] > 0; await nap(1200); o.done = !SKY.pulse[0]; o.cut = document.querySelectorAll('#skyO .sk .cr').length; o.el = S().wEl; o.feat = Object.keys(SKY.own).join(); enOutAt(0); o.back = G.p.ws.join(); o.gems = G.p.gems.length; return o; });
  ok(l.half === 'false' && l.on === 'true' && l.pulse && l.done, 'making a link sends one pulse down it'); ok(l.cut === 2 && l.el === 'fire' && l.back === ',elemental' && l.gems === 4, 'crystals in both sockets, the link works as before, and taking a gem out is free');
  const pr = await p.evaluate(async () => { closeMenu(); G.p.gems = ['fire', 'cure', 'elemental']; G.p.skyBorn = { fire: 1, cure: 1, elemental: 1 }; const q = Object.assign(newPlayer('mage'), { gems: Object.keys(GEMS) }); openGear({ p: q, tab: 'gems', back: 'Practice', free: true }); const o = { own: Object.keys(SKY.own).length, stars: document.querySelectorAll('#skyO .st').length, birth: !!SKY.birth }; gearClose(); o.born = Object.keys(G.p.skyBorn).length; return o; });
  ok(pr.own === 3 && pr.stars === 22 - 3 && !pr.birth && pr.born === 3, `Practice lends every gem, but the sky is still the one you earned (${JSON.stringify(pr)})`);
  await p.context().close();

  console.log('reduced motion');
  const c = await open({ ...SIZES.phone, reducedMotion: 'reduce' });
  const still = await c.evaluate(async () => { const o = {}; delete G.p.skyBorn; show(['fire', 'cure', 'elemental', 'aero', 'void'], { weapon: 'rust', ws: ['fire', 'elemental'] }); const t = performance.now(); o.im = !!SKY.birth.im; while (SKY.birth && performance.now() - t < 3000) await nap(16); o.ms = performance.now() - t; await nap(100); const u = () => SKY.cv.toDataURL(), a = u(); await nap(700); o.same = a === u() && !SKY.oa && !SKY.va && !SKY.bend; o.moving = document.getAnimations().filter(a => a.effect.target && a.effect.target.closest('#sky') && a.playState === 'running').length; skyFlare([50, 50], '#ffffff'); o.parts = SKY.parts.length; return o; });
  const A = await c.evaluate(() => { const b = document.querySelector('#skyO .st[data-g=cure]').getBoundingClientRect(); return [b.left + 36, b.top + 20]; }); await c.mouse.move(...A); await c.mouse.down(); await c.mouse.move(A[0] - 40, A[1] + 60, { steps: 6 }); const tr = await c.evaluate(() => [!!SKY.drag, SKY.trail.length]); await c.mouse.up();
  ok(!still.im && still.ms < 900, `a new gem is a plain fade (${Math.round(still.ms)} ms)`); ok(still.same && !still.moving && !still.parts && tr[0] && !tr[1], `then nothing moves: no twinkle, drift, pulse, sparks or trail ${JSON.stringify([still.same, still.moving, still.parts, tr])}`);
  ok(!errs.length, 'no script errors ' + [...new Set(errs)].join(' | '));
  console.log(`\n${good} passed, ${bad} failed`); await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
})();

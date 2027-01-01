// Tests for the 1.29.1 tidy-up: the goal is logged once, every word of a card can be read, the Limit gauge says what it is,
// Heroes, Crafting, Enhance and the story board use the screen, and no small text.
// Run from the repository root:  node tests/tidy.cjs     (needs Playwright, e.g. `npm ci` in apps/desktop, and Google Chrome)
const path = require('node:path'), http = require('node:http'), fs = require('node:fs');
const { chromium } = require(require.resolve('playwright', { paths: [path.resolve(__dirname, '../apps/desktop'), __dirname] }));
const ROOT = path.resolve(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const touch = (w, h) => ({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const SIZES = { phone: touch(390, 844), 'small phone': touch(360, 640), 'tall phone': touch(430, 932), 'narrow window': { viewport: { width: 520, height: 1100 } }, desktop: { viewport: { width: 1366, height: 768 } } };
const FONTS = `@font-face{font-family:Cinzel;font-weight:600 700;src:url(/apps/shared/fonts/Cinzel.woff2)}@font-face{font-family:Signika;font-weight:300 700;src:url(/apps/shared/fonts/Signika.woff2)}`;
let bad = 0, good = 0;
const ok = (c, m) => { if (c) good++; else bad++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };

(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => srv.listen(0, r)); const URL0 = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const all = [];
  const ready = async p => { await p.waitForFunction(() => typeof SPL !== 'undefined' && (SPL.ready || !SPL.on), null, { timeout: 60000 }); await p.mouse.click(5, 5); await p.waitForTimeout(900); };
  const open = async dev => {
    const c = await browser.newContext({ ...dev, serviceWorkers: 'block' }), p = await c.newPage(); p.errs = []; all.push(p); p.on('pageerror', e => p.errs.push(e.message));
    await p.route(/^https:/, r => /fonts\.googleapis/.test(r.request().url()) ? r.fulfill({ contentType: 'text/css', body: FONTS.replace(/url\(/g, `url(${URL0}`) }) : r.abort());
    await p.goto(URL0 + '/'); await ready(p); return p;
  };
  const tap = async p => { for (let i = 0; i < 6; i++) { await p.waitForTimeout(350); if (!await p.evaluate(() => { const b = document.querySelector('#card:not(.hidden) .btns button'); if (b) b.click(); return !!b; })) break; } await p.waitForTimeout(400); };
  const story = async (p, ch) => { await p.evaluate(ch => { G.p = newPlayer('warrior'); G.p.story = ch; G.p.storyV = 2; G.p.storyDid = [0]; G.p.matches = 3; G.slot = 0; G.m = null; save(); storyStart(ch); }, ch); await tap(p); };
  const circuit = async (p, lvl) => { await p.evaluate(lvl => { G.p = newPlayer('lancer'); G.p.matches = 3; G.p.story = 99; G.p.storyV = 2; G.slot = 0; G.m = null; while (G.p.lvl < lvl) gainExp(need(G.p.lvl)); save(); newMatch(BOARDS[1]); }, lvl); await p.waitForTimeout(900); await tap(p); };
  const again = async p => { await p.reload(); await ready(p); await p.evaluate(() => { [...document.querySelectorAll('#title [data-act="cont"]')][0].click(); }); await p.waitForTimeout(900); await tap(p); };

  console.log('the chat log');
  {
    const p = await open(SIZES.phone); await story(p, 1);
    const log = () => p.evaluate(() => { chatLog(true); const r = [...document.querySelectorAll('#chatH .cl')].map(e => e.textContent); chatLog(false); return r; });
    let a = await log(); ok(a.length === 1 && /Millbrook Lock - goal: The Lock Warden/.test(a[0]), `a new chapter logs its goal once (${JSON.stringify(a)})`);
    await p.evaluate(() => { chat('You find 20 Kb', { k: 'you' }); save(); }); for (let i = 0; i < 3; i++) await again(p);
    a = await log(); ok(a.length === 2 && /20 Kb/.test(a[1]), `closed and continued three times: still once, and the rest is kept (${JSON.stringify(a)})`);
    const live = await p.evaluate(() => [...document.querySelectorAll('#chatL .cl')].map(e => e.textContent)); ok(live.length <= 1, `and it's only shown once above the board (${JSON.stringify(live)})`);
    await p.evaluate(() => { const g = { r: 1, k: 'sys', t: 'Millbrook Lock - goal: The Lock Warden' }; G.m.chat = [g, { ...g }, { r: 1, k: 'you', t: 'You roll 3 + 4 = 7' }, { ...g }, { r: 2, k: 'sys', t: 'A quiet stretch' }]; save(); }); await again(p);
    a = await log(); ok(a.length === 3 && /goal/.test(a[0]) && /You roll/.test(a[1]) && /quiet/.test(a[2]), `a 1.29.0 save with three copies is cleaned to one, in order (${JSON.stringify(a)})`);
    await p.evaluate(() => { G.m.chat = Array.from({ length: 80 }, (_, i) => ({ r: 1, k: 'sys', t: 'line ' + i })); save(); }); await again(p);
    a = await log(); ok(a.length === 80 && a[0] === 'line 0', 'a full log of 80 loses nothing to a reload');
    await p.evaluate(() => { delete G.m.chat; save(); }); await again(p); a = await log(); ok(a.length === 1, 'a save from before the chat box still opens, with the goal');
    const q = await open(SIZES.phone); await circuit(q, 8); const n0 = await q.evaluate(() => { save(); return (G.m.chat || []).length; }); await again(q); await again(q); const n1 = await q.evaluate(() => (G.m.chat || []).length); ok(n0 === n1, `an ordinary circuit's log doesn't grow on a reload either (${n0}, ${n1})`);
  }

  console.log('reading a card in the deck editor');
  for (const [n, dev] of Object.entries(SIZES)) {
    const p = await open(dev);
    const r = await p.evaluate(async () => { G.p = newPlayer('mage'); G.p.matches = 1; G.slot = 0; G.m = null; for (const k in CARDS) G.p.coll[k] = 2; G.p.deck = Object.keys(CARDS).slice(0, 15); save(); G.view = 'main'; renderTitle(); ACT.deck(); await new Promise(r => setTimeout(r, 200));
      const out = [], hs = new Set(), look = z => { for (const id of Object.keys(CARDS)) { DK.sel = { z, id }; dkInfo(); const el = $('dkInfo'), b = el.getBoundingClientRect(), t = el.querySelector('p'), g = document.createRange(); g.selectNodeContents(t); const q = [...g.getClientRects()]; hs.add(Math.round(b.height)); if (t.textContent !== CARDS[id].d || q.some(x => x.bottom > b.bottom - 2 || x.right > b.right || x.left < b.left) || el.scrollHeight > el.clientHeight + 1) out.push(id + z); } };
      look('d'); look('s'); G.p.deck = Object.keys(CARDS).slice(0, 20); dkDraw(); look('s'); const full = [...document.querySelectorAll('#dkInfo button')].map(b => b.textContent + b.disabled).join(); DK.sel = null; dkInfo(); const fan = $('dkFan').clientHeight;
      return { out, h: [...hs], full, fan }; });
    ok(!r.out.length && r.h.length === 1, `${n}: all 27 cards, in the deck and in storage, every word inside the box, which never changes height (${r.h}px, fan ${r.fan}px) ${r.out}`);
    if (n === 'phone') ok(r.full === 'Deck fulltrue', `with a full deck you can still read the card; the button says why you can't add it (${r.full})`);
    await p.context().close();
  }

  console.log('the Limit gauge');
  {
    const p = await open(SIZES.phone); await circuit(p, 8);
    const r = await p.evaluate(async () => { const b = $('lmR'), s = ms => new Promise(r => setTimeout(r, ms)), n = (G.m.chat || []).length, R = b.getBoundingClientRect(); G.p.limit = 40; await s(200); const o = { t: b.innerText.trim(), i: !!b.querySelector('svg'), aria: b.getAttribute('aria-label'), hit: document.elementFromPoint(R.left + R.width / 2, R.top + R.height / 2).closest('#lmR') === b }; b.click(); await s(60); o.tip = [...document.querySelectorAll('#chatL .cl')].pop().textContent; o.kept = (G.m.chat || []).length - n; G.p.limit = 100; await s(200); o.full = b.innerText.trim(); return o; });
    ok(r.t === 'Limit' && r.i && /40%/.test(r.aria) && r.hit, `it has a name and a symbol (${r.t}, ${r.aria})`);
    ok(/Limit gauge, 40%/.test(r.tip) && r.kept === 0 && r.full === 'Ready', `a tap explains it without filling the log; full, it says Ready ("${r.tip}")`);
    const f = await p.evaluate(async () => { G.p.limit = 40; battle({ n: 'Test', comp: ['gloop'], off: 0 }, { biome: BIOMES[0] }, {}); await new Promise(r => setTimeout(r, 700)); const b = $('lmR'), R = b.getBoundingClientRect(); return { pe: getComputedStyle(b).pointerEvents, seen: R.width > 40 }; });
    ok(f.pe === 'none' && f.seen, 'in a fight it only shows, and never gets in the way of a tap');
  }

  console.log('using the screen');
  for (const [n, dev] of Object.entries(SIZES)) {
    const p = await open(dev), H = dev.viewport.height, desk = n === 'desktop';
    let r = await p.evaluate(async () => { const s = ms => new Promise(r => setTimeout(r, ms)), o = {}; G.p = newPlayer('warrior'); G.p.matches = 1; G.p.gil = 420; G.slot = 0; G.m = null; save(); ACT.view('heroes'); await s(120); const box = () => $('tbox').getBoundingClientRect().bottom + $('title').scrollTop; o.hero = box(); o.pic = document.querySelector('.hpic').getBoundingClientRect().height; o.cur = document.querySelectorAll('.hbig').length; o.wide = $('title').scrollWidth <= innerWidth; G.view = 'craft'; renderTitle(); await s(60); o.craft = box(); return o; });
    ok((desk || (r.hero > H - 30 && r.craft > H - 30)) && r.pic >= 185 && r.cur === 1 && r.wide, `${n}: Heroes and Crafting reach the bottom of the screen (${Math.round(r.hero)} and ${Math.round(r.craft)} of ${H}, painting ${Math.round(r.pic)})`);
    await circuit(p, 20);
    for (const many of [0, 1]) {
      r = await p.evaluate(async many => { const q = G.p, s = ms => new Promise(r => setTimeout(r, ms)); if (many) { const w = Object.keys(WEAPONS).find(k => layoutOf('w', k).join() === '2,2,1'); q.weapons.push(w); q.weapon = w; q.gems = ['fire', 'elemental', 'spread', 'blizzard', 'vigor', 'cure', 'focus', 'fury', 'thunder', 'fire', 'aero']; q.ws = ['fire', 'elemental', null, null, 'vigor']; q.as = ['cure', null]; } openMenu('gems'); await s(120);
        const sky = $('sky').getBoundingClientRect(), rows = [...document.querySelectorAll('#enR button')].filter(b => b.offsetHeight), foot = $('enB').getBoundingClientRect().bottom, cut = [...document.querySelectorAll('#skyO .st,#skyO .sk,#skyO .nm')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.bottom > sky.bottom + 1 || b.top < sky.top - 1 || b.left < sky.left - 1 || b.right > sky.right + 1); }).map(e => e.textContent);
        const h0 = sky.height; let moved = 0, clip = 0; for (const g of new Set(q.gems)) { EN.sel = { g }; skyDraw(); if (Math.abs($('sky').clientHeight - h0) > 1) moved++; const e = $('enI'); if (e.scrollHeight > e.clientHeight + 1) clip++; } EN.sel = null; skyDraw(); const first = [...document.querySelectorAll('#enR button')].find(b => b.offsetHeight); if (first) first.click(); // found again: picking a gem redraws the rows
        const sel = EN.sel && EN.sel.i; closeMenu(); return { sky: h0, n: rows.length, want: layoutOf('w', q.weapon).reduce((a, b) => a + b, 0), foot, cut, moved, clip, sel }; }, many);
      ok(r.sky >= 300 && (r.n === r.want || (r.n === 0 && H < 700)) && Math.abs(r.foot - H) < 2 && !r.cut.length && !r.moved && !r.clip && (r.n === 0 || r.sel === 0), `${n}: Enhance with ${r.want} sockets fills the screen: sky ${Math.round(r.sky)}px, ${r.n} rows, nothing cut off or moving (${JSON.stringify(r.cut)})`);
    }
    await story(p, 1);
    r = await p.evaluate(async () => { const s = ms => new Promise(r => setTimeout(r, ms)); await s(400); const ys = G.tokPos[0], b = $('goal').getBoundingClientRect(), a = [...GFX.bcen].map(c => c[1]), t = $('info').getBoundingClientRect().bottom, cb = $('chatB').getBoundingClientRect(), dock = $('bottom').getBoundingClientRect(); const o = { top: Math.min(...a) - t, bot: cb.top - Math.max(...a), goal: $('goal').innerText.replace(/\s+/g, ' ').trim(), over: b.bottom > dock.top + 1 || (cb.bottom > b.top + 1 && cb.right > b.left && !document.documentElement.classList.contains('wide')), strip: $('info').innerText, hand: !$('plays').classList.contains('hidden') }; return o; });
    ok(/Your goal Beat the Lock Warden/i.test(r.goal) && !r.over && !r.hand && !/goal/.test(r.strip) && (desk || Math.abs(r.top - r.bot) < 90), `${n}: a story board sits in the middle with the goal under it (${Math.round(r.top)}px above, ${Math.round(r.bot)}px below)`);
    await p.context().close();
  }
  {
    const p = await open(SIZES.phone); await story(p, 4); let r = await p.evaluate(() => ({ g: $('goal').classList.contains('hidden'), h: !$('plays').classList.contains('hidden'), i: $('info').innerText })); ok(r.g && r.h && /laps/.test(r.i), 'the chapter with cards keeps its hand, and its race stays in the strip');
    await circuit(p, 8); r = await p.evaluate(() => ({ g: $('goal').classList.contains('hidden'), b: document.body.classList.contains('noh') })); ok(r.g && !r.b, 'an ordinary circuit has no goal plate');
    r = await p.evaluate(async () => { const o = []; for (const n of [...RIVALS, 'Sable Rook']) for (const [d, g] of n === 'Sable Rook' ? [[96, 842]] : [[46, 842], [312, 12400], [1312, 124560], [2888, 998888]]) { G.m.dist = d; G.m.dmg = g; G.m.riv.forEach(r => { r.n = n; r.dist = d; r.dmg = g; }); await new Promise(r => setTimeout(r, 70)); const sb = document.querySelector('#info .sb'), R = sb.getBoundingClientRect(); if (R.height >= 70 || [...sb.children].some(e => e.scrollWidth > e.clientWidth)) o.push(n + ' ' + d); } return o; }); ok(!r.length, `the standings stay on one line each, whoever you're racing and however big the numbers get ${r}`);
  }

  console.log('small text');
  for (const n of ['phone', 'small phone', 'desktop']) {
    const p = await open(SIZES[n]); await circuit(p, 14);
    const r = await p.evaluate(async () => { const s = ms => new Promise(r => setTimeout(r, ms)), bad = new Set(), see = w => { const z = e => { let k = 1; for (let q = e; q; q = q.parentElement) k *= +getComputedStyle(q).zoom || 1; return k; }, T = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t; while (t = T.nextNode()) { const x = t.textContent.trim(), e = t.parentElement; if (!x || e.closest('.hidden,script,style,.kc,.tc,.hrow.new>i')) continue; const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue; const f = parseFloat(getComputedStyle(e).fontSize) * z(e); if (f < 12.4) bad.add(`${w}: ${f.toFixed(1)} "${x.slice(0, 20)}"`); } };
      see('board'); for (const t of ['hub', 'status', 'equip', 'gems', 'craft', 'cards', 'rivals', 'settings', 'deck']) { openMenu(t); await s(60); see(t); } closeMenu(); G.shop = true; G.stock = rollStock(); openMenu('shop'); await s(60); see('shop'); openMenu('forge'); await s(60); see('forge'); closeMenu(); save(); setScene('title'); for (const v of ['main', 'heroes', 'craft', 'circuit', 'story', 'arena', 'ach', 'settings', 'news', 'daily']) { G.view = v; renderTitle(); await s(40); see(v); } return [...bad]; });
    ok(!r.length, `${n}: 21 screens, nothing under 12.5px but the names printed on cards ${r.slice(0, 6).join(', ')}`);
  }
  const errs = [...new Set(all.flatMap(p => p.errs))]; ok(!errs.length, 'no script errors ' + errs.join(' | '));
  console.log(`\n${good} passed, ${bad} failed`); await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
})();

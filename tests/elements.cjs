// Tests for elements and crits (1.31.0): the wheel, what a hit is worth, and that fight cards tell the truth.
// Run from the repository root:  node tests/elements.cjs     (needs Playwright, e.g. `npm ci` in apps/desktop, and Google Chrome). SHOTS=<folder> keeps screenshots.
const path = require('node:path'), http = require('node:http'), fs = require('node:fs');
const { chromium } = require(require.resolve('playwright', { paths: [path.resolve(__dirname, '../apps/desktop'), __dirname, ...module.paths] }));
const ROOT = path.resolve(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const SIZES = { phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, 'small-phone': { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, pc: { viewport: { width: 1920, height: 1080 } } };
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
    await p.evaluate(() => { G.p = newPlayer('warrior'); G.p.matches = 3; G.p.story = 99; G.p.storyV = 2; G.p.tips = 1; G.slot = 0; G.m = null; while (G.p.lvl < 12) gainExp(need(G.p.lvl)); save(); newMatch(BOARDS[1]); }); await p.waitForTimeout(500); return p;
  };

  let p = await open(SIZES.phone);
  const r = await p.evaluate(() => {
    const o = {}, els = Object.keys(EL), fight = (comp, id, x) => { startBattle(Object.assign({ n: 't', comp, off: 0 }, x), { biome: BIOMES.find(b => b.id === id) }, {}); B.over = true; return B.en[0]; };
    // what one hit is worth, with every chance removed: raw 1000, armour 0, no crit unless asked
    const hit = (e, el, wep, crit, stag) => { const c = B.st.crit; B.st.crit = crit ? 1 : 0; e.def = 0; e.hp = e.maxhp = 1e6; e.stagT = stag ? 9 : 0; e.stag = 0; hitEnemy(e, 1000, el, 0, 0, 0, 0, wep); B.st.crit = c; return 1e6 - e.hp; };
    let e = fight(['gloop'], 'ember'); o.wheel = els.map(f => { setEl(e, f); return els.map(a => hit(e, a)).join(); }); o.names = els.join();
    setEl(e, 'wind'); o.wep = hit(e, 'fire', 1); o.crit = hit(e, null, 1, 1); o.weakCrit = hit(e, 'fire', 1, 1); o.stag = hit(e, 'fire', 0, 0, 1);
    e = fight(['wisp'], 'ember'); o.worst = hit(e, 'fire', 1); o.steel = hit(e, null, 1); // a Wisp takes half from steel, and Ice beats Fire
    e = fight(['tyrant'], 'ember'); o.tyrant = els.map(a => hit(e, a)).join() + e.weak;
    // crit chance by gear
    const S0 = (w, a) => { G.p.weapon = w; G.p.acc = a; return Math.round(S().crit * 100); }; o.chance = [S0('bronze', null), S0('bronze', 'luck'), S0('keen', null), S0('keen', 'luck')].join(); const k = ACC.luck.crit; ACC.luck.crit = .9; o.cap = S0('keen', 'luck'); ACC.luck.crit = k; G.p.weapon = 'rust'; G.p.acc = null;
    // every group on every region: the card says what the fight does
    o.lies = []; o.n = 0; const say = h => [...(x => { x.innerHTML = h; return x; })(document.createElement('div')).querySelectorAll('.fel>div')].map(d => d.textContent.trim());
    const all = Object.values(TIERS).flatMap(t => t.comps.map(c => [c, {}])).concat(Object.values(BOSSR).concat(KB).map(b => [b.comp, { labels: b.labels }]), [[['mireshell', 'mireshell'], { weak: 'bolt' }]]);
    for (const b of BIOMES) for (const [c, x] of all) { fight(c, b.id, x); const want = new Set(B.en.map(e => (e.label || e.b.n) + EL[e.el].n + (e.weak ? 'weak to' + EL[e.weak].n : 'no weakness'))), got = say(foeEls(c, b, x)); o.n++; if (got.length !== want.size || got.some(g => !want.has(g))) o.lies.push(b.id + ':' + got + ' / ' + [...want]); }
    B = null; setScene('board'); return o;
  });
  // rows are foes (fire, ice, bolt, wind), columns are your element in the same order
  ok(r.names === 'fire,ice,bolt,wind' && r.wheel.join('|') === '1000,1500,1000,500|500,1000,1500,1000|1000,500,1000,1500|1500,1000,500,1000', `the wheel: one weakness +50%, one resisted -50%, the rest normal (${r.wheel.join(' | ')})`);
  ok(r.wep === 1500 && r.crit === 1500 && r.weakCrit === 2250, `a strike on a weakness ${r.wep}, a crit ${r.crit}, both together ${r.weakCrit}`);
  ok(r.stag === 2500, `a weakness on a staggered foe still stops at 2.5 times (${r.stag})`);
  ok(r.worst === 500 && r.steel === 500, `shrugging off steel and resisting the element don't add up (${r.worst})`);
  ok(r.tyrant === '1000,1000,1000,1000null', `the Crystal Tyrant has no weakness and resists no element (${r.tyrant})`);
  ok(r.chance === '10,20,25,35' && r.cap === 40, `crit chance: none, coin, crit weapon, both: ${r.chance}%. Never over ${r.cap}%`);
  ok(!r.lies.length, `the fight card is right for all ${r.n} groups and regions ${r.lies.slice(0, 3)}`);
  await p.context().close();

  p = await open(SIZES.phone); await p.evaluate(() => { window.nap = ms => new Promise(r => setTimeout(r, ms)); });
  for (const [n, go] of Object.entries({
    'a Fate fight': () => { seeded = (k, f) => /^fate/.test(k) ? { n: 8, notes: [] } : f(); G.m.pos = 3; fate(G.board.tiles[3]); },
    'an ambush': () => { G.m.pos = 3; const c = ['wisp', 'brute'], T = TIERS.hard, t = G.board.tiles[3]; ambushCard(c, T, t).then(() => playerFight({ n: 'Ambush', comp: c, off: 0, drops: 'hard', c: T.c }, t, 1)); },
    'a boss round': () => { G.m.pos = 3; bossRound(BOSSR[20]); },
    'the unworthy fight': () => { G.m.pos = 3; G.m.round = 30; bossRound(BOSSR[30]); },
    'a duel': () => { G.m.pos = 3; G.m.riv[0].duel = 100; duelCheck(); },
    'the spell lesson': () => { G.m = null; newMatch({ id: 'story2', n: 'x', path: STORY[2].path, noShop: 1 }, { ch: 2 }); storyLand(G.board.tiles[3]); },
    "the King's Board": () => { G.m = null; while (G.p.lvl < 30) gainExp(need(G.p.lvl)); newMatch(KBOARD, null, null, { journey: false }); G.m.pos = 3; kbFight(); } })) {
    const q = await p.evaluate(async src => { const o = {}; try { (0, eval)('(' + src + ')')(); let t = 0; while (!document.querySelector('#card:not(.hidden) .fel') && t++ < 120) await nap(50); await nap(200);
      o.card = [...document.querySelectorAll('#card .fel>div')].map(d => d.textContent.trim()); ACT.card('ok'); t = 0; while (!B && t++ < 60) await nap(50);
      o.fight = [...new Set(B.en.map(e => (e.label || e.b.n) + EL[e.el].n + (e.weak ? 'weak to' + EL[e.weak].n : 'no weakness')))]; } catch (e) { o.err = e.message; }
      if (B) { B = null; } $('card').classList.add('hidden'); setScene('board'); return o; }, go.toString());
    const tail = a => (a || []).map(x => x.replace(/^.*?(?=(Fire|Ice|Bolt|Wind)(weak|no))/, '')).sort().join();
    ok(!q.err && q.card.length && tail(q.card) === tail(q.fight), `${n}: the card matches the fight (${q.card}) ${q.err || ''}`);
  }
  await p.context().close();

  console.log('the Berserk card');
  p = await open(SIZES.phone);
  const k = await p.evaluate(async () => {
    const o = {}, a = loadAll(), x = a.slots[0], c = id => ({ id }), base = ['haste', 'haste', 'pace', 'fate', 'fate', 'reverse', 'slow', 'skip', 'ward', 'ward', 'sticky'];
    x.p.deck = base.concat('surge', 'surge', 'berserk', 'berserk'); x.p.coll = counts(x.p.deck); x.p.coll.berserk = 4; const total = Object.values(x.p.coll).reduce((q, w) => q + w, 0);
    const ps = () => Object.assign(newPS([]), { hand: [c('berserk'), c('ward')], deck: [c('berserk')], disc: [c('berserk')], buf: { berserk: true } }), keep = JSON.parse(JSON.stringify(x.m)); x.m.ps = ps(); keep.ps = ps(); x.m.riv[0].ps.hand = [c('berserk')]; x.m.daily = { keep };
    const raw = JSON.stringify(a), has = z => /berserk/.test(JSON.stringify(z)); localStorage.setItem(HSAVE, raw); const b = loadAll().slots[0];
    o.clean = !has(b); o.deck = b.p.deck.length; o.most = Math.max(...Object.values(counts(b.p.deck))); o.total = Object.values(b.p.coll).reduce((q, w) => q + w, 0) === total; o.owned = Object.entries(counts(b.p.deck)).every(([i, n]) => b.p.coll[i] >= n); o.buf = b.m.ps.buf.surge && b.m.daily.keep.ps.buf.surge; o.cards = b.p.deck.slice(-4).join();
    localStorage.setItem(HSAVE, raw); const pack = { ...bkPack(), d: { heroes: JSON.parse(raw) } }; o.before = has(pack); const r = await bkDecode(await bkEncode(pack)); o.code = !r.error && !has(r.pack.d.heroes.slots[0].p); o.err = r.error; o.card = !CARDS.berserk; return o; });
  ok(k.card && k.clean && k.buf, 'no copy is left in a deck, a hand, or a circuit in progress or parked');
  ok(k.deck === 15 && k.most <= 2 && k.total && k.owned, `the deck stays legal and no card is lost (${k.cards})`);
  ok(k.before && k.code, `an old save code still restores ${k.err || ''}`);
  await p.context().close();

  for (const [n, dev] of Object.entries(SIZES)) {
    p = await open(dev); const T = {
      encounter: () => { Math.random = () => .5; const c = ['cinder', 'cinder', 'brute', 'wisp']; G.board.tiles[3].biome = BIOMES[3]; card('Encounter!', foeRow(c) + foePlate(c) + `<div class="bits">${bit('Hard', 'skull', '#ff9a4a', 'solid')}${bit('Enemy Lv 15', 'exp')}</div>` + foeEls(c, BIOMES[3]) + `<div class="bits">${spoils('hard')}</div>`, [['Fight!', 'ok', 'gold'], ['Pass the Buck', 'buck']]); },
      boss: () => { G.m.pos = 2; bossRound(BOSSR[25]); } };
    for (const [w, f] of Object.entries(T)) {
      await p.evaluate(f); await p.waitForTimeout(700); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `elements-${n}-${w}.png`) });
      const q = await p.evaluate(() => { const c = $('cardIn').getBoundingClientRect(), k = [...document.querySelectorAll('#card .fel b,#card .fel .cp,#card .btns button')].map(e => e.getBoundingClientRect()), F = $('cardIn').querySelector('.btns button').getBoundingClientRect(); return { rows: document.querySelectorAll('#card .fel>div').length, out: k.some(b => b.width && (b.left < c.left || b.right > c.right)), btn: F.bottom <= innerHeight }; });
      ok(q.rows > 0 && !q.out && q.btn, `${n}, ${w}: each foe's element and weakness fit the card, and Fight is on screen (${q.rows} rows)`);
    }
    await p.context().close();
  }
  ok(!errs.length, `no errors on the page ${errs.slice(0, 3)}`);
  await browser.close(); srv.close(); console.log(`\n${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();

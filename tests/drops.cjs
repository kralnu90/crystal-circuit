// Tests for drops (1.33.0): gems, Boss Cores, essences and Court Cores drop at the promised rates, with hidden guarantees, and only where they should.
// Run from the repository root:  node tests/drops.cjs     (needs Playwright, e.g. `npm ci` in apps/desktop, and Google Chrome). SHOTS=<folder> keeps screenshots.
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

  const p0 = await open(SIZES.phone);
  const r = await p0.evaluate(async () => {
    const o = {}, near = (x, n) => +x.toFixed(n == null ? 3 : n), say = []; card = async (t, h, b) => { say.push(t + ' ' + h); return b[0][1]; }; gainExp = () => 0;
    const tile = el => ({ biome: BIOMES.find(b => b.el === el), kind: 'wild' }), foe = el => ({ el, lvl: 1, b: { exp: 0, gil: 0 } }), won = { win: true, t: 1, en: [foe('ice')] }; battle = async () => won;
    // rates and guarantees, straight from the rule
    for (const k of ['gem', 'core', 'ess']) { G.p.dry = {}; let hit = 0, dry = 0, max = 0, early = 0; const N = 60000; for (let i = 0; i < N; i++) { if (dropHit(k)) { hit++; if (!dry) early++; dry = 0; } else max = Math.max(max, ++dry); } o[k] = { every: near(N / hit, 2), max, early }; }
    { G.p.dry = {}; let hit = 0, dry = 0, max = 0, N = 12000; for (let i = 0; i < N * 5; i++) { if (dropHit('court', KBCORE[i % 5])) { hit++; dry = 0; } else max = Math.max(max, ++dry); } o.court = { clear: near(hit / N, 2), max }; }
    // real fights on the board: every tier rolls for a gem and only boss rounds for a core
    const fight = async (drops, n, spec, el) => { let g = 0, c = 0; for (let i = 0; i < n; i++) { const a = G.p.gems.length, b = matN(G.p, 'core'); await playerFight(Object.assign({ n: 'x', drops }, spec), tile(el || 'ice'), 1); g += G.p.gems.length - a; c += matN(G.p, 'core') - b; } return [g, c]; };
    G.p.dry = {}; G.p.accs = []; for (const t of ['easy', 'normal', 'hard', 'boss']) { const [g, c] = await fight(t, 700); o['f_' + t] = [near(700 / g, 1), c]; } { const [g, c] = await fight('bossround', 700); o.f_round = [near(700 / g, 1), near(700 / c, 1)]; }
    o.accs = G.p.accs.length === Object.keys(ACC).length;
    G.p.dry = { gem: 5, core: 4 }; say.length = 0; let a = await fight('bossround', 1); o.sure = a.join(); o.shown = /Gem/.test(say[0]) && /Boss Core/.test(say[0]); o.hidden = !/guarant|in a row|\d+ of \d+/i.test(say[0]);
    won.win = false; G.p.dry = { gem: 5 }; a = await fight('easy', 1); o.lost = a[0] + ',' + G.p.dry.gem; won.win = true; // a lost fight gives nothing and doesn't count
    // the ground's element
    G.p.gems = Object.keys(GEMS).slice(); const cnt = {}; for (let i = 0; i < 20000; i++) { const g = rollGem({ ice: 4, wind: 2 }); cnt[g] = (cnt[g] || 0) + 1; } o.share = [near(cnt.blizzard / 20000, 2), near(cnt.aero / 20000, 2), near(cnt.vigor / 20000, 2)];
    G.p.gems = ['blizzard']; const c2 = {}; for (let i = 0; i < 20000; i++) { const g = rollGem(); c2[g] = (c2[g] || 0) + 1; } o.fresh = near(c2.fire / c2.blizzard, 1);
    // practice, and Story: one gem a chapter, and none once it's been rewarded
    G.p.dry = { gem: 5 }; a = await fight('easy', 1, { lesson: 'x' }); o.lesson = a[0] + ',' + G.p.dry.gem; const M = G.m; G.p.storyR = []; G.m = Object.assign({}, M, { story: { ch: 1, wins: 0 } }); a = await fight('normal', 60); G.p.storyR = [2]; G.m.story = { ch: 2, wins: 0 }; o.story = a[0] + ',' + (await fight('normal', 60))[0]; G.m = M;
    // the shop
    let n = 0, many = 0, owned = 0; G.p.gems = ['fire', 'cure', 'elemental', 'aero']; for (let i = 0; i < 6000; i++) { const g = rollStock().gems; if (g.length) n++; if (g.length > 1) many++; if (G.p.gems.includes(g[0])) owned++; } o.shop = [near(n / 6000, 2), many, owned > 0];
    G.stock = rollStock(); G.stock.gems = ['fire']; G.shop = true; G.p.gil = 479; ACT.buy('gem:fire'); const poor = gemN(G.p, 'fire'); G.p.gil = 1000; ACT.buy('gem:fire'); ACT.buy('gem:fire'); o.buy = [poor, gemN(G.p, 'fire'), G.p.gil, G.stock.gems.length].join(); closeMenu(); G.shop = false;
    // the King's Board
    G.p.lvl = 30; const keep = G.m; let ess = 0, core = 0, lines = ''; G.p.mats = {}; G.p.dry = {}; for (let run = 0; run < 400; run++) { G.m = Object.assign({}, keep, { kb: { stage: 0 }, rounds: 5 }); for (let i = 0; i < 5; i++) { G.m.kb.stage = i; await kbFight(); lines += kbGot(G.m.kb); } } for (const k in G.p.mats) if (k.startsWith('ess_')) ess += G.p.mats[k]; core = G.p.mats.court || 0;
    o.kb = [near(ess / 400, 1), near(core / 400, 2), !G.p.mats.ess_warrior, !G.p.mats.core, /Court Core/.test(lines) && /Essence/.test(lines)]; won.win = false; const b4 = JSON.stringify(G.p.mats); for (let i = 0; i < 20; i++) await kbFight(); o.kbLost = b4 === JSON.stringify(G.p.mats);
    G.m = keep; G.p.dry = { gem: 3 }; save(); o.saved = loadAll().slots[loadAll().cur].p.dry.gem; return o; });
  const in_ = (x, a, b) => x >= a && x <= b;
  ok(in_(r.gem.every, 3.4, 3.65) && r.gem.max === 5 && r.gem.early > 0, `a gem every ${r.gem.every} wins, always by the 6th, sometimes two running`);
  ok(in_(r.core.every, 2.95, 3.2) && r.core.max === 4 && r.core.early > 0, `a Boss Core every ${r.core.every} bosses, always by the 5th`);
  ok(in_(r.ess.every, 1.9, 2.05) && r.ess.max === 2, `an essence every ${r.ess.every} court wins, always by the 3rd`);
  ok(in_(r.court.clear, .8, 1.2) && r.court.max <= 7, `${r.court.clear} Court Cores a clear of the King's Board, always by the 8th win`);
  ok(['f_easy', 'f_normal', 'f_hard', 'f_boss'].every(k => in_(r[k][0], 3, 4.1) && r[k][1] === 0), `Easy to Deadly fights all drop gems alike and never a core (${['f_easy', 'f_normal', 'f_hard', 'f_boss'].map(k => r[k][0]).join(', ')})`);
  ok(in_(r.f_round[0], 3, 4.1) && in_(r.f_round[1], 2.7, 3.5), `boss rounds: a gem every ${r.f_round[0]}, a core every ${r.f_round[1]}`); ok(r.accs, 'Deadly and boss fights still find the accessories');
  ok(r.sure === '1,1' && r.shown && r.hidden, 'after a dry run both are certain, the card shows them, and nothing counts on screen'); ok(r.lost === '0,5', 'a lost fight gives nothing and doesn\'t count');
  ok(in_(r.share[0], .28, .34) && in_(r.share[1], .13, .18) && in_(r.share[2], .06, .1), `in Ice country with a Wind foe: Ice ${r.share[0]}, Wind ${r.share[1]}, Vigor ${r.share[2]}`); ok(in_(r.fresh, 2.5, 3.5), `a gem you don't own is ${r.fresh} times as likely`);
  ok(r.lesson === '0,5' && r.story === '1,0', `practice gives none, a chapter gives one at most, and none when replayed (${r.story})`);
  ok(in_(r.shop[0], .3, .37) && !r.shop[1] && r.shop[2], `a gem in ${r.shop[0]} of shop visits, never two`); ok(r.buy === '1,2,520,0', `it costs four times the old price, once (${r.buy})`);
  ok(in_(r.kb[0], 2.2, 2.9) && in_(r.kb[1], .75, 1.25) && r.kb[2] && r.kb[3] && r.kb[4], `a full clear: ${r.kb[0]} essences of other classes, ${r.kb[1]} Court Cores, no Boss Cores`); ok(r.kbLost, 'nothing for losing'); ok(r.saved === 3, 'a dry run is remembered when the game closes');
  await p0.context().close();

  await Promise.all(Object.entries(SIZES).map(async ([n, dev]) => {
    const p = await open(dev), shot = async x => { await p.waitForTimeout(500); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `drops-${n}-${x}.png`) }); };
    const fit = () => p.evaluate(() => { const c = $('card').classList.contains('hidden') ? $('menuIn') : $('card').firstElementChild; return [...c.querySelectorAll('b,span,small,button,p')].filter(e => { const q = e.getBoundingClientRect(); return q.width && (q.left < -1 || q.right > innerWidth + 1); }).length; });
    await p.evaluate(() => { const B0 = battle; battle = async () => { battle = B0; return { win: true, t: 9, en: [{ el: 'ice', lvl: 12, b: { exp: 20, gil: 20 } }] }; }; G.p.dry = { gem: 5, core: 4 }; playerFight({ n: 'x', drops: 'bossround' }, { biome: BIOMES[1], kind: 'wild' }, 1); });
    await shot('win'); const a = await fit(); await p.evaluate(() => { $('card').querySelector('button').click(); });
    await p.evaluate(() => { G.p.gil = 900; G.shop = true; G.stock = rollStock(); G.stock.gems = ['aero']; openMenu('shop'); SH.c = 2; SH.sel = null; renderMenu(); }); await shot('shop'); const b = await fit(); const hd = await p.evaluate(() => $('menuIn').innerText.includes('A RARE GEM') || /a rare gem/i.test($('menuIn').innerText));
    const none = await p.evaluate(() => { G.stock.gems = []; renderMenu(); return !/a rare gem|sold out/i.test($('menuIn').innerText); });
    await p.evaluate(() => { closeMenu(); G.shop = false; G.p.mats = { core: 2, court: 1 }; openMenu('craft'); const e = [...document.querySelectorAll('[data-act=ing]')].find(e => e.dataset.arg === 'court'); e.scrollIntoView({ block: 'center' }); e.click(); }); await shot('court'); const c = await fit();
    ok(!a && !b && !c, `${n}: the victory card, the shop and Crafting fit (${a}, ${b}, ${c} over the edge)`); ok(hd && none, `${n}: the gem has its own heading, and no empty space when there isn't one`); await p.context().close();
  }));
  ok(!errs.length, `no errors on the page ${errs.slice(0, 3)}`);
  await browser.close(); srv.close(); console.log(`\n${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();

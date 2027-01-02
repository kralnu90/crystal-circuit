// Tests for the panel language and the merchant's shop (1.29.0): readable text, nothing cut off, no emoji left, no Tyrant in the panels,
// and a shop that looks new but charges, stocks and changes exactly what it always did.
// Run from the repository root:  node tests/panels.cjs     (needs Playwright, e.g. `npm ci` in apps/desktop, and Google Chrome)
const path = require('node:path'), http = require('node:http'), fs = require('node:fs');
const { chromium } = require(require.resolve('playwright', { paths: [path.resolve(__dirname, '../apps/desktop'), __dirname] }));
const ROOT = path.resolve(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, SMALL = { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, DESK = { viewport: { width: 1366, height: 768 } };
const FONTS = `@font-face{font-family:Cinzel;font-weight:600 700;src:url(/apps/shared/fonts/Cinzel.woff2)}@font-face{font-family:Signika;font-weight:300 700;src:url(/apps/shared/fonts/Signika.woff2)}`; // the real fonts, so widths are the real widths
let bad = 0, good = 0;
const ok = (c, m) => { if (c) good++; else bad++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };

(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => srv.listen(0, r));
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const all = [];
  // A level 14 hero with some history, on a board, turn paused
  const open = async (dev, set = {}, extra = {}) => {
    const c = await browser.newContext({ ...dev, serviceWorkers: 'block', ...extra }), p = await c.newPage(); p.errs = []; all.push(p); p.on('pageerror', e => p.errs.push(e.message));
    await p.route(/^https:/, r => /fonts\.googleapis/.test(r.request().url()) ? r.fulfill({ contentType: 'text/css', body: FONTS.replace(/url\(/g, `url(http://localhost:${srv.address().port}`) }) : r.abort());
    await p.addInitScript(s => localStorage.setItem('cc-settings', JSON.stringify(s)), { flk: 1, ...set });
    await p.goto(`http://localhost:${srv.address().port}/`);
    await p.waitForFunction(() => typeof SPL !== 'undefined' && (SPL.ready || !SPL.on), null, { timeout: 60000 }); await p.mouse.click(5, 5); await p.waitForTimeout(900);
    await p.evaluate(() => { G.p = newPlayer('lancer'); G.p.matches = 3; G.p.story = 99; G.p.storyV = 2; G.slot = 0; G.m = null; while (G.p.lvl < 14) gainExp(need(G.p.lvl)); save(); newMatch(BOARDS[1]); });
    await p.waitForTimeout(1200);
    await p.evaluate(() => { const q = G.p; Object.assign(q, { gil: 640, potion: 4, ether: 2, hipot: 1, golds: 3, wins: 37 }); q.weapons = [...new Set([...q.weapons, 'iron'])]; q.weapon = 'iron'; q.up = { iron: 2 }; q.accs = []; q.acc = null; q.gems = ['fire', 'elemental']; q.ws = ['fire']; q.as = []; q.mats = { core: 1, ess_monk: 2 }; q.hp = Math.round(S().maxhp * .62); G.busy = true; G.m.round = 7; fixVitals(); save();
      window.KEEP = JSON.stringify([G.p, G.m]); window.reset = () => { [G.p, G.m] = JSON.parse(KEEP); G.shop = false; G.gs = null; menuClose = null; ['card', 'rep', 'menu'].forEach(i => $(i).classList.add('hidden')); if (G.scene !== 'board') setScene('board'); G.busy = true; };
      // the shop, open at page c, with a known stock
      window.shop = (c, o) => { reset(); Object.assign(G.p, o || {}); G.stock = { cards: ['curse', 'ward', 'snare', 'haste'], weapons: ['ember', 'frost', 'dragon', 'star'], armour: Object.keys(ARMOUR).filter(k => ARMOUR[k].price > 0).slice(1, 5), gems: ['cure', 'vigor'], accs: ['band', 'pendant'], items: ['potion', 'ether', 'hipot', 'elixir'] }; G.shop = true; SH = { c, sel: null, t: 0, sw: 0 }; openMenu('shop'); };
      window.tile = k => [...document.querySelectorAll('#shP .gt')].find(e => e.dataset.arg === k); window.settle = () => { SH.t = 0; SH.sw = 0; }; });
    return p;
  };
  const wait = (p, ms) => p.waitForTimeout(ms);

  console.log('the shop: what it costs and what you get');
  {
    const p = await open(PHONE);
    let r = await p.evaluate(() => { const out = []; for (let c = 0; c < 5; c++) { shop(c, { gil: 1e6, lvl: 30 }); out.push(shAll().filter(t => t.price != null).map(t => { const [k, id] = t.key.split(':'); return [t.key, t.price, { weapon: () => WEAPONS[id].price, armour: () => ARMOUR[id].price, acc: () => ACC[id].price, gem: () => GEMS[id].price * 4, item: () => ITEMS[id].price, card: () => RAR[CARDS[id].r].price }[k]()]; })); } return out; });
    ok(r.flat().length === 4 + 4 + 6 + 4 + 2 && r.flat().every(x => x[1] === x[2]), `every one of the ${r.flat().length} things in stock is on a page, at the price in the game's own tables`);
    ok(r.map(x => x[0][0].split(':')[0]).join() === 'weapon,card,item,armour,acc', 'pages in the order asked for: Weapons, Cards, Items, Armour, Accessories (gems on Items)');
    r = await p.evaluate(() => { const out = []; for (const [c, k] of [[0, 'weapon:ember'], [1, 'card:curse'], [2, 'item:elixir'], [2, 'gem:vigor'], [3, 'armour:' + 0], [4, 'acc:band']]) { shop(c, { gil: 9999, lvl: 30 }); const key = k === 'armour:0' ? 'armour:' + G.stock.armour[0] : k, st0 = JSON.stringify(G.stock), t = shAll().find(x => x.key === key), g0 = G.p.gil, d0 = G.m.ps.deck.length; tile(key).click(); const opened = SH.sel === key && G.p.gil === g0; settle(); const b = $('shT').querySelector('.tf button'); b.click(); const [kind, id] = key.split(':'), P = G.p, got = kind === 'item' ? P[id] === (JSON.parse(KEEP)[0][id] || 0) + 1 : kind === 'card' ? G.m.ps.deck.length === d0 + 1 && G.m.ps.deck.some(x => x.id === id && x.t) : { weapon: P.weapons, armour: P.armours, acc: P.accs, gem: P.gems }[kind].includes(id); out.push([key, opened, g0 - G.p.gil === t.price, got, JSON.stringify(G.stock) === (kind === 'gem' ? st0.replace(',"' + id + '"', '') : st0)]); } return out; });
    ok(r.every(x => x.slice(1).every(Boolean)), `a tap only opens the details; the button takes the exact price, hands it over and leaves the stock alone, apart from a gem, which is the only one (${r.map(x => x[0]).join(', ')}) ${JSON.stringify(r.filter(x => !x.slice(1).every(Boolean)))}`);
    r = await p.evaluate(() => { shop(0, { gil: 100 }); tile('weapon:ember').click(); settle(); const b = $('shT').querySelector('.tf button'), dis = b.disabled, txt = b.textContent; ACT.shBuy('weapon:ember'); const poor = G.p.gil === 100 && !G.p.weapons.includes('ember'); shop(0, { gil: 1e6 }); const lk = shAll().find(t => t.st === 'lk'); tile(lk.key).click(); settle(); const b2 = $('shT').querySelector('.tf button'), dis2 = b2.disabled, t2 = b2.textContent; ACT.shBuy(lk.key); return { dis, txt, poor, dis2, t2, kept: G.p.gil === 1e6 }; });
    ok(r.dis && r.poor && /short/.test(r.txt) && r.dis2 && r.kept && /Needs Lv/.test(r.t2), `you can't buy what you can't afford ("${r.txt}") or what's above your level ("${r.t2.trim()}")`);
    r = await p.evaluate(async () => { shop(0, { gil: 9999 }); tile('weapon:ember').click(); const b = $('shT').querySelector('.tf button'); b.click(); b.click(); const fast = G.p.gil; await new Promise(r => setTimeout(r, 420)); $('shT').querySelector('.tf button').click(); const after = G.p.gil; $('shT').querySelector('.tf button').click(); return { fast, after, wear: G.p.weapon, price: WEAPONS.ember.price, own: tile('weapon:ember').className }; });
    ok(r.fast === 9999 && r.after === 9999 - r.price, 'a double tap on a tile never buys: the button ignores the first third of a second');
    ok(r.wear === 'iron' && /own/.test(r.own), 'after buying, the tile is marked yours and a double tap doesn\'t equip it either');
    r = await p.evaluate(() => { shop(1, { gil: 90 }); G.m.ps.deck.push({ id: 'haste', t: true }, { id: 'ward' }); renderMenu(); const n = G.m.ps.deck.length, L = shAll().filter(t => t.kind === 'trim'); tile(L[0].key).click(); settle(); $('shT').querySelector('.tf button').click(); return { l: L.length, gil: G.p.gil, d: n - G.m.ps.deck.length, left: G.m.ps.deck.some(c => c.id === 'haste' && c.t) }; });
    ok(r.l === 1 && r.gil === 50 && r.d === 1 && !r.left, 'Trim is on the Cards page: only temporary cards, 40 Kb, one at a time');
  }

  console.log('the shop: what it says about your stats is what happens');
  {
    const p = await open(PHONE);
    const r = await p.evaluate(() => { const out = []; for (const [c, slot] of [[0, 'weapon'], [3, 'armour'], [4, 'acc']]) { shop(c, { gil: 1e6, lvl: 30 }); for (const t of shAll().filter(t => t.price != null)) { shop(c, { gil: 1e6, lvl: 30 }); const cur = S(); SH.sel = t.key; shDraw(); const rows = {}; $('shT').querySelectorAll('.dl').forEach(d => rows[d.querySelector('span').textContent] = [...d.querySelectorAll('b')].map(b => +b.textContent).concat(d.querySelector('em').textContent)); settle(); ACT.shBuy(t.key); settle(); ACT.shEquip(t.key); const now = S(), F = { HP: s => s.maxhp, MP: s => s.maxmp, Strength: s => s.str, Magic: s => s.mag, Defence: s => s.def, 'Foe levels': s => s.gs }; let good = G.p[EQK[slot]] === t.id; for (const n in F) { const a = F[n](cur), b = F[n](now), q = rows[n]; if (a === b ? !!q : !(q && q[0] === a && q[1] === b && q[2] === (b > a ? '+' : '−') + Math.abs(b - a))) good = n + JSON.stringify([a, b, q]); } out.push([t.key, good, Object.keys(rows).length]); } } return out; });
    ok(r.length === 10 && r.every(x => x[1] === true), `all ${r.length} weapons, armours and accessories: each row's now, new and difference match your real stats once it's on ${JSON.stringify(r.filter(x => x[1] !== true))}`);
    const e = await p.evaluate(() => { shop(4); SH.sel = 'acc:band'; shDraw(); const a = $('shT').querySelector('h3').textContent; shop(0); SH.sel = 'weapon:iron'; shDraw(); return { a, b: $('shT').textContent, btn: $('shT').querySelectorAll('.tf button').length }; });
    ok(/nothing on/i.test(e.a) && /what you have on/.test(e.b) && !e.btn, 'an empty slot compares from nothing; what you have on is marked and has no buy button');
  }

  console.log('the shop: getting about');
  {
    const p = await open(PHONE); const c = await p.context().newCDPSession(p), page = () => p.evaluate(() => SHC[SH.c][1]);
    const swipe = async (x0, x1, y0 = 420, y1 = 424) => { await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] }); for (let i = 1; i <= 8; i++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / 8, y: y0 + (y1 - y0) * i / 8 }] }); await wait(p, 14); } await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(p, 420); };
    await p.evaluate(() => shop(2)); await wait(p, 200); const gil = await p.evaluate(() => G.p.gil);
    await swipe(300, 110); const a = await page(); await swipe(110, 300); const b = await page(); await swipe(110, 300); const d = await page();
    ok(a === 'Armour' && b === 'Items' && d === 'Cards', `swipe left goes on, swipe right goes back (Items, ${a}, ${b}, ${d})`);
    await swipe(110, 300); await swipe(110, 300); const e = await page(); await swipe(300, 110); ok(e === 'Accessories' && await page() === 'Weapons', 'it loops: back from Weapons is Accessories, and on from Accessories is Weapons');
    ok(await p.evaluate(g => G.p.gil === g && SH.sel === null, gil), 'a swipe that starts and ends on tiles opens and buys nothing');
    await swipe(200, 206, 520, 300); ok(await page() === 'Weapons', 'a scroll up or down stays on the page'); await swipe(200, 170); ok(await page() === 'Weapons', 'a small nudge springs back');
    const t = await p.evaluate(() => { const q = [...document.querySelectorAll('.sht [role=tab]')].map(e => { const r = e.getBoundingClientRect(); return [e.textContent, r.left >= 0 && r.right <= innerWidth, r.height]; }); return { q, on: document.querySelector('.sht .on').textContent, bal: document.querySelector('.bal').textContent }; });
    ok(t.q.length === 5 && t.q.every(x => x[1] && x[2] >= 44) && t.on === 'Weapons' && t.bal === '640', 'all five tabs and your K-Buks stay in view');
    const q = await open(DESK); await q.evaluate(() => shop(0)); await q.keyboard.press('ArrowRight'); await q.keyboard.press('ArrowRight'); const k = await q.evaluate(() => SHC[SH.c][1]); await q.keyboard.press('ArrowLeft'); await q.keyboard.press('ArrowLeft'); await q.keyboard.press('ArrowLeft'); const k2 = await q.evaluate(() => SHC[SH.c][1]);
    ok(k === 'Items' && k2 === 'Accessories', 'desktop: the left and right keys turn the pages'); await q.click('.sht .sha:last-child'); ok(await q.evaluate(() => SHC[SH.c][1]) === 'Weapons', 'desktop: so do the arrow buttons');
    await q.click('#shP .gt:nth-child(2)'); const o1 = await q.evaluate(() => SH.sel); await q.keyboard.press('Escape'); const o2 = await q.evaluate(() => [SH.sel, $('menu').classList.contains('hidden')]); ok(o1 && o2[0] === null && !o2[1], 'desktop: a click opens the details, Escape puts them away and stays in the shop');
    await q.evaluate(() => { reset(); openMenu('status'); }); await q.keyboard.press('ArrowRight'); ok(await q.evaluate(() => G.menuTab === 'status' && document.activeElement.tagName === 'BUTTON'), 'arrow keys still move around every other menu');
  }

  console.log('the panels');
  const SHOW = [['encounter', `card('Encounter!',foeRow(['hexer','brute','dart'])+foePlate(['hexer','brute','dart'])+'<div class="bits">'+bit('Hard','skull','#ff9a4a','solid')+spoils('hard',1)+'</div>',[['Fight!','ok','gold'],['Pass the Buck','buck']])`, 'danger'],
    ['boss', `playerFight=async()=>true;G.m.round=10;bossRound(BOSSR[10])`, 'danger'], ['merchant', `campCard()`, 'reward'], ['ambush', `ambushCard(TIERS.normal.comps[4],TIERS.normal,G.board.tiles[3])`, 'danger'], ['duel', `G.m.riv[0].duel=100;duelCheck()`, 'danger'],
    ['won', `card('Victory!',gains([gain('exp','+205','EXP','ex'),gain('coin','+56','K-Buks','kb'),gain('flask','Potion','Found','found txt')]),OK)`, 'reward'], ['lost', `card('Defeated...',gains([gain('tiles','−9','Tiles','bad')])+'<p>You wake at the Sanctuary at half health.</p>',OK)`, 'danger'],
    ['sure', `card('Give up this run?','<p>No result is saved.</p>',[['Give up','go'],['Keep playing','no','gold']])`, 'warn'], ['page', `card('Chapter 1 · '+STORY[0].t,FELIX(STORY[0].j),[['Begin','go','gold']])`, 'story'], ['howto', `ACT.howto()`, 'info'], ['howto battle', `ACT.howto();ACT.howTab('battle')`, 'info'], ['credits', `ACT.credits()`, 'info'],
    ...['hub', 'status', 'cards', 'rivals', 'craft', 'settings', 'controls', 'equip', 'gems'].map(t => [t, `openMenu('${t}')`]), ['merchant menu', `G.stock=rollStock();G.shop=true;openMenu('hub')`], ['forge', `G.shop=true;openMenu('forge')`], ...[0, 1, 2, 3, 4].map(c => ['shop ' + c, `shop(${c});SH.sel=shAll()[1].key;shDraw()`, 'reward']),
    ...['main', 'heroes', 'ach', 'news', 'settings', 'circuit', 'story', 'arena', 'daily'].map(v => ['title: ' + v, `setScene('title');G.view='${v}';renderTitle();$('title').scrollTop=0`]), ['deck', `setScene('title');G.view='main';ACT.deck()`]];
  // Every piece of text on screen: its contrast with what's behind it, its size, whether it is cut off, and whether an emoji slipped through
  const audit = () => { const out = [], vis = e => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight; }, root = ['card', 'rep', 'menu'].map(i => $(i)).find(e => !e.classList.contains('hidden')) || $('title');
    const num = s => { let m = /rgba?\(([^)]+)\)/.exec(s); if (m) { const a = m[1].split(/[ ,/]+/).map(Number); return [a[0], a[1], a[2], a[3] == null ? 1 : a[3]]; } m = /color\(srgb ([^)]+)\)/.exec(s); if (m) { const a = m[1].split(/[ /]+/).map(Number); return [a[0] * 255, a[1] * 255, a[2] * 255, a[3] == null ? 1 : a[3]]; } return null; }, lum = c => { const f = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
    let low = 99, n = 0; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let t; while (t = w.nextNode()) { const tx = t.textContent.trim(), e = t.parentElement; if (!tx || !e || !vis(e) || e.closest('.hidden,script,style,option,[aria-hidden=true],.shn,.sumb,.kc,.tc')) continue; const cs = getComputedStyle(e), fs = parseFloat(cs.fontSize); if (!fs) continue; n++;
      if (/[\u{1F000}-\u{1FAFF}\u2694\u2699\u2620\u26A1\u2753\u2754\u23E9\u23F3]/u.test(tx)) out.push('emoji: ' + tx.slice(0, 30)); if (fs < 11) out.push(fs + 'px: ' + tx.slice(0, 30));
      let op = 1; for (let q = e; q && q !== document.body; q = q.parentElement) op *= +getComputedStyle(q).opacity; const c = num(cs.color); let bg = null; for (let q = e; q && !bg; q = q.parentElement) for (const ps of [null, '::after', '::before']) { const b = getComputedStyle(q, ps); if (ps && (b.content === 'none' || +b.zIndex >= 0 || b.zIndex === 'auto')) continue; const L = (b.backgroundImage.replace(/url\([^)]*\)/g, '').match(/rgba?\([^)]+\)|color\(srgb [^)]+\)/g) || []).map(num).concat([num(b.backgroundColor)]).filter(x => x && x[3] > .55); if (L.length) { bg = L; break; } }
      if (c && bg && !e.closest(':disabled')) { const a = c[3] * op, R = bg.map(b => { const x = lum([0, 1, 2].map(i => c[i] * a + b[i] * (1 - a))), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }).sort((a, b) => a - b), cr = R[R.length >> 1]; if (fs < 24) low = Math.min(low, cr); if (cr < (fs >= 24 ? 3 : 4.5)) out.push(`contrast ${cr.toFixed(1)}: ` + tx.slice(0, 30)); }
      const r = document.createRange(); r.selectNodeContents(t); for (const q of r.getClientRects()) if (q.width && (q.left < -1 || q.right > innerWidth + 1)) out.push('off the side: ' + tx.slice(0, 30)); }
    for (const e of root.querySelectorAll('button,a')) { if (!vis(e) || e.closest('.kc,#skyO')) continue; const r = e.getBoundingClientRect(); for (const k of e.querySelectorAll('.tl,small,b')) { const q = k.getBoundingClientRect(); if (q.width && (q.right > r.right + 1 || q.left < r.left - 1 || q.bottom > r.bottom + 2)) out.push('spills out of its button: ' + k.textContent.trim().slice(0, 30)); } }
    const m = root.id === 'title' ? null : root.firstElementChild.getBoundingClientRect(); if (m && (m.left < -1 || m.right > innerWidth + 1 || m.top < -1 || m.bottom > innerHeight + 1)) out.push('the panel leaves the screen'); return { out: [...new Set(out)], low, n, ac: root.firstElementChild.dataset.ac }; };
  for (const [name, dev] of [['phone', PHONE], ['small phone', SMALL], ['desktop', DESK]]) {
    const p = await open(dev), faults = [], wrong = []; let low = 99, n = 0;
    for (const [what, js, ac] of SHOW) { await p.evaluate(() => reset()); await p.evaluate(j => { (0, eval)(j); }, js); await wait(p, 140); await p.evaluate(() => document.getAnimations().forEach(a => { if (a.effect.getComputedTiming().iterations !== Infinity) a.finish(); })); await p.evaluate(() => { if (SKY && SKY.birth) skBirthEnd(SKY); }); const r = await p.evaluate(audit); low = Math.min(low, r.low); n += r.n; r.out.forEach(o => faults.push(what + ' · ' + o)); if (ac && r.ac !== ac) wrong.push(`${what}: ${r.ac}`); }
    ok(!faults.length, `${name}: ${SHOW.length} panels, ${n} pieces of text. Nothing cut off or spilling, no emoji, nothing under 11px, lowest contrast ${low.toFixed(1)} to 1 ${faults.slice(0, 8).join(' | ')}`); ok(!wrong.length, `${name}: the accent suits the occasion (danger, reward, story, are-you-sure, information) ${wrong.join()}`);
  }
  {
    const p = await open(PHONE);
    let r = await p.evaluate(async () => { G.p.lvl = 30; playerFight = async () => true; G.m.round = 30; bossRound(BOSSR[30]); await new Promise(r => setTimeout(r, 200)); const a = $('cardIn').innerHTML; reset(); const b = foeRow(['tyrant']) + foeRow(['gatekeeper']); return { a: /creatures\/(crystal-tyrant|tyrants-shadow)/.test(a), crest: /crest/.test(a), b: /crystal-tyrant/.test(b), g: /gatekeeper\.webp/.test(b) }; });
    ok(!r.a && r.crest && !r.b && r.g, 'the Tyrant is only ever a dark crest in the panels; other bosses show their painting');
    r = await p.evaluate(async () => { reset(); await new Promise(r => setTimeout(r, 50)); G.p.hp = 200; battle({ n: 'The Gatekeeper', comp: ['gatekeeper'], off: 2 }, { biome: BIOMES[0] }, {}); await frames(4); const e = B.en[0]; e.hp = e.maxhp * .5; await frames(3); const n = $('bnp').querySelector('b').textContent, w = $('bnp').querySelector('.bnh i').style.width, r1 = $('bnp').getBoundingClientRect(), t = $('top').getBoundingClientRect(), it = $('items').getBoundingClientRect(), clear = r1.top >= t.bottom - 1 && r1.bottom <= it.top + 1; const hp0 = e.hp; windup(e, 'slam', 3, 100, 1, 1); await frames(3); const say = $('bnp').querySelector('em').textContent; e.hp = 0; await frames(3); const gone = $('bnp').classList.contains('hidden'); return { n, w, clear, say, gone }; function frames(n) { return new Promise(r => { const f = () => n-- > 0 ? requestAnimationFrame(f) : r(); f(); }); } });
    ok(r.n === 'Gatekeeper' && r.w === '50%' && r.clear && r.say === 'Slam' && r.gone, `a boss has a nameplate with its health and what it's about to do, clear of your bars and buttons (${JSON.stringify(r)})`);
    const q = await open(PHONE, {}, { reducedMotion: 'reduce' }); r = await q.evaluate(async () => { shop(0); ACT.shTab(1); const an = $('shP').getAnimations().length; ACT.shPick(shAll()[0].key); setScene('title'); G.view = 'ach'; renderTitle(); await new Promise(r => setTimeout(r, 60)); return { an, run: document.getAnimations().filter(a => a.playState === 'running' && a.effect.target.closest('#tbox,#menuIn,#cardIn')).length }; });
    ok(r.an === 0 && r.run === 0, 'reduced motion: pages change at once and nothing in a panel moves by itself');
  }
  {
    const v = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8')).version; let notes = ''; try { notes = require('node:child_process').execFileSync('node', [path.join(ROOT, 'apps/shared/whatsnew.mjs'), v], { encoding: 'utf8' }); } catch (e) { }
    ok(/- \*\*New:\*\* |- \*\*Fixed:\*\* |- \*\*Better:\*\* |- \*\*Balance:\*\* /.test(notes), `the release notes for ${v} can be read from What's New`);
  }
  const errs = [...new Set(all.flatMap(p => p.errs))]; ok(!errs.length, 'no script errors ' + errs.join(' | '));
  console.log(`\n${good} passed, ${bad} failed`); await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
})();

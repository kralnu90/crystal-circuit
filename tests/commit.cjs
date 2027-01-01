// Tests for roll, then commit (1.32.0): nothing moves until MOVE, only movement cards in between, and a roll can't be taken back.
// Run from the repository root:  node tests/commit.cjs     (needs Playwright, e.g. `npm ci` in apps/desktop, and Google Chrome). SHOTS=<folder> keeps screenshots.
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

  let p = await open(SIZES.phone); const nap = `window.nap=ms=>new Promise(r=>setTimeout(r,ms))`; await p.evaluate(nap);
  const r = await p.evaluate(async () => {
    const o = {}, b = $('rollBtn'), m = () => G.m, c = id => ({ id }), hand = (...ids) => { m().ps.hand = ids.map(c); m().ps.plays = 0; m().ps.discUsed = false; hc.pl = null; };
    SET.dice = 'off'; applySet(); G.board.tiles.forEach(t => { if (t.kind === 'shop') t.kind = 'wild'; });
    let landed = []; fate = async () => { landed.push(G.m.pos); }; loreFind = async () => {}; restOfRound = async () => { G.busy = false; b.disabled = false; b.textContent = 'ROLL'; };
    const roll = async (x, y) => { rollDice = async () => [x, y]; await doRoll(); }, at = pos => { m().pos = pos; m().dist = 50; m().ps.mod = 0; landed = []; }, go = async () => { await nap(400); await doRoll(); };
    // nothing moves until MOVE
    hand('haste', 'pace', 'warp', 'ward', 'barrier'); at(3); await roll(2, 5); o.wait = [m().pos, b.textContent, b.disabled, G.busy].join(); o.saved = JSON.stringify(load().m.rolled);
    await doRoll(); o.dbl = m().pos; // straight after the roll: a double tap
    o.why = m().ps.hand.map(x => cardWhy(x) ? 0 : 1).join(''); G.sel = 3; o.bar = actBar(); ACT.cardDisc(); o.disc = m().ps.hand.length; G.sel = 4; await ACT.cardPlay(); o.ward = m().ps.hand.length;
    ACT.menu(); o.menu = !$('menu').classList.contains('hidden'); G.p.potion = 2; G.p.hp = 20; useItem('potion'); o.drank = G.p.potion; const gem = G.p.gems.find(g => gemFree(G.p, g) > 0); closeMenu();
    G.sel = 0; await ACT.cardPlay(); o.mod = m().ps.mod; o.fx = activeFx(m().ps).join(); await go(); o.end = [m().pos, m().dist, landed.join(), m().rolled, b.textContent].join('|');
    // cards before the roll still count; the biggest minus still moves one tile; Slow and Reverse wait for the move too
    hand('pace'); at(3); m().ps.mod = 3; await roll(1, 2); await go(); o.before = m().pos;
    hand(); at(3); m().ps.slow = 3; m().ps.mod = -2; await roll(1, 2); await go(); o.least = m().pos; at(9); m().ps.rev = true; await roll(1, 2); await go(); o.rev = m().pos;
    // Warp after the roll
    G.board.tiles[12].kind = 'shop'; const cardWas = card; card = async () => 'no'; hand('warp'); at(3); await roll(1, 2); G.sel = 0; await ACT.cardPlay(); await go(); card = cardWas; o.warp = m().pos; G.board.tiles[12].kind = 'wild';
    // doubles roll again, and commit again
    hand(); at(3); await roll(2, 2); o.d1 = b.textContent; await go(); o.d2 = [m().pos, b.textContent].join(); await roll(1, 2); await go(); o.d3 = m().pos;
    // closing the game with a roll waiting
    hand('haste', 'haste'); at(3); await roll(3, 4); G.sel = 0; await ACT.cardPlay(); o.cards = m().ps.hand.length; save(); G.m = null; setScene('title'); ACT.cont(); G.board.tiles.forEach(t => { if (t.kind === 'shop') t.kind = 'wild'; });
    o.back = [m().pos, JSON.stringify(m().rolled), m().ps.plays, m().ps.hand.length, b.textContent, diceReady()].join('|'); landed = []; await go(); o.backEnd = m().pos;
    return o; });
  ok(r.wait === '3,MOVE,false,false' && r.saved === '[2,5]', `after the roll you stay put, the button says MOVE, and the roll is saved (${r.wait} ${r.saved})`);
  ok(r.dbl === 3, 'a double tap on ROLL doesn\'t move you');
  ok(r.why === '11100' && r.disc === 5 && r.ward === 5 && !/Discard/.test(r.bar), `only movement cards can be played before the move, and nothing discarded (${r.why})`);
  ok(r.menu && r.drank === 1, 'the menu opens and a potion can be drunk');
  ok(r.mod === 3 && /This move \+3/.test(r.fx) && r.end === '13|60|13||ROLL', `Haste after a 7 moves you 10 (${r.end})`);
  ok(r.before === 9 && r.least === 4 && r.rev === 6, `cards from before the roll count, Slow never stops you dead, Reverse still goes backwards (${r.before}, ${r.least}, ${r.rev})`);
  ok(r.warp === 12, 'Warp after the roll goes to the merchant');
  ok(r.d1 === 'MOVE' && r.d2 === '7,ROLL AGAIN' && r.d3 === 10, `doubles: move, roll again, move (${r.d2}, ${r.d3})`);
  ok(r.back === '3|[3,4]|1|1|MOVE|false' && r.cards === 1 && r.backEnd === 13, `closing the game keeps the roll, the cards played and the hand (${r.back}, then ${r.backEnd})`);
  await p.context().close();

  await Promise.all(Object.entries(SIZES).map(async ([n, dev]) => {
    const p = await open(dev); await p.evaluate(nap);
    // the real thing, by button: roll, look, move. The light is on the rolled tile, and a card doesn't shift it
    await p.evaluate(() => { rollDice = async v => { await diceShow([3, 6], { v }); return [3, 6]; }; G.m.ps.hand = ['haste', 'ward', 'pace', 'barrier', 'skip'].map(id => ({ id })); hc.pl = null; fate = async () => {}; restOfRound = async () => { G.busy = false; }; });
    await p.locator('#rollBtn').click(); await p.waitForFunction(() => $('rollBtn').textContent === 'MOVE', null, { timeout: 9000 }); await p.waitForTimeout(500);
    const light = () => p.evaluate(() => { const [x, y, ts] = G.tokPos[0], t = G.board.tiles, k = (G.m.pos + 9) % G.board.n, d = t[G.m.pos], e = t[k], q = $('cv') || document.querySelector('canvas'), c = q.getContext('2d'), s = q.width / innerWidth, X = (x + (e.x - d.x) * ts) * s, Y = (y + (e.y - d.y) * ts) * s, px = c.getImageData(X - ts * s * .5, Y - ts * s * .5, ts * s, ts * s).data; let g = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 225 && px[i + 1] > 180 && px[i + 1] < 245 && px[i + 2] < 170) g++; return g; });
    const a = await light(); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `commit-${n}.png`) });
    await p.evaluate(() => { G.sel = 0; return ACT.cardPlay(); }); await p.waitForTimeout(400); const b = await light(); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `commit-${n}-haste.png`) });
    const from = await p.evaluate(() => G.m.pos); await p.locator('#rollBtn').click(); await p.waitForTimeout(3200); const to = await p.evaluate(() => [G.m.pos, G.board.n, $('rollBtn').scrollWidth <= $('rollBtn').clientWidth + 1]);
    ok(a > 40 && b > 40, `${n}: the rolled tile is lit, and still is after Haste (${a}, ${b} gold pixels)`); ok((to[0] - from + to[1]) % to[1] === 12 && to[2], `${n}: MOVE walks the roll plus the card (${(to[0] - from + to[1]) % to[1]} tiles)`);
    await p.context().close();
  }));
  ok(!errs.length, `no errors on the page ${errs.slice(0, 3)}`);
  await browser.close(); srv.close(); console.log(`\n${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();

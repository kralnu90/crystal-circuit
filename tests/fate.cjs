// Tests for the Fate Die (1.28.0): nothing gives the result away before it settles, every outcome does what it always did, and it keeps clear of your piece.
// Run from the repository root:  node tests/fate.cjs     (needs Playwright, e.g. `npm ci` in apps/desktop, and Google Chrome)
const path = require('node:path'), http = require('node:http'), fs = require('node:fs');
const { chromium } = require(require.resolve('playwright', { paths: [path.resolve(__dirname, '../apps/desktop'), __dirname] }));
const ROOT = path.resolve(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.ogg': 'audio/ogg' };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, SMALL = { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, DESK = { viewport: { width: 1366, height: 768 } }, BIG = { viewport: { width: 1920, height: 1080 } };
let bad = 0, good = 0;
const ok = (c, m) => { if (c) good++; else bad++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };

(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => srv.listen(0, r));
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  // A level 8 hero on a board, past the tutorials. Landing on a tile ends the turn at once, so a test can roll again and again.
  const open = async (dev, set = {}, extra = {}) => {
    const c = await browser.newContext({ ...dev, serviceWorkers: 'block', ...extra }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.route(/^https:/, r => r.abort());
    await p.addInitScript(s => localStorage.setItem('cc-settings', JSON.stringify(s)), { flk: 1, ...set });
    await p.goto(`http://localhost:${srv.address().port}/`);
    await p.waitForFunction(() => typeof SPL !== 'undefined' && (SPL.ready || !SPL.on), null, { timeout: 60000 }); await p.mouse.click(5, 5); await p.waitForTimeout(900);
    await p.evaluate(() => { G.p = newPlayer('lancer'); G.p.matches = 3; G.p.story = 99; G.p.storyV = 2; G.slot = 0; G.m = null; while (G.p.lvl < 8) gainExp(need(G.p.lvl)); save(); newMatch(BOARDS[1]); });
    await p.waitForTimeout(1200);
    await p.evaluate(() => { G.busy = true; window.fights = []; playerFight = async (s, t, m) => { fights.push([s.n, s.off]); return true; }; shopVisit = async () => {}; window.frames = n => new Promise(r => { const f = () => n-- > 0 ? requestAnimationFrame(f) : r(); f(); });
      const real = fateRoll; window.realRoll = real; window.wild = G.board.tiles.find(t => t.kind === 'wild');
      window.hurt = f => { const st = S(); G.p.hp = Math.round(st.maxhp * f); G.p.mp = Math.round(st.maxmp * f); };
      window.land = (n, notes) => { fateRoll = () => ({ n, notes: notes || [] }); window.done = false; return fate(wild).then(() => { window.done = true; }); };
      window.answer = async () => { while (!done) { const b = !$('card').classList.contains('hidden') && ($('cardIn').querySelector('.btns .gold') || $('cardIn').querySelector('.btns button')); if (b) { window.asked = $('cardIn').innerText.replace(/\s+/g, ' '); b.click(); } await new Promise(r => setTimeout(r, 15)); } };
      window.state = () => JSON.stringify([G.p.gil, G.p.hp, G.p.mp, G.p.exp, G.p.lvl, G.p.potion, G.p.ether, G.p.gems, G.p.accs, G.m.ps.hand.map(c => c.id), G.m.ps.curse, (G.m.chat || []).length, $('chatL').innerText, $('fdl').innerText]); });
    return p;
  };
  const wait = (p, ms) => p.waitForTimeout(ms);

  console.log('nothing gives it away early');
  {
    const p = await open(PHONE); const seen = [];
    for (let n = 1; n <= 12; n++) seen.push(await p.evaluate(async n => { hurt(.5); G.m.ps.curse = false; let calls = 0; const m0 = Math.random; const pr = land(n), a = state(); let leak = 0, why = '', fr = 0, shown = [], rungs = new Set();
      Math.random = () => { calls++; return m0(); }; while (FD.st === 'roll') { fr++; rungs.add(FD.rung); if (state() !== a || $('fdl').classList.contains('on')) { leak++; why = why || a + ' >> ' + state(); } if (FD.t < FD.T * .7) shown.push(fateTop(FD.q)); await new Promise(r => requestAnimationFrame(r)); if (FD.st === 'roll') calls = 0; } Math.random = m0;
      const at = { rung: FD.rung, line: $('fdl').innerText, changed: state() !== a }; await frames(2); const top = fateTop(FD.q); window.asked = ''; answer(); await pr; return { n, leak, why, fr, rungs: [...rungs].join(), at, top, early: shown.filter(x => x === n).length / shown.length, asked }; }, n));
    ok(seen.every(s => s.leak === 0 && s.rungs === 'wait' && s.fr > 20), `all 12 numbers: the same plain light, and nothing paid, lost, written or logged while it tumbles (${seen.reduce((a, s) => a + s.fr, 0)} frames watched) ${(seen.find(s => s.leak) || { why: '' }).why}`);
    ok(seen.every(s => s.at.changed && s.at.line && s.at.rung !== 'wait' && s.top === s.n), 'then the number, the aura and the line land in the same moment, and the die shows the number rolled');
    ok(seen.reduce((a, s) => a + s.early, 0) / 12 < .25, `the result isn't left facing you during the tumble (${Math.round(seen.reduce((a, s) => a + s.early, 0) / 12 * 100)}% of the time, by chance)`);
    ok(await p.evaluate(() => { const o = {}; for (const f of FGEO.F) o[f.num] = f.n; return Object.keys(o).length === 12 && [1, 2, 3, 4, 5, 6].every(n => vDot(o[n], o[13 - n]) < -.999) && FUP.every((q, n) => !n || fateTop(q) === n); }), 'a proper twelve-sided die: 1 to 12 once each, opposite sides add up to 13');
    const r = await p.evaluate(() => { const c = Array(13).fill(0), ps = { fate: 0, safe: false, hunt: false, buf: {} }; for (let i = 0; i < 24000; i++) c[realRoll(ps).n]++; return c.slice(1); }); ok(r.every(x => x > 1800 && x < 2200), `the odds are untouched: 24,000 rolls give ${Math.min(...r)} to ${Math.max(...r)} of each`);
    const q = await p.evaluate(async () => { SET.dice = 'off'; let bad = 0; fateRoll = realRoll; const f0 = fateShow; for (let i = 0; i < 40; i++) { hurt(.5); const x = rnd(1, 12); const pr = land(x); await frames(1); if (fateTop(FD.q) !== x || FD.n !== x) bad++; answer(); fateSkip(); await frames(1); FD.t = 9; await pr; await frames(2); FD.on = false; } SET.dice = 'full'; return bad; }); ok(q === 0, '40 random rolls in a row, all shown right'); ok(!p.errs.length, 'no script errors ' + p.errs); await p.close();
  }

  console.log('every outcome does what it always did');
  {
    const p = await open(PHONE, { speed: 'fast' }); const go = (n, o = {}) => p.evaluate(async ([n, o]) => { const st = S(); hurt(o.hp == null ? .5 : o.hp); if (o.mp != null) G.p.mp = o.mp; G.m.ps.curse = !!o.curse; G.m.first = o.first || 0; G.m.round = o.round || 1; if (o.cp != null) G.m.cp = o.cp; if (o.lose != null) G.p.hp = o.lose; G.m.chat = []; window.asked = ''; fights.length = 0; const b = { gil: G.p.gil, hp: G.p.hp, mp: G.p.mp, pots: G.p.potion + G.p.ether, hand: G.m.ps.hand.length, gems: G.p.gems.length + G.p.accs.length, exp: G.p.exp, lvl: G.p.lvl }; const pr = land(n, o.notes); while (FD.st === 'roll') await frames(1); const r = { rung: FD.rung, line: $('fdl').innerText }; answer(); await pr; const e = { gil: G.p.gil, hp: G.p.hp, mp: G.p.mp, pots: G.p.potion + G.p.ether, hand: G.m.ps.hand.length, gems: G.p.gems.length + G.p.accs.length, exp: G.p.exp, lvl: G.p.lvl }; r.d = Object.fromEntries(Object.keys(b).map(k => [k, e[k] - b[k]])); r.max = st.maxhp; r.asked = asked; r.fights = fights.slice(); r.log = G.m.chat.map(c => c.k + '|' + c.t); r.curse = G.m.ps.curse; G.m.cp = 0; return r; }, [n, o]);
    let r = await go(2); ok(r.rung === 'calm' && r.d.gil >= 55 && r.d.gil <= 75 && r.line === `Fate smiles: a pouch of ${r.d.gil} Kb.` && !r.asked, `2: "${r.line}"`);
    r = await go(3); ok(r.rung === 'calm' && r.d.hand === 1 && /one use\.$/.test(r.line), `3: "${r.line}"`);
    r = await go(5); ok(r.rung === 'calm' && r.d.pots === 1, `5: "${r.line}"`);
    r = await go(6); ok(r.rung === 'calm' && Math.abs(r.d.hp - r.max * .25) < 1.5 && r.d.mp > 0, `6: "${r.line}"`);
    r = await go(6, { hp: 1 }); ok(r.rung === 'none' && r.d.hp === 0 && r.line === "Fate doesn't shine upon you this time." && !r.asked, `6 at full health: "${r.line}"`);
    r = await go(6, { hp: 1, mp: 1 }); ok(r.rung === 'calm' && r.d.mp > 0, '6 with only MP missing still counts as a kindness');
    r = await go(7); ok(r.rung === 'hard' && r.d.hp === -Math.round(r.max * .15) && r.log[0].startsWith('hit|') && r.line === `Fate bites: a hidden snare, ${-r.d.hp} damage.`, `7: "${r.line}"`); r = await go(7, { lose: 5 }); ok(r.d.hp === -4, '7 can never finish you off'); r = await go(7, { lose: 1 }); ok(r.d.hp === 0 && r.rung === 'none', '7 with 1 HP left does nothing, and says so');
    r = await go(9); ok(r.rung === 'calm' && /^Wandering Merchant/.test(r.asked), `9: "${r.line}", then the merchant asks as before`);
    r = await go(10); ok(r.rung === 'calm' && (r.d.exp !== 0 || r.d.lvl > 0), `10: "${r.line}"`); r = await go(11); ok(r.rung === 'calm' && (r.d.gems === 1 || r.d.gil === 150), `11: "${r.line}"`);
    const F = [[1, 'even', 'Easy', -3], [4, 'hard', 'Normal', 0], [8, 'danger', 'Hard', 3], [12, 'deadly', 'Deadly', 5]];
    for (const [n, rung, name, off] of F) { r = await go(n); ok(r.rung === rung && r.line.includes(`${name} fight.`) && r.asked.includes(name) && /Fight!/.test(r.asked) && r.fights.length === 1 && r.fights[0][0] === name && r.fights[0][1] >= off, `${n}: "${r.line}" (${rung}), then the fight box and the fight`); ok(r.log.length === 1 && r.log[0] === 'you|' + r.line, '   one line in the log, not shown twice'); }
    r = await go(8, { curse: true }); ok(r.rung === 'deadly' && /Deadly/.test(r.line) && /Cursed!/.test(r.asked) && !r.curse, 'a cursed 8 is a Deadly fight, in flames, and the curse is spent');
    r = await go(12, { first: 1 }); ok(r.rung === 'hard' && /Normal/.test(r.line) && /goes easy/.test(r.asked), 'a first circuit still turns a 12 into a Normal fight, and the aura agrees');
    r = await go(8, { notes: ['Fate Shift +1'] }); ok(/Hard fight\.\s*Fate Shift \+1/.test(r.line), 'a card that touched the roll is named under the line');
    // the ladder against the real numbers
    const lad = await p.evaluate(() => { const o = [], l0 = G.p.lvl, n = { lvl: 0 }; for (const lv of [1, 2, 5, 8, 12, 16, 20, 25, 30]) { G.p.lvl = lv; const b = fateThreat(TIERS.normal, 0), t = k => fateThreat(TIERS[k], 0) / b; o.push([lv, t('easy'), t('hard'), t('boss')]); } G.p.lvl = 23; const ramp = ['easy', 'normal', 'hard', 'boss'].map(k => fateRung(k, 3, 1)); G.p.lvl = 30; const cp = [1, 2, 3, 4, 5].map(c => ['easy', 'normal', 'hard', 'boss'].map(k => fateRung(k, 2 * c, 1 + .1 * c)).join()); G.p.lvl = l0; return { o, ramp: ramp.join(), cp }; });
    ok(lad.o.every(([, e, h, d]) => e < .7 && h > 2.5 && d > 6 && d > h * 1.6), `measured danger, average Normal fight = 1: Easy ${Math.min(...lad.o.map(x => x[1])).toFixed(1)}-${Math.max(...lad.o.map(x => x[1])).toFixed(1)}, Hard ${Math.min(...lad.o.map(x => x[2])).toFixed(1)}-${Math.max(...lad.o.map(x => x[2])).toFixed(1)}, Deadly ${Math.min(...lad.o.map(x => x[3])).toFixed(1)}-${Math.max(...lad.o.map(x => x[3])).toFixed(1)}`);
    ok(lad.ramp === 'even,hard,danger,deadly', 'rounds 21 to 24 are tougher, but not by a whole step'); console.log('    Circuit+1 to +5 (Easy, Normal, Hard, Deadly): ' + lad.cp.join(' | ')); ok(lad.cp[0] === 'even,hard,danger,deadly' && lad.cp[4].split(',')[2] === 'deadly', 'Circuit+5 makes a Hard fight as dangerous as a Deadly one, and it burns');
    // story chapters and the Daily
    const st = await p.evaluate(async () => { const out = []; for (let ch = 0; ch < STORY.length; ch++) { if (STORY[ch].hall) continue; G.m.story = { ch, seen: {}, wins: 0, laps: 0 }; for (let n = 1; n <= 12; n++) { hurt(.5); const f = storyF(n) || FATE[n]; const pr = land(n); while (FD.st === 'roll') await frames(1); const w = f.t === 'fight' ? FTIER[f.tier] : f.t === 'trap' ? 'hard' : 'calm'; if (FD.rung !== w) out.push([ch, n, FD.rung, w]); answer(); await pr; } } G.m.story = null; return out; }); ok(!st.length, 'every number in every story chapter ' + JSON.stringify(st)); ok(!p.errs.length, 'no script errors ' + p.errs); await p.close();
    const d = await open(PHONE, { speed: 'fast' }); const same = await d.evaluate(async () => { const got = []; fateRoll = realRoll; for (let i = 0; i < 2; i++) { G.m = null; G.p.dayId = null; dailyStart(); await new Promise(r => setTimeout(r, 400)); G.busy = true; for (let k = 0; k < 3; k++) { const b = document.querySelector('#card:not(.hidden) .btns .gold, #card:not(.hidden) .btns button'); if (b) b.click(); } const row = []; for (const pos of [2, 5, 7]) { G.m.pos = pos; G.m.round = 3; hurt(.5); done = false; const want = seeded('fate|3|' + pos, () => realRoll({ fate: 0, buf: {} })).n; const pr = fate(G.board.tiles[pos]).then(() => { done = true; }); while (FD.st === 'roll') await frames(1); row.push(FD.n === want ? FD.n : 'x' + FD.n); answer(); await pr; await frames(3); } got.push(row.join()); } return got; }); ok(same[0] === same[1] && !same[0].includes('x'), `the Daily still gives everyone the same rolls (${same[0]})`); ok(!d.errs.length, 'no script errors ' + d.errs); await d.close();
  }

  console.log('Full, Quick, Off, reduced motion, taps and keys');
  {
    const time = async (set, extra, act) => { const p = await open(PHONE, set, extra || {}); const r = await p.evaluate(async () => { hurt(.5); const t0 = performance.now(); let roll = 0; const pr = land(2); while (FD.st === 'roll') { roll++; await frames(1); } const a = performance.now() - t0, k0 = FD.hits; await pr; return { settle: Math.round(a), total: Math.round(performance.now() - t0), roll, mode: diceMode(), calm: fdCalm(), hits: k0 }; }); r.errs = p.errs; await p.close(); return r; };
    let r = await time({}); ok(r.settle > 1100 && r.settle < 1500 && r.total < 3700 && r.hits >= 2, `Full: settles after ${r.settle} ms, gone after ${r.total} ms`); r = await time({ dice: 'quick' }); ok(r.settle > 500 && r.settle < 850, `Quick: settles after ${r.settle} ms, gone after ${r.total} ms`);
    r = await time({ dice: 'off' }); ok(r.settle < 160 && r.total > 1300, `Off: no tumble, the die and the line straight away (${r.settle} ms), gone after ${r.total} ms`); r = await time({}, { reducedMotion: 'reduce' }); ok(r.calm && r.mode === 'off' && r.settle < 160, 'reduced motion: no tumble, and the auras hold still'); r = await time({ sound: false }); ok(!r.errs.length, 'fine with the sound off');
    const p = await open(PHONE); const c = await p.context().newCDPSession(p); const tap = async (x, y) => { await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    const menu = await p.evaluate(() => { const r = [...document.querySelectorAll('#bottom button')].pop().getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await p.evaluate(() => { hurt(.5); window.T0 = performance.now(); land(12); }); await wait(p, 200); await tap(...menu); await wait(p, 60); let q = await p.evaluate(() => ({ st: FD.st, rung: FD.rung, menu: !$('menu').classList.contains('hidden') })); ok(q.st === 'set' && q.rung === 'deadly' && !q.menu, 'a tap anywhere settles it at once, and never presses what is underneath'); await wait(p, 400); await tap(195, 300); await p.waitForFunction(() => !$('card').classList.contains('hidden'), null, { timeout: 1500 }); ok(await p.evaluate(() => performance.now() - T0 < 1800), 'a second tap moves on to the fight box'); await p.evaluate(() => answer()); await wait(p, 300);
    await p.evaluate(() => { land(2); }); await wait(p, 150); await p.keyboard.press('Enter'); await wait(p, 40); ok(await p.evaluate(() => FD.st === 'set' && !chatOpen()), 'the roll key does the same');
    await p.waitForFunction(() => done && !FD.on); q = await p.evaluate(async () => { const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; hurt(.5); const t0 = performance.now(), g = G.p.gil; await land(2); const t = performance.now() - t0; window.requestAnimationFrame = raf; requestAnimationFrame(frame); return { t, paid: G.p.gil > g }; }); ok(q.paid && q.t < 10500, `if the page is hidden the turn still finishes (${(q.t / 1000).toFixed(0)} s)`); ok(!p.errs.length, 'no script errors ' + p.errs); await p.close();
  }

  console.log('where it sits: every tile of every board');
  for (const [name, dev] of [['phone', PHONE], ['small phone', SMALL], ['desktop', DESK], ['big screen', BIG]]) {
    const p = await open(dev); const q = await p.evaluate(async () => { let n = 0, over = 0, off = 0, line = 0; const worst = []; for (let b = 0; b < BOARDS.length; b++) { G.board = buildBoard(BOARDS[b]); G.m.def = BOARDS[b]; await frames(2); for (let i = 0; i < G.board.n; i++) { G.m.pos = i; const t = G.board.tiles[i]; G.toks[0] = { x: t.x, y: t.y }; await frames(1); fatePlace(); const R = FD.R, [x, y, s] = G.tokPos[0]; n++; const dx = Math.max(0, Math.abs(FD.x - x) - s * .4), dy = Math.max(0, Math.abs(FD.y - (y - s * .2)) - s * .5); if (Math.hypot(dx, dy) < R * 1.02) { over++; worst.push([b, i]); }
        const z = WIDE.on ? WIDE.z : 1, lw = 130 * z, lh = 40 * z, ly = FD.ab ? FD.y - R * 1.45 - lh : FD.y + R * 1.3, lx = Math.min(innerWidth - lw - 8, Math.max(lw + 8, FD.x)); if (Math.abs(lx - x) < lw + s * .3 && y + s * .2 > ly && y - s * .6 < ly + lh) line++; if (FD.x - R < 0 || FD.x + R > innerWidth || Math.min(ly, FD.y - R) < (WIDE.on ? 60 : 150) || Math.max(ly + lh, FD.y + R) > (WIDE.on ? innerHeight : $('plays').getBoundingClientRect().top + 4)) off++; } } return { n, over, off, line, worst: worst.slice(0, 4), R: FD.R }; });
    ok(q.over === 0 && q.off === 0 && q.line === 0, `${name}: ${q.n} tiles, never over your piece (die ${q.over}, line ${q.line}), always on the board (${q.off} off) ${q.over ? JSON.stringify(q.worst) : ''}`); await p.close();
  }

  await browser.close(); srv.close(); console.log(`${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

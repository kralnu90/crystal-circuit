// Tests for the crystal dice (1.27.0): the throw never changes the numbers, the dice always show them, and Full / Quick / Off all work.
// Run from the repository root:  node tests/dice.cjs     (needs Playwright, e.g. `npm ci` in apps/desktop, and Google Chrome)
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
    // Pointer events exactly as a finger or mouse makes them, with exact times, so the speed is known.
    await p.evaluate(() => {
      window.throwDice = (vx, vy, type = 'touch', n = 8) => new Promise(res => { const el = $('dice'), b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, t0 = performance.now(); let i = 0;
        const f = (t, X, Y, tm) => { const e = new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, pointerType: type, button: 0, buttons: 1, clientX: X, clientY: Y }); Object.defineProperty(e, 'timeStamp', { value: tm }); (t === 'pointerdown' ? el : document).dispatchEvent(e); };
        f('pointerdown', x, y, t0); const go = () => { i++; const t = t0 + i * 14; f('pointermove', x + vx * i * .014, y + vy * i * .014, t); if (i < n) setTimeout(go, 14); else { f('pointerup', x + vx * i * .014, y + vy * i * .014, t + 2); res(); } }; setTimeout(go, 14); });
      window.holdDice = (dx, dy) => new Promise(res => { const el = $('dice'), b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; const f = (t, X, Y) => (t === 'pointerdown' ? el : document).dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', button: 0, clientX: X, clientY: Y }));
        f('pointerdown', x, y); f('pointermove', x + dx / 2, y + dy / 2); setTimeout(() => f('pointermove', x + dx, y + dy), 40); setTimeout(() => { window.heldAt = DICE.st; f('pointermove', x + dx, y + dy); }, 260); setTimeout(() => { f('pointerup', x + dx, y + dy); res(); }, 320); }); // picked up, held still, put down
      window.tapDice = () => { const el = $('dice'), b = el.getBoundingClientRect(); for (const t of ['pointerdown', 'pointerup']) (t === 'pointerdown' ? el : document).dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', button: 0, clientX: b.left + 30, clientY: b.top + 30 })); };
    });
    return p;
  };

  console.log('the throw never reaches the numbers');
  {
    const p = await open(PHONE);
    const r = await p.evaluate(() => { // 6,000 tumbles: every pair of numbers, throws of every speed and direction, from inside and outside the board, on boards of every size
      const out = { wrong: 0, outside: 0, touching: 0, longest: 0, shortest: 9, quickLongest: 0, drew: 0, frames: 0 }; const real = Math.random; let calls = 0;
      let seed = 5; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, q = () => qAx(R() - .5, R() - .5, R() - .5, R() * 6);
      Math.random = () => { calls++; return real(); };
      for (let i = 0; i < 6000; i++) { const want = [i % 6 + 1, Math.floor(i / 6) % 6 + 1], quick = i % 4 === 0, S = [{ a: { x: 4, y: 184, w: 382, h: 404 }, s: 53, W: 390, H: 844 }, { a: { x: 4, y: 184, w: 352, h: 200 }, s: 49, W: 360, H: 640 }, { a: { x: 350, y: 96, w: 516, h: 642 }, s: 62, W: 1366, H: 768 }][i % 3];
        const sp = R() * 7000, a = R() * 6.283, from = [0, 1].map(k => ({ x: R() * S.W, y: R() * S.H, z: R() * 30, q: q() })); if (R() < .5) { from[1].x = from[0].x + S.s; from[1].y = from[0].y; }
        const L = dicePlan(want, from, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp }, S.a, S.s, quick), e = L.f.map(f => f[f.length - 1]);
        if (dieTop(e[0].q) !== want[0] || dieTop(e[1].q) !== want[1]) out.wrong++;
        const m = S.s * .7; if (e.some(d => d.x < S.a.x + m || d.x > S.a.x + S.a.w - m || d.y < S.a.y + m || d.y > S.a.y + S.a.h - m || d.z > 0)) out.outside++;
        if (Math.hypot(e[0].x - e[1].x, e[0].y - e[1].y) < S.s * 1.2) out.touching++;
        if (quick) out.quickLongest = Math.max(out.quickLongest, L.T); else { out.longest = Math.max(out.longest, L.T); out.shortest = Math.min(out.shortest, L.T); } }
      Math.random = real; out.drew = calls; return out; });
    ok(r.wrong === 0, `6,000 tumbles, every one shows the numbers it was given (${r.wrong} wrong)`);
    ok(r.outside === 0, `the dice always stop flat and on the board (${r.outside} didn't)`);
    ok(r.touching === 0, `and never on top of each other (${r.touching} did)`);
    ok(r.drew === 0, 'the tumble never uses the game\'s own random numbers');
    ok(r.longest <= 2.31 && r.quickLongest <= .96, `longest tumble ${r.longest.toFixed(2)} s, shortest ${r.shortest.toFixed(2)} s, longest quick one ${r.quickLongest.toFixed(2)} s`);

    await p.close();

    // The real thing: the same luck with seven very different throws. The numbers must be the same, and be picked before the dice move.
    for (const [n, go] of [['soft flick', () => throwDice(-60, -420)], ['hard flick', () => throwDice(300, -4200)], ['sideways', () => throwDice(1800, -200)], ['downwards', () => throwDice(100, 1500)], ['tap', () => tapDice()], ['ROLL button', () => $('rollBtn').click()], ['roll key', () => dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))]]) {
      const p = await open(PHONE);
      const g = await p.evaluate(async src => {
        const real = Math.random, luck = [.7, .2]; let before = null; // 5 and 2
        Math.random = () => { if (luck.length) { before = DICE.st; return luck.shift(); } return real(); };
        return new Promise(res => { const w = setInterval(() => { if (DICE.label) { clearInterval(w); res({ n: DICE.mine.join(), up: DICE.d.map(d => dieTop(d.q)).join(), text: DICE.label.a + DICE.label.b, before, left: luck.length }); } }, 5); eval('(' + src + ')')(); }); }, go.toString());
      ok(g.n === '5,2' && g.up === '5,2' && g.text === '5 + 2 = 7' && g.left === 0 && g.before !== 'run', `${n}: ${g.text}, the dice show ${g.up.replace(',', ' and ')}, picked before they moved`);
      await p.close();
    }
  }

  console.log('fair dice');
  {
    const p = await open(PHONE, { dice: 'off' });
    const r = await p.evaluate(async () => { const c = Array(37).fill(0), N = 36000; for (let i = 0; i < N; i++) { const [a, b] = [rnd(1, 6), rnd(1, 6)]; c[(a - 1) * 6 + b]++; } const e = N / 36; return c.slice(1).reduce((t, x) => t + (x - e) ** 2 / e, 0); });
    ok(r < 85, `36,000 rolls: every pair comes up as often as it should (chi-square ${r.toFixed(1)}, limit 85)`);
    const src = await p.evaluate(() => rollDice.toString()); ok(/const n=\[rnd\(1,6\),rnd\(1,6\)\];await diceShow\(n,\{v\}\);return n/.test(src), 'rollDice picks the numbers first and returns those same numbers');
    await p.close();
  }

  console.log('Full, Quick and Off');
  const roll = (p, go) => p.evaluate(async src => { const t0 = performance.now(), d0 = G.m.dist; let t1 = 0, tumbled = false, moved = 0, pressed = 0, waited = false, total = false, sum = ''; eval('(' + src + ')')();
    await new Promise(res => { const w = setInterval(() => { if (DICE.st === 'run') tumbled = true; if (DICE.label && !t1) { t1 = performance.now(); total = G.m.dist === d0; sum = $('dsum').textContent; } if (!pressed && $('rollBtn').textContent === 'MOVE' && !G.busy) { pressed = performance.now(); setTimeout(() => { waited = G.m.dist === d0; $('rollBtn').click(); }, 450); } if (G.m.dist !== d0) { moved = performance.now(); clearInterval(w); res(); } }, 4); });
    return { read: Math.round(t1 - t0), move: Math.round(moved - t1), tumbled, total: total && waited, up: DICE.d.map(d => d.n), n: DICE.mine, sum, msg: [...document.querySelectorAll('#chatL .you:not(.out)')].map(e => e.textContent).join() + (+$('toast').style.opacity ? $('toast').textContent : '') }; }, go.toString());
  for (const [name, set, dev, go, want] of [['Full, flick', { dice: 'full' }, PHONE, () => throwDice(-200, -2000), { tumble: true, max: 2600 }], ['Full, tap', { dice: 'full' }, PHONE, () => tapDice(), { tumble: true, max: 750 }], ['Full, mouse on a desktop', { dice: 'full' }, DESK, () => throwDice(-1800, -900, 'mouse'), { tumble: true, max: 2600 }], ['Full, big screen', { dice: 'full' }, BIG, () => throwDice(-1800, -900, 'mouse'), { tumble: true, max: 2600 }], ['Full, small phone', { dice: 'full' }, SMALL, () => throwDice(0, -1800), { tumble: true, max: 2600 }],
    ['Quick, flick', { dice: 'quick' }, PHONE, () => throwDice(-200, -2000), { tumble: true, max: 900 }], ['Off, tap', { dice: 'off' }, PHONE, () => tapDice(), { tumble: false, max: 80 }], ['Off, flick', { dice: 'off' }, PHONE, () => throwDice(0, -1500), { tumble: false, max: 250 }], ['muted', { dice: 'full', sound: false }, PHONE, () => throwDice(0, -1500), { tumble: true, max: 2600 }], ['old settings, no dice choice', {}, PHONE, () => throwDice(0, -1500), { tumble: true, max: 2600 }]]) {
    const p = await open(dev, set), r = await roll(p, go); ok(r.tumbled === want.tumble && r.read <= want.max && r.total && r.move >= 250 && r.up.join() === r.n.join() && r.sum === `${r.n[0]} + ${r.n[1]} = ${r.n[0] + r.n[1]}` && !r.msg && !p.errs.length, `${name}: ${want.tumble ? 'tumbles' : 'no tumble'}, readable after ${r.read} ms, piece moves ${r.move} ms later, "${r.sum}" by the dice only${r.msg ? ' BUT ALSO ' + r.msg : ''} ${p.errs.join()}`); await p.close(); }
  { const p = await open(PHONE, {}, { reducedMotion: 'reduce' }); ok(await p.evaluate(() => diceMode()) === 'off', 'a device that asks for less motion starts with Off'); await p.evaluate(() => ACT.setTog('dice')); ok(await p.evaluate(() => diceMode() === 'full' && JSON.parse(localStorage.getItem('cc-settings')).dice === 'full'), 'but the player can still choose Full, and it is remembered');
    const seq = await p.evaluate(() => [1, 2, 3].map(() => { ACT.setTog('dice'); return diceMode(); }).join()); ok(seq === 'quick,off,full', `the setting goes round ${seq}`); await p.close(); }

  { // the chat line is only for what a card changed
    const p = await open(PHONE, { dice: 'off' }); const r = await p.evaluate(async () => { G.m.ps.mod = 3; tapDice(); await new Promise(r => setTimeout(r, 700)); $('rollBtn').click(); await new Promise(r => setTimeout(r, 120)); const mine = $('chatL').querySelector('.you:not(.out)').textContent, n = DICE.mine[0] + DICE.mine[1] + 3; await new Promise(r => setTimeout(r, 200)); return { mine, n }; });
    ok(r.mine === `+3 - moving ${r.n}`, `a card that changes the move is still explained: "${r.mine}"`); await p.close();
  }

  console.log('hands off when it should be');
  {
    const p = await open(PHONE);
    let r = await p.evaluate(async () => { const d0 = G.m.dist, y0 = scrollY; await holdDice(30, -45); await new Promise(r => setTimeout(r, 700)); return { st: DICE.st, held: heldAt, busy: G.busy, moved: G.m.dist !== d0 || scrollY !== y0, touch: getComputedStyle($('dice')).touchAction }; });
    ok(r.held === 'held' && r.st === 'rest' && !r.busy && !r.moved, 'picked up and put back: nothing is rolled'); ok(r.touch === 'none', 'a flick can\'t scroll the page');
    r = await p.evaluate(async () => { openMenu('hub'); await throwDice(0, -1500); const a = G.busy; closeMenu(); return { a, st: DICE.st }; }); ok(!r.a && r.st === 'rest', 'no throwing with the menu open');
    r = await p.evaluate(async () => { G.busy = true; await throwDice(0, -1500); const st = DICE.st; G.busy = false; return st + (G.m.dist || ''); }); ok(r === 'rest', 'no throwing when it isn\'t your turn');
    r = await p.evaluate(async () => { const b = $('dice').getBoundingClientRect(); return [b.width, b.height]; }); ok(r[0] >= 100 && r[1] >= 60, `the place to press is ${r.map(Math.round).join(' x ')} px`);
    await p.close();
  }

  console.log('a real mouse and a real finger');
  {
    let p = await open(DESK); const at = () => p.evaluate(() => { const r = $('dice').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    let [x, y] = await at(); await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i < 8; i++) await p.mouse.move(x - i * 40, y - i * 30); await p.mouse.up(); await p.waitForTimeout(60);
    ok(await p.evaluate(() => DICE.st === 'run' && G.busy), 'a mouse can flick them'); await p.close();
    p = await open(DESK); [x, y] = await at(); await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i < 8; i++) await p.mouse.move(x + i * 90, y - i * 20); await p.mouse.up(); await p.waitForTimeout(60);
    ok(await p.evaluate(() => DICE.st !== 'held' && !DG), 'letting go outside the window still lets go of the dice'); await p.close();
    p = await open(PHONE); [x, y] = await at(); const c = await p.context().newCDPSession(p), touch = (type, X, Y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: X, y: Y }] });
    await touch('touchStart', x, y); for (let i = 1; i < 8; i++) await touch('touchMove', x - i * 4, y - i * 36); await touch('touchEnd'); await p.waitForTimeout(60);
    ok(await p.evaluate(() => DICE.st === 'run' && G.busy && scrollY === 0), 'a finger can flick them'); await p.close();
  }

  console.log('rivals');
  {
    const p = await open(PHONE);
    const r = await p.evaluate(async () => { const out = []; for (const mode of ['full', 'quick', 'off']) { SET.dice = mode; for (let i = 0; i < 3; i++) { HUR = RIVPACE; G.rivT = 1; G.busy = true; const t = performance.now(); let run = false; const w = setInterval(() => { if (DICE.st === 'run') run = true; }, 4); await diceShow([i + 1, 6 - i], { riv: G.m.riv[i] }); clearInterval(w); out.push({ mode, ms: performance.now() - t, run, col: DICE.pal.text === G.m.riv[i].col, up: DICE.d.map(d => dieTop(d.q)).join() === [i + 1, 6 - i].join() }); await diceHome(100); await new Promise(r => setTimeout(r, 200)); } }
      SET.dice = 'full'; HUR = RUSH; const t = performance.now(); await diceShow([2, 2], { riv: G.m.riv[0] }); const rush = performance.now() - t; HUR = 1; G.rivT = 0; G.busy = false; await new Promise(r => setTimeout(r, 400)); return { out, rush, mine: DICE.pal.text, shows: DICE.d.map(d => d.n).join() === DICE.mine.join() }; });
    ok(r.out.every(o => o.col && o.up), 'each rival rolls in their own colour, and the dice show their numbers');
    ok(r.out.filter(o => o.mode !== 'off').every(o => o.run && o.ms < 600), `rivals always roll quick, whatever your setting (${r.out.filter(o => o.mode !== 'off').map(o => Math.round(o.ms)).join(', ')} ms)`);
    ok(r.out.filter(o => o.mode === 'off').every(o => !o.run && o.ms < 40), 'Off turns theirs off too'); ok(r.rush < 40, 'SPEED UP skips the tumble');
    ok(r.mine === '#FFD66D' && r.shows, 'then your own gold dice come back, showing your last roll'); await p.close();
  }

  console.log('a hidden page never leaves the turn stuck');
  { const p = await open(PHONE); const r = await p.evaluate(async () => { const R = requestAnimationFrame; window.requestAnimationFrame = () => 0; await new Promise(r => setTimeout(r, 60)); const t = performance.now(); await diceShow([3, 4], { v: { vx: 0, vy: -900 } }); const ms = performance.now() - t; window.requestAnimationFrame = R; requestAnimationFrame(frame); return { ms, up: DICE.d.map(d => dieTop(d.q)).join() }; }); ok(r.up === '3,4' && r.ms < 4500, `with drawing stopped, the roll still finishes (${Math.round(r.ms)} ms)`); await p.close(); }

  await browser.close(); srv.close();
  console.log(`\n${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

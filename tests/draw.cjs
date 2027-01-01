// Tests for drawing your own board (1.30.0): by finger, mouse and keys; no gaps, no crossing, closing only when it's a board;
// the code and the grid always agree; old custom boards still load and play.
// Run from the repository root:  node tests/draw.cjs     (needs Playwright, e.g. `npm ci` in apps/desktop, and Google Chrome)
const path = require('node:path'), http = require('node:http'), fs = require('node:fs');
const { chromium } = require(require.resolve('playwright', { paths: [path.resolve(__dirname, '../apps/desktop'), __dirname] }));
const ROOT = path.resolve(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const touch = (w, h) => ({ viewport: { width: w, height: h }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
const PHONE = touch(390, 844), SMALL = touch(360, 640), DESK = { viewport: { width: 1366, height: 768 } }, BIG = { viewport: { width: 1920, height: 1080 } };
const FONTS = `@font-face{font-family:Cinzel;font-weight:600 700;src:url(/apps/shared/fonts/Cinzel.woff2)}@font-face{font-family:Signika;font-weight:300 700;src:url(/apps/shared/fonts/Signika.woff2)}`;
let bad = 0, good = 0;
const ok = (c, m) => { if (c) good++; else bad++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };

(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => srv.listen(0, r)); const URL0 = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const all = [];
  const ready = async p => { await p.waitForFunction(() => typeof SPL !== 'undefined' && (SPL.ready || !SPL.on), null, { timeout: 60000 }); await p.mouse.click(5, 5); await p.waitForTimeout(900); };
  const open = async (dev, extra = {}) => {
    const c = await browser.newContext({ ...dev, serviceWorkers: 'block', ...extra }), p = await c.newPage(); p.errs = []; all.push(p); p.on('pageerror', e => p.errs.push(e.message)); p.desk = !dev.hasTouch;
    await p.route(/^https:/, r => /fonts\.googleapis/.test(r.request().url()) ? r.fulfill({ contentType: 'text/css', body: FONTS.replace(/url\(/g, `url(${URL0}`) }) : r.abort());
    await p.goto(URL0 + '/'); await ready(p); p.cdp = await c.newCDPSession(p);
    await p.evaluate(() => { G.p = newPlayer('warrior'); G.p.matches = 3; G.p.story = 99; G.p.storyV = 2; G.slot = 0; G.m = null; save(); });
    await draw(p); return p;
  };
  const draw = async p => { await p.evaluate(() => {
    ACT.view('custom'); window.at = (x, y) => { const r = $('cbC').getBoundingClientRect(); return [r.left + (x + .5) * r.width / CB.size, r.top + (y + .5) * r.height / CB.size]; };
    window.st = () => ({ n: CB.pts.length, code: cbCode(CB.pts, CB.closed), closed: CB.closed, size: CB.size, say: $('cmsg').textContent, go: $('cgo').textContent, off: $('cgo').disabled, box: $('cpath').value, glow: $('cbS').className === 'go', big: !!CB.big });
    // what must be true of any path, whatever was done to it: in the grid, every tile next to the last, none twice
    window.sound = () => CB.pts.every((q, i) => q[0] >= 0 && q[1] >= 0 && q[0] < CB.size && q[1] < CB.size && (!i || cbNext(q, CB.pts[i - 1]))) && new Set(CB.pts.map(String)).size === CB.pts.length && CB.pts.length <= 120;
    window.blank = z => { CB.size = z || 20; CB.pts = cbPlace([[0, 0]], CB.size); CB.closed = false; CB.big = null; CB.err = ''; CB.note = ''; CB.hist = []; cbShow(); };
  }); await p.waitForTimeout(150); };
  const st = p => p.evaluate(() => st());
  const press = async (p, t, q) => p.desk ? (t === 'down' ? (await p.mouse.move(...q), p.mouse.down()) : t === 'move' ? p.mouse.move(...q) : p.mouse.up()) : p.cdp.send('Input.dispatchTouchEvent', { type: { down: 'touchStart', move: 'touchMove', up: 'touchEnd' }[t], touchPoints: t === 'up' ? [] : [{ x: q[0], y: q[1] }] });
  // a drag through the middles of these squares, with this many readings between each
  const drag = async (p, cells, steps = 5, off = [0, 0]) => { const P = []; for (const c of cells) P.push((await p.evaluate(c => at(...c), c)).map((v, i) => v + off[i])); await press(p, 'down', P[0]); for (let k = 1; k < P.length; k++) for (let i = 1; i <= steps; i++) await press(p, 'move', P[k].map((v, j) => P[k - 1][j] + (v - P[k - 1][j]) * i / steps)); await press(p, 'up'); await p.waitForTimeout(60); };
  const tap = async (p, x, y) => { const q = await p.evaluate(c => at(...c), [x, y]); if (p.desk) await p.mouse.click(...q); else { await press(p, 'down', q); await press(p, 'up'); } await p.waitForTimeout(60); };

  for (const [name, dev] of [['a finger on a phone', PHONE], ['a mouse on a desktop', DESK]]) {
    console.log(name);
    const p = await open(dev); let s = await st(p);
    ok(s.n === 1 && s.size === 20 && s.off && !s.glow && await p.evaluate(() => CB.pts[0].join() === '10,10'), 'opens on an empty Grand grid, the start near the centre, nothing to play yet');
    await drag(p, [[10, 10], [15, 10], [15, 14]]); s = await st(p); ok(s.code === 'R5 D4' && s.n === 10 && /2 more tiles/.test(s.say) && s.off, `a drag lays the path: ${s.code}, "${s.say}"`);
    await drag(p, [[15, 14], [15, 12]]); s = await st(p); ok(s.code === 'R5 D2', `dragging back over it rubs it out to there: ${s.code}`);
    await drag(p, [[15, 12], [15, 10], [12, 10]], 1); s = await st(p); ok(s.code === 'R2', `a fast drag back round a corner does too: ${s.code}`);
    await tap(p, 12, 11); s = await st(p); ok(s.code === 'R2 D1', `tapping next to the head adds one: ${s.code}`);
    await p.click('#cbU'); s = await st(p); ok(s.code === 'R2', 'Undo takes back the tap');
    await p.click('#cbX'); s = await st(p); ok(s.n === 1 && s.box === '', 'Clear empties the grid without asking'); await p.click('#cbU'); s = await st(p); ok(s.code === 'R2', 'and Undo brings it back');
    await p.evaluate(() => blank()); await drag(p, [[10, 10], [16, 10], [16, 15], [9, 15], [9, 10]]); s = await st(p); ok(s.n === 24 && s.glow && !s.closed && s.go === 'Close the circuit' && /Tap the start/.test(s.say), `next to the start with enough tiles, the start glows: "${s.say}"`);
    await tap(p, 10, 10); s = await st(p); ok(s.closed && s.go === 'Play this board' && !s.off && s.box === 'R6 D5 L7 U5 R1', `a tap on it closes the circuit and Play opens (${s.box})`);
    await p.click('#cbU'); s = await st(p); ok(!s.closed && s.glow, 'Undo opens it again');
    await drag(p, [[9, 10], [9, 12]]); s = await st(p); ok(!s.glow && s.off, 'rubbing some out stops the glow'); await drag(p, [[9, 12], [9, 10], [10, 10]]); s = await st(p); ok(s.closed, 'carrying the line on into the glowing start closes it too');
    await p.evaluate(() => blank()); await drag(p, [[10, 10], [12, 10], [12, 12], [10, 12], [10, 11]]); s = await st(p); ok(s.n === 8 && !s.glow && /Too short/.test(s.say) && /4 more/.test(s.say), `a loop of 8 can't close: "${s.say}"`); await tap(p, 10, 10); s = await st(p); ok(!s.closed && s.n === 8, 'and tapping the start does nothing');
    await p.evaluate(() => blank()); await drag(p, [[10, 10], [14, 10], [14, 14], [7, 14], [7, 12], [12, 12], [12, 7]], 8); s = await st(p); const w = await p.evaluate(() => ({ s: sound(), h: cbHead().join() })); ok(w.s && !/12,(9|8|7)$/.test(w.h), `dragging across your own path stops at it: the head waits at ${w.h}`);
    // random scribbles: whatever the finger does, the path stays a path
    const r = await p.evaluate(async touch => { const C = $('cbC'), fire = (n, x, y) => C.dispatchEvent(new PointerEvent(n, { pointerId: 5, pointerType: touch ? 'touch' : 'mouse', clientX: x, clientY: y, bubbles: true, cancelable: true })); C.setPointerCapture = () => {}; let bad = 0, gaps = 0, most = 0;
      for (const z of [12, 20, 32]) for (let k = 0; k < 60; k++) { if (k % 6 === 0) blank(z); const b = C.getBoundingClientRect(), R = () => [b.left + Math.random() * b.width, b.top + Math.random() * b.height]; let q = k % 2 ? at(...cbHead()) : R(); fire('pointerdown', ...q); for (let i = 0; i < 12; i++) fire('pointermove', ...R()); fire('pointerup', ...R()); if (!sound()) bad++; if ($('cpath').value !== cbCode(CB.pts, CB.closed)) gaps++; if (CB.closed && !customCheck(cbCode(CB.pts, true)).ok) bad++; most = Math.max(most, CB.pts.length); } return { bad, gaps, most }; }, !!dev.hasTouch);
    ok(!r.bad && !r.gaps && r.most > 60, `180 wild scribbles on all three sizes: no gaps, no crossings, never over 120, the code always matches (longest ${r.most})`);
    const d = await p.evaluate(() => { const out = []; for (const z of [12, 20, 32]) { blank(z); CB.pts = [[1, 1]]; cbFollow(z - .5, z * .7, .6); out.push(sound() && cbHead()[0] === z - 1 && CB.pts.length === z - 1 + cbHead()[1] - 1); } return out; }); ok(d.every(Boolean), 'one long diagonal jump becomes steps, with nothing missing and nothing doubled');
    await p.context().close();
  }

  console.log('keys');
  {
    const p = await open(DESK), key = async (...k) => { for (const q of k) await p.keyboard.press(q); }; const R = (k, n) => Array(n).fill(k);
    await key(...R('ArrowRight', 4), ...R('ArrowDown', 3), 'ArrowUp'); let s = await st(p); ok(s.code === 'R4 D2', `arrows draw, and going back takes back: ${s.code}`);
    await key('ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowUp'); s = await st(p); const b4 = s.code; await key('ArrowUp'); s = await st(p); ok(s.code === b4 && /taken/.test(s.say), `a key won't enter a taken tile: "${s.say}"`);
    await p.evaluate(() => blank()); await key(...R('ArrowRight', 5), ...R('ArrowDown', 3), ...R('ArrowLeft', 5), ...R('ArrowUp', 2)); s = await st(p); ok(s.glow, 'it glows by keyboard too'); await key('ArrowUp'); s = await st(p); ok(s.closed, 'an arrow into the start closes it');
    await key('Backspace'); s = await st(p); ok(!s.closed, 'Backspace undoes'); await p.evaluate(() => $('cbC').focus()); await key('Enter'); s = await st(p); ok(s.closed && await p.evaluate(() => G.scene === 'title'), 'Enter closes it'); await key('Enter'); await p.waitForTimeout(600); ok(await p.evaluate(() => G.scene === 'board' && G.board.n === 16 && G.m.def.n === 'Custom Board'), 'and Enter again plays it');
    await p.evaluate(() => { G.m = null; setScene('title'); G.view = 'custom'; renderTitle(); blank(); $('cbA').open = true; $('cpath').focus(); }); await key('ArrowLeft', 'ArrowRight'); ok((await st(p)).n === 1, 'arrows in the code box move the cursor, not the path');
    await p.evaluate(() => { ACT.view('circuit'); document.querySelector('#tbox button').focus(); }); await key('ArrowDown'); ok(await p.evaluate(() => document.activeElement.tagName === 'BUTTON' && CB.pts.length === 1), 'on other screens the arrows still move around the menu');
  }

  console.log('the code behind it');
  {
    const p = await open(PHONE);
    const r = await p.evaluate(() => { const out = { n: 0, bad: [] }; const fromBox = v => { $('cpath').value = v; $('cpath').dispatchEvent(new Event('input')); };
      const rnd = z => { for (;;) { blank(z); for (let i = 0; i < 400 && !(cbCanClose() && Math.random() < .5); i++) { const o = Object.values(CBD).filter(d => { const h = cbHead(); const x = h[0] + d[0], y = h[1] + d[1]; return x >= 0 && y >= 0 && x < z && y < z && cbAt(x, y) < 0; }); if (!o.length || CB.pts.length >= 119) break; cbStep(...o[Math.floor(Math.random() * o.length)]); } if (cbCanClose()) { cbClose(); return; } } };
      for (let k = 0; k < 60; k++) { rnd([12, 20, 32][k % 3]); const code = cbCode(CB.pts, true), rel = JSON.stringify(CB.pts.map(q => [q[0] - CB.pts[0][0], q[1] - CB.pts[0][1]])), pl = JSON.stringify(parsePath(code).pts); blank(); fromBox(code); const back = JSON.stringify(CB.pts.map(q => [q[0] - CB.pts[0][0], q[1] - CB.pts[0][1]])); out.n++; if (!customCheck(code).ok || rel !== back || rel !== pl || cbCode(CB.pts, CB.closed) !== code || !CB.closed) out.bad.push(code); const T = buildBoard({ path: code }).tiles, Q = cbGems(); if (T.some((t, i) => t.kind !== Q[i].kind || t.biome !== Q[i].biome)) out.bad.push('tiles ' + code); } return out; });
    ok(r.n === 60 && !r.bad.length, `60 drawn boards: to code, pasted back, the same board every time, and the merchants and regions shown are the ones you play ${r.bad[0] || ''}`);
    const x = await p.evaluate(() => { const o = {}; blank(32); CB.pts = [[0, 0]]; for (let i = 0; i < 31; i++) cbStep(1, 0); cbStep(0, 1); for (let i = 0; i < 31; i++) cbStep(-1, 0); o.split = cbCode(CB.pts); o.ok = customCheck(o.split).ok; const t = $('cpath'), put = v => { t.value = v; t.dispatchEvent(new Event('input')); return st(); };
      blank(); o.half = put('R6 D3'); o.odd = put('R6 D6 X2'); o.cross = put('R6 D2 L3 U5 R2'); o.typed = t.value; o.wide = put('R30 R10 D1 L30 L10 U1'); ACT.custom(); o.play = G.m && G.m.def.path; G.m = null; setScene('title'); G.view = 'custom'; renderTitle(); ACT.cbClear(); o.after = st(); return o; });
    ok(x.split === 'R30 R1 D1 L30 L1' && x.ok, `a straight of more than 30 is split so it can't trip the old limit: ${x.split}`);
    ok(x.half.n === 10 && !x.half.closed && x.half.off && /back to the start/.test(x.half.say), `half a code draws half a board and says what's missing: "${x.half.say}"`);
    ok(/isn't a move/.test(x.odd.say) && x.odd.off && /runs into itself/.test(x.cross.say) && x.cross.off && x.typed === 'R6 D2 L3 U5 R2', 'a wrong code keeps what you typed and gives the same friendly reasons as before');
    ok(x.wide.big && !x.wide.off && /too big/.test(x.wide.say) && x.play === 'R30 R10 D1 L30 L10 U1' && x.after.n === 1, 'a pasted board wider than the grid still plays, as it did before');
  }

  console.log('sizes and examples');
  {
    const p = await open(PHONE);
    let r = await p.evaluate(() => CEX.map(([n, c]) => { blank(20); ACT.cex(c); const a = st(), need = Math.max(cbBox(CB.pts).w, cbBox(CB.pts).h), want = [12, 20, 32].find(z => need <= z); return [n, a.closed && !a.off && a.code === c && a.size === want && sound(), a.size]; })); ok(r.every(x => x[1]), `each example lands on the smallest grid that fits it, ready to play (${r.map(x => x[0] + ' ' + x[2]).join(', ')})`);
    await p.evaluate(() => ACT.cex('R6 D6 L6 U6')); const h = await p.evaluate(() => [cbHead(), CB.pts[CB.pts.length - 4]]); await drag(p, [h[0], h[1], [h[1][0] - 2, h[1][1]]]); let s = await st(p); ok(!s.closed && s.code === 'R6 D6 L6 U2 L2', `and can be redrawn straight away: ${s.code}`); await p.click('#cbU'); s = await st(p); ok(s.closed, 'Undo puts the example back');
    r = await p.evaluate(() => { const o = []; for (const [, c] of CEX) for (const z of [12, 20, 32]) { blank(20); ACT.cex(c); ACT.cbSize(z); const a = st(), fits = Math.max(cbBox(CB.pts).w, cbBox(CB.pts).h) <= z; o.push(a.code === c && (fits ? a.size === z : a.size !== z && /only has room for 12/.test(a.say)) && sound()); } return o; }); ok(r.every(Boolean), 'every example at every size: kept if it fits, refused in plain words if not');
    await p.evaluate(() => { ACT.cex('R12 D2 L12 U2'); ACT.cbSize(12); }); s = await st(p); ok(s.size === 20 && s.n === 28 && /13 wide and Cosy only has room for 12/.test(s.say), `"${s.say}"`);
    r = await p.evaluate(() => { blank(12); for (let i = 0; i < 3; i++) cbStep(1, 0); ACT.cbSize(32); const a = st(); ACT.cbSize(12); return [a.code, a.size, st().code, sound()]; }); ok(r[0] === 'R3' && r[1] === 32 && r[2] === 'R3' && r[3], 'switching size keeps the drawing both ways');
    await p.evaluate(() => { blank(); }); await tap(p, 4, 15); r = await p.evaluate(() => CB.pts.join('|')); ok(r === '4,15', 'on an empty grid, a tap moves the start there');
    await p.evaluate(() => { blank(32); for (let i = 0; i < 5; i++) cbStep(1, 0); cbShow(); }); await drag(p, [[6, 26], [6, 21]], 6); s = await st(p); ok(/^R5 U[456]$/.test(s.code), `at 32 × 32 a finger well away from the line still draws it: ${s.code}`);
    await p.evaluate(() => { blank(32); for (let i = 0; i < 6; i++) cbStep(1, 0); cbShow(); }); const q = await p.evaluate(() => at(22, 16)); await press(p, 'down', [q[0] + 4, q[1] + 20]); await press(p, 'up'); await p.waitForTimeout(50); s = await st(p); ok(s.code === 'R6 D1', `and a rough tap below the head adds one below: ${s.code}`);
  }

  console.log('what it tells you');
  {
    const p = await open(PHONE);
    const r = await p.evaluate(() => { const o = {}, go = (...m) => { for (const [d, n] of m) for (let i = 0; i < n; i++) cbStep(...CBD[d]); cbShow(); }; blank(12); CB.pts = [[2, 5]]; go(['R', 6], ['D', 3], ['L', 3], ['U', 2], ['R', 2], ['D', 1], ['L', 1]); o.box = st().say; o.free = cbHome(); blank(32); CB.pts = [[0, 0]]; go(['R', 31], ['D', 31], ['L', 28]); o.far = st(); o.far2 = o.far.say; blank(20); go(['R', 8], ['D', 5]); o.way = st().say; o.cnt = $('cbN').textContent; o.reg = $('cbR').innerText.replace(/\s+/g, ' '); return o; });
    ok(/Boxed in/.test(r.box) && r.free === -1, `boxed in: "${r.box}"`); ok(r.far.n === 91 && /Too far from the start/.test(r.far2), `out of tiles: "${r.far2}"`); ok(/8 left and 5 up/.test(r.way), `"${r.way}"`); ok(/14 tiles · merchants: 2/.test(r.cnt) && /Ember \d+ Frost \d+ Storm \d+ Gale \d+/.test(r.reg), `"${r.cnt}", ${r.reg}`);
  }

  console.log('keeping it safe');
  {
    const p = await open(PHONE); await drag(p, [[10, 10], [14, 10], [14, 13]]); await p.reload(); await ready(p); await draw(p); let s = await st(p); ok(s.code === 'R4 D3' && await p.evaluate(() => CB.pts[0].join() === '10,10'), 'a half-drawn board is still there after the game is closed');
    for (const junk of ['{"c":"R99 <img>","s":7}', 'nonsense', '{"c":"R6 D6","s":12,"x":900,"y":-4,"k":1}', '{"c":123,"s":20}', 'null']) { await p.evaluate(j => localStorage.setItem('cc-draw', j), junk); await p.reload(); await ready(p); await draw(p); if (!await p.evaluate(() => sound() && !CB.closed)) ok(false, 'bad saved drawing ' + junk); } ok(true, 'a damaged saved drawing never breaks the screen');
    // a circuit already being played on an old custom board, and the default board the old editor opened with
    for (const code of ['R6 D3 R4 D8 L10 U11', 'r6 d6, l6 u6', 'R40 D1']) { const r = await p.evaluate(async code => { const c = customCheck(code); if (!c.ok) return c.error; G.m = null; newMatch({ id: 'custom', n: 'Custom Board', path: code }); await new Promise(r => setTimeout(r, 200)); const n = G.board.n; save(); return n; }, code); if (typeof r === 'number') { await p.reload(); await ready(p); const q = await p.evaluate(async () => { document.querySelector('#title [data-act=cont]').click(); await new Promise(r => setTimeout(r, 900)); return [G.scene, G.board.n, G.m.def.path]; }); ok(q[0] === 'board' && q[1] === r && q[2] === code, `an old custom board in progress carries on: ${code}, ${r} tiles`); } else ok(/30 tiles at most/.test(r), 'and what was refused before is still refused'); }
  }

  console.log('on every screen');
  for (const [n, dev] of Object.entries({ phone: PHONE, 'small phone': SMALL, desktop: DESK, 'big desktop': BIG })) {
    const p = await open(dev); const out = [];
    for (const z of [12, 20, 32]) { out.push(await p.evaluate(z => { blank(z); const c = $('cbC').getBoundingClientRect(), b = $('cgo').getBoundingClientRect(), m = $('cmsg'), r = c.width / z, s = $('cbS').getBoundingClientRect(), p0 = at(...CB.pts[0]); return { cell: +r.toFixed(1), w: c.width, inside: c.left >= 0 && c.right <= innerWidth, fold: b.bottom <= innerHeight, ring: Math.abs(s.left + s.width / 2 - p0[0]) < 1 && Math.abs(s.top + s.height / 2 - p0[1]) < 1, scroll: $('title').scrollWidth <= innerWidth, over: m.scrollHeight <= m.clientHeight + 1 }; }, z)); }
    const says = await p.evaluate(() => { const m = $('cmsg'), bad = []; for (const t of [...Object.values(CBWHY), "<b>Boxed in.</b> There's no way back to the start from here. Drag back along the path, or press Undo.", '<b>Too far from the start.</b> 120 tiles is the most, and it takes 120 to get back. Drag back a little.', "Your path is 13 wide and Cosy only has room for 12, so it's staying on Ridiculous.", "<b>Good to go.</b> It's too big for this grid, so you can play it but not redraw it here.", '<b>Too short to close.</b> A board needs 12 tiles: 10 more to go.']) { CB.note = t; cbTop(); if (m.firstChild.offsetHeight > m.clientHeight) bad.push(t); } CB.note = ''; cbTop(); return bad; });
    ok(out.every(o => o.inside && o.ring && o.scroll && (o.fold || n === 'small phone')) && !says.length, `${n}: squares of ${out.map(o => o.cell).join(', ')}px at 12, 20 and 32; grid whole, rings on their tiles, buttons in view, every message fits ${says[0] || ''}${out.every(o => o.fold) ? '' : ' (buttons a short scroll away)'}`);
  }
  {
    const p = await open(PHONE, { reducedMotion: 'reduce' }); await p.evaluate(() => ACT.cex('R6 D6 L6 U6')); await p.click('#cbU'); await p.evaluate(() => { CB.pts = cbWalk('R6 D6 L6 U5').map(q => [q[0] + 5, q[1] + 5]); cbShow(); }); await p.waitForTimeout(100); const r = await p.evaluate(() => [st().glow, document.getAnimations().filter(a => a.playState === 'running' && a.effect.target.closest('#cbG')).length]); ok(r[0] && !r[1], 'reduced motion: the start is gold but nothing pulses');
  }
  const errs = [...new Set(all.flatMap(p => p.errs))]; ok(!errs.length, 'no script errors ' + errs.join(' | '));
  console.log(`\n${good} passed, ${bad} failed`); await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
})();

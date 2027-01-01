// Tests for the chat box (1.27.0): board news fades by itself, nothing that only tells you something needs a tap, and the log keeps it all.
// Run from the repository root:  node tests/chat.cjs     (needs Playwright, e.g. `npm ci` in apps/desktop, and Google Chrome)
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
    // Helpers in the page: what the chat shows, whether a box is up, and a landing with a chosen Fate Die number
    await p.evaluate(() => {
      window.lines = () => [...document.querySelectorAll('#chatL .cl:not(.out)')].map(e => e.className.split(' ')[1] + '|' + e.textContent);
      window.log = () => (G.m.chat || []).map(c => c.k + '|' + c.t); window.box = () => boxOpen() ? $('cardIn').innerText.replace(/\s+/g, ' ') : '';
      window.fresh = () => { CHATV.forEach(v => v.d.remove()); CHATV = []; G.m.chat = []; };
      window.watchBox = async pr => { let asked = '', done = false; pr.then(() => done = true); while (!done) { if (!$('card').classList.contains('hidden') && $('cardIn').querySelector('button')) { asked = asked || box(); const b = $('cardIn').querySelector('.btns button:last-child'); b.click(); } await new Promise(r => setTimeout(r, 15)); } return asked; };
      window.landOn = async n => { const f0 = fateRoll; fateRoll = () => ({ n, notes: [] }); playerFight = async () => true; shopVisit = async () => {}; fresh(); const asked = await watchBox(fate(G.board.tiles.find(t => t.kind === 'wild'))); fateRoll = f0; return { asked, log: log(), open: boxOpen() }; };
      rivSay = ((o) => function () { return window.QUIETRIV ? false : o.apply(this, arguments); })(rivSay);
    });
    return p;
  };
  const wait = (p, ms) => p.waitForTimeout(ms);

  console.log('a rival plays a card on you');
  {
    const p = await open(PHONE); const hit = (id, set) => p.evaluate(async ([id, set]) => { fresh(); G.busy = true; G.rivT = 1; HUR = RIVPACE; G.m.ps.wary = 0; G.m.ps.ward = G.m.ps.mirror = G.m.ps.skip = false; Object.assign(G.m.ps, set || {}); const c = { id }; G.m.riv[0].arch = Object.keys(RDECKS).find(k => deckLine(k, 'onPlayer', 'slow')); G.m.riv[0].ps.hand.push(c); G.m.riv[0].ps.plays = 0; const t0 = performance.now(); let asked = false; const w = setInterval(() => { if (boxOpen()) asked = true; }, 10);
      const pr = playCard(0, c, 'me', 0); await new Promise(r => setTimeout(r, 60)); const now = lines(); await pr; clearInterval(w); G.rivT = 0; HUR = 1; G.busy = false; return { now, asked, held: Math.round(performance.now() - t0), log: log(), skip: G.m.ps.skip, slow: G.m.ps.slow, n: G.m.riv[0].n }; }, [id, set]);
    let r = await hit('slow'); ok(!r.asked && r.now[0] === `hit|${r.n} plays Slow on you: -3 to your next roll.` && r.slow === 3, `no box to tap away: "${r.now[0]}"`);
    ok(r.now.length === 2 && r.now[1].startsWith(`say|${r.n}: “`), `their taunt follows it: "${r.now[1]}"`); ok(r.held > 1200 && r.held < 2300, `the game waits ${r.held} ms so you see it, then carries on`);
    let t = 0; while ((await p.evaluate(() => $('chatL').children.length)) && t < 9000) { await wait(p, 100); t += 100; } ok(t + r.held < 5600, `faded and gone ${((t + r.held) / 1000).toFixed(1)} s after it came up`);
    ok((await p.evaluate(() => log().length)) === r.log.length && r.log.length === 2, 'and kept in the log');
    r = await hit('slow', { ward: true }); ok(r.now[0].startsWith('you|') && /blocked by your Ward/.test(r.now[0]) && !r.asked, `a blocked card isn't a red line: "${r.now[0]}"`);
    r = await hit('skip', { mirror: true }); ok(r.now[0].startsWith('you|Your Mirror bounces') && !r.skip, `nor is a mirrored one: "${r.now[0]}"`);
    r = await hit('timestop'); ok(r.log.length >= 4 && r.log[0] === `riv|${r.n} plays TIME STOP!` && r.log.filter(x => x.startsWith('hit|')).length === 1 && r.skip && r.now.some(x => x.startsWith('hit|')), 'Time Stop is one line per target, and yours is always showing');
    // missing the turn
    const s = await p.evaluate(async () => { fresh(); aiTurn = async () => {}; const r0 = G.m.round; G.busy = true; const asked = await watchBox(restOfRound()); return { asked, rounds: G.m.round - r0, log: log(), last: lines().pop(), busy: G.busy }; });
    ok(!s.asked && s.rounds === 2 && s.log.some(x => x.startsWith("hit|You've been skipped")) && !s.busy && /your turn/.test(s.last), 'missing a turn needs no tap either, and your next turn starts by itself'); ok(!p.errs.length, 'no script errors ' + p.errs); await p.close();
  }

  console.log('traps, the Sanctuary and the Fate Die');
  {
    const p = await open(PHONE, { speed: 'fast' }); await p.evaluate(() => { G.busy = true; });
    for (const id of ['sticky', 'snare']) { const r = await p.evaluate(async id => { fresh(); G.m.traps = [{ pos: (G.m.pos + 2) % G.board.n, id, owner: 0, round: 1 }]; const d = G.m.dist, asked = await watchBox(moveTok(0, 4, 1, 20)); return { asked, log: log(), moved: G.m.dist - d }; }, id); ok(!r.asked && r.log.some(x => x.startsWith("hit|You're ")) && r.moved === (id === 'sticky' ? 2 : 4), `${id}: "${r.log[0].slice(4)}"`); }
    const F = await p.evaluate(() => Object.fromEntries(Object.keys(FATE).map(n => [n, FATE[n].t])));
    for (const n of Object.keys(F)) { const r = await p.evaluate(n => landOn(n), +n);
      if (F[n] === 'fight') ok(/^Encounter!/.test(r.asked), `Fate ${n}, a fight: still a box with Fight!`); else if (F[n] === 'merchant') ok(/^Wandering Merchant/.test(r.asked), `Fate ${n}, a merchant: still a choice`);
      else ok(!r.asked && !r.open && r.log.length >= 1 && r.log[0].startsWith(F[n] === 'trap' ? 'hit|Fate bites' : 'you|Fate ') && !/[<>]|undefined|NaN/.test(r.log.join()), `Fate ${n}: "${r.log[0].split('|')[1]}"`); }
    const s = await p.evaluate(async () => { fresh(); G.busy = false; G.p.hp = 10; const n = G.board.n; G.m.pos = 0; rollDice = async () => [3, 4]; G.m.traps = []; G.m.pos = (n - 7) % n; restOfRound = async () => {}; const asked = await watchBox((async () => { await doRoll(); await new Promise(r => setTimeout(r, 400)); await doRoll(); })()); return { asked, log: log(), hp: G.p.hp }; });
    ok(!s.asked && s.log.some(x => x.startsWith('you|You rest in the crystal')) && s.log.some(x => x === 'you|You roll 3 + 4 = 7') && s.hp > 10, 'the Sanctuary heals you without a tap, and your roll is in the log'); ok(!p.errs.length, 'no script errors ' + p.errs); await p.close();
  }

  console.log('Pass the Buck and boss rounds');
  {
    const p = await open(PHONE, { speed: 'fast' }); await p.evaluate(() => { G.busy = true; playerFight = async () => true; });
    const buck = (a, b, set) => p.evaluate(async ([a, b, set]) => { fresh(); const T = TIERS.hard; for (const k of ['me', 0]) { const q = AG(k).ps; q.ward = q.mirror = false; } Object.assign(AG(b).ps, set || {}); let ret = ''; const asked = await watchBox(passBuck(a, b, pick(T.comps), T, G.board.tiles[3]).then(x => ret = x)); await new Promise(r => setTimeout(r, 30)); return { asked, ret, log: log() }; }, [a, b, set]);
    let r = await buck('me', 0); ok(!r.asked && r.log[0].startsWith('you|You pass the buck to') && r.log.length >= 2, `yours to a rival: "${r.log[0].slice(4)}" "${r.log[1].slice(4)}"`);
    r = await buck(0, 'me'); ok(/^Pass the Buck/.test(r.asked) && /Fight!/.test(r.asked) && r.ret === 'You win the passed fight', 'theirs to you: a box, because you have to fight it');
    r = await buck(0, 'me', { ward: true }); ok(!r.asked && /^Your Ward blocks/.test(r.ret), `theirs, blocked by your Ward: no box, "${r.ret}"`);
    const boss = round => p.evaluate(async round => { fresh(); G.m.round = round; let titles = []; const c0 = card; card = async (t, h, b) => { titles.push(t); return b[0][1]; }; await bossRound(BOSSR[round]); card = c0; return { titles, log: log() }; }, round);
    r = await boss(10); ok(!r.titles.some(t => /^Rivals vs/.test(t)) && r.log.filter(x => / beats | falls to /.test(x)).length === 3, `round 10: how the rivals did, in the chat ("${r.log[0].split('|')[1]}")`);
    await p.evaluate(() => { while (G.p.lvl < LVMAX) gainExp(need(G.p.lvl)); }); r = await boss(30); ok(r.titles.some(t => /^Rivals vs/.test(t)), 'round 30 keeps its box, with their last words'); ok(!p.errs.length, 'no script errors ' + p.errs); await p.close();
  }

  console.log('the log');
  {
    const p = await open(PHONE); const isOpen = () => p.evaluate(() => chatOpen()); await p.evaluate(() => { window.QUIETRIV = 1; fresh(); chat('You find one', {}); G.m.round = 2; chat(G.m.riv[1].n + ' finds two', {}); });
    await p.locator('#chatB').tap(); ok(await isOpen(), 'the chat button opens it'); const txt = await p.evaluate(() => $('chatH').innerText.split('\n').filter(Boolean)); ok(txt[0] === 'Round 1' && txt[1] === 'You find one' && txt[2] === 'Round 2' && / finds two$/.test(txt[3]), 'in order, under round headings');
    await p.evaluate(() => { for (let i = 0; i < 40; i++) chat('Line ' + i); }); let q = await p.evaluate(() => { const h = $('chatH'); return { low: h.scrollHeight - h.scrollTop - h.clientHeight, scrolls: h.scrollHeight > h.clientHeight + 50, float: getComputedStyle($('chatL')).display }; }); ok(q.scrolls && q.low < 3, 'new lines arrive at the bottom while it is open'); ok(q.float === 'none', 'and are not shown twice');
    q = await p.evaluate(() => { const h = $('chatH'); h.scrollTop = 0; chat('One more'); return h.scrollTop; }); ok(q === 0, 'reading back is never interrupted');
    const b = await p.locator('#chatH').boundingBox(), c = await p.context().newCDPSession(p); await p.evaluate(() => $('chatH').scrollTop = 0); const touch = (type, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: b.x + 90, y }] }); const pos = await p.evaluate(() => G.m.dist);
    await touch('touchStart', b.y + b.height - 20); for (let i = 1; i < 10; i++) { await touch('touchMove', b.y + b.height - 20 - i * 16); await wait(p, 16); } await touch('touchEnd'); await wait(p, 250); ok(await p.evaluate(() => $('chatH').scrollTop > 60 && !G.busy) && pos === await p.evaluate(() => G.m.dist), 'a finger scrolls it, and nothing on the board reacts');
    await p.locator('#chatP header button').tap(); ok(!await isOpen(), 'the ✕ closes it'); await p.locator('#chatB').tap(); await p.locator('#chatB').tap(); ok(!await isOpen(), 'so does the chat button');
    await p.locator('#chatB').tap(); await p.evaluate(() => { fate = async () => {}; restOfRound = async () => { G.busy = false; $('rollBtn').disabled = false; }; }); await p.locator('#rollBtn').tap(); ok(!await isOpen(), 'rolling closes it on a phone'); await wait(p, 3500);
    q = await p.evaluate(() => { for (let i = 0; i < 300; i++) chat('Many ' + i, { quiet: 1 }); save(); return { n: G.m.chat.length, last: G.m.chat[G.m.chat.length - 1].t, kb: JSON.stringify(G.m.chat).length / 1024 }; }); ok(q.n === 80 && q.last === 'Many 299' && q.kb < 12, `the last 80 lines are kept with the circuit (${q.kb.toFixed(1)} KB)`);
    await p.reload(); await p.waitForFunction(() => typeof SPL !== 'undefined' && (SPL.ready || !SPL.on), null, { timeout: 60000 }); await p.mouse.click(5, 5); await wait(p, 900); q = await p.evaluate(async () => { ACT.cont(); await new Promise(r => setTimeout(r, 900)); chatLog(true); return $('chatH').innerText.includes('Many 299'); }); ok(q, 'still there after closing the game and coming back');
    q = await p.evaluate(() => { G.m.chat = [{ r: '<b>1</b>', k: 'x" onclick="bad', w: '__proto__', t: '<img src=x onerror="window.BAD=1">' }, { r: 2, k: 'say', w: 'Nobody', t: '<i>hi</i>' }]; chatLog(false); chatLog(true); return { img: $('chatH').querySelectorAll('img,i').length, t: $('chatH').innerText }; }); await wait(p, 100); ok(q.img === 0 && q.t.includes('<img src=x') && !await p.evaluate(() => window.BAD), 'text is only ever shown as text, even from a doctored save'); ok(!p.errs.length, 'no script errors ' + p.errs); await p.close();
  }

  console.log('keys, menus and manners');
  {
    const p = await open(DESK), isOpen = () => p.evaluate(() => chatOpen()); await p.evaluate(() => { window.QUIETRIV = 1; fresh(); });
    await p.keyboard.press('c'); ok(await isOpen(), 'C opens the log'); await p.evaluate(() => { fate = async () => {}; G.board.tiles.forEach(t => { if (t.kind === 'shop') t.kind = 'wild'; }); /* an 8 would land on the merchant, whose box gets the Escape first */ restOfRound = async () => { G.busy = false; $('rollBtn').disabled = false; }; }); await p.keyboard.press('Enter'); ok(await isOpen() && await p.evaluate(() => G.busy), 'on a desktop it stays open while you roll, beside the board'); await wait(p, 3500);
    await p.keyboard.press('Escape'); ok(!await isOpen(), 'Escape closes it');
    let q = await p.evaluate(async () => { fresh(); chat('You wait here'); ACT.menu(); await new Promise(r => setTimeout(r, 5000)); const held = lines().length; toast('Bought Potion'); const small = +$('toast').style.opacity === 1 && $('toast').textContent === 'Bought Potion' && !log().includes('sys|Bought Potion'); closeMenu(); await new Promise(r => setTimeout(r, 300)); const after = lines().length; await new Promise(r => setTimeout(r, 4500)); return { held, small, after, end: lines().length }; });
    ok(q.held === 1 && q.after === 1 && q.end === 0, 'a line waits while a menu is in the way, then fades as usual'); ok(q.small, 'shop and menu messages stay on the menu');
    q = await p.evaluate(async () => { fresh(); window.QUIETRIV = 0; SET.chat = false; const r = G.m.riv[0], c = { id: 'slow' }; r.ps.hand.push(c); G.m.ps.wary = 0; HUR = 9; await playCard(0, c, 'me', 0); HUR = 1; SET.chat = true; return log(); }); ok(q.length === 1 && q[0].startsWith('hit|'), 'Rival chatter off: what they did, without the talk');
    q = await p.evaluate(() => { setScene('title'); return new Promise(r => setTimeout(() => r($('chat').classList.contains('hidden') && !chatOpen()), 100)); }); ok(q, 'gone on the main menu'); ok(!p.errs.length, 'no script errors ' + p.errs); await p.close();
  }

  console.log('where it sits');
  for (const [name, dev] of [['phone', PHONE], ['small phone', SMALL], ['desktop', DESK], ['big screen', BIG]]) {
    const p = await open(dev); const q = await p.evaluate(async () => { window.QUIETRIV = 1; fresh(); G.m.riv.forEach(r => r.ps.hand = []); for (let i = 0; i < 9; i++) chat(i === 2 ? 'You were hit' : `${G.m.riv[i % 3].n} plays Curse on ${G.m.riv[(i + 1) % 3].n}: a fairly long line, to fill the box properly`, i === 2 ? { k: 'hit' } : {}); await new Promise(r => setTimeout(r, 400));
      const R = e => (typeof e === 'string' ? document.querySelector(e) : e).getBoundingClientRect(), L = R('#chatL'), b = R('#chatB'), over = (a, c) => a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1, card = [...document.querySelectorAll('#plays .tc')].map(R), hi = R('#plays .hi'), info = R('#info'), out = { n: lines().length, hit: lines().some(x => x.startsWith('hit')), b: [b.width, b.height], in: L.left >= 0 && L.right <= innerWidth && L.top >= info.bottom, clash: card.some(c => over(c, b) || over(c, L)) || over(R('#dice'), b) || over(R('#rollBtn'), b) };
      const G2 = G.bArea; out.board = WIDE.on ? L.right <= G2.x + 1 : true; chatLog(true); const P = R('#chatP'); out.panel = P.left >= 0 && P.right <= innerWidth && P.top >= info.bottom - 1 && P.height >= 150 && !card.some(c => over(c, P)) && (!WIDE.on || P.right <= G2.x + 1); out.ph = Math.round(P.height); chatLog(false); const h = document.createRange(); h.selectNodeContents(document.querySelector('#plays .hi')); out.hi = !over(h.getBoundingClientRect(), { left: b.left + 5, right: b.right - 5, top: b.top, bottom: b.bottom });
      // a rival's dice must land clear of the lines
      out.dice = true; if (!WIDE.on) for (let i = 0; i < 6; i++) { G.rivT = 1; HUR = RIVPACE; fresh(); for (let j = 0; j < 3; j++) chat(`${G.m.riv[0].n} line ${j}`); await new Promise(r => setTimeout(r, 30)); const top = R('#chatL').top; await diceShow([3, 5], { riv: G.m.riv[0] }); const s = DICE.d[0].s, sum = R('#dsum'); if (DICE.d.some(d => d.y + s * .55 > top) || sum.bottom > top) out.dice = [Math.round(top), DICE.d.map(d => Math.round(d.y)), Math.round(sum.bottom)]; await diceHome(60); await new Promise(r => setTimeout(r, 250)); G.rivT = 0; HUR = 1; }
      return out; });
    ok(q.in && !q.clash && q.board && q.hi && q.b[0] >= 44 * (dev === BIG ? 1 : .9) && q.b[1] >= 40, `${name}: clear of the cards, buttons and standings (${q.n} lines, button ${q.b.map(Math.round).join('×')})`); ok(q.hit && q.panel, `${name}: the line about you is kept over the others, and the log fits (${q.ph} px tall)`); if (dev.isMobile) ok(q.dice === true, `${name}: rivals' dice and totals land clear of the lines ${q.dice === true ? '' : JSON.stringify(q.dice)}`); await p.close();
  }

  await browser.close(); srv.close(); console.log(`${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

// Desktop app smoke test (Windows, Mac and Linux): launches the packed app (CC_EXE, or on Linux dist/linux-unpacked, through its launcher) with Playwright's Electron
// driver and checks it works as an installed game: opens at the right version → knows which app it is (no service
// worker, no Install button, "Get the app" hidden) → bundled fonts and art load with no internet → the splash opens the
// menu and the one-time save note shows → links to websites open outside the app → the save survives closing and
// reopening → no permissions are granted → the updater's dry run (real download + fingerprint check) when a release
// exists. Screenshots go to test-output/.  On Linux, run after `npm run dist:linux`:  xvfb-run -a node tests/smoke.cjs
// tests/update.cjs tests a whole update on Windows and Mac.
const { _electron: electron } = require('playwright');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PLATFORM = { win32: 'windows', darwin: 'mac' }[process.platform] || 'linux';
const APP = path.resolve(__dirname, '..');
const EXE = process.env.CC_EXE || path.join(APP, 'dist/linux-unpacked/crystal-circuit');
const OUT = path.join(APP, 'test-output');
const VERSION = JSON.parse(fs.readFileSync(path.join(APP, '..', '..', 'version.json'), 'utf8')).version;
const PROFILE = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-profile-'));
fs.mkdirSync(OUT, { recursive: true });

let passed = 0, failed = 0;
async function step(name, fn) {
  try { await fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; console.log('  ✗ ' + name + '\n     ' + (e && e.stack || e)); }
}
const assert = (c, m) => { if (!c) throw new Error(m || 'assertion failed'); };
const launch = (env = {}) => electron.launch({ executablePath: EXE, args: [`--user-data-dir=${PROFILE}`], env: { ...process.env, ...env }, timeout: 60000 });

(async () => {
  let app = await launch();
  let win = await app.firstWindow();
  const errors = [], outside = [];
  const watch = w => {
    w.on('pageerror', e => errors.push(e.message));
    w.on('console', m => { if (m.type() === 'error' && !/api\.github\.com/.test((m.location() || {}).url || '')) errors.push(m.text()); });
    w.on('request', r => { const u = r.url(); if (!u.startsWith('app://') && !u.startsWith('data:') && !u.startsWith('blob:')) outside.push(u); });
  };
  watch(win);

  await step(`opens at v${VERSION} as the ${PLATFORM} app`, async () => {
    await win.waitForLoadState('domcontentloaded');
    await win.waitForFunction(() => typeof GAME_VERSION === 'string' && window.CCApps, null, { timeout: 30000 });
    const st = await win.evaluate(() => ({ url: location.href, v: GAME_VERSION, app: window.CCAPP, d: window.ccDesktop && window.ccDesktop.version, cls: document.documentElement.className }));
    assert(st.url === 'app://game/index.html' && st.v === VERSION && st.app === PLATFORM && st.d === VERSION && /cc-app/.test(st.cls), JSON.stringify(st));
    assert(await app.evaluate(({ app }) => app.getVersion()) === VERSION, 'electron app version');
  });

  await step('the menu opens from the splash; the save note shows once', async () => {
    // On a slow first start the splash gives up waiting for the music and lifts by itself: that's fine too.
    await win.waitForFunction(() => typeof SPL !== 'undefined' && (SPL.ready || !SPL.on), null, { timeout: 30000 });
    await win.mouse.click(300, 300);
    await win.waitForFunction(() => !document.getElementById('splash') && G.scene === 'title', null, { timeout: 20000 });
    await win.waitForSelector('.cc-hello', { timeout: 15000 });
    await win.screenshot({ path: path.join(OUT, '01-menu-hello.png') });
    await win.click('.cc-hello .kg-yes');
    assert(await win.evaluate(() => localStorage.getItem('cc-app-hello')) === '1', 'note remembered');
  });

  await step('no service worker; no Install or "Get the app" buttons', async () => {
    await win.waitForTimeout(1500);
    const r = await win.evaluate(async () => ({
      sw: (await navigator.serviceWorker.getRegistrations().catch(() => [])).length,
      install: [...document.querySelectorAll('[data-install]')].filter(b => b.offsetParent).length,
      apps: [...document.querySelectorAll('[data-apps]')].filter(b => b.offsetParent).length,
    }));
    assert(r.sw === 0 && r.install === 0 && r.apps === 0, JSON.stringify(r));
  });

  await step('bundled fonts and art load; nothing is fetched from the internet but the update check', async () => {
    const r = await win.evaluate(async () => { await document.fonts.ready; return { cinzel: document.fonts.check('700 20px Cinzel'), signika: document.fonts.check('400 16px Signika'),
      faces: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family) }; });
    assert(r.cinzel && r.signika && r.faces.some(f => /Cinzel/.test(f)) && r.faces.some(f => /Signika/.test(f)), JSON.stringify(r));
    const other = outside.filter(u => !/^https:\/\/api\.github\.com\/repos\/kralnu90\/crystal-circuit\/releases\/latest/.test(u));
    assert(!other.length, 'fetched from outside: ' + other.join(', '));
    await win.screenshot({ path: path.join(OUT, '02-menu.png') });
  });

  await step('a fight starts and runs', async () => {
    await win.evaluate(() => { G.ac = null; arenaCfg(null); G.ac.foe = 'hard'; ACT.arenaFight(); });
    await win.waitForFunction(() => typeof B !== 'undefined' && B && G.scene === 'battle', null, { timeout: 15000 });
    await win.waitForTimeout(2500);
    await win.screenshot({ path: path.join(OUT, '03-fight.png') });
    await win.evaluate(() => endBattle(true));
  });

  await step('links to websites open in the browser, not inside the app', async () => {
    const opened = [];
    await app.evaluate(({ shell }) => { shell.openExternal = async (u) => { global.__opened = (global.__opened || []).concat(u); }; });
    await win.evaluate(() => { const a = document.createElement('a'); a.href = 'https://ko-fi.com/kralnu90'; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); });
    await win.waitForTimeout(800);
    opened.push(...(await app.evaluate(() => global.__opened || [])));
    assert(opened.includes('https://ko-fi.com/kralnu90'), 'opened: ' + JSON.stringify(opened));
    assert(app.windows().length === 1 && win.url() === 'app://game/index.html', 'the app window left the game');
  });

  await step('no permissions are granted to the page', async () => {
    const r = await win.evaluate(async () => { const out = {}; for (const n of ['geolocation', 'camera', 'microphone', 'notifications']) { try { out[n] = (await navigator.permissions.query({ name: n })).state; } catch (e) { out[n] = 'n/a'; } } return out; });
    assert(Object.values(r).every(s => s !== 'granted'), JSON.stringify(r));
  });

  await step('the save survives closing and reopening the app', async () => {
    await win.evaluate(() => { localStorage.setItem('cc-smoke', 'kept'); });
    const keys = await win.evaluate(() => Object.keys(localStorage).length);
    await app.close();
    app = await launch(); win = await app.firstWindow(); watch(win);
    await win.waitForFunction(() => typeof GAME_VERSION === 'string', null, { timeout: 30000 });
    const r = await win.evaluate(() => ({ kept: localStorage.getItem('cc-smoke'), hello: localStorage.getItem('cc-app-hello'), n: Object.keys(localStorage).length }));
    assert(r.kept === 'kept' && r.hello === '1' && r.n >= keys, JSON.stringify(r));
  });

  await step('the title music plays', async () => {
    await win.waitForFunction(() => SPL.ready || !SPL.on, null, { timeout: 30000 });
    await win.mouse.click(300, 300);
    await win.waitForFunction(() => AC && AC.state === 'running' && AUD.tr.title && AUD.tr.title.a && AUD.tr.title.a.currentTime > .5, null, { timeout: 20000 });
  });

  await step('the Update button reaches the app updater', async () => {
    await app.evaluate(({ ipcMain }) => { ipcMain.removeHandler('cc:install-update'); ipcMain.handle('cc:install-update', async () => ({ ok: false, reason: 'up-to-date', message: 'You already have the latest version (test).' })); });
    await win.evaluate(() => KralnuUpdate.now());
    await win.waitForSelector('.kg-upd.on', { timeout: 10000 });
    await win.waitForFunction(() => /latest version \(test\)/.test(document.querySelector('.kg-upd').textContent), null, { timeout: 10000 });
  });
  await app.close();

  // Updater dry run (Linux; on Windows and Mac tests/update.cjs does a whole update): a real download of the newest release's file and a fingerprint check (nothing installed).
  if (PLATFORM === 'linux') await step('updater dry run against the newest release (if there is one)', async () => {
    const a = await launch({ CC_UPDATE_TEST_KIND: 'appimage', CC_UPDATE_TEST_AS_VERSION: '0.0.1', CC_UPDATE_TEST_DRY_RUN: '1' });
    const w = await a.firstWindow();
    await w.waitForFunction(() => window.ccDesktop, null, { timeout: 30000 });
    const r = await w.evaluate(() => window.ccDesktop.installUpdate());
    await a.close();
    if (r.reason === 'error' && /404|no AppImage/.test(r.message)) { console.log('     (no release with an AppImage yet: ' + r.message + ')'); return; }
    if (r.reason === 'error' && /GitHub said (403|429)/.test(r.message)) { console.log('     (GitHub turned the test machine away: ' + r.message + ')'); return; }
    assert(r.reason === 'dry-run' && r.size > 1e6, JSON.stringify(r));
    console.log('     ' + r.message);
  });

  console.log(errors.length ? '  page errors:\n   ' + errors.join('\n   ') : '  no page errors');
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed || errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

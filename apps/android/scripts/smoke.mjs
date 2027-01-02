// Android app smoke test, run by .github/workflows/apps.yml inside a booted emulator:
//   node apps/android/scripts/smoke.mjs <apk>
// Installs the test APK (release build, signed with a throwaway key, WebView debugging switched on for the test only),
// then checks, looking inside the game over Chrome's DevTools protocol:
//   the only permissions it asks for are INTERNET and REQUEST_INSTALL_PACKAGES → it opens at the right version and
//   knows it's the Android app (no service worker, no Install / "Get the app" buttons) → the bundled fonts and art
//   load → the splash opens the menu and the one-time save note shows → a fight runs → the updater plugin is there
//   and refuses a file that isn't a Crystal Circuit release → a website link leaves the app for the browser →
//   in airplane mode, after a full restart, it still loads and plays, with the save kept.
// Screenshots and logcat go to smoke/. Exits 1 on any failure.
// The emulator itself sometimes dies or drops its connection (about 1 run in 7). smoke/state.txt tells that apart from a
// problem in the app: 'failed' = a check failed with the phone still there, 'ok' = all passed, 'running' = the phone was
// lost. apps.yml starts a fresh emulator once for 'running', never for 'failed', and only 'ok' ever passes.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';

const APK = process.argv[2];
const PKG = 'com.kralnugames.crystalcircuit';
const VERSION = JSON.parse(readFileSync('version.json', 'utf8')).version;
mkdirSync('smoke', { recursive: true });
const state = s => writeFileSync('smoke/state.txt', s);
state('running');
const raw = (a, o) => execFileSync('adb', a, { maxBuffer: 64 << 20, timeout: a[0] === 'install' ? 240000 : 60000, ...o });
const here = () => { try { return raw(['shell', 'getprop', 'sys.boot_completed'], { encoding: 'utf8', timeout: 15000, stdio: ['ignore', 'pipe', 'ignore'] }).trim() === '1'; } catch (e) { return false; } };
function lost(why) { console.log('  ! the emulator was lost (' + String(why).split('\n')[0] + '): not a result either way'); process.exit(75); }
// A command that fails while the phone answers is tried once more, then counts. If the phone doesn't answer, it's lost.
function run(a, o) { try { return raw(a, o); } catch (e) { if (!here()) lost(e.message); return raw(a, o); } }
const adb = (...a) => run(a, { encoding: 'utf8' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AWAY = 'lost touch with the page';
let passed = 0, failed = 0, appPid = '';
async function step(name, fn) {
  try { await fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) {
    if (!here()) lost(e.message);
    if (e.message === AWAY && appPid && run(['shell', `pidof ${PKG} || true`], { encoding: 'utf8' }).trim() === appPid) lost('the line to the page dropped while the app kept running'); // if the app had crashed, this would be a real failure
    failed++; state('failed'); console.log('  ✗ ' + name + '\n     ' + (e && e.stack || e));
  }
}
const assert = (c, m) => { if (!c) throw new Error(m || 'assertion failed'); };
const shot = n => writeFileSync(`smoke/${n}.png`, run(['exec-out', 'screencap', '-p']));

// --- talking to the game inside the WebView
let ws, seq = 0;
const pending = new Map();
async function connect() {
  const pid = adb('shell', 'pidof', PKG).trim();
  assert(pid, 'the app is not running (crashed on start?)');
  appPid = pid;
  const sock = `webview_devtools_remote_${pid}`;
  for (let i = 0; i < 30 && !adb('shell', 'cat', '/proc/net/unix').includes('@' + sock); i++) await sleep(1000);
  adb('forward', 'tcp:9222', `localabstract:${sock}`);
  let page;
  for (let i = 0; i < 20 && !page; i++) { try { page = (await (await fetch('http://127.0.0.1:9222/json', { signal: AbortSignal.timeout(5000) })).json()).find(t => t.type === 'page'); } catch (e) { /* not yet */ } if (!page) await sleep(1000); }
  assert(page, 'no debuggable page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
  const mine = ws; // if the page goes away, whatever was waiting on it fails at once instead of hanging
  ws.onclose = () => { if (ws === mine) { for (const r of pending.values()) r({ closed: 1 }); pending.clear(); } };
}
const send = (method, params = {}) => new Promise(r => { const i = ++seq; pending.set(i, r); if (ws.readyState !== 1) { pending.delete(i); return r({ closed: 1 }); } ws.send(JSON.stringify({ id: i, method, params })); });
async function js(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.closed) throw new Error(AWAY);
  if (r.result && r.result.exceptionDetails) throw new Error('page: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  return r.result && r.result.result ? r.result.result.value : undefined;
}
async function until(expr, ms = 30000) { const t = Date.now(); while (Date.now() - t < ms) { if (await js(`!!(${expr})`).catch(() => false)) return; await sleep(500); } throw new Error('timed out waiting for ' + expr); }
async function launch() {
  adb('shell', 'am', 'force-stop', PKG);
  adb('shell', 'am', 'start', '-W', '-n', `${PKG}/.MainActivity`);
  await sleep(4000);
  if (ws) try { ws.close(); } catch (e) { /* gone */ }
  await connect();
  await until(`typeof GAME_VERSION==='string'&&window.CCApps`);
}

console.log(adb('install', '-r', APK).trim());

await step('asks only for INTERNET and REQUEST_INSTALL_PACKAGES', async () => {
  const d = adb('shell', 'dumpsys', 'package', PKG);
  const req = (/requested permissions:\n([\s\S]*?)\n\s*(install permissions|runtime permissions|User \d)/.exec(d) || [])[1] || '';
  const perms = req.split('\n').map(l => l.trim().split(':')[0]).filter(Boolean);
  console.log('     requested: ' + perms.join(', '));
  // androidx adds a signature-only permission private to this app (it protects the app's own broadcast receivers):
  const extra = perms.filter(p => !['android.permission.INTERNET', 'android.permission.REQUEST_INSTALL_PACKAGES', `${PKG}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`].includes(p));
  assert(perms.includes('android.permission.INTERNET') && perms.includes('android.permission.REQUEST_INSTALL_PACKAGES') && !extra.length, 'unexpected: ' + extra.join(', '));
});

await step('starts', launch);
await step(`opens at v${VERSION} as the Android app`, async () => {
  const r = await js(`({v:GAME_VERSION,app:window.CCAPP,url:location.href,cls:document.documentElement.className,native:!!(window.Capacitor&&Capacitor.isNativePlatform())})`);
  assert(r.v === VERSION && r.app === 'android' && r.native && /cc-app/.test(r.cls), JSON.stringify(r));
  const vn = /versionName=(\S+)/.exec(adb('shell', 'dumpsys', 'package', PKG));
  assert(vn && vn[1] === VERSION, 'APK versionName ' + (vn && vn[1]));
});

await step('the menu opens from the splash; the save note shows once', async () => {
  // The splash waits for the menu music; if the music can't play (the test emulator has no sound) it opens the menu itself.
  await until(`typeof SPL!=='undefined'&&(SPL.ready||!SPL.on)`);
  if (await js(`!!document.getElementById('splash')&&SPL.on`)) adb('shell', 'input', 'tap', '500', '900');
  await until(`!document.getElementById('splash')&&G.scene==='title'`, 20000);
  console.log('     splash: ' + await js(`SPL.ready?'opened with its music':'opened without music (no sound on this emulator?)'`));
  await until(`document.querySelector('.cc-hello')`, 15000);
  shot('01-menu-hello');
  await js(`document.querySelector('.cc-hello .kg-yes').click()`);
  assert(await js(`localStorage.getItem('cc-app-hello')`) === '1', 'note not remembered');
});

await step('the music and sound files load and decode in the app', async () => {
  const r = await js(`(async()=>{
    const part=await fetch('audio/cosmic_theme.ogg',{headers:{Range:'bytes=0-99'}}).then(x=>({s:x.status,n:x.headers.get('content-range')})).catch(e=>({e:e.message}));
    const el=await new Promise(res=>{const a=new Audio('audio/cosmic_theme.ogg');a.preload='auto';const t=setTimeout(()=>res({rs:a.readyState,why:'timeout'}),12000);
      a.oncanplaythrough=()=>{clearTimeout(t);res({rs:a.readyState,dur:Math.round(a.duration)})};a.onerror=()=>{clearTimeout(t);res({rs:a.readyState,err:a.error&&a.error.code})}; a.load();});
    let dec=null;try{const b=await (await fetch('audio/'+AUD_HAVE.find(f=>!/loop|theme|rising|fanfare/.test(f))+'.ogg')).arrayBuffer();const ac=new (window.AudioContext||window.webkitAudioContext)();dec=(await ac.decodeAudioData(b)).duration>0;}catch(e){dec='decode: '+e.message}
    return {part,el,dec,ext:AUD.ext};})()`);
  console.log('     ' + JSON.stringify(r));
  assert(r.ext === 'ogg' && r.el.rs >= 3 && r.el.dur > 10 && r.dec === true, JSON.stringify(r));
});

await step('no service worker; no Install or "Get the app" buttons', async () => {
  await sleep(1500);
  const r = await js(`(async()=>({sw:('serviceWorker' in navigator)?(await navigator.serviceWorker.getRegistrations()).length:0,install:[...document.querySelectorAll('[data-install]')].filter(b=>b.offsetParent).length,apps:[...document.querySelectorAll('[data-apps]')].filter(b=>b.offsetParent).length}))()`);
  assert(r.sw === 0 && r.install === 0 && r.apps === 0, JSON.stringify(r));
});

await step('bundled fonts and art load', async () => {
  const r = await js(`(async()=>{await document.fonts.ready;const imgs=performance.getEntriesByType('resource').filter(e=>/\\.(png|webp)$/.test(e.name));return{c:document.fonts.check('700 20px Cinzel'),i:document.fonts.check('400 16px Signika'),imgs:imgs.length,bad:imgs.filter(e=>e.responseStatus&&e.responseStatus!==200).map(e=>e.name)}})()`);
  assert(r.c && r.i && r.imgs > 5 && !r.bad.length, JSON.stringify(r));
  shot('02-menu');
});

await step('a fight starts and runs', async () => {
  await js(`G.ac=null;arenaCfg(null);G.ac.foe='hard';ACT.arenaFight()`);
  await until(`typeof B!=='undefined'&&B&&G.scene==='battle'`, 15000);
  await sleep(3000);
  shot('03-fight');
  await js(`endBattle(true)`);
});

await step('the updater is there and only accepts Crystal Circuit release files', async () => {
  const r = await js(`(async()=>{const U=Capacitor.Plugins.CcUpdater;const can=await U.canInstall();let msg='';try{await U.downloadAndInstall({url:'https://example.com/evil.apk'})}catch(e){msg=e.message}return{can:can.allowed,msg}})()`);
  assert(/Not a Crystal Circuit release file/.test(r.msg), JSON.stringify(r));
});

await step('a website link leaves the app for the browser', async () => {
  await js(`CCApps.openOut('https://kralnugames.com/')`);
  await sleep(4000);
  const top = adb('shell', 'dumpsys', 'activity', 'activities').match(/(topResumedActivity|mResumedActivity|ResumedActivity)[^\n]*/g) || [];
  console.log('     on top now: ' + (top[0] || '?'));
  shot('04-link');
  adb('shell', 'am', 'start', '-n', `${PKG}/.MainActivity`); await sleep(2500);
  await connect();
  assert(await js(`location.hostname`) === 'localhost', 'the game page navigated away');
  assert(!top.length || !top[0].includes(PKG), 'the link stayed inside the app');
});

await step('offline: in airplane mode, after a full restart, it loads and plays with the save kept', async () => {
  await js(`localStorage.setItem('cc-smoke','kept')`);
  adb('shell', 'cmd', 'connectivity', 'airplane-mode', 'enable'); await sleep(3000);
  await launch();
  await until(`typeof SPL!=='undefined'&&(SPL.ready||!SPL.on)`);
  if (await js(`!!document.getElementById('splash')&&SPL.on`)) adb('shell', 'input', 'tap', '500', '900');
  await until(`!document.getElementById('splash')&&G.scene==='title'`, 20000);
  const r = await js(`(async()=>{await document.fonts.ready;return{kept:localStorage.getItem('cc-smoke'),hello:localStorage.getItem('cc-app-hello'),c:document.fonts.check('700 20px Cinzel'),note:!!document.querySelector('.cc-hello')}})()`);
  assert(r.kept === 'kept' && r.hello === '1' && r.c && !r.note, JSON.stringify(r));
  await js(`G.ac=null;arenaCfg(null);G.ac.foe='warden';ACT.arenaFight()`);
  await until(`typeof B!=='undefined'&&B&&G.scene==='battle'`, 15000);
  await sleep(3000);
  shot('05-offline-fight');
  adb('shell', 'cmd', 'connectivity', 'airplane-mode', 'disable');
});

writeFileSync('smoke/logcat.txt', adb('logcat', '-d'));
const crash = /FATAL EXCEPTION[\s\S]{0,400}/.exec(readFileSync('smoke/logcat.txt', 'utf8'));
if (crash && crash[0].includes(PKG)) { failed++; console.log('  ✗ the app crashed:\n' + crash[0]); }
console.log(`\n${passed} passed, ${failed} failed`);
state(failed ? 'failed' : 'ok');
process.exit(failed ? 1 : 0);

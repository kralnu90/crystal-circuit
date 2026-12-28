// A whole in-app update on Windows or Mac, with the real installed app and the real new file. Only GitHub's answers are
// stood in for: the app is told it is version 0.0.1 and that the file just built is the newest release, so the game's own
// Update button downloads it, checks it, installs it and opens the game again. Then: is it really a fresh copy, did it
// open by itself, and is the save still there?
// Usage: CC_EXE=<installed app> CC_FILE=<the setup .exe or .dmg> node tests/update.cjs   (it uses the real save folder)
const { _electron: electron } = require('playwright');
const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const EXE = process.env.CC_EXE, FILE = process.env.CC_FILE, WIN = process.platform === 'win32';
const OUT = path.resolve(__dirname, '..', 'test-output'); fs.mkdirSync(OUT, { recursive: true });
const VERSION = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', '..', '..', 'version.json'), 'utf8')).version;
const name = path.basename(FILE), sha = crypto.createHash('sha256').update(fs.readFileSync(FILE)).digest('hex');
const url = `https://github.com/kralnu90/crystal-circuit/releases/download/v${VERSION}/${name}`;
const assert = (c, m) => { if (!c) throw new Error(m || 'assertion failed'); console.log('  ✓ ' + m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// The app's main processes (not its helpers): pid list.
const running = () => {
  try {
    if (WIN) return execFileSync('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='Crystal Circuit.exe'\" | Where-Object { $_.CommandLine -notmatch '--type=' } | ForEach-Object { $_.ProcessId }"], { encoding: 'utf8' }).trim().split(/\s+/).filter(Boolean);
    return execFileSync('/usr/bin/pgrep', ['-x', 'Crystal Circuit'], { encoding: 'utf8' }).trim().split(/\s+/).filter(Boolean);
  } catch { return []; }
};
// Something that belongs to this one copy of the app: the date and number of its main program file on the disk.
const stamp = () => { const s = fs.statSync(EXE, { bigint: true }); return `${s.ino}/${s.birthtimeNs}`; };
const launch = env => electron.launch({ executablePath: EXE, args: [], env: { ...process.env, ...env }, timeout: 60000 });
const ready = w => w.waitForFunction(() => typeof GAME_VERSION === 'string' && window.CCApps && typeof SPL !== 'undefined' && (SPL.ready || !SPL.on), null, { timeout: 60000 });

/** Run the update from the game's own button, with `digest` as GitHub's fingerprint. Returns the app and its window. */
async function update(digest) {
  const app = await launch({ CC_UPDATE_TEST_AS_VERSION: '0.0.1' });
  const win = await app.firstWindow(); await ready(win);
  await app.evaluate(({ protocol }, a) => {
    const fs = process.getBuiltinModule('node:fs');
    protocol.handle('https', req => {
      if (req.url.startsWith('https://api.github.com/')) return Response.json({ tag_name: 'v' + a.VERSION, assets: [{ name: a.name, browser_download_url: a.url, size: fs.statSync(a.FILE).size, digest: 'sha256:' + a.digest }] });
      if (req.url === a.url) return new Response(fs.readFileSync(a.FILE));
      return new Response('no', { status: 404 });
    });
  }, { VERSION, name, url, FILE: path.resolve(FILE), digest });
  await win.evaluate(() => { localStorage.setItem('cc-update-test', 'kept'); window.kgSeen = []; let last = '', t0 = Date.now(); new MutationObserver(() => { const t = (document.querySelector('.kg-upd') || {}).textContent; if (t && last !== t) { last = t; kgSeen.push(`${((Date.now() - t0) / 1000).toFixed(0)}s ${t}`); } }).observe(document.body, { childList: true, subtree: true, characterData: true }); });
  await win.mouse.click(300, 300);
  await win.evaluate(() => { setTimeout(() => KralnuUpdate.now(), 0); });
  return { app, win };
}

(async () => {
  console.log(`updating ${EXE}\n    with ${name} (${sha})`);
  const before = stamp();

  { // a file that doesn't match its fingerprint must never be installed
    const { app, win } = await update('0'.repeat(64));
    await win.waitForFunction(() => /fingerprint/.test((document.querySelector('.kg-upd') || {}).textContent || ''), null, { timeout: 180000 });
    await win.screenshot({ path: path.join(OUT, '10-update-refused.png') });
    await app.close(); await sleep(3000);
    assert(stamp() === before && !running().length, 'a file with the wrong fingerprint is refused and nothing changes');
  }

  const { app, win } = await update(sha);
  let seen = []; const closed = new Promise(r => app.once('close', r));
  let done = false; closed.then(() => { done = true; });
  for (const t0 = Date.now(); !done && Date.now() - t0 < 240000;) { try { seen = await win.evaluate(() => kgSeen); } catch { /* closing */ } await sleep(200); }
  console.log('    the game said: ' + seen.filter(s => !/ \d+%/.test(s) || /100%/.test(s)).join(' | '));
  assert(done, 'the old version closed itself');

  let pids = [];
  for (const t0 = Date.now(); Date.now() - t0 < 180000;) { await sleep(1000); try { if (stamp() !== before && (pids = running()).length) break; } catch { /* mid-swap */ } }
  assert(stamp() !== before, 'the installed copy was replaced');
  assert(pids.length > 0, 'the new version opened by itself');
  await sleep(6000); assert(running().length === 1, 'and stayed open');
  if (!WIN) { const left = fs.readdirSync(path.resolve(EXE, '../../../..')).filter(n => /^\.Crystal/.test(n)); assert(!left.length, 'nothing is left behind next to it ' + left.join(', ')); }
  for (const p of running()) { if (WIN) execFileSync('taskkill', ['/PID', p, '/T', '/F']); else process.kill(+p); }
  await sleep(3000);

  const b = await launch({}), w = await b.firstWindow(); await ready(w);
  await w.mouse.click(300, 300); await sleep(2500);
  const st = await w.evaluate(() => ({ v: GAME_VERSION, kept: localStorage.getItem('cc-update-test') }));
  await w.screenshot({ path: path.join(OUT, '11-after-update.png') }).catch(() => console.log('    (no picture this time)'));
  await b.close();
  assert(st.v === VERSION && st.kept === 'kept', `the save is still there in v${st.v}`);
  console.log('\nupdate test passed');
  process.exit(0);
})().catch(e => { console.error('  ✗ ' + (e && e.stack || e)); process.exit(1); });

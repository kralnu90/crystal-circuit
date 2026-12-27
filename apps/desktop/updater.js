// One-click updates for the desktop apps (the game's Update / Get Latest Version buttons call ccDesktop.installUpdate).
//   Windows: download the new installer, check it, start it and close. It shows a small progress window, installs over
//     the old version (just for this user, so no administrator prompt) and opens the game again.
//   Mac: download the new .dmg, check it, copy the app out of it next to the running one, check the copy is complete,
//     then swap the two (the old one is put back if anything goes wrong) and open the new one.
//   .deb install (the app runs from /opt/Crystal Circuit): download the latest release's .deb, check its size and
//     GitHub's SHA-256 for it, then `pkexec apt-get install -y <file>`: the normal Pop!_OS password box, and apt
//     installs it over the old version as an upgrade (same package name, higher version: nothing to uninstall).
//   AppImage: download the new AppImage next to the running one, check it, swap it in under the same file name.
// Then the app restarts on the new version (your save is kept: it lives in your profile, not in the app's files).
// Anything else (or any failure) is reported back so the game can offer the download page instead. Only files from this repo's own releases are ever downloaded.
'use strict';
const { app, net, session, BrowserWindow } = require('electron');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');

const REPO = 'kralnu90/crystal-circuit';
const DEB_DIR = '/opt/Crystal Circuit/';
const DOWNLOAD_PREFIX = `https://github.com/${REPO}/releases/download/`;

// Test switches (the Linux smoke test only): CC_UPDATE_TEST_KIND pretends to be a .deb/AppImage install,
// CC_UPDATE_TEST_AS_VERSION pretends to be an older version, CC_UPDATE_TEST_DRY_RUN=1 downloads and checks the
// file but installs nothing.
const TEST = { kind: process.env.CC_UPDATE_TEST_KIND || '', as: process.env.CC_UPDATE_TEST_AS_VERSION || '', dry: process.env.CC_UPDATE_TEST_DRY_RUN === '1',
  // CI only: GitHub often turns shared test machines away (403) unless the request carries the workflow's token.
  token: process.env.CC_UPDATE_TEST_TOKEN || '' };

// The file each kind of install needs from a release, and what to call it.
const FILES = {
  windows: { re: /-windows-x64-setup\.exe$/, name: 'Windows installer' },
  mac: { re: /-mac-universal\.dmg$/, name: 'Mac app' },
  deb: { re: /-linux-amd64\.deb$/, name: '.deb file' },
  appimage: { re: /-linux-x86_64\.AppImage$/, name: 'AppImage file' },
};

/** Mac: the .app this is running from (…/Crystal Circuit.app/Contents/MacOS/Crystal Circuit), or ''. */
function macBundle() {
  const b = path.resolve(process.execPath, '..', '..', '..');
  return b.endsWith('.app') ? b : '';
}

/** 'windows', 'mac', 'deb', 'appimage' or 'other' (e.g. running from a folder while developing). */
function installKind() {
  if (TEST.kind) return TEST.kind;
  if (process.platform === 'win32') return fs.existsSync(path.join(path.dirname(process.execPath), 'Uninstall Crystal Circuit.exe')) ? 'windows' : 'other';
  if (process.platform === 'darwin') return app.isPackaged && macBundle() ? 'mac' : 'other';
  if (process.env.APPIMAGE) return 'appimage';
  if (process.execPath.startsWith(DEB_DIR)) return 'deb';
  return 'other';
}

function isNewer(a, b) {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) > (pb[i] || 0)) return true; if ((pa[i] || 0) < (pb[i] || 0)) return false; }
  return false;
}

/** The latest release and the file this install needs from it, or a reason why not. */
async function latestAsset(kind, current) {
  const headers = { Accept: 'application/vnd.github+json' }; if (TEST.token) headers.Authorization = `Bearer ${TEST.token}`;
  const r = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers, cache: 'no-store' });
  if (!r.ok) throw new Error(`GitHub said ${r.status} when asked for the latest release`);
  const j = await r.json(), version = String(j.tag_name || '').replace(/^v/, '');
  if (!isNewer(version, current)) return { upToDate: true, version };
  const want = FILES[kind];
  const a = (j.assets || []).find(x => want.re.test(x.name || ''));
  if (!a || !String(a.browser_download_url || '').startsWith(DOWNLOAD_PREFIX)) throw new Error(`v${version} has no ${want.name}`);
  const sha = /^sha256:([0-9a-f]{64})$/i.exec(a.digest || '');
  return { version, url: a.browser_download_url, size: a.size, name: a.name, sha256: sha ? sha[1].toLowerCase() : null };
}

/** Download to dest, checking the size and (when GitHub gives one) the SHA-256. */
async function download(asset, dest, progress) {
  const r = await net.fetch(asset.url, { cache: 'no-store' });
  if (!r.ok || !r.body) throw new Error(`Download failed (${r.status})`);
  const hash = crypto.createHash('sha256'), out = fs.createWriteStream(dest, { mode: 0o644 });
  let got = 0, last = -1;
  const reader = r.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      hash.update(value); got += value.length;
      if (!out.write(Buffer.from(value))) await new Promise(res => out.once('drain', res));
      const pct = asset.size ? Math.floor(got / asset.size * 100) : 0;
      if (pct !== last) { last = pct; progress({ stage: 'download', pct }); }
    }
  } finally { await new Promise(res => out.end(res)); }
  if (asset.size && got !== asset.size) throw new Error('The download was cut short: try again');
  if (asset.sha256 && hash.digest('hex') !== asset.sha256) { await fsp.rm(dest, { force: true }); throw new Error('The downloaded file didn\'t match GitHub\'s fingerprint for it, so it wasn\'t installed'); }
}

const run = (cmd, args) => new Promise(res => {
  let err = '';
  const p = spawn(cmd, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  p.stderr.on('data', d => { err += d; if (err.length > 4000) err = err.slice(-4000); });
  p.on('error', e => res({ code: -1, err: e.message }));
  p.on('close', code => res({ code, err }));
});

async function installDeb(file) {
  const aptGet = ['/usr/bin/apt-get', '/bin/apt-get'].find(p => fs.existsSync(p));
  if (!fs.existsSync('/usr/bin/pkexec') || !aptGet) return { ok: false, reason: 'no-pkexec', message: 'This system has no pkexec/apt-get, so the update can\'t be installed from inside the app.' };
  const r = await run('/usr/bin/pkexec', [aptGet, 'install', '-y', file]);
  if (r.code === 0) return { ok: true };
  if (r.code === 126 || r.code === 127) return { ok: false, reason: 'cancelled', message: 'The update needs your password to install. Nothing was changed.' };
  return { ok: false, reason: 'apt', message: `apt couldn't install it (code ${r.code}): ${r.err.trim().split('\n').slice(-2).join(' ') || 'no details'}` };
}

async function installAppImage(asset, progress) {
  const cur = process.env.APPIMAGE, tmp = cur + '.new';
  try { await fsp.access(path.dirname(cur), fs.constants.W_OK); } catch { return { ok: false, reason: 'readonly', message: `The AppImage's folder (${path.dirname(cur)}) can't be written to, so it can't replace itself.` }; }
  await download(asset, tmp, progress);
  await fsp.chmod(tmp, 0o755);
  await fsp.rename(tmp, cur); // replacing a running AppImage is fine on Linux: the old one stays open until it quits
  return { ok: true };
}

/** Windows: hand over to the new version's installer. It waits for the game to close, installs, and opens it again. */
function installWindows(file) {
  return new Promise(res => {
    const p = spawn(file, ['--updated', '--force-run'], { detached: true, stdio: 'ignore' });
    p.once('error', e => res({ ok: false, reason: 'blocked', message: `Windows wouldn't start the update (${e.code || e.message}). Nothing was changed.` }));
    p.once('spawn', () => { p.unref(); res({ ok: true }); });
  });
}

/** Mac: why this copy can't replace itself where it is, or null when it can. Asked before anything is downloaded. */
async function macProblem() {
  const bundle = macBundle();
  // Opened straight from the disk image, or from Downloads (macOS then runs it from a hidden read-only copy).
  if (bundle.startsWith('/Volumes/') || bundle.includes('/AppTranslocation/')) return { ok: false, reason: 'move', message: 'Crystal Circuit needs to be in your Applications folder to update itself. Quit it, drag it into Applications, open it from there and try again.' };
  try { await fsp.access(path.dirname(bundle), fs.constants.W_OK); } catch { return { ok: false, reason: 'readonly', message: `This Mac account can't change apps in ${path.dirname(bundle)}, so the update can't be installed from inside the game.` }; }
  return null;
}

async function installMac(asset, progress) {
  const bundle = macBundle(), dir = path.dirname(bundle);
  const tmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'cc-update-')), dmg = path.join(tmp, 'update.dmg'), mnt = path.join(tmp, 'disk');
  const fresh = path.join(dir, '.Crystal Circuit new.app'), old = path.join(dir, '.Crystal Circuit old.app');
  const rm = f => run('/bin/rm', ['-rf', f]); // not fs.rm: Electron's file functions treat the app.asar inside as a folder
  const must = async (what, cmd, args) => { const r = await run(cmd, args); if (r.code !== 0) throw new Error(`${what} (${r.err.trim().split('\n').pop() || 'code ' + r.code})`); };
  let mounted = false;
  try {
    await download(asset, dmg, progress);
    progress({ stage: 'install', pct: 100 });
    await fsp.mkdir(mnt);
    await must('The download couldn\'t be opened', '/usr/bin/hdiutil', ['attach', '-nobrowse', '-noautoopen', '-readonly', '-mountpoint', mnt, dmg]);
    mounted = true;
    await rm(fresh); await rm(old);
    await must('The new version couldn\'t be copied', '/usr/bin/ditto', [path.join(mnt, 'Crystal Circuit.app'), fresh]);
    await must('The new version didn\'t copy properly', '/usr/bin/codesign', ['--verify', '--deep', '--strict', fresh]);
    await fsp.rename(bundle, old); // a running app can be moved: it stays open until it quits
    try { await fsp.rename(fresh, bundle); } catch (e) { await fsp.rename(old, bundle); throw e; }
    return { ok: true, old };
  } catch (e) {
    await rm(fresh);
    if (e.code === 'EPERM' || e.code === 'EACCES') return { ok: false, reason: 'permission', message: 'macOS stopped the game from replacing itself. Nothing was changed. You can allow it in System Settings, Privacy & Security, App Management, or get the new version from the download page.' };
    throw e;
  } finally {
    if (mounted) await run('/usr/bin/hdiutil', ['detach', mnt, '-force']);
    await rm(tmp);
  }
}

/** Mac: once this process has gone, tidy the old copy away and open the new one. */
function reopenMac(bundle, old) {
  spawn('/bin/sh', ['-c', 'while /bin/kill -0 "$1" 2>/dev/null; do sleep 0.2; done; /bin/rm -rf "$3"; exec /usr/bin/open "$2"', 'sh', String(process.pid), bundle, old], { detached: true, stdio: 'ignore' }).unref();
}

/** Windows: installers left in the temp folder by earlier updates (one can't delete itself while it is running). */
async function tidyWindows() {
  if (process.platform !== 'win32') return;
  try { for (const n of await fsp.readdir(os.tmpdir())) if (/^crystal-circuit-update-v[\d.]+\.exe$/.test(n)) await fsp.rm(path.join(os.tmpdir(), n), { force: true }).catch(() => {}); } catch { /* next time */ }
}

let busy = false;
function register(ipcMain, current) {
  if (TEST.as) current = TEST.as;
  setTimeout(tidyWindows, 20000);
  ipcMain.handle('cc:install-update', async e => {
    if (busy) return { ok: false, reason: 'busy', message: 'Already updating.' };
    busy = true;
    const progress = p => { try { e.sender.send('cc:update-progress', p); } catch { /* window gone */ } };
    try {
      const kind = installKind();
      if (kind === 'other') return { ok: false, reason: 'other', message: 'This copy wasn\'t installed the usual way, so it can\'t update itself.' };
      if (kind === 'mac') { const no = await macProblem(); if (no) return no; }
      progress({ stage: 'check', pct: 0 });
      const a = await latestAsset(kind, current);
      if (a.upToDate) return { ok: false, reason: 'up-to-date', message: `You already have the latest version (v${current}).` };
      let res;
      if (TEST.dry) {
        const file = path.join(os.tmpdir(), `cc-dry-run-${a.name}`);
        await download(a, file, progress);
        const size = (await fsp.stat(file)).size; await fsp.rm(file, { force: true });
        return { ok: false, reason: 'dry-run', version: a.version, size, checked: !!a.sha256, message: `Dry run: downloaded ${a.name} (${size} bytes)${a.sha256 ? ', fingerprint matched' : ''}; nothing installed.` };
      }
      if (kind === 'deb') {
        const file = path.join(os.tmpdir(), `crystal-circuit-update-v${a.version}.deb`);
        await download(a, file, progress);
        progress({ stage: 'install', pct: 100 });
        res = await installDeb(file);
        fsp.rm(file, { force: true }).catch(() => {});
      } else if (kind === 'windows') {
        const file = path.join(os.tmpdir(), `crystal-circuit-update-v${a.version}.exe`);
        await download(a, file, progress);
        progress({ stage: 'install', pct: 100 });
        res = await installWindows(file);
      } else if (kind === 'mac') res = await installMac(a, progress);
      else res = await installAppImage(a, progress);
      if (!res.ok) return res;
      progress({ stage: 'restart', pct: 100 });
      try { session.defaultSession.flushStorageData(); } catch { /* it is also written when the app closes */ }
      // Restart through the same launcher a menu click uses (it sorts out the sandbox), on the new version.
      setTimeout(() => {
        if (kind === 'deb') app.relaunch({ execPath: '/usr/bin/crystal-circuit', args: [] });
        else if (kind === 'appimage') app.relaunch({ execPath: process.env.APPIMAGE, args: [] });
        else if (kind === 'mac') reopenMac(macBundle(), res.old);
        // Windows: the installer opens the new version itself.
        BrowserWindow.getAllWindows().forEach(w => w.destroy());
        app.exit(0);
      }, 1200);
      return { ok: true, version: a.version };
    } catch (err) {
      return { ok: false, reason: 'error', message: err && err.message ? err.message : String(err) };
    } finally { busy = false; }
  });
}

module.exports = { register, installKind, isNewer, latestAsset };

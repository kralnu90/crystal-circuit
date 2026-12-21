// Crystal Circuit for Linux (Electron). The whole game is copied into www/ (npm run stage) and served from a private
// app://game/ address, so it plays offline exactly like the website. Links to other sites (Ko-fi, the website,
// email) open in your normal browser. The game asks for no permissions; nothing else is allowed.
'use strict';
const { app, BrowserWindow, protocol, shell, session, Menu, nativeImage, ipcMain } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const updater = require('./updater');

const WWW = path.join(__dirname, 'www');
const START = 'app://game/index.html';
const VERSION = app.getVersion();

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8',
};

// app:// is registered before the app is ready: "standard" (normal URLs and relative paths, its own origin, so the
// save in localStorage stays put), "secure" (like https), fetch-able, and streamable (music seeks in long tracks).
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, codeCache: true } }]);
app.setName('Crystal Circuit');
// No spell-checking: the game has no text to check, and Chromium would otherwise download a dictionary from Google
// the moment the app starts. Switched off as each session is created, before it can ask.
app.on('session-created', ses => { try { ses.setSpellCheckerEnabled(false); ses.setSpellCheckerLanguages([]); } catch (e) { /* not on this system */ } });

/** Serve a file from www/ for an app://game/... request (never anything outside www/). Byte ranges for audio. */
async function serve(request) {
  const url = new URL(request.url);
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.normalize(path.join(WWW, rel));
  if (file !== WWW && !file.startsWith(WWW + path.sep)) return new Response('Forbidden', { status: 403 });
  try {
    const body = await fs.readFile(file);
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const range = /bytes=(\d*)-(\d*)/.exec(request.headers.get('range') || '');
    if (range) {
      const size = body.length;
      let s = range[1] ? +range[1] : 0, e = range[2] ? +range[2] : size - 1;
      if (!range[1] && range[2]) { s = Math.max(0, size - +range[2]); e = size - 1; }
      e = Math.min(e, size - 1);
      if (s > e) return new Response('', { status: 416, headers: { 'content-range': `bytes */${size}` } });
      return new Response(body.subarray(s, e + 1), { status: 206, headers: { 'content-type': type, 'content-range': `bytes ${s}-${e}/${size}`, 'accept-ranges': 'bytes', 'content-length': String(e - s + 1) } });
    }
    return new Response(body, { headers: { 'content-type': type, 'accept-ranges': 'bytes', 'cache-control': 'no-cache' } });
  } catch {
    return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
  }
}

const isGame = url => url.startsWith('app://game/');
const openOutside = url => { if (/^(https?|mailto):/i.test(url)) shell.openExternal(url).catch(() => {}); };

function createWindow() {
  const icon = nativeImage.createFromPath(path.join(WWW, 'icons', 'icon-512.png'));
  const win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 360, minHeight: 600,
    title: 'Crystal Circuit', backgroundColor: '#070916', icon, autoHideMenuBar: true, show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false,
      additionalArguments: [`--cc-version=${VERSION}`],
    },
  });
  win.once('ready-to-show', () => win.show());
  // Every link that isn't the game itself goes to your browser; the game never opens other windows.
  win.webContents.setWindowOpenHandler(({ url }) => { openOutside(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!isGame(url)) { e.preventDefault(); openOutside(url); } });
  // F11 full screen; Ctrl+Shift+I developer tools (handy when reporting a bug).
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (input.control && input.shift && input.key.toLowerCase() === 'i') { win.webContents.toggleDevTools(); e.preventDefault(); }
  });
  win.loadURL(START);
  return win;
}

if (!app.requestSingleInstanceLock()) {
  app.quit(); // already open: the first copy comes to the front instead
} else {
  app.on('second-instance', () => {
    const w = BrowserWindow.getAllWindows()[0];
    if (w) { if (w.isMinimized()) w.restore(); w.focus(); }
  });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle('app', serve);
    const ses = session.defaultSession;
    const ALLOWED = new Set(['fullscreen', 'clipboard-sanitized-write']); // nothing else (no camera, mic, location, notifications)
    ses.setPermissionRequestHandler((wc, permission, callback) => callback(ALLOWED.has(permission)));
    ses.setPermissionCheckHandler((wc, permission) => ALLOWED.has(permission));
    updater.register(ipcMain, VERSION);
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}

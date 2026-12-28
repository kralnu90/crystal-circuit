// Tells the game it is running as the Windows, Mac or Linux app (index.html reads window.ccDesktop): no service worker, and updates
// come from GitHub Releases through updater.js. Nothing else is exposed to the page.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

const arg = process.argv.find(a => a.startsWith('--cc-version='));
contextBridge.exposeInMainWorld('ccDesktop', Object.freeze({
  platform: process.platform,
  version: arg ? arg.slice('--cc-version='.length) : '',
  // One-click update: downloads the latest release's file for this system, checks it, installs it over this one and
  // restarts. Resolves to { ok, reason, message }. onUpdateProgress(fn) gets { stage, pct }.
  installUpdate: () => ipcRenderer.invoke('cc:install-update'),
  onUpdateProgress: fn => { const h = (e, p) => fn(p); ipcRenderer.on('cc:update-progress', h); return () => ipcRenderer.removeListener('cc:update-progress', h); },
}));

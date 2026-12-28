// Copies the game into an app's www/ folder, for the Android app (apps/android) and the Windows, Mac and Linux app (apps/desktop).
// Usage (from either app folder):  node ../shared/stage.mjs <android|desktop>
//
// What goes in: every picture folder in full (the website fetches some, like the hero sprites, only when they're
// first needed, so the service worker's CORE list in sw.js isn't the whole set; it is still checked, and every file
// on it must be here), the .ogg music and sounds (Android's WebView and the desktop apps play .ogg; the .m4a copies are
// only for iPhones), and the two fonts from apps/shared/fonts (the website gets them from Google Fonts, the apps have
// to work offline from the first launch). sw.js itself is left out: inside an app the files are already on the
// device, and the game doesn't start a service worker there.
import { cpSync, rmSync, mkdirSync, existsSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const platform = process.argv[2];
if (!['android', 'desktop'].includes(platform)) { console.error('usage: node stage.mjs <android|desktop>'); process.exit(2); }
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');           // the game (repo root)
const www = resolve(here, '..', platform, 'www');

const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const m = /const CORE=\[([\s\S]*?)\];/.exec(sw);
if (!m) throw new Error('stage: could not find the CORE list in sw.js');
const core = [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]).filter(f => f !== './');

const version = JSON.parse(readFileSync(join(root, 'version.json'), 'utf8')).version;
let html = readFileSync(join(root, 'index.html'), 'utf8');
if (!html.includes(`const GAME_VERSION='${version}'`)) throw new Error(`stage: index.html's GAME_VERSION doesn't match version.json (${version})`);

rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });
const FOLDERS = ['art', 'portraits', 'sprites', 'gear', 'creatures', 'icons'];
for (const d of FOLDERS) cpSync(join(root, d), join(www, d), { recursive: true });
for (const f of core) {
  if (f === 'index.html') continue;
  const from = join(root, f);
  if (!existsSync(from)) throw new Error(`stage: missing ${f} (listed in sw.js)`);
  if (!existsSync(join(www, f))) { mkdirSync(dirname(join(www, f)), { recursive: true }); cpSync(from, join(www, f)); }
}
// Every picture the page names directly must be in the app (a missing one would only show up as a blank in a fight).
for (const [, f] of html.matchAll(/['"`]((?:art|portraits|sprites|gear|creatures|icons)\/[A-Za-z0-9_.-]+\.(?:png|webp|jpg))['"`]/g))
  if (!existsSync(join(www, f))) throw new Error(`stage: index.html uses ${f}, which isn't in the game folder`);
cpSync(join(root, 'version.json'), join(www, 'version.json'));
mkdirSync(join(www, 'audio'), { recursive: true });
let audio = 0;
for (const f of readdirSync(join(root, 'audio'))) if (f.endsWith('.ogg')) { cpSync(join(root, 'audio', f), join(www, 'audio', f)); audio++; }
cpSync(join(here, 'fonts'), join(www, 'fonts'), { recursive: true });

// The same page, with its fonts from the app instead of Google.
const before = html;
html = html.replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*/, '')
  .replace(/<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\s*/, '')
  .replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/css2[^"]*">/, '<link rel="stylesheet" href="fonts/fonts.css">');
if (html === before || /fonts\.googleapis\.com/.test(html)) throw new Error('stage: could not swap the Google Fonts link for the bundled fonts');
writeFileSync(join(www, 'index.html'), html);
// The app's own package version follows the game (electron-builder names and stamps the desktop files from it).
const pkgFile = resolve(here, '..', platform, 'package.json'), pkg = JSON.parse(readFileSync(pkgFile, 'utf8'));
if (pkg.version !== version) { pkg.version = version; writeFileSync(pkgFile, JSON.stringify(pkg, null, 2) + '\n'); console.log(`set ${platform}/package.json version to ${version}`); }
writeFileSync(join(www, 'app.json'), JSON.stringify({ platform, version, built: new Date().toISOString() }) + '\n');

let bytes = 0, files = 0;
const walk = d => { for (const n of readdirSync(d)) { const p = join(d, n), s = statSync(p); if (s.isDirectory()) walk(p); else { bytes += s.size; files++; } } };
walk(www);
console.log(`staged Crystal Circuit v${version} for ${platform}: ${files} files (${audio} sounds), ${(bytes / 1048576).toFixed(1)} MB`);

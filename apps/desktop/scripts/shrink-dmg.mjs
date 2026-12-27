// Repacks the finished Mac .dmg with LZMA (macOS 10.15 and newer read it), which electron-builder can't do itself: the
// same disk image, a good deal smaller to download. Runs at the end of `npm run dist:mac`.
import { execFileSync } from 'node:child_process';
import { readdirSync, renameSync, statSync } from 'node:fs';

const dmg = readdirSync('dist').filter(f => f.endsWith('-mac-universal.dmg')).map(f => 'dist/' + f)[0];
if (!dmg) throw new Error('shrink-dmg: no .dmg in dist/');
const mb = f => (statSync(f).size / 1048576).toFixed(0) + ' MB', before = mb(dmg);
execFileSync('/usr/bin/hdiutil', ['convert', dmg, '-format', 'ULMO', '-o', 'dist/small.dmg'], { stdio: 'inherit' });
renameSync('dist/small.dmg', dmg);
console.log(`${dmg}: ${before} -> ${mb(dmg)}`);

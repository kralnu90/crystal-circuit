// Prints the What's New entry for a version from index.html's CHANGES list (used for the release notes).
// Usage: node apps/shared/whatsnew.mjs 1.19.0
import { readFileSync } from 'node:fs';
const v = process.argv[2];
const s = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const list = s.slice(s.indexOf('const CHANGES=['));
const m = new RegExp(`\\['${v.replace(/\./g, '\\.')}','((?:[^'\\\\]|\\\\.)*)'\\]`).exec(list);
if (!m) { console.error('no What\'s New entry for ' + v); process.exit(1); }
process.stdout.write(m[1].replace(/\\(.)/g, '$1') + '\n');

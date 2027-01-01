// Prints the What's New entry for a version from index.html's CHANGES list (used for the release notes).
// Usage: node apps/shared/whatsnew.mjs 1.19.0
// An entry is either [version, 'text'] (up to 1.24) or [version, date, headline, [['New', 'text'], ['Fixed', 'text']], picture] (from 1.25).
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const v = process.argv[2];
const s = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const at = s.indexOf('const CHANGES=[') + 'const CHANGES='.length;
// The list ends at the bracket that closes it: count brackets, skipping the ones inside quotes
let end = at, deep = 0, q = '';
for (; end < s.length; end++) {
  const c = s[end];
  if (q) { if (c === '\\') end++; else if (c === q) q = ''; continue; }
  if (c === "'" || c === '"' || c === '`') q = c;
  else if (c === '[') deep++;
  else if (c === ']' && --deep === 0) break;
}
const e = vm.runInNewContext(s.slice(at, end + 1)).find(x => x[0] === v);
if (!e) { console.error('no What\'s New entry for ' + v); process.exit(1); }
process.stdout.write((e.length < 3 ? e[1] : `**${e[2]}**\n\n` + e[3].map(([k, t]) => `- **${k}:** ${t}`).join('\n')) + '\n');

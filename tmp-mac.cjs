const { _electron: electron } = require('./apps/desktop/node_modules/playwright');
const { spawn, execSync } = require('child_process'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const lines = []; const lg = spawn('/usr/bin/log', ['stream', '--style', 'compact', '--predicate', 'process == "tccd" AND eventMessage CONTAINS "kralnu"']);
let cur = 'start'; lg.stdout.on('data', d => String(d).split('\n').forEach(l => { if (/kTCCService/.test(l)) lines.push(cur + ' :: ' + l.slice(0, 330)); }));
const EXE = '/Applications/Crystal Circuit.app/Contents/MacOS/Crystal Circuit';
async function t(name, args, fn) { cur = name; try { execSync('tccutil reset All com.kralnugames.crystalcircuit'); } catch {}
  const p = '/tmp/p-' + name; const a = await electron.launch({ executablePath: EXE, args: ['--user-data-dir=' + p, ...args], timeout: 60000 }); const w = await a.firstWindow();
  await w.waitForFunction(() => typeof SPL !== 'undefined' && SPL.ready, null, { timeout: 60000 }); await sleep(4000); const n0 = lines.length;
  cur = name + '+act'; if (fn) await fn(w, a); await sleep(7000);
  let shot = 'ok'; try { await w.screenshot({ timeout: 8000 }); } catch (e) { shot = 'TIMEOUT'; }
  console.log(`\n### ${name}: before acting ${n0}, after ${lines.length} tcc lines; screenshot ${shot}`); lines.splice(0).slice(0, 14).forEach(l => console.log('   ' + l));
  await Promise.race([a.close(), sleep(8000)]); try { execSync('pkill -9 -x "Crystal Circuit"'); } catch {} await sleep(2000); }
(async () => { await sleep(3000);
  await t('idle', [], null);
  await t('click', [], w => w.mouse.click(300, 300));
  await t('audiocontext', [], w => w.evaluate(() => { const c = new AudioContext(), o = c.createOscillator(); o.connect(c.destination); o.start(); c.resume(); }));
  await t('permquery', [], w => w.evaluate(() => navigator.permissions.query({ name: 'microphone' })));
  await t('mute', ['--mute-audio'], w => w.mouse.click(300, 300));
  await t('fakecapture', ['--disable-features=AudioServiceOutOfProcess'], w => w.mouse.click(300, 300));
  lg.kill(); process.exit(0); })().catch(e => { console.error(e); lines.forEach(l => console.log(l)); process.exit(1); });

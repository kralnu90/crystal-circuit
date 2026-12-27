const { _electron: electron } = require('./apps/desktop/node_modules/playwright');
const { spawn, execSync } = require('child_process'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let lines = []; const lg = spawn('/usr/bin/log', ['stream', '--style', 'compact', '--predicate', 'process == "tccd"']);
lg.stdout.on('data', d => String(d).split('\n').forEach(l => { if (/kTCCService(Microphone|AudioCapture|ScreenCapture)|crystalcircuit/i.test(l)) lines.push(l.slice(0, 260)); }));
const EXE = '/Applications/Crystal Circuit.app/Contents/MacOS/Crystal Circuit';
const ACT = { idle: null, click: w => w.mouse.click(300, 300), mute: w => w.mouse.click(300, 300),
  audiocontext: w => w.evaluate(async () => { const c = new AudioContext(), o = c.createOscillator(); o.connect(c.destination); o.start(); await c.resume(); await new Promise(r => setTimeout(r, 1500)); window.__t = c.currentTime; }) };
async function t(name) { try { execSync('tccutil reset All com.kralnugames.crystalcircuit', { stdio: 'ignore' }); } catch {}
  const a = await electron.launch({ executablePath: EXE, args: ['--user-data-dir=/tmp/p-' + name + Date.now(), ...(name === 'mute' ? ['--mute-audio'] : [])], timeout: 60000 }); const w = await a.firstWindow();
  await w.waitForFunction(() => typeof SPL !== 'undefined' && SPL.ready, null, { timeout: 60000 }); await sleep(4000); const n0 = lines.length;
  if (ACT[name]) await ACT[name](w); await sleep(7000);
  const snd = await w.evaluate(() => [window.__t, typeof AUD !== 'undefined' && AUD.ctx && AUD.ctx.state].join(' '));
  let shot = 'ok'; try { await w.screenshot({ timeout: 8000 }); } catch (e) { shot = 'TIMEOUT'; }
  execSync(`screencapture -x /tmp/s.png`); 
  console.log(`\n### ${name}: tcc lines before acting ${n0}, after ${lines.length}; page picture ${shot}; sound ${snd}; mic lines ${lines.filter(l => /Microphone/.test(l)).length}`);
  lines.filter(l => /Microphone|AudioCapture/.test(l)).slice(0, 6).forEach(l => console.log('   ' + l)); lines = [];
  await Promise.race([a.close(), sleep(8000)]); try { execSync('pkill -9 -x "Crystal Circuit"'); } catch {} await sleep(2000); }
(async () => { await sleep(3000); for (const n of process.argv.slice(2)) await t(n); lg.kill(); process.exit(0); })().catch(e => { console.error(e); lines.forEach(l => console.log(l)); process.exit(1); });

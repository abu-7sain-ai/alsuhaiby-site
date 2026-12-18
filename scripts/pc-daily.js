// pc-daily.js — what this PC does by itself every day (owner, 2026-12-18): "the cloud tries first; anything it cannot
// finish is done by this PC the same day, with nobody starting it."
// Run by the Windows task «alsuhaiby-audit-daily» (audit-daily.vbs; 14:47 + at logon + run-as-soon-as-possible-if-missed):
//   1. pull both repos            2. night.js on every video still unwritten (the cloud's hand-offs): download → write → audit → queue
//      (concurrency 3, ONE retry, then set aside; a failed video never stops the batch)
//   3. audit-daily.js (audit.js) as the safety net for anything the cloud queued
//   4. HEARTBEAT: alsuhaiby-library/pc-heartbeat.json {date, at, written, audited, setAside, ok, reason}, pushed — waiting.js reads it
// Any failure → one Telegram ⚠️ with the reason (the wrapper adds its own if this script cannot even start).
//   node scripts/pc-daily.js [--dry]
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ROOT, LIB_DIR, args, readJson, writeJson, kuwaitDay } from './lib/common.js';
import { remaining, gitPull, gitSync } from './lib/pipeline.js';
import { alert } from './lib/status.js';

const A = args();
const LOG = path.join(ROOT, 'data', 'run-pc-daily.log');
const log = (m) => { const l = `[${new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kuwait' })}] ${m}`; console.log(l); try { fs.appendFileSync(LOG, l + '\n'); } catch {} };
export const HEARTBEAT = path.join(LIB_DIR, 'pc-heartbeat.json');

const hb = { date: kuwaitDay(), at: null, written: 0, audited: 0, setAside: 0, ok: false, reason: 'the run did not finish' };
const problems = [];

function run(script, argv, tag) {
  return new Promise((res) => {
    const out = fs.openSync(path.join(ROOT, 'data', `run-${tag}.out`), 'a');
    const c = spawn(process.execPath, [script, ...argv], { cwd: ROOT, stdio: ['ignore', out, out], windowsHide: true });
    c.on('exit', (x) => res(x)); c.on('error', () => res(-1));
  });
}
const fresh = (file, since) => { try { return fs.statSync(file).mtimeMs >= since ? readJson(file, {}) : {}; } catch { return {}; } };

async function main() {
  try { gitPull(ROOT); gitPull(LIB_DIR); } catch (e) { problems.push(`git pull: ${String(e.message).slice(0, 150)}`); }
  const todo = remaining();
  log(`start · ${todo.length} video(s) to write${todo.length ? ': ' + todo.map((v) => v.id).join(', ') : ''}`);
  if (A.dry) { log('dry: nothing run'); process.exit(0); }

  // 2. WRITE (night.js audits each article inside the same run before it reaches the queue)
  if (todo.length) {
    const t0 = Date.now();
    const code = await run('scripts/night.js', ['--concurrency', '3', '--retry-once', '--no-telegram', '--minutes=150', '--margin', '9'], 'night');
    const r = fresh(path.join(ROOT, 'data', 'run-night.json'), t0);
    hb.written = r.written || 0;
    hb.audited += hb.written; // written here = audited here
    hb.setAside = r.failed || 0;
    for (const f of r.details?.failed || []) problems.push(`${f.id} set aside at «${f.step}»: ${String(f.reason).slice(0, 100)}`);
    if (code !== 0) problems.push(`night.js exit ${code}`);
    if (r.stopped) problems.push(`writing stopped early: ${r.stopped}${r.stopReason ? ` (${String(r.stopReason).slice(0, 120)})` : ''}`);
    log(`writing done · written ${hb.written} · set aside ${hb.setAside} · exit ${code}`);
  }

  // 3. AUDIT safety net
  const t1 = Date.now();
  const acode = await run('scripts/audit-daily.js', [], 'audit-daily');
  const ar = fresh(path.join(ROOT, 'data', 'run-audit.json'), t1);
  hb.audited += ar.audited || 0;
  hb.setAside += ar.failed || 0;
  if (acode !== 0) problems.push(`audit-daily.js exit ${acode}`);
  log(`audit safety net done · audited ${ar.audited || 0} · exit ${acode}`);
}

try { await main(); } catch (e) { problems.push(`crash: ${String(e?.message || e).slice(0, 200)}`); }
hb.at = new Date().toISOString();
hb.ok = problems.length === 0;
hb.reason = hb.ok ? '' : problems.join(' · ').slice(0, 400);
if (!A.dry) {
  try { writeJson(HEARTBEAT, hb); gitSync(LIB_DIR, ['pc-heartbeat.json'], `pc heartbeat ${hb.date}${hb.ok ? '' : ' (failed)'}`, { push: true }); log(`heartbeat pushed: ${JSON.stringify(hb)}`); }
  catch (e) { problems.push(`heartbeat not pushed: ${String(e.message).slice(0, 120)}`); hb.ok = false; log(`FAILED heartbeat: ${e.message}`); }
  if (problems.length) alert(`⚠️ alsuhaiby PC ${hb.date}: ${problems.join(' · ').slice(0, 600)}`);
}
log(`end · ${hb.ok ? 'ok' : 'FAILED: ' + hb.reason}`);
process.exit(hb.ok ? 0 : 1);

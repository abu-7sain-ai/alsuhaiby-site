// waiting.js — ONE Telegram message a day, only when something is waiting for his PC (owner, 2026-12-14). Nothing waiting = silence.
// Runs in GitHub Actions (.github/workflows/waiting.yml), so it still reports when the PC or its scheduled task is dead.
//   node scripts/waiting.js [--dry]
import path from 'node:path';
import { LIB_DIR, args, readJson, kuwaitDay } from './lib/common.js';
import { remaining, queued } from './lib/pipeline.js';
import { auditData, isAudited } from './lib/publishable.js';
import { alert } from './lib/status.js';

/** The one daily message (owner, 2026-12-18). Nothing waiting = null. Otherwise it says what the PC really did today. */
export function waitingMessage({ write, audit }, heartbeat, today) {
  if (!write && !audit) return null;
  const counts = `${write} فيديو يبي كتابة، و${audit} مقال يبي تدقيق`;
  if (!heartbeat || heartbeat.date !== today) return `⏳ alsuhaiby.com: جهازك ما اشتغل اليوم — ${counts}.`;
  if (!heartbeat.ok) return `⏳ alsuhaiby.com: جهازك اشتغل وفشل: ${String(heartbeat.reason || 'سبب غير معروف').slice(0, 300)} — ${counts}.`;
  return `⏳ alsuhaiby.com: بانتظار جهازك — ${counts}.`;
}

export function counts() {
  const audit = auditData();
  if (!audit || !readJson(path.join(LIB_DIR, 'library.json'), null)) throw new Error('library not reachable');
  return { write: remaining().length, audit: queued().filter((q) => !isAudited(String(q.id), audit)).length };
}

if (process.argv[1] && /waiting\.js$/.test(process.argv[1])) {
  let text;
  try { const c = counts(); console.log(JSON.stringify(c)); text = waitingMessage(c, readJson(path.join(LIB_DIR, 'pc-heartbeat.json'), null), kuwaitDay()); }
  catch (e) { text = `⚠️ alsuhaiby.com: ما قدرنا نعد المنتظر (${String(e.message).slice(0, 200)})`; process.exitCode = 1; }
  if (text && !args().dry && !alert(text)) process.exitCode = 1;
  if (text) console.log(text);
}

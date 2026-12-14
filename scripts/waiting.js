// waiting.js — ONE Telegram message a day, only when something is waiting for his PC (owner, 2026-12-14). Nothing waiting = silence.
// Runs in GitHub Actions (.github/workflows/waiting.yml), so it still reports when the PC or its scheduled task is dead.
//   node scripts/waiting.js [--dry]
import path from 'node:path';
import { LIB_DIR, args, readJson } from './lib/common.js';
import { remaining, queued } from './lib/pipeline.js';
import { auditData, isAudited } from './lib/publishable.js';
import { alert } from './lib/status.js';

export function waitingMessage({ write, audit }) {
  if (!write && !audit) return null;
  return `⏳ alsuhaiby.com: بانتظار جهازك — ${write} فيديو يبي كتابة، و${audit} مقال يبي تدقيق.`;
}

export function counts() {
  const audit = auditData();
  if (!audit || !readJson(path.join(LIB_DIR, 'library.json'), null)) throw new Error('library not reachable');
  return { write: remaining().length, audit: queued().filter((q) => !isAudited(String(q.id), audit)).length };
}

if (process.argv[1] && /waiting\.js$/.test(process.argv[1])) {
  let text;
  try { const c = counts(); console.log(JSON.stringify(c)); text = waitingMessage(c); }
  catch (e) { text = `⚠️ alsuhaiby.com: ما قدرنا نعد المنتظر (${String(e.message).slice(0, 200)})`; process.exitCode = 1; }
  if (text && !args().dry && !alert(text)) process.exitCode = 1;
  if (text) console.log(text);
}

// A freshly written article must arrive in the queue already audited (owner, 2026-12-14). Fakes only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'alsuhaiby-queuetest-'));
process.env.LIB_DIR = tmp;
const { queueAudited } = await import('./lib/pipeline.js');
const { isAudited, auditData } = await import('./lib/publishable.js');
const { waitingMessage } = await import('./waiting.js');

const record = (status) => fs.writeFileSync(path.join(tmp, 'audit.json'), JSON.stringify({ n1: { status } }));
const staged = (seen) => ({ item: { id: 'n1' }, commit: () => { seen.push({ audited: isAudited('n1', auditData()) }); return 'slug'; } });

test('the article is audited before it is moved into the queue', async () => {
  fs.rmSync(path.join(tmp, 'audit.json'), { force: true });
  const seen = [], order = [];
  const slug = await queueAudited(staged(seen), async (item) => { order.push(`audit ${item.id}`); record('changed'); });
  assert.equal(slug, 'slug');
  assert.deepEqual(order, ['audit n1']);
  assert.deepEqual(seen, [{ audited: true }], 'at the moment it enters the queue it is already audited');
});
test('a failed, skipped or missing audit never reaches the queue', async () => {
  for (const bad of ['deferred', 'skipped', null]) {
    fs.rmSync(path.join(tmp, 'audit.json'), { force: true });
    const seen = [];
    await assert.rejects(queueAudited(staged(seen), async () => { if (bad) record(bad); }), /not queued/);
    await assert.rejects(queueAudited(staged(seen), async () => { throw new Error('claude failed'); }), /claude failed/);
    assert.equal(seen.length, 0);
  }
});
test('night.js writes through queueAudited, never straight into the queue', () => {
  const src = fs.readFileSync(new URL('./night.js', import.meta.url), 'utf8');
  assert.match(src, /queueAudited\(staged, \(item\) => auditArticle\(item/);
  assert.doesNotMatch(src, /\bqueuePage\(/);
});
test('the daily message only exists when something waits', () => {
  assert.equal(waitingMessage({ write: 0, audit: 0 }, null, "2026-12-18"), null);
  assert.match(waitingMessage({ write: 2, audit: 0 }, null, "2026-12-18"), /ما اشتغل اليوم/);
  assert.match(waitingMessage({ write: 2, audit: 0 }, { date: "2026-12-18", ok: false, reason: "boom" }, "2026-12-18"), /اشتغل وفشل: boom/);
  assert.match(waitingMessage({ write: 2, audit: 1 }, { date: "2026-12-18", ok: true }, "2026-12-18"), /بانتظار جهازك/);
  assert.equal(waitingMessage({ write: 0, audit: 0 }, null, "2026-12-18"), null);
});
test('the scheduled task runs pc-daily.js (write → audit → heartbeat), not the audit alone', () => {
  assert.match(fs.readFileSync(new URL('./audit-daily.vbs', import.meta.url), 'utf8'), /pc-daily\.js/);
  const src = fs.readFileSync(new URL('./pc-daily.js', import.meta.url), 'utf8');
  assert.match(src, /night\.js[\s\S]*retry-once[\s\S]*audit-daily\.js/);
});
test('the cloud retries a cut model reply once and hands a blocked download straight to the PC', () => {
  const src = fs.readFileSync(new URL('./daily.js', import.meta.url), 'utf8');
  assert.match(src, /async function retryCut/);
  assert.match(src, /catch \(e\) \{\s*setLedger\(p\.id, \{ status: 'failed'[^}]*cloud download/);
});

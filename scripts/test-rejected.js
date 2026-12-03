import test from 'node:test';
import assert from 'node:assert/strict';
import { build, render } from './rejected.js';

const AR = /[؀-ۿ]/;
test('every real non-published video has an Arabic reason, never raw error text', () => {
  const items = build();
  assert.ok(items.length > 0);
  for (const x of items) {
    assert.match(x.reason, AR, x.id);
    assert.doesNotMatch(x.reason, /ERROR|Command failed|ffmpeg|yt-dlp/i, x.id);
    assert.match(x.ifWeReturn, AR, x.id);
  }
});

test('brand-new fake entries in all three statuses get a non-empty reason and «لو رجعنا له» in the Markdown', () => {
  const led = {
    f1: { status: 'skipped', reason: 'A completely unexpected kind of clip nobody planned for.' }, // no rule fits → verbatim + marker
    f2: { status: 'skipped', reason: 'This is a promotional discount for tune-ups.' },
    f3: { status: 'deferred', reason: 'Command failed: ffmpeg -i x.mp4 -frames:v 1 out.webp' },
    f4: { status: 'deferred', reason: 'Some brand new failure text 12345' },
    f5: { status: 'excluded', reason: 'no video file (removed by TikTok before it was downloaded)' },
    f6: { status: 'excluded' }, // no reason recorded at all
    f7: { status: 'published' },
  };
  const items = build(led, { videos: [] });
  assert.equal(items.length, 6);
  const md = render(items);
  assert.ok(md.includes('مرفوضة: مو مادة مقال') && md.includes('معلّقة: فشلت تقنياً') && md.includes('ما فيه ملف فيديو'));
  for (const x of items) {
    assert.ok(x.reason.trim().length > 10, x.id);
    assert.ok(x.ifWeReturn.trim().length > 5, x.id);
    assert.ok(md.includes(`السبب: ${x.reason}`), x.id);
    assert.ok(md.includes(`لو رجعنا له: ${x.ifWeReturn}`), x.id);
  }
  // an unknown reason is carried verbatim with the marker, never dropped
  assert.match(items.find((x) => x.id === 'f1').reason, /A completely unexpected kind of clip/);
  assert.match(items.find((x) => x.id === 'f1').reason, /ما انترجم تلقائياً/);
  assert.match(items.find((x) => x.id === 'f4').reason, /Some brand new failure text/);
  assert.match(items.find((x) => x.id === 'f3').reason, AR);
});

test('headings are the clear labels', () => {
  const md = render(build());
  for (const h of ['## مرفوضة: مو مادة مقال', '## معلّقة: فشلت تقنياً', '## ما فيه ملف فيديو']) assert.ok(md.includes(h), h);
  assert.ok(!md.includes('مستبعدة') && !md.includes('مستثناة'));
});

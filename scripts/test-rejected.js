import test from 'node:test';
import assert from 'node:assert/strict';
import { build, render } from './rejected.js';

test('every non-published video has an Arabic reason, never raw error text', () => {
  const items = build();
  assert.ok(items.length > 0);
  for (const x of items) {
    assert.match(x.reason, /[؀-ۿ]/, x.id);
    assert.doesNotMatch(x.reason, /ERROR|Command failed|ffmpeg|yt-dlp/i, x.id);
    assert.match(x.ifWeReturn, /[؀-ۿ]/, x.id);
  }
});
test('markdown groups by the three statuses', () => {
  const md = render(build());
  for (const h of ['مستبعدة', 'معلّقة', 'مستثناة']) assert.ok(md.includes(h));
});

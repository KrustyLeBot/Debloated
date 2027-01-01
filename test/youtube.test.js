const test = require('node:test');
const assert = require('node:assert/strict');
const { shortsEscape, isShortsLabel, parseCount } = require('../src/youtube/lib.js');

test('shortsEscape leaves pages made of Shorts only', () => {
  assert.equal(shortsEscape('/shorts/abc123'), '/');
  assert.equal(shortsEscape('/shorts'), '/');
  assert.equal(shortsEscape('/@someone/shorts'), '/@someone');
  assert.equal(shortsEscape('/channel/UC123/shorts/'), '/channel/UC123');
  for (const path of ['/', '/watch', '/@someone', '/@shorts', '/@someone/videos', '/shortsfan', '/results']) {
    assert.equal(shortsEscape(path), null, path);
  }
});

test('isShortsLabel matches the bare name only', () => {
  assert.equal(isShortsLabel('\n  Shorts '), true);
  for (const text of ['Best shorts', 'Vidéos', '', undefined]) assert.equal(isShortsLabel(text), false);
});

test('parseCount reads the number of a label', () => {
  assert.equal(parseCount('8,039 watching now  '), 8039);
  assert.equal(parseCount('8\u202f039 spectateurs'), 8039);
  assert.equal(parseCount('1.234.567 Zuschauer'), 1234567);
  for (const text of ['', null, undefined, '12 k spectateurs', '1.2K watching']) assert.equal(parseCount(text), null);
});

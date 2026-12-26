const test = require('node:test');
const assert = require('node:assert/strict');
const { parsePage, formatDuration, formatAge, formatViews } = require('../src/lib.js');

test('parsePage recognises channels and videos only', () => {
  assert.deepEqual(parsePage('/Some_Streamer'), { type: 'channel', login: 'some_streamer' });
  assert.deepEqual(parsePage('/streamer/'), { type: 'channel', login: 'streamer' });
  assert.deepEqual(parsePage('/videos/123456'), { type: 'video', id: '123456' });
  assert.deepEqual(parsePage('/streamer/video/123456'), { type: 'video', id: '123456' });
  for (const path of ['/', '/directory', '/directory/following', '/streamer/videos', '/streamer/about', '/settings', '/videos/abc']) {
    assert.equal(parsePage(path), null, path);
  }
});

test('formatDuration', () => {
  assert.equal(formatDuration(16097), '4:28:17');
  assert.equal(formatDuration(65), '1:05');
});

test('formatAge counts calendar days', () => {
  const now = new Date(2026, 11, 26, 20, 0);
  const age = (...date) => formatAge(new Date(...date).toISOString(), now);
  assert.equal(age(2026, 11, 26, 19, 30), 'il y a 30 min');
  assert.equal(age(2026, 11, 26, 9, 0), 'il y a 11 h');
  assert.equal(age(2026, 11, 25, 9, 0), 'hier');
  assert.equal(age(2026, 11, 23, 23, 0), 'il y a 3 jours');
  assert.equal(age(2026, 10, 2, 9, 0), '2 nov. 2026');
});

test('formatViews', () => {
  assert.equal(formatViews(1), '1 vue');
  assert.match(formatViews(45249), /^45,2\sk vues$/);
});

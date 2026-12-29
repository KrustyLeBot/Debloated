const test = require('node:test');
const assert = require('node:assert/strict');
const { parsePage, formatLength, formatAge, formatViewers, watchState } = require('../src/twitch/lib.js');

test('parsePage recognises our pages only', () => {
  assert.deepEqual(parsePage('/'), { type: 'home' });
  assert.deepEqual(parsePage('/directory/following'), { type: 'home' });
  assert.deepEqual(parsePage('/Some_Streamer'), { type: 'channel', login: 'some_streamer' });
  assert.deepEqual(parsePage('/streamer/'), { type: 'channel', login: 'streamer' });
  assert.deepEqual(parsePage('/videos/123456'), { type: 'video', id: '123456' });
  assert.deepEqual(parsePage('/streamer/video/123456'), { type: 'video', id: '123456' });
  for (const path of ['/directory', '/directory/following/live', '/streamer/videos', '/streamer/about', '/settings', '/videos/abc']) {
    assert.equal(parsePage(path), null, path);
  }
});

test('formatLength', () => {
  assert.equal(formatLength(16097), '4 h 28');
  assert.equal(formatLength(3600), '1 h 00');
  assert.equal(formatLength(3599), '1 h 00');
  assert.equal(formatLength(65), '1 min');
});

test('watchState', () => {
  assert.equal(watchState(undefined, 7200).state, 'new');
  assert.equal(watchState(20, 7200).state, 'new');
  assert.deepEqual(watchState(3600, 7200), { state: 'started', ratio: 0.5, text: 'Commencé, reste 1 h 00' });
  assert.equal(watchState(7100, 7200).state, 'done');
});

test('formatAge counts calendar days', () => {
  const now = new Date(2026, 11, 26, 20, 0);
  const age = (...date) => formatAge(new Date(...date).toISOString(), now);
  assert.equal(age(2026, 11, 26, 19, 30), 'il y a 30 min');
  assert.equal(age(2026, 11, 26, 9, 0), 'il y a 11 h');
  assert.equal(age(2026, 11, 25, 9, 0), 'hier');
  assert.equal(age(2026, 11, 23, 23, 0), 'il y a 3 jours');
  assert.equal(age(2026, 10, 2, 9, 0), '2 nov.');
  assert.equal(age(2025, 10, 2, 9, 0), '2 nov. 2025');
});

test('formatViewers', () => {
  assert.equal(formatViewers(1), '1 spectateur');
  assert.match(formatViewers(45249), /^45,2\sk spectateurs$/);
});

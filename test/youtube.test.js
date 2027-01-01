const test = require('node:test');
const assert = require('node:assert/strict');
const { shortsEscape, isShortsLabel, parseCount, videoFacts } = require('../src/youtube/lib.js');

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

test('videoFacts', () => {
  const now = new Date(2027, 0, 1, 12, 0);
  const facts = (...date) => videoFacts(new Date(...date).toISOString(), undefined, now);
  assert.match(videoFacts(new Date(2026, 11, 30, 12).toISOString(), 96808, now),
    /^Sortie le 30 décembre 2026 \(il y a 2 jours\) · 96\s808 vues$/);
  assert.equal(facts(2027, 0, 1, 0, 5), 'Sortie le 1er janvier 2027 (aujourd’hui)');
  assert.equal(facts(2026, 11, 31, 23, 0), 'Sortie le 31 décembre 2026 (hier)');
  assert.equal(facts(2026, 11, 1, 23, 0), 'Sortie le 1er décembre 2026 (il y a 1 mois)');
  assert.equal(facts(2025, 0, 2), 'Sortie le 2 janvier 2025 (il y a 1 an)');
  assert.equal(facts(2016, 4, 2), 'Sortie le 2 mai 2016 (il y a 10 ans)');
  assert.equal(videoFacts('', 1, now), '1 vue');
  assert.equal(videoFacts('', NaN, now), '');
});

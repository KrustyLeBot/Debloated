const test = require('node:test');
const assert = require('node:assert/strict');
const { formatElapsed, liveFacts } = require('../src/live.js');

const now = Date.parse('2027-01-01T12:00:00Z');

test('formatElapsed', () => {
  assert.equal(formatElapsed('2027-01-01T12:00:20Z', now), '1 min'); // Clocks differ a little.
  assert.equal(formatElapsed('2027-01-01T11:48:00Z', now), '12 min');
  assert.equal(formatElapsed('2027-01-01T09:55:00+00:00', now), '2 h 05');
  assert.equal(formatElapsed('2026-12-29T11:00:00Z', now), '3 jours');
  assert.equal(formatElapsed(undefined, now), '');
});

test('liveFacts leaves out what is not known', () => {
  assert.match(liveFacts(8039, '2027-01-01T09:55:00Z', now), /^8\s039 spectateurs · En live depuis 2 h 05$/);
  assert.equal(liveFacts(1, undefined, now), '1 spectateur');
  assert.equal(liveFacts(null, '2027-01-01T11:48:00Z', now), 'En live depuis 12 min');
  assert.equal(liveFacts(NaN, '', now), '');
});

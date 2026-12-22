import test from 'node:test';
import assert from 'node:assert/strict';
import { runCheck, drawerFor } from '../src/check.js';
import { stories, firmRecords } from '../src/stories.js';
const supplied = (s) => s.people.map((p) => ({ ...p, name: p.name || p.supplied }));

test('a person with no name is never reported as no match', () => {
  for (const s of Object.values(stories)) assert.equal(runCheck(s.people, firmRecords).answer, 'unnamed');
});
test('the supplied names find an existing client', () => {
  assert.equal(runCheck(supplied(stories.dana), firmRecords).results.filter((r) => r.state === 'match').length, 2);
  assert.equal(runCheck(supplied(stories.luis), firmRecords).results[1].via, 'former');
});
test('empty records clear everyone, and blank records match nobody', () => {
  assert.equal(runCheck(supplied(stories.dana), []).answer, 'clear');
  assert.equal(runCheck(stories.dana.people, [{ name: ' ', former: '' }]).answer, 'unnamed');
});
test('exact only: capitals and spaces are ignored, near spellings are not matched', () => {
  const rec = [{ name: 'Ella Whitfield', former: '' }];
  assert.equal(runCheck([{ name: '  ella   WHITFIELD ' }], rec).answer, 'match');
  assert.equal(runCheck([{ name: 'Ela Whitfield' }], rec).answer, 'clear');
});
test('drawers', () => {
  assert.equal(drawerFor('Dana Whitfield'), 5);
  assert.equal(drawerFor('Harbourline Distribution', true), 1);
  assert.equal(drawerFor('Zoë Élan'), 1);
});

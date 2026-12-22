import test from 'node:test';
import assert from 'node:assert/strict';
import { runCheck, drawerFor } from '../src/check.js';
import { stories, firmRecords } from '../src/stories.js';
import { samples } from '../src/samples.js';

const answered = (s, change = {}) => s.people.map((p, i) => ({ ...p, name: change[i] ?? (p.name || p.supplied) }));
const { dana, luis } = stories;

test('a person with no name is never reported as no match', () => {
  for (const s of [dana, luis]) {
    const c = runCheck(s.people, firmRecords);
    assert.equal(c.answer, 'unnamed');
    assert.ok(c.results.every((r) => r.state === (r.person.name ? 'clear' : 'unnamed')));
  }
});
test('in both stories the missing name is a current client, so the headline holds', () => {
  for (const [s, name, via] of [[dana, 'June Harlow', 'name'], [luis, 'Carla Benning', 'former']]) {
    const hits = runCheck(answered(s), firmRecords).results.filter((r) => r.state === 'match');
    assert.equal(hits.length, 1);
    assert.deepEqual([hits[0].record.name, hits[0].via], [name, via]);
    assert.match(hits[0].record.role, /^client/);
    assert.equal(hits[0].person.name, s.clash[0]);
  }
});
test('no firm record carries a surname the first check should have caught', () => {
  const last = (n) => n.split(' ').at(-1);
  for (const s of [dana, luis]) for (const p of s.people.filter((x) => x.name))
    assert.ok(firmRecords.every((r) => last(r.name) !== last(p.name) && last(r.former) !== last(p.name)));
});
test('what-ifs', () => {
  const run = (s, k) => {
    const w = s.whatIfs[k][1];
    const recs = structuredClone(firmRecords).filter((r) => r.name !== w.out);
    if (w.former) recs.find((r) => r.name === w.former[0]).former = w.former[1];
    return runCheck(answered(s, w.supplied), recs).answer;
  };
  assert.deepEqual([0, 1, 2].map((k) => run(dana, k)), ['clear', 'unnamed', 'clear']);
  assert.deepEqual([0, 1, 2].map((k) => run(luis, k)), ['clear', 'unnamed', 'clear']);
});
test('exact only: capitals and spaces are ignored, near spellings are not matched', () => {
  const rec = [{ name: 'June Harlow', former: '' }];
  assert.equal(runCheck([{ name: '  june   HARLOW ' }], rec).answer, 'match');
  assert.equal(runCheck([{ name: 'June Harlowe' }], rec).answer, 'clear');
});
test('blank records match nobody', () => {
  assert.equal(runCheck([{ name: ' ' }], [{ name: ' ', former: '' }]).answer, 'unnamed');
});
test('drawers', () => {
  assert.equal(drawerFor('Dana Whitfield'), 5);
  assert.equal(drawerFor('Harbourline Distribution', true), 1);
  assert.equal(drawerFor('Zoë Élan'), 1);
  assert.equal(drawerFor('李小龙'), 0);
});
test('the count on the page: 5 blank, 3 unsure, 7 held, 15 in all', () => {
  const n = (k) => samples.filter((s) => s.kind === k).length;
  assert.deepEqual([n('blank'), n('unsure'), n('held'), samples.length], [5, 3, 7, 15]);
});

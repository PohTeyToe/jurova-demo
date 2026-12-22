import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runCheck, drawerFor } from '../src/check.js';
import { stories, firmRecords } from '../src/stories.js';
import { samples } from '../src/samples.js';
import { deskVerdict, sentVerdict, benchVerdict, why } from '../src/verdict.js';

const all = Object.entries(stories);
const answered = (s, change = {}) => s.people.map((p, i) => ({ ...p, name: change[i] ?? (p.name || p.supplied) }));
const words = (v) => (typeof v === 'string' ? v : `${v.big} ${v.small}`);
const verdicts = (c, s) => [deskVerdict(c, s), sentVerdict(c, s), benchVerdict(c, s)].map(words);
function whatIf(s, [, w]) {
  const recs = structuredClone(firmRecords).filter((r) => r.name !== w.out);
  if (w.former) recs.find((r) => r.name === w.former[0]).former = w.former[1];
  return runCheck(answered(s, w.supplied), recs);
}

test('each story starts unnamed and ends at one current client', () => {
  for (const [k, s] of all) {
    const first = runCheck(s.people, firmRecords);
    assert.equal(first.answer, 'unnamed', k);
    assert.ok(first.results.every((r) => r.state === (r.person.name ? 'clear' : 'unnamed')), k);
    const hits = runCheck(answered(s), firmRecords).results.filter((r) => r.state === 'match');
    assert.deepEqual(hits.map((h) => h.person.name), [s.clash[0]], k);
  }
});
test('blocker 1: no client file is about the same dispute, or shares a surname already checked', () => {
  const last = (n) => n.split(' ').at(-1);
  for (const r of firmRecords) assert.doesNotMatch(r.role, /loan|divorce|separat|crash|injur|insur|kitchen|bankrupt/i);
  for (const [, s] of all) for (const p of s.people.filter((x) => x.name))
    assert.ok(firmRecords.every((r) => last(r.name) !== last(p.name) && last(r.former) !== last(p.name)));
});
test('blocker 2: while anyone has no name, every verdict says so and none reassures', () => {
  for (const [k, s] of all) {
    const blanks = s.people.map((p, i) => i).filter((i) => !s.people[i].name);
    for (let mask = 1; mask < 2 ** blanks.length; mask++) for (const recs of [firmRecords, []]) {
      const change = Object.fromEntries(blanks.filter((_, b) => mask & (1 << b)).map((i) => [i, '']));
      for (const text of verdicts(runCheck(answered(s, change), recs), s)) {
        assert.match(text, /still ha(s|ve) no name/, `${k}: ${text}`);
        assert.doesNotMatch(text, /nothing|everyone|no conflict|No exact match|can read it/i, `${k}: ${text}`);
      }
    }
  }
});
test('blocker 3: 4 blank, 4 either way, 7 held, and all four blanks are playable', () => {
  const of = (kind) => samples.filter((s) => s.kind === kind);
  assert.deepEqual([of('blank').length, of('unsure').length, of('held').length, samples.length], [4, 4, 7, 15]);
  assert.ok(of('unsure').some((s) => s.slug === 'immigration-law'));
  assert.deepEqual(of('blank').map((s) => s.url).sort(), all.map(([, s]) => s.link).sort());
});
test('blocker 4: the page says the firm is made up, and never says what the live product lacks', async () => {
  const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /made-up law firm, using your public sample memos[\s\S]*id="scene"/);
  const everything = page + (await Promise.all(['main', 'verdict', 'stories'].map((f) => readFile(new URL(`../src/${f}.js`, import.meta.url), 'utf8')))).join('');
  assert.doesNotMatch(everything, /can say it too|your (product|check|software) (misses|can|does|should)/i);
});
test('blocker 5: the insurers and adjuster are on the desk, and verdicts cover only the desk', () => {
  const roles = stories.luis.people.map((p) => p.role).join();
  for (const r of ['Luis’s insurer', 'pickup’s insurer', 'adjuster', 'other driver', 'his employer']) assert.ok(roles.includes(r), r);
  for (const k of ['tomasz', 'grace']) assert.ok(stories[k].notDrawn);
  for (const [, s] of all) for (const text of verdicts(runCheck(answered(s), []), s)) assert.doesNotMatch(text, /in the story|whole story|every person/i);
});
test('what-ifs give the result each button promises', () => {
  for (const [k, s] of all) assert.deepEqual(s.whatIfs.map((w) => whatIf(s, w).answer), ['clear', 'unnamed', 'clear'], k);
});
test('a former-name match never invents a current name', () => {
  const hit = (record) => runCheck([{ name: 'Ann Lee' }], [record]).results[0];
  assert.equal(why(hit({ name: '', former: 'Ann Lee' }), stories.dana), 'Ann Lee is listed as a former name on a client’s card.');
  assert.equal(why(hit({ name: 'Ann Ray', former: 'Ann Lee' }), stories.dana), 'Ann Lee is a former name of Ann Ray.');
});
test('exact only: capitals and spaces are ignored, near spellings and blanks are not matched', () => {
  const rec = [{ name: 'June Harlow', former: '' }];
  assert.equal(runCheck([{ name: '  june   HARLOW ' }], rec).answer, 'match');
  assert.equal(runCheck([{ name: 'June Harlowe' }], rec).answer, 'clear');
  assert.equal(runCheck([{ name: ' ' }], [{ name: ' ', former: '' }]).answer, 'unnamed');
});
test('drawers', () => {
  assert.deepEqual([drawerFor('Dana Whitfield'), drawerFor('Harbourline Distribution', true), drawerFor('Zoë Élan'), drawerFor('李小龙')], [5, 1, 1, 0]);
});

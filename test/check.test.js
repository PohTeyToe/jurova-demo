import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isName, findRecord, drawerFor } from '../src/check.js';
import { stories, clients } from '../src/stories.js';
import { samples } from '../src/samples.js';
import { newState, tryWhatIf, resolve, GUIDE } from '../src/result.js';

const keys = Object.keys(stories);
const STEPS = [{}, { asked: true }, { sent: true }, { asked: true, sent: true }];
const text = (r) => `${r.big} ${r.small}`;
const REASSURING = /nothing|everyone|everybody|every person|no conflict|all clear|all good|safe|can read|may read|whole story|covers|looked up|good to go/i;
const ODD = ['', '   ', '?', '???', '-', '—', '...', '\u200b', '\u2060 \ufeff', '\u3164', '\u2800', '123', 'unknown', 'Unknown', ' UNKNOWN. ', '(unknown)', 'un\u200bknown', 'n/a', 'N.A.', 'none', 'no name', 'not known', 'not sure', 'don’t know', "I don't know", 'TBD', 'tbc', 'unnamed', 'the driver', 'other driver', 'his wife', 'unknown person'];

// What must hold for any result at all.
function honest(r, where) {
  const said = text(r), what = `${where}: ${said}`;
  assert.doesNotMatch(said, REASSURING, what);
  assert.equal(r.people.length, r.unnamed.length + r.matches.length + r.missed.length + r.checked.length);
  if (r.unnamed.length) assert.match(said, new RegExp(`${['', 'One', 'Two', 'Three', 'Four', 'Five'][r.unnamed.length]} still ha(s|ve) no name`), what);
  for (const p of r.matches) if (!p.scripted) assert.ok(said.includes(p.name), what);
  if (r.missed.length) assert.ok(said.includes(`${r.missed[0].record.name} is a client`), what);
  if (r.notDrawn && !r.unnamed.length && !r.matches.length) assert.ok(said.includes(r.notDrawn), what);
  if (!r.unnamed.length && !r.sent) assert.match(said, /A\slawyer decides\.$/, what);
  assert.equal(r.folder, r.sent ? 'sent' : r.matches.length ? 'sealed' : 'waiting', what);
}

test('table: every story, what-if and step is honest', () => {
  for (const key of keys) for (const k of [null, 0, 1, 2]) for (const step of STEPS) {
    const state = k === null ? newState(key) : tryWhatIf(key, k), r = resolve(state, step);
    honest(r, `${key} what-if ${k} ${JSON.stringify(step)}`);
    if (!step.asked) continue;
    assert.deepEqual([r.matches.length, r.missed.length, r.unnamed.length], { null: [1, 0, 0], 0: [0, 1, 0], 1: [0, 0, 1], 2: [0, 0, 0] }[k], `${key} ${k}`);
  }
});
test('table: every odd reply, in every blank, counts as no name', () => {
  for (const key of keys) stories[key].people.forEach((p, i) => {
    if (p.name) return;
    for (const odd of [...ODD, p.role, p.role.toUpperCase()]) for (const step of STEPS) {
      const state = newState(key);
      state.replies[i] = odd;
      state.records.at(-1).name = odd;
      const r = resolve(state, step);
      honest(r, `${key} ${JSON.stringify(odd)}`);
      if (!r.sent) assert.equal(r.people[i].state, 'unnamed', `${key} ${JSON.stringify(odd)}`);
    }
  });
});
test('real names are names', () => {
  for (const n of ['June', '李小龙', 'Ng', 'Noor Nasser', 'O’Neil', 'Unknown Mortal Ltd', 'Noname Beer Co', '1234567 Ontario Inc.', 'Norma Blank', 'Mark None Jr', 'Zoë']) assert.ok(isName(n), n);
});
test('each story starts unnamed, ends at one client, and sending surfaces only that client', () => {
  for (const key of keys) {
    const first = resolve(newState(key)), sent = resolve(newState(key), { sent: true });
    assert.ok(first.unnamed.length && !first.matches.length);
    assert.equal(sent.matches[0].record.name, stories[key].hit.client);
    assert.equal(sent.unnamed.length, first.unnamed.length - 1);
    assert.equal(sent.guide, GUIDE);
  }
});
test('the scripted reason needs the right role, name and card', () => {
  const luis = newState('luis');
  luis.replies[3] = 'Sam Lee'; luis.replies[5] = 'Carla Dunn';
  assert.doesNotMatch(text(resolve(luis, { asked: true })), /pickup/);
  assert.match(text(resolve(luis, { asked: true })), /Carla Dunn is on a client’s card/);
  const own = newState('luis');
  own.records.find((r) => r.name === 'Carla Benning').out = true;
  own.records.at(-1).former = 'Carla Dunn';
  assert.match(text(resolve(own, { asked: true })), /Carla Dunn is on a client’s card/);
});
test('two matches name both, at every step', () => {
  for (const key of keys) {
    const state = newState(key), i = stories[key].people.findIndex((p, k) => !p.name && k !== stories[key].hit.at);
    state.records.at(-1).name = i < 0 ? stories[key].people[0].name : state.replies[i];
    for (const step of [{ asked: true }, { sent: true }]) {
      const r = resolve(state, step);
      assert.equal(r.matches.length, 2);
      honest(r, key);
      for (const p of r.matches) assert.ok(text(r).includes(p.name.split(' ')[0]), text(r));
    }
  }
});
test('exact only: capitals, spaces and invisible characters are ignored, near spellings are not', () => {
  const rec = [{ name: 'June Harlow', former: '' }];
  for (const n of ['  june   HARLOW ', 'June\u200b Harlow']) assert.ok(findRecord(n, rec));
  assert.equal(findRecord('June Harlowe', rec), null);
});
test('no client file is about the same dispute or shares a surname already checked', () => {
  const last = (n) => n.split(' ').at(-1);
  for (const c of clients) {
    assert.doesNotMatch(c.about, /loan|divorce|separat|crash|injur|insur|kitchen|bankrupt/i);
    for (const key of keys) for (const p of stories[key].people.filter((x) => x.name)) assert.ok(![last(c.name), last(c.former)].includes(last(p.name)));
  }
});
test('samples: 4 blank, 4 either way, 7 held, and the four blanks are playable', () => {
  const of = (kind) => samples.filter((s) => s.kind === kind);
  assert.deepEqual([of('blank').length, of('unsure').length, of('held').length, samples.length], [4, 4, 7, 15]);
  assert.deepEqual(of('blank').map((s) => s.url).sort(), keys.map((k) => stories[k].link).sort());
});
test('everyone the injury memo lists is on the desk, and stories that leave someone out say so', () => {
  assert.deepEqual(stories.luis.people.map((p) => p.role), ['new client', 'his employer', 'Luis’s insurer', 'other driver', 'pickup’s insurer', 'adjuster']);
  for (const k of ['tomasz', 'grace']) assert.ok(stories[k].notDrawn);
});
test('the page says the firm is made up and claims nothing about the live product', async () => {
  const [page, ...src] = await Promise.all(['index.html', 'src/main.js', 'src/result.js', 'src/stories.js'].map((f) => readFile(new URL(`../${f}`, import.meta.url), 'utf8')));
  assert.match(page, /made-up law firm, using your public sample memos[\s\S]*id="scene"/);
  assert.doesNotMatch([page, ...src].join(''), /can say it too|your (product|check|software) (misses|can|does|should)/i);
});
test('drawers', () => {
  assert.deepEqual([drawerFor('Dana Whitfield'), drawerFor('Harbourline Distribution', true), drawerFor('Zoë Élan'), drawerFor('李小龙')], [5, 1, 1, 0]);
});

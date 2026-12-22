import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { tidy, clean, isBlank, findCards, drawerFor } from '../src/check.js';
import { stories, clients } from '../src/stories.js';
import { samples } from '../src/samples.js';
import { newState, tryWhatIf, setClient, realClient, resolve, GUIDE } from '../src/result.js';

const keys = Object.keys(stories);
const STEPS = [{}, { asked: true }, { sent: true }, { asked: true, sent: true }];
const quoted = (r, name) => `“${r.label(name)}”`;
const text = (r) => `${r.big.join(' ')} ${r.small}`;
const REASSURING = /nothing|every|all clear|all good|no conflict|safe|can read|may read|whole story|covers|looked up|checked|good to go|has a name|have names|nobody matched/i;
const BLANK = ['', '   ', '?', '???', '-', '—', '...', '\u200b', '\u2060 \ufeff', '\u3164', '\u2800', '\u202e', '™', '℠'];
const NOT_NAMES = ['12345', 'Name unknown', 'I don’t know her name', "Mark's parents", 'mom', 'dunno', 'unknown', 'n/a', 'TBD', 'his wife', 'the driver', 'everyone has a name', 'all clear, checked'];

// What must hold for any result at all, whatever was typed.
function honest(r, where) {
  const all = text(r), what = `${where}: ${all}`;
  // Names are not ours to judge: take out everything typed before looking for reassurance.
  const said = [...r.people, r.real].filter((p) => p?.name).reduce((t, p) => t.replaceAll(quoted(r, p.name), '“”'), all);
  assert.doesNotMatch(said, REASSURING, what);
  const held = r.unnamed.filter((p) => p.where).length, blank = r.unnamed.length - held, word = ['', 'One', 'Two', 'Three', 'Four', 'Five'];
  if (blank) assert.match(said, new RegExp(`${word[blank]}${r.story.notDrawn ? ' here' : ''} (still (has|have) no name|(is|are) still blank)`), what);
  if (held) assert.match(said, new RegExp(`${word[held]} more (is|are) held elsewhere`), what);
  // The real client has a card and the name on the plate isn't on it: missed, and said.
  const at = r.people[r.story.hit.at], card = r.real;
  const reaches = !!card && [card.name, card.former].some((n) => !isBlank(n) && clean(n) === clean(at.name));
  assert.deepEqual(r.missed, card && at.name && !reaches ? [at] : [], what);
  if (r.missed.length) assert.ok(all.includes(`is ${card.typed ? quoted(r, card.name) : r.label(card.name)}, a client`), what);
  for (const p of r.people) if (p.changed) assert.ok(all.includes(quoted(r, p.name)), `not quoted back: ${what}`);
  if (r.story.notDrawn) assert.ok(r.scope.includes(r.story.notDrawn));
  if (r.asked && !r.sent) assert.match(all, /A\slawyer decides( which)?\.$/, what);
  assert.equal(r.folder, r.sent ? 'sent' : r.matches.length ? 'sealed' : 'waiting', what);
}
const blanksOf = (key) => stories[key].people.flatMap((p, i) => (p.name ? [] : [i]));

test('table: every story, what-if and step is honest', () => {
  for (const key of keys) for (const k of [null, 0, 1, 2]) for (const step of STEPS) {
    const r = resolve(k === null ? newState(key) : tryWhatIf(key, k), step);
    honest(r, `${key} what-if ${k} ${JSON.stringify(step)}`);
    if (step.asked) assert.deepEqual([r.matches.length, r.missed.length, r.unnamed.length], { null: [1, 0, 0], 0: [0, 1, 0], 1: [0, 0, 1], 2: [0, 0, 0] }[k], `${key} ${k}`);
  }
});
test('blank means empty, or no letter or digit, and nothing typed is judged', () => {
  for (const key of keys) for (const i of blanksOf(key)) for (const typed of [...BLANK, ...NOT_NAMES]) for (const step of STEPS) {
    const state = newState(key);
    state.replies[i] = typed;
    const r = resolve(state, step);
    honest(r, `${key} ${JSON.stringify(typed)}`);
    if (step.asked) assert.equal(r.people[i].state === 'unnamed', BLANK.includes(typed), `${key} ${JSON.stringify(typed)}`);
  }
});
test('the rule: 20,000 random replies and edits never reassure and are quoted back', () => {
  let seed = 7;
  const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n, pick = (list) => list[rnd(list.length)];
  const bits = [...'abcdefghijklmnopqrstuvwxyzABCXYZ     .,-\'"?!’“”&()éßИ李ع한0123456789', '\u200b', '\u202e', '\t', ...NOT_NAMES, ...clients.map((c) => c.name)];
  const scrap = () => Array.from({ length: rnd(9) }, () => pick(bits)).join('').slice(0, 40);
  let echoed = 0;
  for (let n = 0; n < 20000; n++) {
    const key = pick(keys), state = newState(key), i = pick(blanksOf(key));
    state.replies[i] = scrap();
    if (rnd(3) === 0) state.replies[pick(blanksOf(key))] = scrap();
    if (rnd(3) === 0) pick(state.records).out = true;
    if (rnd(3) === 0) setClient(state, pick([scrap(), state.replies[i]]));
    if (rnd(3) === 0) state.replies[i] = scrap();
    if (rnd(5) === 0) state.records[1].former = '';
    const r = resolve(state, pick(STEPS));
    honest(r, `run ${n}`);
    echoed += r.asked && !!r.people[i].name && text(r).includes(quoted(r, r.people[i].name));
  }
  assert.ok(echoed > 5000, `only ${echoed} runs quoted the text`);
});
test('the box: every name, plate edit, card taken out, story and step', () => {
  const long = 'Alexandria Catherine Montgomery-Fitzgerald of Upper Kensington';
  const names = ['', '---', 'Alex Moore', 'I don’t know', 'everyone has a name', long, ...clients.flatMap((c) => [c.name, c.former]).filter(Boolean), 'Peter Whitfield'];
  const edits = [null, '', 'Alex Moor', 'ALEX MOORE', `${long} West`, 'dunno', ...clients.map((c) => c.name), 'Carla Dunn'];
  let n = 0;
  for (const key of keys) for (const name of names) for (const edit of edits) for (const out of [null, 0, 1, 2, 3]) for (const step of STEPS) {
    const state = newState(key), { at, link } = stories[key].hit;
    setClient(state, name);
    if (edit !== null) state.replies[at] = edit;
    if (out !== null) state.records[out].out = true;
    const r = resolve(state, step), all = text(r), where = `${key} box "${name}" plate "${edit}" out ${out} ${JSON.stringify(step)}: ${all}`;
    honest(r, where);
    assert.equal(r.people.length + state.records.length, stories[key].people.length + clients.length);
    // a) Nobody is named who isn't on a plate or a card in view.
    const view = [...r.people.map((p) => p.name), ...r.files.map((f) => f.record.name)].filter(Boolean).map(clean);
    let rest = clean(all);
    for (const v of [...r.people, ...r.files.map((f) => f.record)].filter((x) => x.name).map((x) => clean(r.label(x.name))).sort((a, b) => b.length - a.length)) rest = rest.replaceAll(v, '');
    for (const who of [...names, ...edits, ...keys.flatMap((k) => stories[k].people.map((p) => p.supplied ?? p.name))].filter((x) => /\p{Lu}.* \p{Lu}/u.test(x ?? '') && !view.includes(clean(x)))) assert.ok(!rest.includes(clean(who)), `names ${who}: ${where}`);
    // c) Every card any plate fits comes up, and only the real client's card is tied to the story.
    const fits = state.records.filter((c) => !c.out && r.people.some((p) => p.name && [c.name, c.former].some((x) => !isBlank(x) && clean(x) === clean(p.name))));
    assert.deepEqual(new Set(r.files.filter((f) => f.state === 'match').map((f) => f.record)), new Set(fits), where);
    const real = realClient(state), tied = r.files.filter((f) => f.link);
    assert.deepEqual(tied.map((f) => [f.record, f.link]), fits.includes(real) && r.people[at].cards.some((c) => c.record === real) ? [[real, link]] : [], where);
    if (r.people.some((p) => p.cards.length > 1)) assert.match(all, /two client cards fit /i, where);
    n++;
  }
  assert.ok(n > 9000, `${n} cases`);
});
test('the box replaces the client for good, and clearing it brings the story’s own back', () => {
  for (const key of keys) {
    const { at, client } = stories[key].hit, state = newState(key), fresh = JSON.stringify(state);
    setClient(state, 'Alex Moore');
    assert.deepEqual([realClient(state).name, realClient(state).former, state.replies[at], state.records.length], ['Alex Moore', '', 'Alex Moore', clients.length]);
    const hit = resolve(state, { asked: true });
    assert.deepEqual(hit.big, ['Possible match: “Alex Moore” is on a client’s card.', 'Sealed before the lawyer reads it.']);
    assert.doesNotMatch(hit.small, /card/);
    state.replies[at] = 'Alex Moor';
    const near = resolve(state, { asked: true });
    assert.match(text(near), /is “Alex Moore”, a client/);
    assert.ok(!text(near).includes(client));
    realClient(state).out = true;
    assert.equal(resolve(state, { asked: true }).missed.length, 0);
    setClient(state, '  ');
    assert.equal(JSON.stringify(state), fresh);
  }
});
test('a name on two cards brings up both and says so', () => {
  for (const key of ['dana', 'tomasz', 'grace']) {
    const state = newState(key);
    setClient(state, 'Carla Dunn');
    const r = resolve(state, { asked: true });
    assert.deepEqual(r.files.map((f) => f.record.name), ['Carla Dunn', 'Carla Benning']);
    assert.match(text(r), /^Possible match: two client cards fit “Carla Dunn”\. .*“Carla Dunn” is Carla Benning’s former name on file\. A\slawyer decides which\.$/);
  }
});
test('typing it by hand gives the same answer as the button', () => {
  for (const key of keys) for (const k of [0, 1]) {
    const { change } = stories[key].whatIfs[k];
    if (!('reply' in change)) continue;
    const state = newState(key);
    state.replies[stories[key].hit.at] = change.reply;
    assert.deepEqual(state, tryWhatIf(key, k));
  }
});
test('each story starts unnamed, ends at one client, and sending surfaces only that client', () => {
  for (const key of keys) {
    const first = resolve(newState(key)), sent = resolve(newState(key), { sent: true });
    assert.ok(first.unnamed.length && !first.matches.length);
    assert.equal(sent.matches[0].cards[0].record.name, stories[key].hit.client);
    assert.equal(sent.unnamed.length, first.unnamed.length - 1);
    assert.equal(sent.guide, GUIDE);
  }
});
test('the tie to the story shows only when the right plate reaches the real client', () => {
  const luis = newState('luis');
  luis.replies[3] = 'Sam Lee'; luis.replies[5] = 'Carla Dunn';
  const r = resolve(luis, { asked: true });
  assert.ok(r.files.every((f) => !f.link));
  assert.match(text(r), /“Carla Dunn” is the name given for the adjuster\. “Carla Dunn” is Carla Benning’s former name on file\. No client file under “Sam Lee”\. In this story, the other driver is Carla Benning, a client/);
});
test('exact only: capitals, spaces and invisible characters are ignored, near spellings are not', () => {
  const rec = [{ name: 'June Harlow', former: '' }];
  for (const n of ['  june   HARLOW ', 'June\u200b Harlow', 'June \u200b Harlow', 'June\tHarlow', 'Ju\u202ene Harlow']) assert.ok(findCards(n, rec).length, JSON.stringify(n));
  assert.ok(isBlank(' \u200b ') && clean('ＪＵＮＥ') === 'june');
  assert.deepEqual(findCards('June Harlowe', rec), []);
});
test('no client file is about the same dispute or shares a surname already checked', () => {
  const last = (n) => n.split(' ').at(-1);
  for (const c of clients) {
    assert.doesNotMatch(c.about, /loan|divorce|separat|crash|injur|insur|kitchen|bankrupt/i);
    for (const key of keys) for (const p of stories[key].people.filter((x) => x.name)) assert.ok(![last(c.name), last(c.former)].includes(last(p.name)));
  }
});
test('real estate never says who is unnamed as a total, and says the lawyer is not identified', () => {
  assert.equal(stories.grace.lead, 'The memo doesn’t name either agent or either brokerage.');
  assert.equal(resolve(newState('grace')).big[1], 'Four here still have no name.');
  assert.match(resolve(newState('grace')).scope, /the seller’s lawyer, who isn’t identified yet/);
});
test('samples: 4 blank, 4 either way, 7 held, and the four blanks are playable', () => {
  const of = (kind) => samples.filter((s) => s.kind === kind);
  assert.deepEqual([of('blank').length, of('unsure').length, of('held').length, samples.length], [4, 4, 7, 15]);
  assert.deepEqual(of('blank').map((s) => s.url).sort(), keys.map((k) => stories[k].link).sort());
});
test('everyone the injury memo lists is on the desk, and stories that leave someone out say so', () => {
  assert.deepEqual(stories.luis.people.map((p) => [p.role, p.where]), [['new client', undefined], ['his employer', undefined], ['Luis’s insurer', undefined], ['other driver', 'on report'], ['pickup’s insurer', undefined], ['adjuster', 'voicemail']]);
  for (const k of ['tomasz', 'grace']) assert.ok(stories[k].notDrawn);
});
test('the page says the firm is made up and claims nothing about the live product', async () => {
  const [page, ...src] = await Promise.all(['index.html', 'src/main.js', 'src/result.js', 'src/stories.js'].map((f) => readFile(new URL(`../${f}`, import.meta.url), 'utf8')));
  assert.match(page, /made-up law firm, using your public sample memos[\s\S]*id="scene"/);
  // One headline for every story, and what it is about sits right above it.
  const headline = '“No match” can hide someone you already represent.';
  assert.ok(page.includes(`<p class="kicker">A made-up law firm, using your public sample memos. It checks exact names only.</p>\n        <h1>${headline}</h1>`));
  assert.ok(page.includes(`og:title" content="${headline}"`));
  assert.doesNotMatch([page, ...src].join(''), /can say it too|does that for people|your (product|check|software) (misses|can|does|should)/i);
});
test('long names are compared in full', () => {
  const state = newState('luis'), long = 'Fountain Square Property Management Ltd.';
  state.replies[2] = `${long} North`; state.replies[4] = `${long} South`;
  Object.assign(state.records[0], { name: `${long} South` });
  const r = resolve(state, { asked: true });
  assert.deepEqual([r.people[2].state, r.people[4].state], ['nofile', 'match']);
  // Shortened where printed, and still told apart.
  assert.ok(text(r).includes('“Fountain Square…Ltd. North”') && text(r).includes('“Fountain Square…Ltd. South”'), text(r));
  const mid = (x) => `Fountain Square Property ${x} Management Ltd. North`;
  state.replies[2] = mid('East'); state.replies[4] = state.records[0].name = mid('West');
  assert.ok(text(resolve(state, { asked: true })).includes(`“${mid('East')}”`));
});
test('a symbol that normalizes to letters is still blank, on either side', () => {
  const card = (name) => [{ name, former: '' }];
  assert.deepEqual(findCards('™', card('TM')), []);
  assert.deepEqual(findCards('TM', card('™')), []);
  assert.equal(findCards('tm', card('TM')).length, 1);
});
test('retyping a reply in capitals still gets it quoted when someone else matches', () => {
  for (const key of keys) for (const i of blanksOf(key)) {
    const state = newState(key), shout = state.replies[i] = stories[key].people[i].supplied.toUpperCase();
    const r = resolve(state, { asked: true });
    assert.equal(r.folder, 'sealed');
    assert.ok(text(r).includes(i === stories[key].hit.at ? `“${shout}” is on a client’s card.` : `No client file under “${shout}”.`), text(r));
  }
});
test('the injury match explains itself, and only while the card lists the old name', () => {
  assert.match(text(resolve(newState('luis'), { asked: true })), /Carla Dunn is Carla Benning’s former name on file\./);
  const state = tryWhatIf('luis', 0);
  state.replies[3] = 'Carla Benning';
  assert.doesNotMatch(text(resolve(state, { asked: true })), /former name/);
});
test('quoted text and memo quotes never carry a straight apostrophe', () => {
  const state = newState('dana');
  state.replies[5] = "Mark's parents";
  assert.match(text(resolve(state, { asked: true })), /“Mark’s parents”/);
  for (const s of samples) assert.doesNotMatch(s.quote, /'/);
});
test('the link preview uses the live address and a 1200x630 image that is in the repo', async () => {
  const page = await readFile(new URL('../index.html', import.meta.url), 'utf8'), png = await readFile(new URL('../og.png', import.meta.url));
  assert.match(page, /og:image" content="https:\/\/jurova-demo\.vercel\.app\/og\.png"/);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});
test('drawers', () => {
  assert.deepEqual([drawerFor('Dana Whitfield'), drawerFor('Harbourline Distribution', true), drawerFor('Zoë Élan'), drawerFor('李小龙')], [5, 1, 1, 0]);
});

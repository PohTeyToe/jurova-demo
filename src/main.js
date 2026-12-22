import { runCheck, clean } from './check.js';
import { stories, firmRecords } from './stories.js';
import { samples } from './samples.js';
import { Scene } from './scene.js';
import { el, paintFigure, paintFolder } from './figures.js';

const $ = (id) => document.getElementById(id);
const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const scene = new Scene($('scene'));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const glide = () => (still.matches ? 'auto' : 'smooth');
let key = 'dana', asked = false, keepFocus = false;
let records, supplied;

function resetInputs() {
  records = structuredClone(firmRecords);
  supplied = Object.fromEntries(Object.entries(stories).map(([k, s]) => [k, s.people.map((p) => p.supplied)]));
}
const isBlank = (i) => stories[key].people[i].supplied !== undefined;
const blanks = () => stories[key].people.map((_, i) => i).filter(isBlank);
const people = (answered) => stories[key].people.map((p, i) => ({ ...p, name: isBlank(i) ? (answered ? supplied[key][i] : '') : p.name }));
const check = (answered) => runCheck(people(answered), records.filter((r) => !r.out));
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const missing = (c) => {
  const n = c.results.filter((r) => r.state === 'unnamed').length;
  return `${n === 1 ? 'One person' : `${WORDS[n]} people`} still ${n === 1 ? 'has' : 'have'} no name.`;
};
const theHit = (c) => c.results.find((r) => r.state === 'match');
// Why the match matters. Only the page's own two pairs have a story; anything typed gets the plain fact.
function why({ person, record, via }) {
  const [who, clash] = stories[key].clash;
  const original = firmRecords.some((r) => r.name === record.name && r.former === record.former);
  if (original && clean(person.name) === clean(who)) return clash;
  const name = person.name.trim();
  return via === 'former' ? `${name} is on file under a newer name.` : `${name} is a current client.`;
}

function say(big, small) {
  // Lines break between sentences first.
  $('answer').replaceChildren(make('span', {}, ...big.split(/(?<=[.…]) /).flatMap((s, i) => [i ? ' ' : '', make('span', { className: 'line', textContent: s })])));
  if (small) $('answer').append(make('small', { textContent: small }));
}
function offer(...choices) {
  $('actions').replaceChildren(...choices.map(([text, act]) => make('button', { textContent: text, onclick: act })));
  delete $('actions').dataset.wait;
  if (keepFocus) $('actions').firstChild.focus({ preventScroll: true });
  keepFocus = false;
}
function setPaused(on) {
  scene.paused = on;
  $('pause').textContent = on ? 'Play' : 'Pause';
}
// A newer run cancels an older one. Only that cancellation is swallowed.
function play(steps) {
  scene.run++;
  scene.instant = still.matches;
  setPaused(false);
  keepFocus ||= $('actions').contains(document.activeElement) || document.activeElement === $('replay');
  $('actions').dataset.wait = '';
  steps().catch((e) => { if (e.name !== 'AbortError') throw e; });
}
const toBench = () => { $('bench').scrollIntoView({ behavior: glide() }); $('benchTitle').focus({ preventScroll: true }); };

function arrive() {
  asked = false;
  const story = stories[key], result = check(false);
  $('lead').textContent = story.lead;
  $('source').href = story.link;
  $('sceneTitle').textContent = `A law firm’s front desk. ${story.folder} is a folder. Its people stand as a paper chain beside a filing cabinet. Anyone with no name is a blank outline.`;
  document.querySelectorAll('[data-story]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.story === key));
  drawBench();
  play(async () => {
    scene.build(story, people(false));
    say('Checking every name…');
    await scene.unfold();
    await scene.checkAll(result.results);
    await conclude(result);
  });
}

async function conclude(c) {
  if (c.answer === 'match') {
    const hit = theHit(c);
    await scene.showFile(hit);
    await scene.sealFolder();
    say('Possible match. Sealed before the lawyer reads it.', `${why(hit)} A lawyer decides.`);
    return offer(['Try your own names', toBench], ['Start over', arrive]);
  }
  if (c.answer === 'unnamed') {
    const n = c.results.filter((r) => r.state === 'clear').length;
    say(`${WORDS[n]} names, no match. ${missing(c)}`, 'Your guide says “What is unknown is marked unknown.” The check can say it too.');
    return offer(asked ? ['Fill in the name', toBench] : [stories[key].ask, supply], ['Send it to the lawyer', letThrough]);
  }
  await scene.sendFolder();
  say('Everyone has a name. Nobody matched.', 'Every person in the story was looked up.');
  offer(['Try your own names', toBench], ['Start over', arrive]);
}

function supply() {
  asked = true;
  const cast = people(true), result = check(true);
  play(async () => {
    scene.build(stories[key], people(false));
    say('Names in. Checking again…');
    scene.dolls.forEach((d) => d.g.setAttribute('transform', `translate(${d.x} 0)`));
    const [cx, cy, s] = scene.dollsAt;
    scene.dollLayer.setAttribute('transform', `translate(${cx} ${cy}) scale(${s})`);
    await Promise.all(blanks().map((i) => scene.setName(scene.dolls[i], cast[i].name)));
    await scene.checkAll(result.results, blanks());
    await conclude(result);
  });
}

function letThrough() {
  const later = theHit(check(true));
  play(async () => {
    say('The folder goes to the lawyer…');
    await scene.sendFolder();
    if (later) {
      await scene.wait(400);
      await scene.showFile(later);
      say(`The lawyer read it before ${later.person.name.trim()} came up.`, why(later));
    } else say('Nothing was hiding this time.', 'The check couldn’t have told you that.');
    offer(['Go back and ask', supply], ['Try your own names', toBench]);
  });
}

// ---- The practice desk: every edit re-runs the same check at once.
let bench;
function drawBench() {
  const story = stories[key];
  bench = { tags: [], cards: new Map() };
  $('tags').replaceChildren(...blanks().map((i) => {
    const p = story.people[i];
    const svg = el('svg', { viewBox: '-62 -196 124 200', 'aria-hidden': 'true' });
    const { fill } = paintFigure(svg, p.look, false, false);
    const input = make('input', { value: supplied[key][i], maxLength: 40, autocomplete: 'off', spellcheck: false, placeholder: 'no name' });
    input.oninput = () => { supplied[key][i] = input.value; edited(); };
    bench.tags.push({ i, fill });
    return make('label', { className: 'tag' }, svg, input, make('span', { textContent: p.role }));
  }));
  const svg = $('benchFolder');
  svg.replaceChildren();
  bench.folder = paintFolder(svg, story.folder);
  $('whatifs').replaceChildren(...story.whatIfs.map(([text, change, note]) => make('button', { textContent: text, onclick: (e) => {
    resetInputs();
    for (const [i, name] of Object.entries(change.supplied ?? {})) supplied[key][i] = name;
    if (change.out) records.find((r) => r.name === change.out).out = true;
    if (change.former) records.find((r) => r.name === change.former[0]).former = change.former[1];
    const at = [...e.target.parentNode.children].indexOf(e.target);
    drawBench();
    $('whatifs').children[at].focus({ preventScroll: true });
    $('whatifs').children[at].setAttribute('aria-pressed', 'true');
    if (note) judge(note);
  } })));
  drawCards();
}
function drawCards() {
  bench.cards.clear();
  $('cards').replaceChildren(...records.map((r) => {
    const box = (label, prop) => {
      const input = make('input', { value: r[prop], maxLength: 40, autocomplete: 'off', spellcheck: false });
      input.oninput = () => { r[prop] = input.value; edited(); };
      return make('label', { textContent: label }, input);
    };
    const pull = make('button', { onclick: () => { r.out = !r.out; edited(); } });
    const card = make('div', { className: 'card' }, box('Client', 'name'), box('Former name', 'former'), make('p', { textContent: r.role }), pull);
    bench.cards.set(r, { card, pull });
    return card;
  }), $('add'));
  $('add').hidden = records.length >= 6;
  judge();
}
function edited() {
  $('whatifs').querySelector('[aria-pressed]')?.removeAttribute('aria-pressed');
  judge();
}
function judge(note) {
  const c = check(true), hit = theHit(c);
  for (const { i, fill } of bench.tags) fill(clean(supplied[key][i]) ? 1 : 0);
  for (const [r, { card, pull }] of bench.cards) {
    card.classList.toggle('out', !!r.out);
    card.classList.toggle('hit', c.results.some((x) => x.record === r));
    pull.textContent = r.out ? 'Put back' : 'Take out';
    pull.setAttribute('aria-label', `${pull.textContent} ${r.name.trim() || 'this card'}`);
  }
  const { folder } = bench;
  folder.seal(hit ? 1 : 0);
  folder.sheet(hit ? 1 : c.answer === 'clear' ? -.4 : 0);
  folder.tag.textContent = { match: 'Sealed', unnamed: 'Waiting', clear: 'With the lawyer' }[c.answer];
  const text = note ? `Nobody matched. ${note}` : hit ? `Possible match. ${why(hit)}` : c.answer === 'unnamed' ? `No match yet. ${missing(c)}` : 'Everyone has a name. Nobody matched.';
  if ($('verdict').textContent !== text) $('verdict').textContent = text;
}

$('add').onclick = () => {
  records.push({ name: '', former: '', role: 'client, added by you' });
  drawCards();
  edited();
  $('add').previousElementSibling.querySelector('input').focus();
};
$('replay').onclick = () => { scrollTo({ top: 0, behavior: glide() }); supply(); };
$('reset').onclick = () => { resetInputs(); drawBench(); };
$('pause').onclick = () => setPaused(!scene.paused);
document.querySelectorAll('[data-story]').forEach((b) => { b.onclick = () => { key = b.dataset.story; arrive(); }; });

// ---- The 15 samples.
function openSample(sample, button) {
  document.querySelectorAll('#samples button').forEach((b) => b.setAttribute('aria-pressed', b === button));
  $('quote').replaceChildren(
    make('q', { textContent: sample.quote }),
    make('span', { textContent: { blank: 'Someone on your list has no name here.', unsure: 'Could be read either way.', held: 'Everyone on your list is named, or marked as named.' }[sample.kind] }),
    make('a', { href: sample.url, target: '_blank', rel: 'noreferrer', textContent: 'Open the memo' }));
}
$('samples').replaceChildren(...samples.map((s, n) => {
  const svg = el('svg', { viewBox: '0 0 110 104', 'aria-hidden': 'true' });
  el('path', { d: 'M5 104V34h36l8 9h56v61z', fill: '#d3a24a' }, svg);
  const g = el('g', { class: 'peek' }, svg);
  const figure = paintFigure(el('g', { transform: 'translate(55 134) scale(.66)' }, g), s.kind === 'held' ? ['luis', 'driver', 'mark', 'dana'][n % 4] : 'mark', false, false);
  if (s.kind === 'held') figure.fill(1);
  if (s.kind === 'unsure') figure.g.setAttribute('opacity', .55);
  el('path', { d: 'M5 104V58h100v46z', fill: '#efc36c' }, svg);
  const button = make('button', { className: s.kind }, svg, make('span', { textContent: s.area }));
  button.onclick = () => openSample(s, button);
  return button;
}));

resetInputs();
openSample(samples[0], $('samples').firstChild);
matchMedia('(max-width:760px)').addEventListener('change', () => (asked ? supply() : arrive()));
document.fonts.ready.then(arrive);

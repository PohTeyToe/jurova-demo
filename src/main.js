import { runCheck, clean } from './check.js';
import { stories, firmRecords } from './stories.js';
import { samples } from './samples.js';
import { deskVerdict, sentVerdict, benchVerdict, theHit } from './verdict.js';
import { Scene, SMALL } from './scene.js';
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
function say(big, small = '') {
  // Lines break between sentences first.
  $('answer').replaceChildren(make('span', {}, ...big.split(/(?<=[.…]) /).flatMap((s, i) => [i ? ' ' : '', make('span', { className: 'line', textContent: s })])));
  if (small) $('answer').append(make('small', { textContent: small }));
}
function offer(...choices) {
  $('actions').replaceChildren(...choices.map(([text, act]) => make('button', { textContent: text, onclick: act })));
  delete $('actions').dataset.wait;
  keepFocus ||= document.activeElement === $('pause');
  $('pause').dataset.idle = '';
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
  $('pause').dataset.idle = '';
  if (!still.matches) delete $('pause').dataset.idle;
  keepFocus ||= $('actions').contains(document.activeElement) || document.activeElement === $('replay');
  $('actions').dataset.wait = '';
  steps().catch((e) => { if (e.name !== 'AbortError') throw e; });
}
const toBench = () => { $('bench').scrollIntoView({ behavior: glide() }); $('benchTitle').focus({ preventScroll: true }); };

function arrive(walk) {
  asked = false;
  const story = stories[key], result = check(false);
  $('title').textContent = story.title;
  $('lead').textContent = story.lead;
  $('scope').textContent = `Replies and client records are made up.${story.notDrawn ? ` Not drawn: ${story.notDrawn}.` : ''}`;
  $('source').href = story.link;
  $('sceneTitle').textContent = `A law firm’s front desk. ${story.folder} is a folder. Its people stand as a paper chain beside a filing cabinet. Anyone with no name is a blank outline.`;
  document.querySelectorAll('[data-story]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.story === key));
  drawBench();
  play(async () => {
    scene.build(story, people(false));
    say('Checking the names…');
    if (walk === true) await scene.walkIn();
    await scene.unfold();
    await scene.checkAll(result.results);
    await conclude(result);
  });
}

async function conclude(c) {
  const hit = theHit(c), { big, small } = deskVerdict(c, stories[key]);
  if (hit) { await scene.showFile(hit); await scene.sealFolder(); }
  else if (c.answer === 'clear') await scene.sendFolder();
  say(big, small);
  if (c.answer === 'unnamed') return offer(asked ? ['Fill in the name', toBench] : [stories[key].ask, supply], ['Send it to the lawyer', letThrough]);
  offer(['Try your own names', toBench], ['Start over', () => arrive()]);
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
  const later = check(true), hit = theHit(later);
  play(async () => {
    say('The folder goes to the lawyer…');
    await scene.sendFolder();
    if (hit) { await scene.wait(400); await scene.showFile(hit); }
    const { big, small } = sentVerdict(later, stories[key]);
    say(big, small);
    offer(asked ? ['Fill in the name', toBench] : ['Go back and ask', supply], ['Start over', () => arrive()]);
  });
}

// ---- The practice desk: every edit re-runs the same check at once.
let bench;
function drawBench() {
  const story = stories[key];
  $('tags').style.setProperty('--n', blanks().length);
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
  $('add').hidden = records.length >= 8;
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
  const text = benchVerdict(c, stories[key], note);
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
  const playable = Object.keys(stories).find((k) => stories[k].link === sample.url);
  $('quote').replaceChildren(
    make('q', { textContent: sample.quote }),
    make('span', { textContent: { blank: 'Someone on that page’s list has no name here.', unsure: 'This one could be read either way.', held: 'Everyone on that page’s list is named, or marked as named.' }[sample.kind] }),
    make('div', {}, ...(playable ? [make('button', { className: 'go', textContent: 'Take it to the front desk', onclick: () => {
      key = playable;
      scrollTo({ top: 0, behavior: glide() });
      keepFocus = true;
      arrive(true);
    } })] : []), make('a', { href: sample.url, target: '_blank', rel: 'noreferrer', textContent: 'Open the memo' })));
}
$('samples').replaceChildren(...samples.map((s, n) => {
  const svg = el('svg', { viewBox: '0 0 110 104', 'aria-hidden': 'true' });
  el('path', { d: 'M5 104V34h36l8 9h56v61z', fill: '#d3a24a' }, svg);
  const g = el('g', { class: 'peek' }, svg);
  if (s.kind === 'unsure') {
    // A question on a page, never a blank person.
    el('path', { d: 'M28 20h54v70H28z', fill: '#fff', stroke: '#c9c4b6' }, g);
    el('text', { x: 55, y: 50, 'text-anchor': 'middle', 'font-size': 30, 'font-weight': 700, fill: '#1e3a5f' }, g, '?');
  } else {
    const look = s.kind === 'blank' ? 'mark' : ['luis', 'driver', 'mark', 'dana'][n % 4];
    const figure = paintFigure(el('g', { transform: 'translate(55 134) scale(.66)' }, g), look, false, false);
    if (s.kind === 'held') figure.fill(1);
  }
  el('path', { d: 'M5 104V58h100v46z', fill: '#efc36c' }, svg);
  const button = make('button', { className: s.kind }, svg, make('span', { textContent: s.area }));
  button.onclick = () => openSample(s, button);
  return button;
}));

resetInputs();
openSample(samples[0], $('samples').firstChild);
matchMedia(SMALL).addEventListener('change', () => (asked ? supply() : arrive()));
// Names are fitted by measuring them, so wait for the lettering, but never more than two seconds.
Promise.race([
  Promise.allSettled([document.fonts.load('20px Hand'), document.fonts.load('600 20px Archivo')]),
  new Promise((done) => setTimeout(done, 2000)),
]).then(() => arrive());

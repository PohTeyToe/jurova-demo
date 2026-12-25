import { stories } from './stories.js';
import { samples } from './samples.js';
import { isBlank } from './check.js';
import { newState, tryWhatIf, setClient, replyFor, resolve, about, short, who } from './result.js';
import { Scene, SMALL } from './scene.js';
import { el, paintFigure, paintFolder } from './figures.js';

const $ = (id) => document.getElementById(id);
const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const link = (href, text) => make('a', { href, target: '_blank', rel: 'noreferrer', textContent: text });
const scene = new Scene($('scene'));
// ?still shows the reduced-motion version. The browser checks use it.
const still = location.search === '?still' ? { matches: true } : matchMedia('(prefers-reduced-motion: reduce)');
const glide = () => (still.matches ? 'auto' : 'smooth');
let state, at = {}, keepFocus = null;

// Both desks print a result with this. Lines break between sentences first.
function print(target, { big, small, guide }) {
  const next = make('p', {}, make('span', {}, ...big.flatMap((s, i) => [i ? ' ' : '', make('span', { className: 'line', textContent: s })])));
  if (small || guide) next.append(make('small', { textContent: small ?? '' }));
  if (guide) next.lastChild.append(' ', link(guide.url, 'Your guide'), `: “${guide.text}”`);
  if (next.innerHTML !== target.innerHTML) target.replaceChildren(...next.childNodes);
}
function offer(...choices) {
  $('actions').replaceChildren(...choices.map(([text, act]) => make('button', { textContent: text, onclick: act })));
  delete $('actions').dataset.wait;
  // Focus comes back to these buttons only if the visitor hasn't moved it since, say to type a name below.
  const now = document.activeElement;
  if (now === $('pause')) keepFocus = now;
  $('pause').dataset.idle = '';
  if (keepFocus && (now === keepFocus || now === document.body)) $('actions').firstChild.focus({ preventScroll: true });
  keepFocus = null;
}
function setPaused(on) {
  scene.paused = on;
  $('pause').textContent = on ? 'Play' : 'Pause';
}
const toBench = () => { $('bench').scrollIntoView({ behavior: glide() }); $('benchTitle').focus({ preventScroll: true }); };

// ---- The front desk plays one step: the first check, the replies, or sending the folder on.
// A newer run cancels an older one, and starts only once the older one has stopped drawing.
let last = Promise.resolve();
function show(step = {}, { quiet = false, walk = false } = {}) {
  const run = ++scene.run;
  at = step;
  setPaused(false);
  const now = document.activeElement;
  if ($('actions').contains(now) || now === $('replay')) keepFocus = now;
  $('actions').dataset.wait = '';
  last = last.then(() => {
    if (run !== scene.run) return null;
    scene.instant = quiet || still.matches;
    if (scene.instant) $('pause').dataset.idle = ''; else delete $('pause').dataset.idle;
    return play(resolve(state, { asked: step.asked && step.sent }), resolve(state, step), walk);
  }).catch((e) => { if (e.name !== 'AbortError') reportError(e); });
}
async function play(before, result, walk) {
  const { story, asked, sent, people, matches } = result;
  const saying = (big) => scene.instant || print($('answer'), { big: [big] });
  scene.build(story, before.people);
  if (!asked && !sent) {
    saying('Checking the names…');
    if (walk) await scene.walkIn();
    await scene.unfold();
    await scene.checkAll(people);
  } else {
    scene.stand(before.people);
    saying(sent ? 'The lawyer reads it, then the meeting starts…' : 'Replies in. Checking again…');
    if (sent) await scene.sendFolder();
    if (sent && matches.length) await scene.runClock();
    const open = people.map((_, i) => i).filter((i) => before.people[i].state === 'unnamed');
    await Promise.all(open.map((i) => scene.setName(scene.dolls[i], people[i])));
    if (sent) scene.stand(people); else await scene.checkAll(people, open);
  }
  if (result.files.length) await scene.showFiles(result.files);
  if (result.folder === 'sealed') await scene.sealFolder();
  print($('answer'), result);
  const again = ['Start over', () => show()], own = ['Try your own names', toBench];
  const ask = asked ? ['Fill in the name', toBench] : [sent ? 'Go back and ask' : story.ask, () => show({ asked: true })];
  if (sent) offer(ask, again);
  else if (result.folder === 'waiting' && result.unnamed.length) offer(ask, ['Send it to the lawyer', () => show({ asked, sent: true })]);
  else offer(own, again);
}

function open(key, how) {
  state = newState(key);
  const { story, scope } = resolve(state);
  $('lead').textContent = story.lead;
  document.querySelectorAll('.scope').forEach((n) => { n.textContent = scope; });
  $('source').href = story.link;
  $('sceneTitle').textContent = `A law firm’s front desk. ${story.folder} is a folder. Its people stand as a paper chain beside a filing cabinet. Anyone with no name is a blank outline.`;
  document.querySelectorAll('[data-story]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.story === key));
  drawBench();
  show({}, how);
}

const SWAP = 'Any text counts as a name. It replaces the story’s client, on the plate and on the card. Clear it to bring back the original client.';
// ---- The practice desk shows the same result, live. Any change also puts the front desk back to its start.
let bench;
function drawBench() {
  const { story } = resolve(state);
  const input = (props, set) => make('input', { autocomplete: 'off', spellcheck: false, ...props, oninput: (e) => {
    set(e.target.value);
    changed();
  } });
  bench = { tags: [], cards: [] };
  $('tags').replaceChildren(...story.people.flatMap((p, i) => {
    if (p.name) return [];
    const svg = el('svg', { viewBox: '-62 -196 124 200', 'aria-hidden': 'true' });
    bench.tags.push({ i, fill: paintFigure(svg, p.look, false, false).fill });
    const field = input({ value: state.replies[i], placeholder: 'no name' }, (v) => { state.replies[i] = v; });
    // One button on the plate clears the name, or puts back what was there.
    const tag = bench.tags.at(-1);
    field.onchange = () => { if (isBlank(field.value)) field.value = ''; };
    const clear = make('button', { className: 'clear', onclick: () => {
      const blank = isBlank(state.replies[i]);
      if (!blank) tag.kept = state.replies[i];
      field.value = state.replies[i] = blank ? tag.kept ?? replyFor(state, i) : '';
      changed();
    } }), none = make('p', { className: 'none', textContent: 'No name yet' });
    const icon = el('path', {}, el('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' }, clear));
    Object.assign(tag, { role: p.role, field, clear, icon, none });
    return [make('div', { className: 'tag' }, make('div', { className: 'plate' }, make('label', {}, svg, field, make('span', { textContent: p.role })), clear), none)];
  }));
  $('tags').style.setProperty('--n', bench.tags.length);
  $('benchFolder').replaceChildren();
  bench.folder = paintFolder($('benchFolder'), story.folder);
  bench.folder.name.setAttribute('font-size', 40);
  $('whatifs').replaceChildren(...story.whatIfs.map(({ text }, k) => make('button', { textContent: text, onclick: () => {
    state = tryWhatIf(state.key, k);
    drawBench();
    show({}, { quiet: true });
    $('whatifs').children[k].focus({ preventScroll: true });
  } })));
  const { at } = story.hit, role = who(story.people[at].role), tag = bench.tags.find((t) => t.i === at);
  const me = bench.me = input({ placeholder: 'your name', ariaLabel: `Your name, as ${role} and a client`, ariaDescription: SWAP }, (v) => {
    setClient(state, v);
    tag.field.value = state.replies[at];
    delete tag.kept;
  });
  me.onchange = () => { if (isBlank(me.value)) me.value = ''; };
  $('whatifs').append(make('label', {}, me, make('span', { textContent: `is ${role} and a client` })), make('p', { textContent: SWAP }));
  $('cards').replaceChildren(...state.records.map((record) => {
    const name = make('strong', { className: 'hand' }), note = make('p'), pull = make('button', { onclick: () => { record.out = !record.out; changed(); } });
    // Its room is always kept, so a match doesn't move the page.
    const link = make('p', { className: 'link', textContent: record.real ? story.hit.link : '' });
    const card = make('div', {}, name, note, link, pull);
    bench.cards.push({ record, card, name, note, link, pull });
    return card;
  }));
  readBench();
}
function changed() {
  readBench();
  show({}, { quiet: true });
}
function readBench() {
  const result = resolve(state, { asked: true });
  for (const { i, fill, role, field, clear, icon, none } of bench.tags) {
    const blank = result.people[i].state === 'unnamed';
    fill(blank ? 0 : 1);
    none.style.visibility = blank ? 'visible' : 'hidden';
    clear.setAttribute('aria-label', `${blank ? 'Put back' : 'Clear'} the name: ${role}`);
    icon.setAttribute('d', blank ? 'M4 8h8a4 4 0 0 1 0 8H8M8 4 4 8l4 4' : 'M5 5l10 10M15 5 5 15');
    field.style.setProperty('--len', field.value.length || 1);
  }
  for (const { record, card, name, note, link, pull } of bench.cards) {
    const file = result.files.find((f) => f.record === record);
    card.className = `card ${record.out ? 'out' : file?.state ?? ''}`;
    name.textContent = short(record.name);
    note.textContent = about(record);
    link.style.visibility = file?.link ? 'visible' : 'hidden';
    pull.textContent = record.out ? 'Put back' : 'Take out';
    pull.setAttribute('aria-label', `${pull.textContent} ${name.textContent}`);
  }
  const sealed = result.folder === 'sealed' ? 1 : 0;
  bench.folder.seal(sealed);
  bench.folder.sheet(sealed);
  bench.me.parentNode.classList.toggle('on', !isBlank(bench.me.value));
  $('whatifs').querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', JSON.stringify(state) === JSON.stringify(tryWhatIf(state.key, k))));
  print($('verdict'), result);
}

$('replay').onclick = () => { scrollTo({ top: 0, behavior: glide() }); show({ asked: true }); };
$('reset').onclick = () => { state = newState(state.key); drawBench(); show({}, { quiet: true }); };
$('pause').onclick = () => setPaused(!scene.paused);
document.querySelectorAll('[data-story]').forEach((b) => { b.onclick = () => open(b.dataset.story); });

// ---- The 15 samples.
function openSample(sample, button) {
  document.querySelectorAll('#samples button').forEach((b) => b.setAttribute('aria-pressed', b === button));
  const playable = Object.keys(stories).find((k) => stories[k].link === sample.url);
  $('quote').replaceChildren(
    make('q', { textContent: sample.quote }),
    make('span', { textContent: { blank: 'Someone on that page’s list has no name here.', unsure: 'This one could be read either way.', held: 'Everyone on that page’s list is named, or marked as named.' }[sample.kind] }),
    make('div', {}, ...(playable ? [make('button', { className: 'go', textContent: 'Take it to the front desk', onclick: () => {
      scrollTo({ top: 0, behavior: glide() });
      keepFocus = document.activeElement;
      open(playable, { walk: true });
    } })] : []), link(sample.url, 'Open the memo')));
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

openSample(samples[0], $('samples').firstChild);
matchMedia(SMALL).addEventListener('change', () => { if (state) show(at, { quiet: true }); });
// Names are fitted by measuring them, so wait for the lettering, but never more than two seconds.
Promise.race([
  Promise.allSettled([document.fonts.load('20px Hand'), document.fonts.load('600 20px Archivo')]),
  new Promise((done) => setTimeout(done, 2000)),
]).then(() => open('dana'));

import { runCheck, clean } from './check.js';
import { stories, firmRecords } from './stories.js';
import { Scene } from './scene.js';

const $ = (id) => document.getElementById(id);
const scene = new Scene($('scene'));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const records = structuredClone(firmRecords);
const supplied = Object.fromEntries(Object.entries(stories).map(([k, s]) => [k, s.people.map((p) => p.supplied ?? p.name)]));
let key = 'dana', asked = false;

const count = (n) => ['Nobody', 'One person', 'Two people'][n] ?? `${n} people`;
const people = (withNames) => stories[key].people.map((p, i) => ({ ...p, name: p.supplied !== undefined ? (withNames ? supplied[key][i] : '') : p.name }));
const onFile = ({ person, record, via }) => `${person.name.trim()} is on file: ${via === 'former' ? `${record.name.trim()}, ` : ''}${record.role}.`;
const say = (big, small) => {
  $('answer').textContent = big;
  if (small) $('answer').append(Object.assign(document.createElement('small'), { textContent: small }));
};
function offer(...choices) {
  $('actions').replaceChildren(...choices.map(([text, act]) => {
    const b = Object.assign(document.createElement('button'), { textContent: text });
    b.onclick = act;
    return b;
  }));
  delete $('actions').dataset.wait;
}
// A newer run cancels an older one; only that cancellation is swallowed.
function play(steps) {
  scene.run++;
  scene.instant = still.matches;
  $('actions').dataset.wait = '';
  steps().catch((e) => { if (e.name !== 'AbortError') throw e; });
}
const reveal = () => $('records').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });

function arrive() {
  asked = false;
  const story = stories[key], cast = people(false), check = runCheck(cast, records);
  $('lead').textContent = story.lead;
  [$('source').href, $('source').textContent] = story.link;
  $('sceneTitle').textContent = `A law firm’s front desk. ${story.folder} is a folder. The people in it stand as a paper chain beside the filing cabinet. The ones with no name are blank.`;
  document.querySelectorAll('[data-story]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.story === key));
  drawForm();
  play(async () => {
    scene.build(story, cast);
    say('Checking every name…');
    await scene.unfold();
    const named = [], blank = [];
    check.results.forEach((r, i) => (r.state === 'unnamed' ? blank : named).push(i));
    for (const i of named) await scene.checkPerson(i, check.results[i]);
    await Promise.all(blank.map((i) => scene.checkPerson(i, check.results[i])));
    conclude(check);
  });
}

function conclude(check) {
  const blanks = check.results.filter((r) => r.state === 'unnamed').length;
  const ask = [stories[key].ask, supply], send = ['Accept “no match”', letThrough];
  if (check.answer === 'match') return found(check);
  if (check.answer === 'unnamed') {
    say(`Nobody matched. ${count(blanks)} still ${blanks === 1 ? 'has' : 'have'} no name.`);
    return asked ? offer(['Fill in the name', reveal], send) : offer(ask, send);
  }
  return cleared();
}

async function found(check) {
  const hit = check.results.find((r) => r.state === 'match');
  await scene.showFile(hit);
  await scene.sealFolder();
  say('Possible match. Sealed before the lawyer reads it.', `${onFile(hit)} A lawyer decides what happens next.`);
  offer(['Change the records', reveal], ['Start over', arrive]);
}

async function cleared() {
  await scene.sendFolder();
  say('Everyone has a name. Nobody matched.', 'Now “no match” covers the whole story.');
  offer(['Change the records', reveal], ['Start over', arrive]);
}

function supply() {
  asked = true;
  const cast = people(true), check = runCheck(cast, records);
  play(async () => {
    scene.build(stories[key], people(false));
    say('Names in. Checking again…');
    for (const [i, p] of cast.entries()) {
      scene.dolls[i].person = p;
      if (stories[key].people[i].supplied !== undefined) await scene.setName(scene.dolls[i], p.name);
    }
    for (const [i, r] of check.results.entries()) {
      if (stories[key].people[i].supplied !== undefined) await scene.checkPerson(i, r);
      else scene.setFlag(scene.dolls[i], r.state);
    }
    conclude(check);
  });
}

function letThrough() {
  const later = runCheck(people(true), records);
  play(async () => {
    say('The folder goes to the lawyer…');
    await scene.sendFolder();
    const hit = later.results.find((r) => r.state === 'match');
    if (hit) {
      await scene.wait(500);
      await scene.showFile(hit);
      say('Too late. The lawyer has read it.', `The name comes up at the first meeting. ${onFile(hit)}`);
    } else say('Nothing was hiding this time.', 'But the check couldn’t have told you that.');
    offer(['Go back and ask', supply], ['Change the records', reveal]);
  });
}

function field(label, value, onInput) {
  const wrap = Object.assign(document.createElement('label'), { textContent: label });
  const input = Object.assign(document.createElement('input'), { value, maxLength: 40, autocomplete: 'off', spellcheck: false });
  input.oninput = () => onInput(input.value);
  wrap.append(input);
  return wrap;
}
function drawForm() {
  const card = (...kids) => { const d = document.createElement('div'); d.className = 'card'; d.append(...kids); return d; };
  $('askedBy').textContent = stories[key].askedBy;
  $('supplied').replaceChildren(...stories[key].people.flatMap((p, i) =>
    p.supplied === undefined ? [] : [card(field(p.role, supplied[key][i], (v) => { supplied[key][i] = v; }))]));
  $('cards').replaceChildren(...records.map((r) => {
    const out = Object.assign(document.createElement('button'), { textContent: 'Take out' });
    out.setAttribute('aria-label', `Take out ${r.name || 'blank card'}`);
    out.onclick = () => { records.splice(records.indexOf(r), 1); drawForm(); $('add').focus(); };
    const role = Object.assign(document.createElement('p'), { className: 'role', textContent: r.role });
    return card(field('Name', r.name, (v) => { r.name = v; }), field('Former name', r.former, (v) => { r.former = v; }), out, role);
  }));
  $('add').hidden = records.length >= 8;
}

$('add').onclick = () => { records.push({ name: '', former: '', role: 'client' }); drawForm(); $('cards').lastElementChild.querySelector('input').focus(); };
$('rerun').onclick = () => { scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' }); supply(); };
$('pause').onclick = () => {
  scene.paused = !scene.paused;
  $('pause').textContent = scene.paused ? 'Play' : 'Pause';
  $('pause').setAttribute('aria-pressed', scene.paused);
};
document.querySelectorAll('[data-story]').forEach((b) => { b.onclick = () => { key = b.dataset.story; arrive(); }; });
matchMedia('(max-width:760px)').addEventListener('change', arrive);
document.fonts.ready.then(arrive);

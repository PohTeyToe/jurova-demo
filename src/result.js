// One result. The figures, flags, folder, client cards and every sentence, at both desks, read this.
import { clean, isName, findRecord } from './check.js';
import { stories, clients } from './stories.js';

export const GUIDE = {
  url: 'https://jurova.ai/intake#what-intake-must-capture',
  text: 'a conflict discovered at minute forty of a paid consultation is a wasted hour for two people.',
};

export const newState = (key) => ({
  key,
  whatIf: null,
  replies: stories[key].people.map((p) => p.supplied),
  records: [...clients.map((c) => ({ ...c })), { name: '', former: '', about: 'your client', own: true }],
});

// Every what-if changes the same two things: the reply, or the client's card.
export function tryWhatIf(key, k) {
  const state = newState(key), { hit, whatIfs } = stories[key], { change } = whatIfs[k];
  if ('reply' in change) state.replies[hit.at] = change.reply;
  Object.assign(state.records.find((r) => r.name === hit.client), change.card);
  state.whatIf = k;
  return state;
}

// asked: the replies are in.  sent: the visitor passed the folder on. A name nobody asked for can
// then only surface by turning out to be a client's.
export function resolve(state, { asked = false, sent = false } = {}) {
  const story = stories[state.key], { at, client } = story.hit;
  const records = state.records.filter((r) => !r.out);
  // `scripted`: this figure has the reply written for it, and the card is the one written to match.
  const note = asked && state.whatIf !== null ? story.whatIfs[state.whatIf].missed : null;
  const people = story.people.map((p, i) => {
    const hit = findRecord(p.name || state.replies[i], records);
    const name = p.name || (asked || (sent && hit) ? state.replies[i] : '');
    if (!isName(name, p.role)) return { ...p, name: '', state: 'unnamed' };
    if (hit) return { ...p, name: name.trim(), state: 'match', scripted: !hit.record.own && hit.record.name === client && clean(name) === clean(p.supplied), ...hit };
    if (note && i === at) return { ...p, name: name.trim(), state: 'missed', via: 'name', record: records.find((r) => r.name === client) };
    return { ...p, name: name.trim(), state: 'checked' };
  });
  const of = (s) => people.filter((p) => p.state === s);
  const result = { story, people, asked, sent, note, unnamed: of('unnamed'), matches: of('match'), missed: of('missed'), checked: of('checked'), notDrawn: story.notDrawn };
  result.file = result.matches[0] ?? result.missed[0];
  result.folder = sent ? 'sent' : result.matches.length ? 'sealed' : 'waiting';
  return { ...result, ...words(result) };
}

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const list = (names) => new Intl.ListFormat('en', { type: 'conjunction' }).format([...new Set(names)]);

// Rule: anyone unnamed, matched, missed or not drawn is said out loud, and nothing here reassures.
function words({ story, unnamed, matches, missed, checked, notDrawn, sent, note }) {
  const blank = unnamed.length ? `${COUNT[unnamed.length]} still ${unnamed.length === 1 ? 'has' : 'have'} no name.` : '';
  const plain = matches.filter((p) => !p.scripted).map((p) => p.name);
  const why = [
    matches.some((p) => p.scripted) && story.hit.because,
    plain.length > 0 && (new Set(plain).size === 1 ? `${plain[0]} is on a client’s card.` : `${list(plain)} are on clients’ cards.`),
  ];
  const say = (big, ...small) => ({ big, small: small.flat().filter(Boolean).join(' ') });
  if (matches.length && sent) {
    const names = matches.map((p) => p.name);
    return { ...say(`Minute forty: ${list(names)} ${new Set(names).size === 1 ? 'comes' : 'come'} up.`, 'The lawyer has already read the story.', blank), guide: GUIDE };
  }
  if (matches.length) return say('Possible match. Sealed before the lawyer reads it.', why, blank, 'A\u00a0lawyer decides.');
  if (unnamed.length) return sent
    ? say(`The lawyer has read it. ${blank}`, 'Nobody can say yet whether there’s a conflict.')
    : say(`${COUNT[checked.length]} name${checked.length === 1 ? '' : 's'}, no match. ${blank}`);
  const rest = notDrawn && `Not checked: ${notDrawn}.`;
  if (missed.length) return say(`No exact match, but ${missed[0].record.name} is a client.`, note, rest, 'A\u00a0lawyer decides.');
  return say('No exact match for the people on the desk.', 'A misspelling or an old name would still slip past.', rest, 'A\u00a0lawyer decides.');
}

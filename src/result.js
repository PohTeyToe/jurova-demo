// One result. The figures, flags, folder, client cards and every sentence, at both desks, read this.
import { clean, tidy, isBlank, findRecord } from './check.js';
import { stories, clients } from './stories.js';

export const GUIDE = {
  url: 'https://jurova.ai/intake#what-intake-must-capture',
  text: 'a conflict discovered at minute forty of a paid consultation is a wasted hour for two people.',
};

export const newState = (key) => ({
  key,
  replies: stories[key].people.map((p) => p.supplied),
  records: [...clients.map((c) => ({ ...c, out: false })), { name: '', former: '', about: 'your client', own: true }],
});

// Every what-if changes the same two things: the reply, or the client's card.
export function tryWhatIf(key, k) {
  const state = newState(key), { hit, whatIfs } = stories[key], { change } = whatIfs[k];
  if ('reply' in change) state.replies[hit.at] = change.reply;
  Object.assign(state.records.find((r) => r.name === hit.client), change.card);
  return state;
}

// asked: the replies are in.  sent: the visitor passed the folder on. A name nobody asked for can
// then only surface by turning out to be a client's.
export function resolve(state, { asked = false, sent = false } = {}) {
  const story = stories[state.key], records = state.records.filter((r) => !r.out);
  const people = story.people.map(({ where, ...p }, i) => {
    const hit = findRecord(p.name || state.replies[i], records);
    const name = tidy(p.name || (asked || (sent && hit) ? state.replies[i] : ''));
    if (isBlank(name)) return { ...p, name: '', state: 'unnamed', where: !asked && where };
    // The story knows who this person is. If they have a card and the reply doesn't reach it, they are missed.
    const card = !p.name && ((i === story.hit.at && records.find((r) => r.name === story.hit.client)) || findRecord(p.supplied, records)?.record);
    return { ...p, name, state: hit ? 'match' : card ? 'missed' : 'nofile', ...hit, card,
      missed: !!card && card !== hit?.record,
      scripted: i === story.hit.at && !!hit && card === hit.record && !card.own,
      changed: !p.name && name !== p.supplied };
  });
  const matches = people.filter((p) => p.state === 'match'), missed = people.filter((p) => p.missed);
  const files = [...matches, ...missed.map((p) => ({ record: p.card, via: 'name', state: 'missed' }))];
  // Shown first: a match before a miss, the visitor's own client before the story's.
  const rank = (f) => (f.state === 'missed' ? 2 : 0) + (f.record.own ? 0 : 1);
  const result = { story, people, asked, sent, matches, missed, unnamed: people.filter((p) => p.state === 'unnamed'),
    files: files.filter((f, i) => files.findIndex((x) => x.record === f.record) === i).sort((a, b) => rank(a) - rank(b)),
    folder: sent ? 'sent' : matches.length ? 'sealed' : 'waiting',
    scope: `Replies and client records are made up.${story.notDrawn ? ` Not drawn or checked: ${story.notDrawn}.` : ''}` };
  return { ...result, ...words(result) };
}

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const list = (names, type = 'conjunction') => new Intl.ListFormat('en', { type }).format([...new Set(names)]);
export const who = (role) => (/^\p{Lu}/u.test(role) ? role : `the ${role}`);
const quote = (p) => `“${p.name}”`;

// Rule: say only what the check knows. Typed text is quoted, never called a name or a person, and
// anyone blank, matched or missed is said out loud.
function words({ story, people, unnamed, matches, missed, asked, sent }) {
  const held = unnamed.filter((p) => p.where).length, blank = unnamed.length - held;
  const gaps = [
    blank && (asked ? `${COUNT[blank]} ${blank === 1 ? 'is' : 'are'} still blank.` : `${COUNT[blank]} still ${blank === 1 ? 'has' : 'have'} no name.`),
    held && `${COUNT[held]} more ${held === 1 ? 'is' : 'are'} held elsewhere.`,
  ];
  const found = matches.length + missed.length;
  const typed = people.filter((p) => ['nofile', 'missed'].includes(p.state) && 'supplied' in p && (!found || p.missed || p.changed));
  const noFile = typed.length && `No client file under ${list(typed.map(quote), 'disjunction')}.`;
  const known = missed.map(({ role, card }) => `In this story, ${who(role)} is ${tidy(card.name) || tidy(card.former)}, a client.`);
  const shown = (p) => (p.changed ? quote(p) : p.name), renamed = (p) => p.via === 'former' && tidy(p.record.name);
  const former = [...new Set(matches.filter(renamed).map((p) => `${shown(p)} is ${tidy(p.record.name)}’s former name on file.`))];
  const mine = [...new Set(matches.filter((p) => p.record.own).map(quote))];
  const plain = [...new Set(matches.filter((p) => !p.record.own && !renamed(p) && (!p.scripted || p.changed)).map(quote))];
  const say = (big, small, guide) => ({ big: big.filter(Boolean), small: small.filter(Boolean).join(' '), guide });
  const decides = 'A\u00a0lawyer decides.';
  if (matches.length && sent) {
    const names = new Set([...matches].sort((a, b) => !!b.record.own - !!a.record.own).map(shown));
    return say([`Minute forty: ${list(names)} ${names.size === 1 ? 'comes' : 'come'} up.`], ['The lawyer has already read the story.', ...former, noFile, ...known, ...gaps], GUIDE);
  }
  if (matches.length) return say([mine.length ? `Possible match: ${list(mine)} ${mine.length === 1 ? 'is' : 'are'} on your client’s card.` : 'Possible match.', 'Sealed before the lawyer reads it.'], [
    matches.some((p) => p.scripted) && story.hit.because,
    ...former,
    plain.length && `${list(plain)} ${plain.length === 1 ? 'is on a client’s card' : 'are on clients’ cards'}.`,
    noFile, ...known, ...gaps, decides]);
  if (sent) return say(['The lawyer has read it.', ...gaps], [noFile, ...known, 'Nobody can say yet whether there’s a conflict.']);
  return say([noFile || `${COUNT[people.length - unnamed.length]} name${people.length - unnamed.length === 1 ? '' : 's'}, no match.`, ...gaps, ...known],
    asked ? ['A misspelling or an old name slips past an exact check.', decides] : ['A conflict found mid-meeting wastes the hour.']);
}

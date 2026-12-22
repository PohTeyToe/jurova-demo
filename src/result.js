// One result. The figures, flags, folder, client cards and every sentence, at both desks, read this.
import { clean, tidy, isBlank, findCards } from './check.js';
import { stories, clients } from './stories.js';

export const GUIDE = {
  url: 'https://jurova.ai/intake#what-intake-must-capture',
  text: 'a conflict discovered at minute forty of a paid consultation is a wasted hour for two people.',
};

// The one record marked `real` is who the story's client really is. Everything below reads it.
export function newState(key) {
  const { people, hit } = stories[key];
  return {
    key,
    replies: people.map((p) => p.supplied),
    records: clients.map((c) => ({ ...c, out: false, ...(c.name === hit.client && { real: true, typed: false }) })),
  };
}
export const realClient = (state) => state.records.find((r) => r.real);

// A name typed in the box replaces the story's client: who they are, their card and the reply. Clearing it undoes that.
export function setClient(state, name) {
  const { hit } = stories[state.key], typed = !isBlank(name);
  Object.assign(realClient(state), clients.find((c) => c.name === hit.client), { out: false, typed }, typed && { name, former: '' });
  state.replies[hit.at] = replyFor(state, hit.at);
}
// What the person would answer: the story's reply, or the name in the box.
export const replyFor = (state, i) => (i === stories[state.key].hit.at && realClient(state).typed ? realClient(state).name : stories[state.key].people[i].supplied);

// Every what-if changes the same two things: the reply, or the client's card.
export function tryWhatIf(key, k) {
  const state = newState(key), { hit, whatIfs } = stories[key], { change } = whatIfs[k];
  if ('reply' in change) state.replies[hit.at] = change.reply;
  Object.assign(realClient(state), change.card);
  return state;
}

// asked: the replies are in.  sent: the visitor passed the folder on. A name nobody asked for can
// then only surface by turning out to be a client's.
export function resolve(state, { asked = false, sent = false } = {}) {
  const story = stories[state.key], records = state.records.filter((r) => !r.out), real = records.find((r) => r.real);
  const people = story.people.map(({ where, ...p }, i) => {
    const cards = findCards(p.name || state.replies[i], records);
    const name = tidy(p.name || (asked || (sent && cards.length) ? state.replies[i] : ''));
    if (isBlank(name)) return { ...p, name: '', cards: [], state: 'unnamed', where: !asked && where };
    // The real client has a card and this name doesn't reach it: missed, even if it reaches someone else's.
    const isReal = i === story.hit.at && !!real, found = cards.some((c) => c.record === real), missed = isReal && !found;
    return { ...p, name, cards, missed, found: isReal && found, state: cards.length ? 'match' : missed ? 'missed' : 'nofile', changed: !p.name && name !== p.supplied };
  });
  // Sentences use the short form, unless that would make two different names look the same.
  const all = [...people, ...records].map((x) => x.name);
  const label = (name) => (all.some((o) => short(o) === short(name) && clean(o) !== clean(name)) ? tidy(name) : short(name));
  const matches = people.filter((p) => p.cards.length), missed = people.filter((p) => p.missed), found = people.some((p) => p.found);
  const files = records.flatMap((record) => {
    const fits = people.some((p) => p.cards.some((c) => c.record === record));
    return fits || (record.real && missed.length) ? [{ record, state: fits ? 'match' : 'missed', link: record.real && found ? story.hit.link : '' }] : [];
  }).sort((a, b) => (a.state === 'missed') - (b.state === 'missed') || !!b.link - !!a.link);
  const result = { story, people, asked, sent, matches, missed, files, real, label, unnamed: people.filter((p) => p.state === 'unnamed'),
    folder: sent ? 'sent' : matches.length ? 'sealed' : 'waiting',
    scope: `Replies and client records are made up.${story.notDrawn ? ` Not drawn or checked: ${story.notDrawn}.` : ''}` };
  return { ...result, ...words(result) };
}

// Long names are shortened only where they are printed. The check compares the full text.
// Capitals and wide scripts count double, so what is left always takes about the same room.
export const short = (text) => {
  const letters = [...tidy(text)], width = (c) => (/[\p{Ll}\p{Nd}\p{P}\s]/u.test(c) ? 1 : 2);
  const fit = (list, room) => list.filter((c) => (room -= width(c)) >= 0);
  if (letters.length <= 20 || fit(letters, 28).length === letters.length) return letters.join('');
  return `${fit(letters.slice(0, 15), 17).join('').trimEnd()}…${fit(letters.slice(-10).reverse(), 12).reverse().join('').trimStart()}`;
};
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const list = (names, type = 'conjunction') => new Intl.ListFormat('en', { type }).format([...new Set(names)]);
export const who = (role) => (/^\p{Lu}/u.test(role) ? role : `the ${role}`);
// What a client card says under the name, on the practice desk and at the front desk.
export const about = (record) => (record.former ? `was ${record.former}, ${record.about}` : record.about);

// Rule: say only what the check knows. Typed text is quoted, never called a name or a person, and
// anyone blank, matched or missed is said out loud.
function words({ story, people, unnamed, matches, missed, real, label, asked, sent }) {
  const quote = (p) => `“${label(p.name)}”`, shown = (p) => (p.changed ? quote(p) : label(p.name));
  const held = unnamed.filter((p) => p.where).length, blank = unnamed.length - held;
  // Where the memo has more people than the desk, the count is only of the people here.
  const here = story.notDrawn ? ' here' : '';
  const gaps = [
    blank && (asked ? `${COUNT[blank]}${here} ${blank === 1 ? 'is' : 'are'} still blank.` : `${COUNT[blank]}${here} still ${blank === 1 ? 'has' : 'have'} no name.`),
    held && `${COUNT[held]} more ${held === 1 ? 'is' : 'are'} held elsewhere.`,
  ];
  const found = matches.length + missed.length;
  const typed = people.filter((p) => ['nofile', 'missed'].includes(p.state) && 'supplied' in p && (!found || p.missed || p.changed));
  const noFile = typed.length && `No client file under ${list(typed.map(quote), 'disjunction')}.`;
  const known = missed.map(({ role }) => `In this story, ${who(role)} is ${real.typed ? quote(real) : label(real.name)}, a client.`);
  // Each matched name once, and in quotes if anyone typed it.
  const quoted = matches.filter((p) => p.changed), typedToo = (p) => quoted.some((q) => clean(q.name) === clean(p.name));
  const names = [...new Set([...quoted, ...matches.filter((p) => !p.changed && !typedToo(p))].map(shown))];
  const several = [...new Set(matches.filter((p) => p.cards.length > 1).map((p) => `${COUNT[p.cards.length].toLowerCase()} client cards fit ${shown(p)}.`))];
  const cards = several.map((t) => t[0].toUpperCase() + t.slice(1));
  const former = [...new Set(matches.flatMap((p) => p.cards.filter((c) => c.via === 'former').map((c) => `${shown(p)} is ${label(c.record.name)}’s former name on file.`)))];
  // The real client's card says who they are in the story. Anyone else's typed name is placed here.
  const given = quoted.filter((p) => !p.found).map((p) => `${quote(p)} is the name given for ${who(p.role)}.`);
  const say = (big, small, guide) => ({ big: big.filter(Boolean), small: small.filter(Boolean).join(' '), guide });
  const decides = `A\u00a0lawyer decides${several.length ? ' which' : ''}.`;
  if (matches.length && sent) return say([`Minute forty: ${list(names)} ${names.length === 1 ? 'comes' : 'come'} up.`], ['The lawyer has already read the story.', ...cards, ...given, ...former, noFile, ...known, ...gaps], GUIDE);
  if (matches.length) {
    const lead = !quoted.length ? 'Possible match.' : names.length > 1 ? `Possible match: ${list(names)} are on clients’ cards.` : `Possible match: ${several[0] ?? `${names[0]} is on a client’s card.`}`;
    return say([lead, 'Sealed before the lawyer reads it.'], [...(lead.includes(several[0]) ? [] : cards), ...given, ...former, noFile, ...known, ...gaps, decides]);
  }
  if (sent) return say(['The lawyer has read it.', ...gaps], [noFile, ...known, 'Nobody can say yet whether there’s a conflict.']);
  return say([noFile || `${COUNT[people.length - unnamed.length]} name${people.length - unnamed.length === 1 ? '' : 's'}, no match.`, ...gaps, ...known],
    asked ? ['A misspelling or an old name slips past an exact check.', decides] : ['A conflict found mid-meeting wastes the hour.']);
}

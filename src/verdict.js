// Every sentence that reports a result comes from here, and only from the full check result.
// Rule: while anyone has no name, the words say so, whatever else happened.
import { clean } from './check.js';
import { firmRecords } from './stories.js';

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const tally = (check, state) => check.results.filter((r) => r.state === state).length;
export const theHit = (check) => check.results.find((r) => r.state === 'match');

export function missing(check) {
  const n = tally(check, 'unnamed');
  return n === 0 ? '' : n === 1 ? 'One still has no name.' : `${WORDS[n]} still have no name.`;
}

// Only the page's own pairs come with a story. Anything typed gets the plain fact.
export function why({ person, record, via }, story) {
  const [who, clash] = story.clash;
  if (firmRecords.some((r) => r.name === record.name && r.former === record.former) && clean(person.name) === clean(who)) return clash;
  const name = person.name.trim();
  if (via === 'name') return `${name} is on a client’s card.`;
  return clean(record.name) ? `${name} is a former name of ${record.name.trim()}.` : `${name} is listed as a former name on a client’s card.`;
}

const join = (...parts) => parts.filter(Boolean).join(' ');

// At the front desk, straight after a check.
export function deskVerdict(check, story) {
  const hit = theHit(check);
  if (hit) return { big: 'Possible match. Sealed before the lawyer reads it.', small: join(why(hit, story), missing(check), 'A lawyer decides.') };
  if (check.answer === 'unnamed') {
    const n = tally(check, 'clear');
    return { big: `${WORDS[n]} name${n === 1 ? '' : 's'}, no match. ${missing(check)}`, small: '' };
  }
  return { big: 'Everyone on the desk has a name. No exact match.', small: 'Now the lawyer can read it.' };
}

// The folder went to the lawyer with people unnamed. `later` is the check once the replies are in.
export function sentVerdict(later, story) {
  const hit = theHit(later);
  if (hit) return { big: `The lawyer read it before ${hit.person.name.trim()} came up.`, small: join(why(hit, story), missing(later)) };
  if (later.answer === 'unnamed') return { big: `The lawyer has read it. ${missing(later)}`, small: 'Nobody can say yet whether the firm has a conflict.' };
  return { big: 'The lawyer read it first. The names came later.', small: 'No exact match this time. Nobody knew that when it was sent.' };
}

// On the practice desk.
export function benchVerdict(check, story, note) {
  const hit = theHit(check);
  if (hit) return join('Possible match.', why(hit, story), missing(check));
  if (check.answer === 'unnamed') return `No match yet. ${missing(check)}`;
  return note ? `No exact match. ${note}` : 'Everyone on the desk has a name. No exact match.';
}

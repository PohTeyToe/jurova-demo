// The whole check. Exact names and listed former names only.
// Capitals and extra spaces are ignored. No nicknames, no sound-alikes, no guessing.
export const clean = (name) => (name ?? '').normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();

export function findRecord(name, records) {
  const wanted = clean(name);
  if (!wanted) return null;
  for (const record of records) {
    if (clean(record.name) === wanted) return { record, via: 'name' };
    if (clean(record.former) === wanted) return { record, via: 'former' };
  }
  return null;
}

// Three answers, never two: a person with no name is not "no match".
export function runCheck(people, records) {
  const results = people.map((person) => {
    if (!clean(person.name)) return { person, state: 'unnamed' };
    const hit = findRecord(person.name, records);
    return hit ? { person, state: 'match', ...hit } : { person, state: 'clear' };
  });
  const has = (state) => results.some((r) => r.state === state);
  return { results, answer: has('match') ? 'match' : has('unnamed') ? 'unnamed' : 'clear' };
}

const DRAWERS = ['AD', 'EH', 'IM', 'NR', 'SV', 'WZ'];
export function drawerFor(name, isCompany = false) {
  const words = clean(name).normalize('NFD').replace(/\p{M}/gu, '').split(' ');
  const letter = (isCompany ? words[0] : words.at(-1))[0]?.toUpperCase() ?? '';
  const i = DRAWERS.findIndex(([from, to]) => letter >= from && letter <= to);
  return i < 0 ? 0 : i;
}

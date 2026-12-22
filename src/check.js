// Names only. Exact, plus listed former names. Capitals, extra spaces and invisible characters
// are ignored. No nicknames, no sound-alikes, no guessing.
export const clean = (text) => (text ?? '').normalize('NFKC').replace(/\s+/g, ' ')
  .replace(/[\p{Default_Ignorable_Code_Point}\p{Cc}]/gu, '').replace(/[’‘]/g, "'").trim().toLowerCase();

const ROLES = 'person|party|driver|adjuster|insurer|employer|agent|brokerage|company|seller|buyer|client|wife|husband|spouse|mother|father|parent|child';
const NOT_A_NAME = new RegExp(`^(the |his |her |their |an? )?(unknown|unnamed|unidentified|unsure|anonymous|missing|blank|none|nil|null|undefined|nobody|someone|somebody|name|na|n a|idk|tb[acd]|other|no (name|idea|one)|not (known|sure|given|named|provided|available|stated|listed)|(i )?(dont|do not|cant|cannot) (know|recall|remember|say)|${ROLES})( (yet|name|${ROLES}))*$`);

// A blank, a dash, "?", "unknown" or the role itself isn't a name.
export function isName(text, role) {
  const plain = clean(text).replace(/'/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
  return /\p{L}/u.test(plain) && !NOT_A_NAME.test(plain) && clean(text) !== clean(role);
}

export function findRecord(name, records) {
  if (!isName(name)) return null;
  for (const record of records) for (const via of ['name', 'former'])
    if (isName(record[via]) && clean(record[via]) === clean(name)) return { record, via };
  return null;
}

const DRAWERS = ['AD', 'EH', 'IM', 'NR', 'SV', 'WZ'];
export function drawerFor(name, isCompany = false) {
  const words = clean(name).normalize('NFD').replace(/\p{M}/gu, '').split(' ');
  const letter = (isCompany ? words[0] : words.at(-1))[0]?.toUpperCase() ?? '';
  const i = DRAWERS.findIndex(([from, to]) => letter >= from && letter <= to);
  return i < 0 ? 0 : i;
}

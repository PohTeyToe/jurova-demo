// Exact names, plus listed former names. Capitals, extra spaces and invisible characters are
// ignored. No nicknames, no sound-alikes, and no guessing whether typed text is really a name.
export const tidy = (text) => (text ?? '').replace(/\p{Default_Ignorable_Code_Point}|(?!\s)\p{Cc}/gu, '').replace(/\s+/g, ' ').replace(/(?<=\p{L})'(?=\p{L})/gu, '’').trim();
export const clean = (text) => tidy((text ?? '').normalize('NFKC')).replace(/[’‘]/g, "'").toLowerCase();

// Blank means empty, or no letter or digit as typed ("™" is not "TM"). Nothing else is judged.
export const isBlank = (text) => !/[\p{L}\p{Nd}]/u.test(tidy(text));

// Every client card the name fits, not just the first.
export function findCards(name, records) {
  if (isBlank(name)) return [];
  const fits = (text) => !isBlank(text) && clean(text) === clean(name);
  return records.flatMap((record) => { const via = ['name', 'former'].find((k) => fits(record[k])); return via ? [{ record, via }] : []; });
}

const DRAWERS = ['AD', 'EH', 'IM', 'NR', 'SV', 'WZ'];
export function drawerFor(name, isCompany = false) {
  const words = clean(name).normalize('NFD').replace(/\p{M}/gu, '').split(' ');
  const letter = (isCompany ? words[0] : words.at(-1))[0]?.toUpperCase() ?? '';
  const i = DRAWERS.findIndex(([from, to]) => letter >= from && letter <= to);
  return i < 0 ? 0 : i;
}

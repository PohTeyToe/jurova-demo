// My reading of the "Who is involved" line in each of Jurova's 15 public sample memos, against that
// page's own "What the conflict check must capture" list. Read Dec 22, 2026.
// blank: someone on the list has no name in the memo, and the memo doesn't say the name is held.
//        Personal injury counts because the name is on a police report the memo doesn't have.
// unsure: could be read either way.  held: everyone on the list is named, or marked as named.
export const samples = [
  ['family-law', 'Family', 'blank', 'Mark\'s parents, who hold a loan against the home.'],
  ['personal-injury', 'Personal injury', 'blank', 'The pickup driver (name on the police report; Luis has the report number).'],
  ['immigration-law', 'Immigration', 'blank', 'Her husband, abroad.'],
  ['bankruptcy-and-insolvency', 'Bankruptcy', 'blank', 'His wife, as co-owner of the home.'],
  ['real-estate-law', 'Real estate', 'blank', 'The seller\'s agent and brokerage.'],
  ['disability-and-workers-compensation', 'Disability', 'unsure', 'The employer, a distribution company, named, and her supervisor.'],
  ['landlord-and-tenant', 'Landlord and tenant', 'unsure', 'The landlord, a numbered company on the lease.'],
  ['civil-litigation', 'Civil litigation', 'unsure', 'Northwind\'s site foreman and two installers as witnesses.'],
  ['employment-law', 'Employment', 'held', 'Tom Adler (director of operations, delivered the news).'],
  ['criminal-defence', 'Criminal defence', 'held', 'Two friends of Marcus who were present, named.'],
  ['wills-and-estates', 'Wills and estates', 'held', 'The lawyer who drafted the 2018 will, named.'],
  ['business-law', 'Business', 'held', 'Two other shareholders, named.'],
  ['intellectual-property', 'Intellectual property', 'held', 'The freelance designer who drew the logo, named.'],
  ['tax-law', 'Tax', 'held', 'The accountant, named.'],
  ['human-rights-and-discrimination', 'Human rights', 'held', 'His manager and the human resources officer, both named.'],
].map(([slug, area, kind, quote]) => ({ slug, area, kind, quote, url: `https://jurova.ai/for/${slug}` }));

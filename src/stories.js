// The four sample memos on jurova.ai that leave someone on their own conflict-check list unnamed.
// The memos are fictional. Everything under `supplied`, and every client record, is made up here.
// `hit` says which figure turns out to be a client, and why that matters.
// `notDrawn` lists anyone in the memo who isn't on the desk, so no verdict claims to cover them.
const memo = (slug) => `https://jurova.ai/for/${slug}`;
export const stories = {
  dana: {
    tab: 'Family', folder: 'Dana’s story', link: memo('family-law'),
    title: 'Two people have no name. One could already be your client.',
    lead: 'Mark’s parents hold a loan against the home. The memo doesn’t name them.',
    ask: 'Ask Dana their names',
    people: [
      { name: 'Dana Whitfield', role: 'new client', look: 'dana' },
      { name: 'Ella Whitfield', role: 'child', look: 'girl' },
      { name: 'Sam Whitfield', role: 'child', look: 'boy' },
      { name: 'Mark Whitfield', role: 'husband', look: 'mark' },
      { name: '', role: 'Mark’s father', look: 'father', supplied: 'Peter Whitfield' },
      { name: '', role: 'Mark’s mother', look: 'mother', supplied: 'June Harlow' },
    ],
    hit: { at: 5, client: 'June Harlow', because: 'Dana wants to stay in the house. June’s loan is against it.' },
    whatIfs: [
      { text: 'Dana spells it “Harlowe”', change: { reply: 'June Harlowe' }, missed: 'One letter hid the match.' },
      { text: 'Dana can’t recall her name', change: { reply: '' } },
      { text: 'June was never a client', change: { card: { out: true } } },
    ],
  },
  luis: {
    tab: 'Injury', folder: 'Luis’s story', link: memo('personal-injury'),
    title: 'Four parties have no name. One could already be your client.',
    lead: 'The memo says where two of the names are, but prints none of the four.',
    ask: 'Get the names',
    people: [
      { name: 'Luis Ortega', role: 'new client', look: 'luis' },
      { name: 'Harbourline Distribution', role: 'his employer', look: 'employer', company: true },
      { name: '', role: 'Luis’s insurer', look: 'insurer', company: true, supplied: 'Marrowby Insurance' },
      { name: '', role: 'other driver', look: 'driver', supplied: 'Carla Dunn' },
      { name: '', role: 'pickup’s insurer', look: 'rival', company: true, supplied: 'Quillfeather Mutual' },
      { name: '', role: 'adjuster', look: 'adjuster', supplied: 'Owen Tate' },
    ],
    hit: { at: 3, client: 'Carla Benning', because: 'Carla drove the pickup that hit Luis.' },
    whatIfs: [
      { text: 'Carla’s card lacks her old name', change: { card: { former: '' } }, missed: 'The card doesn’t list her old name.' },
      { text: 'The police report is unreadable', change: { reply: '' } },
      { text: 'Carla was never a client', change: { card: { out: true } } },
    ],
  },
  tomasz: {
    tab: 'Bankruptcy', folder: 'Tomasz’s story', link: memo('bankruptcy-and-insolvency'),
    title: 'One person has no name. She could already be your client.',
    lead: 'Tomasz’s wife co-owns the home. The memo doesn’t name her.',
    ask: 'Ask Tomasz her name',
    notDrawn: 'the creditors and lawyers the memo mentions',
    people: [
      { name: 'Tomasz Nowak', role: 'new client', look: 'tomasz' },
      { name: 'Nowak’s Kitchen Ltd.', role: 'his company', look: 'insurer', company: true },
      { name: '', role: 'his wife', look: 'wife', supplied: 'Helen Brandt' },
    ],
    hit: { at: 2, client: 'Helen Brandt', because: 'Tomasz signed personal guarantees. Helen co-owns the home.' },
    whatIfs: [
      { text: 'Tomasz writes “Helene”', change: { reply: 'Helene Brandt' }, missed: 'One letter hid the match.' },
      { text: 'Tomasz leaves it blank', change: { reply: '' } },
      { text: 'Helen was never a client', change: { card: { out: true } } },
    ],
  },
  grace: {
    tab: 'Real estate', folder: 'Grace’s story', link: memo('real-estate-law'),
    title: 'Four parties have no name. One could already be your client.',
    lead: 'The memo doesn’t name either agent or either brokerage.',
    ask: 'Ask Grace the names',
    notDrawn: 'the seller, the lender and the seller’s lawyer',
    people: [
      { name: 'Grace Okafor', role: 'new client', look: 'grace' },
      { name: '', role: 'Grace’s agent', look: 'agent', supplied: 'Amy Osei' },
      { name: '', role: 'Grace’s brokerage', look: 'insurer', company: true, supplied: 'Dovebridge Homes' },
      { name: '', role: 'seller’s agent', look: 'seller', supplied: 'Victor Lindqvist' },
      { name: '', role: 'seller’s brokerage', look: 'rival', company: true, supplied: 'Larkrow Realty' },
    ],
    hit: { at: 3, client: 'Victor Lindqvist', because: 'Grace is buying the house. Victor is the seller’s agent.' },
    whatIfs: [
      { text: 'Grace writes “Viktor”', change: { reply: 'Viktor Lindqvist' }, missed: 'One letter hid the match.' },
      { text: 'Grace leaves Victor out', change: { reply: '' } },
      { text: 'Victor was never a client', change: { card: { out: true } } },
    ],
  },
};

// Each client is here for something unrelated. If a file were about the same dispute, the named
// people would already be on the firm's list, and "no match" on them would be wrong.
export const clients = [
  { name: 'June Harlow', former: '', about: 'selling a condo' },
  { name: 'Carla Benning', former: 'Carla Dunn', about: 'writing a will' },
  { name: 'Helen Brandt', former: '', about: 'claiming unpaid wages' },
  { name: 'Victor Lindqvist', former: '', about: 'leasing an office' },
];

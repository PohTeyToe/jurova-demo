// The four sample memos on jurova.ai that leave someone on their own conflict-check list unnamed.
// The memos are fictional. Everything under `supplied`, and every client record, is made up here.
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
    clash: ['June Harlow', 'Dana wants to stay in the house. June’s loan is against it.'],
    whatIfs: [
      ['Dana spells it “Harlowe”', { supplied: { 5: 'June Harlowe' } }, 'June is still a client. One letter hid her.'],
      ['Dana can’t recall her name', { supplied: { 5: '' } }],
      ['June was never a client', { out: 'June Harlow' }],
    ],
  },
  luis: {
    tab: 'Injury', folder: 'Luis’s story', link: memo('personal-injury'),
    title: 'Four parties have no name. One could already be your client.',
    lead: 'The memo doesn’t name the other driver, the adjuster or either insurer.',
    ask: 'Get the names',
    people: [
      { name: 'Luis Ortega', role: 'new client', look: 'luis' },
      { name: 'Harbourline Distribution', role: 'his employer', look: 'employer', company: true },
      { name: '', role: 'Luis’s insurer', look: 'insurer', company: true, supplied: 'Marrowby Insurance' },
      { name: '', role: 'other driver', look: 'driver', supplied: 'Carla Dunn' },
      { name: '', role: 'pickup’s insurer', look: 'rival', company: true, supplied: 'Quillfeather Mutual' },
      { name: '', role: 'adjuster', look: 'adjuster', supplied: 'Owen Tate' },
    ],
    clash: ['Carla Dunn', 'Carla drove the pickup that hit Luis.'],
    whatIfs: [
      ['Carla’s card lacks her old name', { former: ['Carla Benning', ''] }, 'Carla is still a client. Her card just doesn’t say so.'],
      ['The police report is unreadable', { supplied: { 3: '' } }],
      ['Carla was never a client', { out: 'Carla Benning' }],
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
    clash: ['Helen Brandt', 'Tomasz signed personal guarantees. Helen co-owns the home.'],
    whatIfs: [
      ['Tomasz writes “Helene”', { supplied: { 2: 'Helene Brandt' } }, 'Helen is still a client. One letter hid her.'],
      ['Tomasz leaves it blank', { supplied: { 2: '' } }],
      ['Helen was never a client', { out: 'Helen Brandt' }],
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
    clash: ['Victor Lindqvist', 'Grace is buying the house. Victor is the seller’s agent.'],
    whatIfs: [
      ['Grace writes “Viktor”', { supplied: { 3: 'Viktor Lindqvist' } }, 'Victor is still a client. One letter hid the match.'],
      ['Grace leaves Victor out', { supplied: { 3: '' } }],
      ['Victor was never a client', { out: 'Victor Lindqvist' }],
    ],
  },
};

// Each client is here for something unrelated. If a file were about the same dispute, the named
// people would already be on the firm's list, and "no match" on them would be wrong.
export const firmRecords = [
  { name: 'June Harlow', former: '', role: 'client, selling a condo' },
  { name: 'Carla Benning', former: 'Carla Dunn', role: 'client, writing a will' },
  { name: 'Helen Brandt', former: '', role: 'client, claiming unpaid wages' },
  { name: 'Victor Lindqvist', former: '', role: 'client, leasing an office' },
];

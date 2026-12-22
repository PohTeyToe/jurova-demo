// The people come from Jurova's public sample memos, which are fictional.
// Everything under `supplied`, and every firm record, is made up for this page.
export const stories = {
  dana: {
    folder: 'Dana’s story',
    people: [
      { name: 'Dana Whitfield', role: 'new client', look: 'dana' },
      { name: 'Ella Whitfield', role: 'child', look: 'girl' },
      { name: 'Sam Whitfield', role: 'child', look: 'boy' },
      { name: 'Mark Whitfield', role: 'husband', look: 'mark' },
      { name: '', role: 'Mark’s father', look: 'father', supplied: 'Peter Whitfield' },
      { name: '', role: 'Mark’s mother', look: 'mother', supplied: 'June Harlow' },
    ],
    ask: 'Ask Dana their names',
    lead: 'In your family-law sample, Mark’s parents hold a loan against the home. The memo doesn’t name them.',
    link: 'https://jurova.ai/for/family-law',
    clash: ['June Harlow', 'Dana wants to stay in the house. June wants her loan on it repaid.'],
    whatIfs: [
      ['Dana spells it “Harlowe”', { supplied: { 5: 'June Harlowe' } }, 'June is still a client. One letter hid her.'],
      ['Dana can’t recall her name', { supplied: { 5: '' } }],
      ['June was never a client', { out: 'June Harlow' }],
    ],
  },
  luis: {
    folder: 'Luis’s story',
    people: [
      { name: 'Luis Ortega', role: 'new client', look: 'luis' },
      { name: '', role: 'other driver', look: 'driver', supplied: 'Carla Dunn' },
      { name: 'Harbourline Distribution', role: 'his employer', look: 'company', company: true },
    ],
    ask: 'Get the police report',
    lead: 'In your personal injury sample, the other driver’s name is on a police report. The memo doesn’t have it.',
    link: 'https://jurova.ai/for/personal-injury',
    clash: ['Carla Dunn', 'Carla drove the pickup that hit Luis. The firm is handling her house purchase.'],
    whatIfs: [
      ['Her card lacks the old name', { former: ['Carla Benning', ''] }, 'Carla is still a client. Her card just doesn’t say so.'],
      ['The report is unreadable', { supplied: { 1: '' } }],
      ['Carla was never a client', { out: 'Carla Benning' }],
    ],
  },
};

export const firmRecords = [
  { name: 'June Harlow', former: '', role: 'client, recovering a family loan' },
  { name: 'Carla Benning', former: 'Carla Dunn', role: 'client, buying a house' },
  { name: 'Harold Penn', former: '', role: 'client, writing a will' },
];

// People come from Jurova's two public sample memos. Supplied names marked `sample` and every
// firm record are made up for this page.
export const stories = {
  dana: {
    client: 'Dana', folder: 'Dana’s story',
    people: [
      { name: 'Dana Whitfield', role: 'new client', look: 'dana' },
      { name: '', role: 'child, 10', look: 'girl', supplied: 'Ella Whitfield' },
      { name: '', role: 'child, 7', look: 'boy', supplied: 'Sam Whitfield' },
      { name: 'Mark Whitfield', role: 'husband', look: 'mark' },
    ],
    ask: 'Ask Dana their names',
    askedBy: 'Dana’s reply (names from your family-law sample)',
    lead: 'Your home page sample checks Dana and Mark Whitfield. Her memo also mentions two children, with no names to check.',
    link: ['https://jurova.ai/#conflict', 'See your sample'],
  },
  luis: {
    client: 'Luis', folder: 'Luis’s story',
    people: [
      { name: 'Luis Ortega', role: 'new client', look: 'luis' },
      { name: '', role: 'other driver', look: 'driver', supplied: 'Carla Dunn' },
      { name: 'Harbourline Distribution', role: 'his employer', look: 'company', company: true },
    ],
    ask: 'Get the police report',
    askedBy: 'Police report (made up)',
    lead: 'Your personal injury sample leaves the other driver’s name on the police report. With no name, there’s nothing to look up.',
    link: ['https://jurova.ai/for/personal-injury', 'See your sample'],
  },
};

export const firmRecords = [
  { name: 'June Whitfield', former: '', role: 'client' },
  { name: 'Ella Whitfield', former: '', role: 'June Whitfield’s grandchild' },
  { name: 'Sam Whitfield', former: '', role: 'June Whitfield’s grandchild' },
  { name: 'Carla Benning', former: 'Carla Dunn', role: 'client' },
];

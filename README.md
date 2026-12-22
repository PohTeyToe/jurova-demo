# No name, no drawer

A law firm's front desk, made for Jurova. The people in a new client's story stand as a paper chain. Anyone named gets looked up in the filing cabinet. A person with no name has no drawer to open, so the check gives a third answer: "two people still have no name".

Independent work by Abdallah Safi. It isn't connected to Jurova's product and makes no claim about how the live product treats a missing name.

## Real

- Both situations come from Jurova's public sample memos, which are fictional. In the family-law one, Mark's parents hold a loan against the home and aren't named. In the personal injury one, the other driver's name is on a police report.
- "What is unknown is marked unknown." is from Jurova's intake guide.
- The count of five in 15 is one person's reading of the sample memos against each page's own conflict-check list. Three more could go either way. The rule and every verdict are in `src/samples.js`.
- `npm run facts` fetches the live pages and checks every quote.
- The check runs in the browser (`src/check.js`). Nothing typed leaves the page.

## Made up

- The replies that supply names (Peter Whitfield, June Harlow, Carla Dunn), the police report, and every firm record.

## Limits

Exact names and listed former names only. Capitals and extra spaces are ignored. Nicknames, initials and near spellings don't match. This isn't legal advice: a match only means a lawyer should look.

## Run

`npm start`, then open http://localhost:5100. `npm test` runs the tests. There is nothing to install.

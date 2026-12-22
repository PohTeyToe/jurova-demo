# No name, no drawer

A law firm's front desk, for Jurova. People in a new client's story stand as a paper chain. Named people get looked up in the filing cabinet. A person with no name has no drawer to open, so the answer is "still has no name", not "no match".

Independent work by Abdallah Safi. Not connected to Jurova's product, and it makes no claim about how the live product handles a missing name.

- **Real:** the two situations come from Jurova's public sample memos, which are fictional. Ella and Sam are the names in its family-law sample. `evidence/quotes.json` has each quote and page. `npm run facts` checks them against the live site.
- **Made up:** the police report, the name Carla Dunn and every firm record.
- **Matching:** exact names and listed former names, in the browser (`src/check.js`). Not legal advice.

Run: `npm start`, then open http://localhost:5100. Tests: `npm test`.

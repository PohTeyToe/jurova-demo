# No name, no drawer

Live: https://jurova-demo.vercel.app

A made-up law firm's front desk, made for Jurova and built on its public sample memos. The people in a new client's story stand as a paper chain. Anyone named gets looked up in the filing cabinet. A person with no name has no drawer to open, so the check gives a third answer: "two still have no name".

Independent work by Abdallah Safi. It isn't connected to Jurova's product and makes no claim about how the live product treats a missing name.

## Real

- All four playable stories come from Jurova's public sample memos, which are fictional. Family: Mark's parents. Personal injury: the other driver, the adjuster and both insurers. Bankruptcy: Tomasz's wife. Real estate: both agents and both brokerages (the seller's lawyer isn't identified either, and isn't drawn).
- The line about minute forty is from Jurova's intake guide.
- The count is one person's reading of the 15 sample memos against each page's own conflict-check list: four leave someone blank, four could go either way, seven don't. Personal injury counts as blank because neither insurer is named. The driver's name (police report) and the adjuster's (voicemail) are held, so they don't count. The rule and every call are in `src/samples.js`.
- `npm run facts` fetches the live pages, checks every quote and prints the count.
- The check runs in the browser (`src/check.js`). Nothing typed leaves the page.

## Made up

- The firm, the replies that supply names, and every client record. Each client is there for a matter unrelated to the story.

## Limits

- Exact names and listed former names only. The full text is compared; only typed names get shortened, and only where they are printed. Capitals, extra spaces and invisible characters are ignored. Nicknames, initials and near spellings don't match.
- The page doesn't judge whether typed text is a name. Only a cleared field, or one with no letters or digits, counts as blank. Anything else is searched and quoted back.
- Each story has one real client, held on one record in `src/result.js`. If their card is in the cabinet and the name on their plate doesn't reach it, they are shown as missed.
- "[your name] is Mark’s mother and a client" replaces that client: who they are, their card and the reply. Clearing the box brings the story's own client back.
- A name that fits two client cards brings up both.
- Both desks print one result, from `src/result.js`. It never says a lawyer may read the story.
- The desk shows the people listed in `src/stories.js`. For bankruptcy and real estate the page says who in the memo isn't drawn.
- Not legal advice. A match only means a lawyer should look.

## Run

`npm start`, then open http://localhost:5100. `npm test` runs the logic tests. http://localhost:5100/test/layout.html clicks through every story, what-if and choice on the real page, then sweeps widths from 320 to 1440 and four window sizes. It takes about ten seconds. Add `?still` to the page address to see it without motion. There is nothing to install. Font licences are in `fonts/LICENSE.txt`.

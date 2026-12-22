// Fetches Jurova's public pages and confirms each quote is still there, and each absence still holds.
import { readFile } from 'node:fs/promises';
const facts = JSON.parse(await readFile(new URL('../evidence/quotes.json', import.meta.url)));
const pages = {};
const text = async (url) => pages[url] ??= fetch(url).then((r) => {
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.text();
}).then((h) => h.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '')
  .replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' '));
let bad = 0;
for (const [list, want] of [[facts.quotes, true], [facts.absent, false]])
  for (const q of list) {
    const ok = (await text(q.url)).includes(q.text) === want;
    if (!ok) bad++;
    console.log(ok ? 'ok  ' : 'FAIL', want ? 'has   ' : 'lacks ', q.url, '|', q.text);
  }
process.exit(bad ? 1 : 0);

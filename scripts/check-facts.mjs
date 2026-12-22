// Fetches Jurova's public pages and confirms every quote this page relies on, and that there are
// still exactly the 15 sample memos counted in src/samples.js.
import { readFile } from 'node:fs/promises';
import { samples } from '../src/samples.js';
const { quotes } = JSON.parse(await readFile(new URL('../evidence/quotes.json', import.meta.url)));
const pages = {};
const get = (url) => pages[url] ??= fetch(url, { signal: AbortSignal.timeout(25000) }).then((r) => {
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.text();
});
const plain = (h) => h.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '')
  .replace(/&#x27;|&#39;|’/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const checks = await Promise.all([...quotes, ...samples.map((s) => ({ url: s.url, text: s.quote }))]
  .map(async ({ url, text }) => [plain(await get(url)).includes(plain(text)), `${url} | ${text}`]));
const live = [...(await get('https://jurova.ai/sitemap.xml')).matchAll(/\/for\/([^<]+)</g)].map((m) => m[1]).sort();
checks.push([live.join() === samples.map((s) => s.slug).sort().join(), `sitemap lists the same ${samples.length} sample pages`]);
for (const [ok, what] of checks) console.log(ok ? 'ok  ' : 'FAIL', what);
const count = (k) => samples.filter((s) => s.kind === k).length;
console.log(`blank ${count("blank")}, either way ${count('unsure')}, held ${count('held')}, total ${samples.length}`);
process.exit(checks.every(([ok]) => ok) ? 0 : 1);

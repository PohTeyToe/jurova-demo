// Local static server. Python's http.server refuses connections when several pages load at once.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', json: 'application/json' };
http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname.replace(/^\/+/, '') || 'index.html';
  try {
    const body = await readFile(new URL(path, root));
    res.writeHead(200, { 'content-type': `${types[path.split('.').pop()] ?? 'text/plain'}; charset=utf-8`, 'cache-control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(5100, '127.0.0.1', 511, () => console.log('http://localhost:5100'));

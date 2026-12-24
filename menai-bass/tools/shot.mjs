// node tools/shot.mjs page.html out.png [w] [h] ['js to run once window.ready is true; may await'] : one screenshot, prints page errors
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(import.meta.dirname, '..'), [page, out, w = 844, h = 390, js] = process.argv.slice(2);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
export const serve = () => new Promise(done => { const s = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f.endsWith('/') ? f + 'index.html' : f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'text/html' }); r.end(d); }); }).listen(0, () => done(s)); });
export const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
if (out && process.argv[1] === import.meta.filename) {
  const s = await serve(), b = await chromium.launch({ args: ARGS }), p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on('pageerror', e => console.log('PAGE ERROR', e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'log') console.log(m.text().slice(0, 1500)); });
  try { await p.goto(`http://localhost:${s.address().port}/${page}`); await p.waitForFunction('window.ready', null, { timeout: 90000 });
    if (js) console.log(await p.evaluate(`(async()=>{${js}})()`)); await p.screenshot({ path: out, timeout: 90000 }); }
  finally { await b.close(); s.close(); }
}

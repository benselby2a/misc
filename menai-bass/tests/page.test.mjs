// node tests/page.test.mjs : the real page with the real loop and real keys: start, aim, cast, wind, change lure and spot
import assert from 'node:assert'; import { createRequire } from 'node:module'; import { serve, ARGS } from '../tools/shot.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const s = await serve(), b = await chromium.launch({ args: ARGS }), p = await b.newPage({ viewport: { width: 320, height: 240 } }), bad = [];
p.on('pageerror', e => bad.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning' && !/GPU stall|GL Driver/i.test(m.text())) bad.push(m.text().slice(0, 300)); });
p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
const until = (js, what, ms = 25000) => p.waitForFunction(js, null, { timeout: ms }).catch(() => assert.fail(what));
try {
  await p.route('**/*.workers.dev/**', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"day":[],"all":[{"name":"Sian","oz":148,"lure":"soft","spot":"bridge"}]}' }));
  await p.addInitScript(() => localStorage.setItem('menai-bass', '{"tutored":true}'));
  await p.goto(`http://localhost:${s.address().port}/index.html?debug&q=0`); await until('window.ready', 'starts', 70000); await p.evaluate('window.blind = true');        // one real frame has been drawn: no need to go on drawing
  await until('!!document.querySelector(".toast.in")', 'shows who is winning');
  await p.getByRole('button', { name: /go fishing/i }).click(); await p.locator('[data-time=dawn]').click(); await until('game.mode === "aim"', 'reaches aim'); await p.waitForSelector('.panel.tips'); await p.locator('.tips [data-close]').click(); await p.waitForTimeout(700);
  const yaw = () => p.evaluate('view.cam.yaw'), y0 = await yaw(); await p.keyboard.down('ArrowLeft'); await until(`view.cam.yaw > ${y0 + .01}`, 'left arrow turns left'); await p.keyboard.up('ArrowLeft');
  await p.keyboard.press('l'); await p.locator('[data-id="metal"]').click(); await p.waitForTimeout(300);
  await p.keyboard.press('p'); await p.locator('[data-id="bridge"]').click(); await until('view.me.x > 30', 'moves spot'); await p.waitForTimeout(800);
  await p.keyboard.down('Space'); await p.waitForTimeout(700); await p.keyboard.up('Space'); await until('["cast","retrieve"].includes(game.mode)', 'casts');
  await until('game.mode === "retrieve"', 'lands'); assert.equal(await p.evaluate('game.water.lure.id'), 'metal');
  const far = 'Math.hypot(game.water.lure.x - view.me.x, game.water.lure.z - view.me.z)', d0 = await p.evaluate(far);
  await p.keyboard.down('r'); await until(`game.mode !== 'retrieve' || ${far} < ${d0} - 1`, 'winds in'); await p.keyboard.up('r');
  assert.deepEqual(bad, []); console.log('page: ok');
} finally { await b.close(); s.close(); }

// node tools/lesson.mjs outdir w h [mobile] : plays the tutorial on the real page through its real controls, with a picture of each step
import { createRequire } from 'node:module'; import { serve, ARGS } from './shot.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), [dir = process.env.OUT || "/tmp", w = 390, h = 760, mobile] = process.argv.slice(2);
const s = await serve(), b = await chromium.launch({ args: ARGS }), c = await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: !!mobile, isMobile: !!mobile }), p = await c.newPage(); let bad = 0;
p.on('pageerror', e => { bad++; console.log('PAGE ERROR', e.message); });
const kill = setTimeout(() => { console.log('took too long'); process.exit(1); }, 170000), seen = [];
try {
  await p.goto(`http://localhost:${s.address().port}/index.html?debug&q=0`); await p.waitForFunction('window.ready', null, { timeout: 60000 });
  await p.evaluate(`hold = true; T = 100; draw = () => { scenery.update(.016, T); renderer.render(scene, camera); }; run = n => { for (let i = 0; i < n; i++) game.update(1/30, T += 1/30); };`);
  await p.getByRole('button', { name: /learn to fish/i }).click(); await p.waitForTimeout(900); await p.evaluate('run(20)');
  const mid = async q => { const r = await p.locator(q).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; }, step = () => p.evaluate('game.lesson.step');
  for (let i = 0; i < 400; i++) {
    const st = await step(); if (!st) break;
    if (seen.at(-1) !== st) { seen.push(st); await p.waitForTimeout(450); await p.evaluate(`run(${st === 'catch' ? 60 : 4}); draw()`); await p.screenshot({ path: `${dir}/lesson-${w}-${seen.length}-${st}.png` }); }
    if (st === 'aim') { const e = await p.evaluate('(() => { const m = game.lesson.mark, a = view.me, r = view.screen(m.x, 0, m.z); return [r[0] - innerWidth / 2, Math.hypot(m.x - a.x, m.z - a.z)]; })()');
      const [x, y] = await mid(i % 2 && i > 1 ? '.go-up' : e[0] > 0 ? '.go-right' : '.go-left'); await p.mouse.move(x, y); await p.mouse.down(); await p.evaluate('run(4)'); await p.mouse.up(); await p.evaluate('run(12)'); }
    else if (st === 'cast') { const [x, y] = await mid('.pad'); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x, y + 50, { steps: 5 }); await p.mouse.move(x, y - 70, { steps: 4 }); await p.mouse.up(); await p.evaluate('run(60)'); }
    else if (st === 'wind' || st === 'fight') { const [x, y] = await mid('.reel'); await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(700); console.log(st, 'wind', await p.evaluate('input.wind.toFixed(2)')); await p.evaluate(`(() => { const now = game.lesson.step; for (let i = 0; i < 600 && game.lesson.step === now && document.getElementById('ui').dataset.fight !== 'stop'; i++) run(1); })()`); await p.mouse.up(); await p.evaluate('run(20)'); }
    else if (st === 'twitch' || st === 'strike') { await p.evaluate('run(25)'); const [x, y] = await mid(st === 'twitch' ? '.twitch.to-left' : '.strike.round'); await p.mouse.click(x, y); await p.evaluate('run(30)'); }
    else if (st === 'catch') { await p.getByRole('button', { name: /put it back/i }).click(); await p.evaluate('run(110)'); }
    else if (st === 'done') await p.locator('.teach .main').click();
  }
  console.log('lesson', seen.join(' > ')); if (seen.at(-1) !== 'done') bad++;
} finally { clearTimeout(kill); await b.close(); s.close(); }
process.exit(bad ? 1 : 0);

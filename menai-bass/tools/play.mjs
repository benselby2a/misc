// node tools/play.mjs outdir w h [time] [spot] [mobile] : plays the real page in a browser, with a picture at each stage
import { createRequire } from 'node:module'; import { serve, ARGS } from './shot.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [dir, w = 844, h = 390, time = 'dawn', spot = 'swellies', mobile] = process.argv.slice(2);
const s = await serve(), b = await chromium.launch({ args: ARGS }), p = await b.newPage({ viewport: { width: +w, height: +h }, hasTouch: !!mobile });
let bad = 0; p.on('pageerror', e => { bad++; console.log('PAGE ERROR', e.stack.slice(0, 400)); });
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning' && !/GPU stall|swiftshader/i.test(m.text())) console.log(m.text().slice(0, 700)); });
const tag = `${dir}/${w}-${spot}-${time}`;
const shot = async n => { await p.evaluate('draw()'); await p.screenshot({ path: `${tag}-${n}.png`, timeout: 60000 }); console.log(n, await p.evaluate('game.mode + " " + renderer.info.render.triangles')); };
const kill = setTimeout(() => { console.log('took too long'); process.exit(1); }, 100000);
try {
  await p.addInitScript(sp => localStorage.setItem('menai-bass', JSON.stringify({ spot: sp, tutored: true })), spot);
  await p.goto(`http://localhost:${s.address().port}/index.html?debug&q=${mobile ? 1 : 2}`); await p.waitForFunction('window.ready', null, { timeout: 90000 });
  await p.evaluate(`hold = true; T = 100; draw = () => { scenery.update(.016, T); renderer.render(scene, camera); };
    step = (sec, each) => { for (let i = 0; i < sec * 30; i++) { if (each && each() === false) return i; game.update(1/30, T += 1/30); if (sec < 5 && i % 15 === 0) scenery.update(.2, T); } };`);
  await shot('title');
  await p.evaluate(`document.querySelector('input[value="${time}"]').click()`); await p.getByRole('button', { name: /go fishing/i }).click(); await p.waitForTimeout(1100);
  await p.evaluate('step(2)'); await shot('aim');
  const r = await p.evaluate(`(() => { const log = []; Object.defineProperty(input, 'wind', { get: () => W, configurable: true }); W = 0;
    for (let k = 0; k < 25 && game.mode !== 'strike'; k++) {
      step(4, () => game.mode !== 'aim'); const me = view.me, l = game.water.lies.filter(l => Math.hypot(l.x - me.x, l.z - me.z) < 28); const a = l[k % l.length] || { x: me.x, z: me.z + 15 };
      game.aim({ yaw: Math.atan2(-(a.x - me.x), -(a.z - me.z)), dist: Math.min(24, Math.hypot(a.x - me.x, a.z - me.z) + 2) }); step(1.2); game.flick({ power: .5 }); if (k === 0 && window.stopAt === 'cast') return 'cast';
      step(60, () => { W = game.mode === 'retrieve' ? 1.3 : 0; if (game.water.lure?.caught) game.twitch(); return game.mode !== 'strike' && !(game.mode === 'aim'); }); }
    return game.mode; })()`);
  console.log('after casts:', r); await p.evaluate('step(.35)'); await shot('strike');
  await p.evaluate('game.strike(); step(4, () => { const f = game.water.fight; W = !f || f.mood === "thrash" || f.tension > 6 ? 0 : 2; return game.mode === "fight"; })'); await shot('fight');
  await p.evaluate('step(200, () => { const f = game.water.fight; W = !f || f.mood === "thrash" || f.tension > 6 ? 0 : 2; Object.defineProperty(input, "lean", { get: () => f ? -Math.sign(f.side || 0) * .8 : 0, configurable: true }); return game.mode === "fight"; }); W = 0; step(.6)'); await shot('land');
  await p.evaluate('step(4)'); await shot('catch');
  await p.evaluate('document.getElementById("ui").style.display = "none"'); await shot('photo');
} finally { clearTimeout(kill); await b.close(); s.close(); }
process.exit(bad ? 1 : 0);

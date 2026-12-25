// node tests/run.mjs : the checks whose files have changed since they last passed, one line each, only the reason when one fails. 'all' runs every one;
// 'quick' leaves out the browser; or name the ones you want: node tests/run.mjs game fish
import { createHash } from 'node:crypto'; import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process'; import { availableParallelism } from 'node:os';
const QUICK = ['update', 'sound', 'board', 'game', 'fish', 'lures'], BROWSER = ['input', 'page', 'lesson'], a = process.argv.slice(2), dir = import.meta.dirname + '/', root = dir + '../', KEPT = dir + '.passed.json';
// what each depends on. The first four take a second between them, so they always run
const RULES = ['strait', 'bass', 'fight'], WORDS = ['text', 'gametext', 'ui', 'menu', 'input'], js = n => `js/${n}.js`, page = ['index.html', 'style.css'];
const NEEDS = { fish: [...RULES.map(js), 'tests/angler.mjs'], lures: [...RULES.map(js), 'tests/angler.mjs'], input: [...page, ...WORDS.map(js)], page: [...page, ...readdirSync(root + 'js').filter(f => f !== 'version.js').map(f => 'js/' + f)], lesson: [...page, ...[...RULES, ...WORDS, 'game', 'tutorial', 'view', 'main'].map(js), 'tools/lesson.mjs'] };
let kept = {}; try { kept = JSON.parse(readFileSync(KEPT, 'utf8')); } catch { /* none yet */ }
const print = n => { const h = createHash('sha256'); for (const f of [...NEEDS[n], ...(n === 'lesson' ? [] : [`tests/${n}.test.mjs`])]) h.update(f).update(readFileSync(root + f)); return h.digest('hex').slice(0, 16); };
const named = a.filter(n => n !== 'all' && n !== 'quick'), pool = a[0] === 'quick' ? QUICK : [...QUICK, ...BROWSER], names = named.length ? named : pool.filter(n => a[0] === 'all' || !NEEDS[n] || kept[n] !== print(n)); let bad = 0;
const skipped = named.length ? [] : pool.filter(n => !names.includes(n)); if (skipped.length) console.log('same as when they last passed: ' + skipped.join(', '));
const run = n => new Promise(done => {
  const t = Date.now(), was = NEEDS[n] && print(n), p = spawn('node', ['--no-warnings', ...(n === 'lesson' ? [dir + '../tools/lesson.mjs', process.env.OUT || '/tmp', '390', '760', '1'] : [`${dir}${n}.test.mjs`])]); let out = '';
  p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); const kill = setTimeout(() => { out += '\nError: took too long'; p.kill('SIGKILL'); }, 150e3);
  p.on('close', code => { clearTimeout(kill); if (code) bad++; else if (was) { kept[n] = was; writeFileSync(KEPT, JSON.stringify(kept)); } const why = out.split('\n').filter(l => /Error|ERROR/.test(l)).slice(0, 3).join('\n  ').slice(0, 600); console.log(`${code ? 'FAIL' : 'ok  '} ${n} ${((Date.now() - t) / 1000).toFixed(0)} s${code ? '\n  ' + (why || out.slice(-400)) : ''}`); done(); });
});
// the browser ones after the rest, one at a time: drawing takes every processor there is
const queue = names.filter(n => QUICK.includes(n)); await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, async () => { while (queue.length) await run(queue.shift()); }));
for (const n of names.filter(n => !QUICK.includes(n))) await run(n);
process.exit(bad ? 1 : 0);

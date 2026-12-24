// node tests/run.mjs : every check, one line each, only the reason when one fails. 'quick' leaves out the browser; 'lesson' adds the tutorial played through;
// or name the ones you want: node tests/run.mjs game fish
import { spawn } from 'node:child_process'; import { availableParallelism } from 'node:os';
const QUICK = ['update', 'board', 'game', 'fish'], BROWSER = ['input', 'page'], a = process.argv.slice(2), dir = import.meta.dirname + '/';
const names = a[0] === 'quick' ? QUICK : a[0] === 'lesson' ? [...QUICK, ...BROWSER, 'lesson'] : a.length ? a : [...QUICK, ...BROWSER]; let bad = 0;
const run = n => new Promise(done => {
  const t = Date.now(), p = spawn('node', ['--no-warnings', ...(n === 'lesson' ? [dir + '../tools/lesson.mjs', process.env.OUT || '/tmp', '390', '760', '1'] : [`${dir}${n}.test.mjs`])]); let out = '';
  p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); const kill = setTimeout(() => { out += '\nError: took too long'; p.kill('SIGKILL'); }, 150e3);
  p.on('close', code => { clearTimeout(kill); if (code) bad++; const why = out.split('\n').filter(l => /Error|ERROR/.test(l)).slice(0, 3).join('\n  ').slice(0, 600); console.log(`${code ? 'FAIL' : 'ok  '} ${n} ${((Date.now() - t) / 1000).toFixed(0)} s${code ? '\n  ' + (why || out.slice(-400)) : ''}`); done(); });
});
// the browser ones after the rest, one at a time: drawing takes every processor there is
const queue = names.filter(n => QUICK.includes(n)); await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, async () => { while (queue.length) await run(queue.shift()); }));
for (const n of names.filter(n => !QUICK.includes(n))) await run(n);
process.exit(bad ? 1 : 0);

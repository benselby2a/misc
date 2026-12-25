// node tools/stamp.mjs : writes js/version.js, the fingerprint of every file the game loads. Run it before each commit, or phones won't notice the new version.
// node tools/stamp.mjs check : says whether it is up to date (tests/update.test.mjs asks the same)
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, 'js/version.js');
export function stamp() {
  const list = ['index.html', 'style.css', 'manifest.webmanifest', ...['js', 'lib', 'sounds'].flatMap(d => fs.readdirSync(path.join(root, d), { recursive: true }).map(f => `${d}/${f}`))].filter(f => f !== 'js/version.js' && !f.endsWith('.md') && fs.statSync(path.join(root, f)).isFile()).sort();
  const files = Object.fromEntries(list.map(f => [f, createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex').slice(0, 16)]));
  const build = createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 12);
  const sizes = Object.fromEntries(list.map(f => [f, fs.statSync(path.join(root, f)).size]));
  return `// Written by tools/stamp.mjs. Don't edit by hand.\nexport const BUILD = '${build}';\nexport const FILES = ${JSON.stringify(files, null, 1)};\nexport const SIZES = ${JSON.stringify(sizes)};      // bytes, for the loading screen\n`;
}
export const fresh = () => fs.existsSync(out) && fs.readFileSync(out, 'utf8') === stamp();
if (process.argv[1] === import.meta.filename) {
  if (process.argv[2] === 'check') { console.log(fresh() ? 'stamp: ok' : 'stamp: out of date, run node tools/stamp.mjs'); process.exit(fresh() ? 0 : 1); }
  fs.writeFileSync(out, stamp()); console.log(/BUILD = '(\w+)'/.exec(stamp())[1]);
}

// do the five lures' bars tell the truth?
import assert from 'node:assert'; import { BRIDGE, Fight, IDS, SPOTS, TIDE, TIMES, Water, bank, clear, cover, dt, inWater, landing, lengthOf, mean, mulberry, playing, row, session, show, sum, tipOf, weightText } from './angler.mjs';
{
  const by = {}; for (const id of IDS) { const S = [0, 1, 2, 3, 4, 5].flatMap(k => SPOTS.flatMap(p => TIMES.map(t => session(k * 31 + p.x * 3 + t.length, p, t, id, 6)))), F = S.flatMap(s => s.fights); by[id] = { bites: sum(S, s => s.hits), set: F.length / sum(S, s => s.hits), lost: F.filter(f => f.end === 'threw').length / F.length }; }
  if (show) console.log(JSON.stringify(by)); const most = (k, d) => IDS.slice().sort((a, b) => d * (by[b][k] - by[a][k]))[0];
  assert.equal(most('bites', 1), 'surface'); assert.equal(most('set', 1), 'minnow'); assert.equal(most('lost', -1), 'soft'); assert(by.shad.bites > by.minnow.bites && by.shad.bites > by.soft.bites, 'the sandeel or minnow draws more than the shad');
}

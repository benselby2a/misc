// What a local would tell you before you start: which lure is hot, and where the biggest fish within reach is lying. It is true: it reads the
// very water you are about to fish. No page or three.js here, so it can be tested in Node.
import { depth, clamp, smooth, wrap } from './strait.js';
import { LURES, WORK, SKY } from './bass.js';

export const FAR = 26;       // metres: about as far as you can cast
// how well each lure should do for a big fish lying at (x, z)
export function hot(water, x, z, kind, likes) {
  if (likes) return likes;
  const deep = smooth(1.8, 3.2, depth(x, z)), worth = l => { const W = WORK[l.id]; return W.time[water.time] * (1 + (W.deep - 1) * deep) * (kind === 'weed' ? W.cover : 1) * (SKY[water.sky]?.[l.id] ?? 1) * (.7 + l.draw * .06); };
  return LURES.reduce((a, b) => (worth(b) > worth(a) ? b : a)).id;
}
// spot: { x, z, yaw }; from: the water below the rod's tip. { lure, kind, side: -1 left, 0 ahead, 1 right, away (metres), depth (metres), named }
export function tipFor(water, spot, from) {
  const near = water.fish.map(f => { const at = f.lie || f; return { f, at, d: Math.hypot(at.x - from.x, at.z - from.z) }; }).filter(o => o.d < FAR && o.d > 4).sort((a, b) => b.f.w - a.f.w)[0];
  if (!near) return null;
  const { f, at, d } = near, turn = wrap(Math.atan2(-(at.x - from.x), -(at.z - from.z)) - spot.yaw), kind = at.kind || 'shallow';
  return { lure: hot(water, at.x, at.z, kind, f.likes), kind, side: Math.abs(turn) < .3 ? 0 : turn > 0 ? -1 : 1, away: d, depth: clamp(depth(at.x, at.z), 0, 20), named: f.name || null };
}

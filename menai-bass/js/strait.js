// The strait: its shape, depth, tide, and everything a bass could sit beside. No three.js here, so it can be tested in Node.
// Metres. y is up, the water is y = 0. +x east, +z south. You fish from the Anglesey (north) bank.
export function mulberry(a) {
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

// the Anglesey bank: its water's edge is at z = bankZ(x)
export const bankZ = x => 2.6 * Math.sin(x * .06 + .5) + 1.4 * Math.sin(x * .17) + .5 * Math.sin(x * .43);
export const FAR_Z = 150;                                  // the mainland's edge, roughly (scenery only; nobody fishes past 45 m)
export const farZ = x => FAR_Z + 6 * Math.sin(x * .03) + 2.5 * Math.sin(x * .09 + 1);
export const ISLAND = { x: -64, z: 27, r: 17 };            // Church Island, with its little chapel
export function islandDist(x, z) {
  const dx = x - ISLAND.x, dz = z - ISLAND.z, t = Math.atan2(dz, dx);
  return Math.hypot(dx, dz) - ISLAND.r * (1 + .12 * Math.sin(2 * t + .6) + .06 * Math.sin(5 * t));
}
// metres from the nearest water's edge: + in the water, - on land
export const shore = (x, z) => Math.min(z - bankZ(x), farZ(x) - z, islandDist(x, z));
const bumps = (x, z) => Math.sin(x * .31 + 1) * Math.cos(z * .27) + .5 * Math.sin(x * .73 + z * .61);
export function depth(x, z) {
  const s = shore(x, z);
  return s <= 0 ? 0 : .3 * clamp(s / .5) + 5 * (1 - Math.exp(-s / 13)) + .3 * bumps(x, z) * clamp(s / 4);
}
export function ground(x, z) {
  const s = shore(x, z), b = -s;
  if (s > 0) return -depth(x, z);
  const rough = .16 * bumps(x * 2.3, z * 2.1) * clamp(b / 1.5);
  if (islandDist(x, z) === s) return .9 * smooth(0, 3, b) + 4.2 * smooth(2, 14, b) + rough * .7;
  return z > 75 ? 1.2 * smooth(0, 4, b) + 16 * smooth(4, 70, b) + rough + 1.5 * bumps(x * .2, z * .2) * smooth(4, 30, b)
    : .8 * smooth(0, 3.5, b) + 7 * smooth(4, 30, b) + rough + .7 * bumps(x * .3, z * .3) * smooth(6, 20, b);
}

// where you can stand. yaw 0 looks along -z; turning left is positive, as three.js cameras have it
const look = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
export const LEDGE_Y = .95, EYE = 1.6;      // the flat rock you stand on, and eyes above it
export const TIP = 2.4;                     // the rod tip is about this far in front of you
export const SPOTS = [
  { id: 'church', name: 'Church Island', about: 'Weedy channel beside the island. Shallow, good at first light.', x: -33, to: [-46, 17] },
  { id: 'swellies', name: 'The Swellies', about: 'Rocks and boiling tide. Bass wait behind the pinnacles.', x: 2, to: [3, 24] },
  { id: 'bridge', name: 'Under the Bridge', about: 'The tide squeezes past the great pier. Deep, and home to the big ones.', x: 41, to: [54, 22] },
].map(s => { const z = bankZ(s.x) + .3; return { ...s, z, yaw: look(s.x, z, ...s.to) }; });

export const ROCKS = [      // r across at the waterline, h how far the top stands above the water (negative: hidden)
  { x: 6.5, z: 19, r: 1.5, h: .7 }, { x: -3, z: 25, r: 2, h: 1 }, { x: 12, z: 27, r: 1.3, h: .35 }, { x: -9, z: 15, r: 1, h: .25 },
  { x: 1.5, z: 33, r: 2.4, h: 1.2 }, { x: 17, z: 14, r: .9, h: -.25 }, { x: -12, z: 28, r: 1.2, h: -.2 },
  { x: -40, z: 13.5, r: 1, h: .3 }, { x: -36, z: 22, r: 1.4, h: .5 }, { x: -29, z: 17, r: .9, h: -.25 }, { x: -43, z: 21, r: .8, h: .2 },
  { x: 47, z: 15, r: 1.2, h: .4 }, { x: 36, z: 21, r: 1.5, h: -.3 }, { x: 50, z: 32, r: 1.7, h: .6 }, { x: 30, z: 13, r: .9, h: .2 },
];
export const WEED = [       // beds of wrack and kelp that reach the surface
  { x: -44, z: 16, r: 2.6 }, { x: -31, z: 11, r: 2.4 }, { x: -38, z: 27, r: 3 }, { x: -7, z: 11, r: 2.2 }, { x: 13, z: 19, r: 2 },
  { x: 33, z: 9, r: 2.2 }, { x: 45, z: 23, r: 2 }, { x: -20, z: 13, r: 3 },
];
// Telford's suspension bridge crosses along z at BRIDGE.x: a stone tower near each bank, arches from there to land
export const BRIDGE = { x: 58, near: 24, far: 126, deck: 21, top: 33, w: 8, pier: { hx: 4.6, hz: 3.4 } };   // pier: half its size at the waterline

// everything of the bridge that stands in fishable water, half sizes: the tower, and the first pier of its approach
export const PIERS = [{ x: BRIDGE.x, z: BRIDGE.near, ...BRIDGE.pier }, { x: BRIDGE.x, z: 9.85, hx: 4.4, hz: 1.4 }];

// the tide: +1 runs hard to the east (flood), -1 to the west (ebb), near 0 is slack
export const TIDE = { dawn: .75, midday: -.25, evening: -1 };
const blocks = [...ROCKS.map(r => ({ x: r.x, z: r.z, r: r.r })), { x: BRIDGE.x, z: BRIDGE.near, r: 4.2 }, { x: BRIDGE.x, z: 9.85, r: 2.4 }];
// 0..1: how sheltered this water is, down-tide of a rock or the pier. Bass sit here and face the flow
export function lee(x, z, tide) {
  let best = 0; const way = Math.sign(tide) || 1;
  for (const b of blocks) {
    const along = (x - b.x) * way, side = Math.abs(z - b.z), len = b.r * 5 * Math.min(1, .35 + Math.abs(tide));
    if (along > 0 && along < len) best = Math.max(best, (1 - along / len) * clamp(1.5 - side / b.r));
  }
  return best;
}
// how fast the water moves east, metres a second
export const current = (x, z, tide) => tide * .85 * smooth(.5, 13, shore(x, z)) * (1 - .85 * lee(x, z, tide));

const each = (x, z) => [
  ...WEED.map(p => ({ kind: 'weed', d: Math.hypot(x - p.x, z - p.z) - p.r, x: p.x, z: p.z })),
  ...ROCKS.map(p => ({ kind: 'rock', d: Math.hypot(x - p.x, z - p.z) - p.r, x: p.x, z: p.z, h: p.h })),
  ...PIERS.map(p => ({ kind: 'pier', d: Math.hypot(Math.max(Math.abs(x - p.x) - p.hx, 0), Math.max(Math.abs(z - p.z) - p.hz, 0)), x: p.x, z: p.z })),
];
// the nearest cover: { kind, d (metres to its edge; weed goes negative inside), x, z }
export const cover = (x, z) => each(x, z).reduce((a, b) => b.d < a.d ? b : a);
// what stops a lure landing here, or null
export function landing(x, z) {
  if (shore(x, z) < .5) return 'bank';
  const hit = each(x, z).find(c => c.kind !== 'weed' && c.d <= .02 && !(c.h < 0));
  return hit ? hit.kind : null;
}

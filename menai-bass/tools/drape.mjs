// node tools/drape.mjs : lets a tube of waterproof cloth, longer than the arm inside it, fall and crumple, and writes the folds to js/sleevedata.js.
// Along x from the cuff to the elbow, y up. Every point is kept as three offsets from a plain, slightly twisted cone, and how open to the sky it is.
import fs from 'node:fs'; import path from 'node:path';
const NU = 88, NV = 132, LONG = .42, CLOTH = 1.095, BUNCH = .004, GRIP = .5, HANG = .05, TWIST = .70, OUT_U = 72, OUT_V = 96, SCALE = .040;
let seed = 11; const rnd = () => ((seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, lerp = (a, b, t) => a + (b - a) * t;
const cone = s => lerp(.0345, .056, smooth(0, .36, s));                    // the plain shape; js/sleeve.js has the same line
const cut = v => lerp(.0395, .0590, smooth(.02, .7, v)), arm = s => lerp(.0265, .0440, smooth(.02, .28, s));    // the cloth's own half width; the arm's
const n = NU * (NV + 1), id = (i, j) => j * NU + (i + NU) % NU, p = new Float64Array(n * 3), old = new Float64Array(n * 3), w = new Float64Array(n).fill(1);
const CUFF = 9, dv = LONG * CLOTH / NV;
const ringAt = (i, j) => { const a = i / NU * Math.PI * 2, v = j / NV; return [v * LONG, a]; };
for (let j = 0; j <= NV; j++) for (let i = 0; i < NU; i++) {
  const [s, a] = ringAt(i, j), R = cut(j / NV) + (rnd() - .5) * .0016 + .0016 * Math.sin(a * 3 + j * .33) + .0012 * Math.sin(a * 2 - j * .21 + 1), k = id(i, j) * 3; p[k] = s; p[k + 1] = Math.cos(a) * R; p[k + 2] = Math.sin(a) * R;
  if (j <= CUFF || j === NV) w[id(i, j)] = 0;
}
// the cuff is drawn in by its strap: held to shape. the other end is held by the upper arm, turned a little and pushed towards the hand
const hold = q => { for (let i = 0; i < NU; i++) { const a = i / NU * Math.PI * 2;
  for (let j = 0; j <= CUFF; j++) { const k = id(i, j) * 3, R = .0345 + .0009 * Math.sin(a * 5 + 1) * smooth(5, CUFF, j) + .0022 * smooth(6, CUFF, j); p[k] = j * dv; p[k + 1] = Math.cos(a) * R; p[k + 2] = Math.sin(a) * R; }
  const k = id(i, NV) * 3, b = a + TWIST * q; p[k] = lerp(LONG * CLOTH, LONG, q); p[k + 1] = Math.cos(b) * .057 - .006 * q; p[k + 2] = Math.sin(b) * .057; } };
for (let j = 0; j <= NV; j++) for (let i = 0; i < NU; i++) p[id(i, j) * 3] = j * dv;
old.set(p);
const C = []; const link = (a, b, L, k) => C.push([a, b, L, k]);
const flat = (i, j, di, dj) => { const R = cut((j + dj / 2) / NV); return Math.hypot(di / NU * 2 * Math.PI * R, dj * dv); };
for (let j = 0; j <= NV; j++) for (let i = 0; i < NU; i++) { const a = id(i, j); link(a, id(i + 1, j), flat(i, j, 1, 0), 1); if (j < NV) { link(a, id(i, j + 1), flat(i, j, 0, 1), 1); link(a, id(i + 1, j + 1), flat(i, j, 1, 1), .45); link(id(i + 1, j), id(i, j + 1), flat(i, j, 1, 1), .45); }
  for (const [d, k] of [[2, .16], [4, .035]]) { const R = cut(j / NV), ch = 2 * R * Math.sin(Math.PI * d / NU); link(a, id(i + d, j), ch, k * .8); if (j + d <= NV) link(a, id(i, j + d), d * dv, k); } }
const M = C.length, A = new Int32Array(M), B = new Int32Array(M), L = new Float64Array(M), K = new Float64Array(M);
{ const order = [...Array(M).keys()]; for (let i = M - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; } order.forEach((o, i) => { [A[i], B[i], L[i], K[i]] = C[o]; A[i] *= 3; B[i] *= 3; }); }
const STEPS = 700, dt = 1 / 120;
for (let t = 0; t < STEPS; t++) {
  const q = smooth(0, 420, t), damp = t > 480 ? .93 : .985;
  for (let i = 0; i < n; i++) { if (!w[i]) continue; const k = i * 3; for (let c = 0; c < 3; c++) { const v = (p[k + c] - old[k + c]) * damp; old[k + c] = p[k + c]; p[k + c] += v; } p[k + 1] -= 9.8 * HANG * dt * dt; }
  hold(q);
  for (let it = 0; it < 14; it++) {
    // the lining's grip on the arm: each ring of cloth keeps roughly its place, so that the slack is shared out in folds and not all pushed to one end
    for (let j = CUFF + 1; j < NV; j++) { let m = 0; for (let i = 0; i < NU; i++) m += p[id(i, j) * 3]; m /= NU; const v = j / NV, want = lerp(v * LONG * CLOTH, LONG * (v + BUNCH * Math.sin(v * 15 + 2.0) * smooth(.07, .2, v) * smooth(1, .85, v)), q), d = (want - m) * GRIP; for (let i = 0; i < NU; i++) { p[id(i, j) * 3] += d; old[id(i, j) * 3] += d; } }
    for (let m = 0; m < M; m++) { const a = A[m], b = B[m], wa = w[a / 3], wb = w[b / 3], ws = wa + wb; if (!ws) continue; const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-9, f = (l - L[m]) / l * K[m] * (l > L[m] ? 1 : .8) / ws; p[a] += x * f * wa; p[a + 1] += y * f * wa; p[a + 2] += z * f * wa; p[b] -= x * f * wb; p[b + 1] -= y * f * wb; p[b + 2] -= z * f * wb; }
    for (let i = 0; i < n; i++) { if (!w[i]) continue; const k = i * 3, r = Math.hypot(p[k + 1], p[k + 2]), R = arm(p[k]) + .0015; if (r < R) { p[k + 1] *= R / r; p[k + 2] *= R / r; old[k] = lerp(old[k], p[k], .5); } }
  }
}
// smooth once, then read off a smaller grid
for (let r = 0; r < 2; r++) { const c = p.slice(); for (let j = CUFF; j < NV; j++) for (let i = 0; i < NU; i++) for (let e = 0; e < 3; e++) p[id(i, j) * 3 + e] = (c[id(i, j) * 3 + e] * 4 + c[id(i + 1, j) * 3 + e] + c[id(i - 1, j) * 3 + e] + c[id(i, j + 1) * 3 + e] + c[id(i, j - 1) * 3 + e]) / 8; }
const P = [], get = (i, j) => { const x = i / OUT_U * NU, y = j / OUT_V * NV, x0 = Math.floor(x), y0 = Math.min(NV - 1, Math.floor(y)), fx = x - x0, fy = y - y0; return [0, 1, 2].map(e => lerp(lerp(p[id(x0, y0) * 3 + e], p[id(x0 + 1, y0) * 3 + e], fx), lerp(p[id(x0, y0 + 1) * 3 + e], p[id(x0 + 1, y0 + 1) * 3 + e], fx), fy)); };
for (let j = 0; j <= OUT_V; j++) for (let i = 0; i < OUT_U; i++) P.push(get(i, j));
const at = (i, j) => P[clamp(j, 0, OUT_V) * OUT_U + (i + OUT_U * 4) % OUT_U], sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const data = new Int8Array(P.length * 4); let most = 0;
for (let j = 0; j <= OUT_V; j++) for (let i = 0; i < OUT_U; i++) {
  const o = at(i, j), N = unit(cross(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1)))); 
  // how much of the sky each point sees: the highest thing in twelve directions over the cloth
  let shut = 0; for (let d = 0; d < 12; d++) { const c = Math.cos(d / 12 * 6.283), e = Math.sin(d / 12 * 6.283); let top = 0; for (let r = 1; r < 13; r++) { const q = sub(at(Math.round(i + c * r), Math.round(j + e * r)), o), l = Math.hypot(...q); if (l > 1e-6 && l < .05) top = Math.max(top, dot(q, N) / l); } shut += top; }
  const s = j / OUT_V * LONG, a = i / OUT_U * Math.PI * 2 + TWIST * j / OUT_V, R = cone(s), off = [o[0] - s, o[1] - Math.cos(a) * R, o[2] - Math.sin(a) * R], k = (j * OUT_U + i) * 4;
  off.forEach((v, e) => { most = Math.max(most, Math.abs(v)); data[k + e] = clamp(Math.round(v / SCALE * 127), -127, 127); }); data[k + 3] = Math.round(clamp(1 - shut / 12) * 127);
}
const text = Buffer.from(data.buffer).toString('base64');
fs.writeFileSync(path.join(import.meta.dirname, '../js/sleevedata.js'), `// How a sleeve crumples: made by tools/drape.mjs, never by hand.\nexport const AROUND = ${OUT_U}, ALONG = ${OUT_V}, LONG = ${LONG}, SCALE = ${SCALE}, TWIST = ${TWIST};\nexport const FOLDS = '${text}';\n`);
console.log('furthest', most.toFixed(4), 'bytes', text.length);

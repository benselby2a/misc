// A sea bass's outline and its skin: colour, scales, sheen, eye and fins, all painted here once and shared by every fish.
// The fish is 1 long: s runs 0 at the nose to 1 at the tail's tips; v runs 0 along the belly to 1 along the back.
import { mulberry, clamp, lerp, smooth } from './strait.js';
import { canvasTexture, dataTexture, noise, normalTexture } from './modelkit.js';

export const END = .865;        // where the body stops, inside the tail fin
const S = [0, .008, .02, .05, .1, .15, .2, .27, .35, .45, .55, .65, .72, .78, .82, .88];
const curve = Y => { // a smooth line through the points, never overshooting
  const n = S.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (S[i + 1] - S[i]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return s => { let i = 0; while (i < n - 2 && s > S[i + 1]) i++; const h = S[i + 1] - S[i], t = clamp((s - S[i]) / h), a = t * t, b = a * t;
    return Y[i] * (2 * b - 3 * a + 1) + m[i] * h * (b - 2 * a + t) + Y[i + 1] * (3 * a - 2 * b) + m[i + 1] * h * (b - a); };
};
const top = curve([.006, .0175, .0262, .0425, .0635, .0795, .0925, .1055, .1115, .107, .092, .072, .057, .0465, .042, .0415]);
const low = curve([-.0165, -.026, -.034, -.049, -.0665, -.0785, -.091, -.105, -.112, -.109, -.094, -.07, -.054, -.044, -.041, -.0415]);
const wide = curve([.011, .0205, .0262, .0345, .0435, .0505, .056, .0605, .0615, .0565, .0465, .034, .0245, .0165, .0105, .0012]);
// equal steps of v are equal steps round the skin
const ROUND = (() => { const n = 400, len = [0]; for (let i = 1; i <= n; i++) { const a = (i - .5) / n * Math.PI; len.push(len[i - 1] + Math.hypot(Math.cos(a) * .55, Math.sin(a))); }
  const inv = []; let j = 0; for (let i = 0; i <= n; i++) { const w = i / n * len[n]; while (j < n - 1 && len[j + 1] < w) j++; inv.push(((j + (w - len[j]) / (len[j + 1] - len[j])) / n - .5) * Math.PI); } return inv; })();
const round = v => { const k = clamp(v) * 400, i = Math.min(399, Math.floor(k)); return lerp(ROUND[i], ROUND[i + 1], k - i); };
export const MOUTH = { end: .108, hinge: [.118, -.043] };
export const mouthY = s => -.0045 - .325 * s - .55 * s * s * (s < .05 ? 0 : 1) * (s - .05);
export function shape(s) {     // half its height and width here, the snout rounded off on to the lips
  let a = top(s), b = low(s), w = wide(s); if (s < .014) { const k = Math.sqrt(1 - (1 - s / .014) ** 2), m = mouthY(s); a = m + (a - m) * k; b = m + (b - m) * k; w *= k; }
  return { mid: (a + b) / 2, h: (a - b) / 2, w };
}
export function skin(s, v) {   // a point on the left side, z > 0
  const { mid, h, w } = shape(s), a = round(v), c = Math.cos(a), sn = Math.sin(a);
  const cheek = .0032 * Math.exp(-(((s - .2) / .045) ** 2)) * Math.exp(-(((v - .42) / .2) ** 2));
  return [.5 - s, mid + h * sn, w * Math.pow(Math.max(0, c), .92) * (1 + .05 * sn * (sn < 0 ? 1 : 0)) + cheek];
}
export function vAt(s, y) { const { mid, h } = shape(s), a = Math.asin(clamp((y - mid) / h, -1, 1)); let lo = 0, hi = 1; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; round(m) < a ? lo = m : hi = m; } return (lo + hi) / 2; }
export const EYE = { s: .090, y: .0265, r: .0205 };
// where things sit in the picture: the body takes the left, the eye and the mouth's lining a strip on the right
export const W = 2048, H = 768, BODY = 1888 / W;
export const uvBody = (s, v) => [s / END * BODY, clamp(v, .002, .998)];
export const EYE_UV = { x: 1896, y: 8, d: 144 }, MOUTH_UV = { x: 1896, y: 200, w: 144, h: 500 };

const gill = v => .274 - .60 * Math.abs(v - .60) ** 2.1 + .006 * Math.exp(-(((v - .60) / .05) ** 2));
const cheekEdge = v => .212 - .22 * (v - .6) ** 2 - .9 * Math.max(0, .42 - v) ** 1.7;
export function paintSkin() {
  const col = new Uint8Array(W * H * 4), orm = new Uint8Array(W * H * 4), hgt = new Float32Array(W * H), bw = Math.round(BODY * W);
  const n1 = noise(3), n2 = noise(8), n3 = noise(21), r = mulberry(5), tone = Float32Array.from({ length: 4096 }, r), ROWS = 46, LEN = .0082;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const back = [30, 38, 37], upper = [54, 66, 63], steel = [104, 119, 117], silver = [168, 177, 175], cream = [212, 211, 200];
  for (let x = 0; x < bw; x++) {
    const s = x / bw * END, eyeV = Math.abs(s - EYE.s) < .04, sh = shape(s), mv = s < MOUTH.end + .02 ? vAt(s, mouthY(s)) : 0;
    const ll = s > .25 ? vAt(s, lerp(.052, .002, smooth(.24, .62, s))) : -9, onBody = s / LEN;
    for (let y = 0; y < H; y++) {
      const v = y / H, i = y * W + x, a = n1(s * 40, v * 14), b = n2(s * 160, v * 60), c = n3(s * 420, v * 150), g = gill(v), pre = cheekEdge(v);
      const hy = sh.h * Math.sin(round(v)) + sh.mid;
      // counter-shading, its edges wandering a little
      const k = v + a * .022 + b * .012, scaled = smooth(-.002, .004, s - Math.min(g, v > .72 ? .17 + (1 - v) * .28 : 9)), headScale = smooth(.12, .15, s) * (1 - scaled) * smooth(.3, .4, v);
      let p = k > .84 ? mix(upper, back, smooth(.84, .96, k)) : k > .66 ? mix(steel, upper, smooth(.66, .84, k)) : k > .42 ? mix(silver, steel, smooth(.42, .68, k)) : mix(cream, silver, smooth(.1, .36, k));
      let metal = .62 * smooth(.08, .34, k) * (1 - .55 * smooth(.72, .95, k)), rough = lerp(.34, .27, metal), h = 0, dark = 1, open = 1;
      if (scaled + headScale > .02) {
        // scales overlap like tiles, the front ones on top
        const cu = onBody, cv = v * ROWS, j0 = Math.round(cv); let bx = 1e9, bd = 0, id = 0, bv = 0;
        for (let j = j0 - 1; j <= j0 + 1; j++) { const off = (j & 1) * .5, i0 = Math.floor(cu - off); for (let q = i0; q <= i0 + 1; q++) {
          const id0 = (q * 57 + j * 131) & 4095, dx = cu - (q + off) - (tone[id0] - .5) * .22, dy = cv - j - (tone[(id0 * 3 + 7) & 4095] - .5) * .16, d = dx * dx * .72 + dy * dy * 1.15; if (d < .62 && q + off < bx) { bx = q + off; bd = d / .62; id = id0; bv = dy; } } }
        const t = tone[id], u = tone[(id * 7 + 3) & 4095], rim = smooth(.62, 1, bd), amt = Math.max(scaled, headScale * .45);
        const up = smooth(.45, .85, k);
        h += amt * (.62 + .38 * a) * (.5 * (cu - bx) * (.5 + .7 * u) - .4 * bd * bd + (t - .5) * .5 * bv + .06 * c);
        dark *= 1 - amt * rim * lerp(.24, .46, up) * (.55 + .9 * u); dark *= 1 + amt * (t - .5) * lerp(.20, .32, up);
        // rows of scales catch the light as faint lines along the flank
        dark *= 1 - amt * .16 * up * (.5 + .5 * Math.cos(cv * Math.PI * 2));
        rough += amt * ((u - .5) * .16 + rim * .10); metal *= 1 - amt * rim * .3;
        p = mix(p, t > .5 ? [222, 212, 216] : [196, 214, 208], amt * .16 * metal * Math.abs(t - .5) * 2);
      }
      // the lateral line: one pored scale after another
      if (ll > 0) { const d = (v - ll) * ROWS, on = Math.exp(-d * d * 14) * smooth(.252, .27, s) * smooth(.86, .83, s), pore = .62 + .38 * Math.cos(onBody * Math.PI * 2); dark *= 1 - .58 * on * pore; h -= on * .35 * pore; }
      // gill cover, cheek plate and their edges
      if (v > .03 && v < .9) {
        const d = s - g, fade = smooth(.9, .8, v), slot = Math.exp(-(((d - .002) / .0022) ** 2)) * fade;
        h += (1.7 * smooth(.012, 0, -d) * (d < 0 ? 1 : 0) * smooth(0, .0014, -d) + .8 * smooth(-.012, 0, d) * (d < 0 ? 1 : 0)) * fade;
        dark *= 1 - (.42 + .12 * a) * slot; open -= .6 * slot; metal *= 1 - .6 * slot;
        const e = s - pre, f2 = smooth(.16, .24, v) * smooth(.84, .74, v), teeth = .0005 * (Math.sin(v * 300 + 3 * b) + b) * (v < .5 ? 1.3 : .6), l2 = Math.exp(-(((e + teeth) / .0016) ** 2)) * f2;
        h += .9 * smooth(-.02, 0, e) * (e + teeth < 0 ? 1 : 0) * f2; dark *= 1 - (.16 + .1 * b) * l2;
        const low2 = s - pre + .017, l3 = Math.exp(-((low2 / .0018) ** 2)) * f2; dark *= 1 - .1 * l3; h -= .25 * l3;
        // the smudge on the gill cover, and the two flat spines above it
        const sx = (s - .258) / .015, sy = (hy - .020) / .016, sm = Math.exp(-(sx * sx + sy * sy) * 1.1 + a * .5); dark *= 1 - .62 * clamp(sm) * (.8 + .3 * b);
        for (const [y0, len] of [[.027, .016], [.012, .013]]) { const q = (s - .252) / len, w = (hy - y0 + (s - .252) * .25) / .0022; if (q > -1 && q < 1) h += .6 * Math.exp(-w * w) * (1 - Math.abs(q)); }
      }
      if (s < .26 && scaled < 1) {   // smooth skin of the head: bronze-silver, finely freckled above
        const hd = (1 - scaled) * smooth(.27, .2, s), freck = smooth(.2, .8, n2(s * 900, v * 300) * .75 + b * .45) * smooth(.52, .75, k);
        p = mix(p, [172, 170, 152], hd * .22 * smooth(.35, .6, k) * smooth(.95, .8, k)); dark *= 1 - hd * freck * .22; h += hd * (.12 * c + .1 * b);
        rough = lerp(rough, .24 + .08 * b, hd * .8); metal *= 1 - .18 * hd;
      }
      if (s < MOUTH.end + .02) {   // lips and the broad plate at the back of the upper jaw
        const d = (v - mv) * .19 * (sh.h / .06 + .25), lipD = Math.exp(-((d / .0016) ** 2)) * smooth(MOUTH.end + .004, MOUTH.end - .004, s);
        const plateH = lerp(.007, .0205, smooth(.03, .1, s)), pl = d - plateH + .003 * smooth(.09, .112, s), end = smooth(.114, .110, s), inP = d > 0 && pl < 0;
        if (inP) { h += .9 * end * smooth(0, -.004, pl); p = mix(p, [186, 188, 178], .45 * end); metal *= .75; }
        dark *= 1 - .34 * Math.exp(-((pl / .0013) ** 2)) * end * smooth(.015, .04, s) - .3 * Math.exp(-(((s - .113) / .0015) ** 2)) * (inP ? 1 : 0);
        dark *= 1 - .6 * lipD; open -= .5 * lipD; if (d < 0 && d > -.012) p = mix(p, [150, 154, 146], .35 * smooth(-.012, -.003, d));
        h -= .4 * Math.exp(-(((d + .0105) / .0022) ** 2));
      }
      if (eyeV) { const e = Math.hypot(s - EYE.s, hy - EYE.y) / EYE.r, rim = Math.exp(-(((e - 1.08) / .10) ** 2)); dark *= 1 - .5 * rim; h -= .5 * rim; h += .5 * Math.exp(-(((e - 1.32) / .15) ** 2)); }
      for (const [ns, ny, q] of [[.045, .0285, .0017], [.0525, .0315, .0022]]) { const e = Math.hypot((s - ns) * .8, hy - ny) / q; if (e < 2) { const o = smooth(1.5, .5, e); dark *= 1 - .7 * o; h -= 1.2 * o; } }
      dark *= 1 + a * .045 + b * .045 + c * .03;
      if (s > .82) { const t = smooth(.80, .86, s); p = mix(p, [118, 126, 120], t); metal *= 1 - .7 * t; rough = lerp(rough, .4, t); h *= 1 - .5 * t; }
      const q = i * 4; col[q] = clamp(p[0] * dark, 0, 255); col[q + 1] = clamp(p[1] * dark, 0, 255); col[q + 2] = clamp(p[2] * dark, 0, 255); col[q + 3] = 255;
      orm[q] = open * 255; orm[q + 1] = clamp(rough + b * .03, .08, 1) * 255; orm[q + 2] = clamp(metal) * 255; orm[q + 3] = 255; hgt[i] = h;
    }
  }
  const put = (x, y, c, rough, metal, h = 0, open = 1) => { const i = y * W + x, q = i * 4; col[q] = c[0]; col[q + 1] = c[1]; col[q + 2] = c[2]; col[q + 3] = 255; orm[q] = open * 255; orm[q + 1] = rough * 255; orm[q + 2] = metal * 255; orm[q + 3] = 255; hgt[i] = h; };
  const E = EYE_UV, M = MOUTH_UV;
  for (let y = 0; y < H; y++) for (let x = bw; x < W; x++) {
    if (y < E.y + E.d + 20) {   // the eye: a black pupil drawn to a point in front, a brassy ring round it, silver iris darker on top
      const ex = (x + .5 - E.x) / E.d * 2 - 1, ey = (y + .5 - E.y) / E.d * 2 - 1, rr = Math.hypot(ex, ey), an = Math.atan2(ey, ex), pr = .50 + .06 * Math.max(0, Math.cos(an)) ** 6;
      const streak = .5 + .5 * n1(an * 14 + 50, rr * 5), fleck = n2(ex * 14 + 30, ey * 14 + 30); let p = mix([176, 172, 148], [84, 86, 76], smooth(-.2, .8, ey + fleck * .25));
      p = mix(p, [214, 208, 180], .3 * streak); p = mix(p, [196, 164, 92], .75 * smooth(pr + .17, pr + .03, rr)); p = mix(p, [6, 7, 9], smooth(pr + .035, pr - .02, rr)); p = mix(p, [34, 38, 38], smooth(.80, .97, rr));
      put(x, y, p, .05, rr > pr && rr < .9 ? .35 : 0);
    } else { const t = clamp((y - M.y) / M.h), q = 1 - .93 * smooth(.12, .85, t), f = 1 + .07 * n2(x * .1, y * .1); put(x, y, mix([128, 134, 128], [214 * q * f, 176 * q * q * f, 166 * q * q * f], smooth(.10, .26, t)), .28, 0, .3 * n1(x * .2, y * .06), Math.max(.03, q * q * .8)); }
  }
  const o = { map: dataTexture(col, W, H, { srgb: true }), normal: normalTexture(hgt, W, H, 1.5), orm: dataTexture(orm, W, H) };
  o.map.anisotropy = o.normal.anisotropy = 8; return o;
}

// fins: across is along the base, upwards is out along the rays
export const FIN_UV = { tail: [0, 0, .5, .5], soft: [.5, 0, .5, .5], spiny: [0, .5, .5, .5], pec: [.5, .5, .25, .5], pale: [.75, .5, .25, .5] };
export function paintFins() {
  return canvasTexture(1024, 1024, (g, SX, SY) => {
    const r = mulberry(17), tile = ([x, y, w, h], fn) => { g.save(); g.translate(x * SX, (1 - y) * SY); g.scale(1, -1); g.beginPath(); g.rect(3, 0, w * SX - 6, h * SY - 3); g.clip(); fn(w * SX, h * SY); g.restore(); };
    const rays = (w, h, n, rgb, membrane, { split = .45, branch = 3, ragged = .035, seg = true, thick = .3, edge = null, fadeIn = 0 } = {}) => {
      const step = w / n, rough = Array.from({ length: n * 6 + 2 }, (_, i) => 1 - ragged * (r() * .8 + (i % 6 === 3 ? .7 * r() : 0))), at = x => { const k = clamp(x / w) * n * 6, i = Math.floor(k); return lerp(rough[i], rough[i + 1], k - i); };
      const m = g.createLinearGradient(0, 0, 0, h); membrane.forEach(([t, a, c]) => m.addColorStop(t, `rgba(${c || rgb},${a})`)); g.fillStyle = m;
      g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= w; x += 2) g.lineTo(x, h * .985 * at(x)); g.lineTo(w, 0); g.fill();
      for (let k = 0; k < 260; k++) { const x = r() * w, y = r() * h * .95, q = 3 + r() * 14; g.fillStyle = `rgba(${r() < .5 ? '40,46,44' : '215,215,200'},${.03 + r() * .06})`; g.beginPath(); g.ellipse(x, y, q * .35, q * 1.6, 0, 0, 7); g.fill(); }
      for (let i = 0; i < n; i++) {
        const x0 = (i + .5) * step, wob = (r() - .5) * step * .2;
        for (let b = 0; b < branch; b++) {
          const off = (b / Math.max(1, branch - 1) - .5) * step * .74, s0 = split * (.85 + r() * .3); let px = x0, py = 0; const N = 46;
          for (let q = 1; q <= N; q++) {
            const t = q / N, x = x0 + wob * Math.sin(t * 3) + off * smooth(s0, 1, t), show = fadeIn ? smooth(.02, fadeIn, t) : 1, y = t * h * .985 * at(x), w2 = step * thick * (1 - .72 * t) * (t > s0 ? .75 : 1), joint = seg && t > .18 && q % 2;
            g.strokeStyle = `rgba(${rgb},${(joint ? .72 : .95) * show})`; g.lineWidth = Math.max(1, w2); g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
            g.strokeStyle = `rgba(30,34,32,${.30 * (1 - t * .4) * show})`; g.lineWidth = Math.max(.7, w2 * .22); g.beginPath(); g.moveTo(px + w2 * .5, py); g.lineTo(x + w2 * .5, y); g.stroke(); px = x; py = y;
          }
        }
      }
      if (edge) { const e = g.createLinearGradient(0, h * edge[0], 0, h); e.addColorStop(0, `rgba(${edge[1]},0)`); e.addColorStop(1, `rgba(${edge[1]},${edge[2]})`); g.globalCompositeOperation = 'source-atop'; g.fillStyle = e; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
    };
    tile(FIN_UV.tail, (w, h) => rays(w, h, 19, '104,112,106', [[0, 0, '122,130,126'], [.12, .35, '122,130,126'], [.28, 1, '112,120,114'], [.8, .8], [1, .6]], { fadeIn: .3, branch: 4, split: .3, ragged: .05, edge: [.7, '38,44,44', .55] }));
    tile(FIN_UV.soft, (w, h) => rays(w, h, 13, '120,127,118', [[0, .95], [.4, .62], [1, .42]], { split: .5, ragged: .06, thick: .22, edge: [.6, '52,58,56', .4] }));
    tile(FIN_UV.spiny, (w, h) => { const m = g.createLinearGradient(0, 0, 0, h); m.addColorStop(0, 'rgba(116,124,118,.85)'); m.addColorStop(.5, 'rgba(126,134,128,.5)'); m.addColorStop(1, 'rgba(70,78,76,.62)'); g.fillStyle = m; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) { g.strokeStyle = `rgba(${r() < .6 ? '48,54,52' : '210,214,204'},${.04 + r() * .09})`; g.lineWidth = .6 + r() * 1.6; const x = r() * w, y = r() * h, l = 15 + r() * 60; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - .5) * 14, y + l * .5, x + (r() - .5) * 20, y + l); g.stroke(); } });
    tile(FIN_UV.pec, (w, h) => rays(w, h, 13, '176,170,146', [[0, 1, '196,196,182'], [.18, .85], [.5, .62], [1, .42]], { split: .42, ragged: .05, thick: .26 }));
    tile(FIN_UV.pale, (w, h) => rays(w, h, 7, '214,209,194', [[0, .96], [.5, .74], [1, .5]], { split: .4, ragged: .06, thick: .24 }));
  });
}

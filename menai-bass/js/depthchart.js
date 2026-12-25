// The little chart in the panel while you wind: the sea bed along your line, any weed on it, and how deep the lure is.
import { depth, cover } from './strait.js';

const FT = 3.281, W = 222, H = 54, N = 44, STEP = .1;
const feet = m => Math.round(m * FT);
// bed: metres of water at N points from `from` out to (x, z) and a little beyond; weed: whether it grows there. In Node too
export function profile(from, x, z, reach) {
  const dx = x - from.x, dz = z - from.z, d = Math.hypot(dx, dz) || .01, far = Math.max(reach, d) + 1, bed = [], weed = [];
  for (let i = 0; i < N; i++) { const k = i / (N - 1) * far / d, px = from.x + dx * k, pz = from.z + dz * k, c = cover(px, pz); bed.push(Math.max(.05, depth(px, pz))); weed.push(c.kind === 'weed' && c.d < 0); }
  return { bed, weed, far, d };
}
export const words = (y, bed, T) => (y < .06 ? T.top : T.down(Math.max(1, feet(y)))) + (bed - y < .16 ? T.on : T.off(Math.max(1, feet(bed - y))));

export function createDepthChart(root, T) {
  const box = document.createElement('div'), c = document.createElement('canvas'), p = document.createElement('p'), g = c.getContext('2d'), dpr = Math.min(3, devicePixelRatio || 1);
  box.className = 'depthchart'; box.setAttribute('role', 'img'); c.width = W * dpr; c.height = H * dpr; box.append(c, p); root.append(box);
  let due = 0, trail = [], said = '';
  function draw(o) {
    const { bed, weed, far, d } = profile(o.from, o.x, o.z, o.cast), here = Math.max(.05, depth(o.x, o.z)), deep = Math.max(2, ...bed) * 1.12, X = m => 6 + m / far * (W - 12), Y = m => 9 + m / deep * (H - 13);
    trail.push([d, o.y]); if (trail.length > 60) trail.shift();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const sea = g.createLinearGradient(0, 9, 0, H); sea.addColorStop(0, 'rgba(120,170,190,.34)'); sea.addColorStop(1, 'rgba(20,52,70,.42)'); g.fillStyle = sea; g.fillRect(0, 9, W, H - 9);
    const along = i => X(i / (N - 1) * far);
    g.beginPath(); g.moveTo(0, H); g.lineTo(0, Y(bed[0])); bed.forEach((b, i) => g.lineTo(along(i), Y(b))); g.lineTo(W, Y(bed[N - 1])); g.lineTo(W, H); g.closePath(); g.fillStyle = '#5b4d3c'; g.fill(); g.strokeStyle = '#c4ab84'; g.lineWidth = 1.4; g.stroke();
    g.strokeStyle = '#86a35c'; g.lineWidth = 1.6; g.beginPath(); weed.forEach((w, i) => { if (w) { g.moveTo(along(i), Y(bed[i])); g.lineTo(along(i) + (i % 2 ? 1.5 : -1.5), Y(Math.max(.1, bed[i] * .45))); } }); g.stroke();
    g.strokeStyle = 'rgba(245,241,232,.85)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 9); g.lineTo(W, 9); g.stroke();
    // where it has been, and how much water is over and under it now
    g.strokeStyle = 'rgba(245,241,232,.4)'; g.beginPath(); trail.forEach(([m, y], i) => g[i ? 'lineTo' : 'moveTo'](X(m), Y(y))); g.stroke();
    const x = X(d), y = Math.min(Y(o.y), Y(here) - 2.5); g.setLineDash([2, 3]); g.strokeStyle = 'rgba(245,241,232,.6)'; g.beginPath(); g.moveTo(x, 9); g.lineTo(x, Y(here)); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#f2b35e'; g.strokeStyle = 'rgba(12,22,28,.9)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, 4, 4, 0, 0, 7); g.fill(); g.stroke();
    const s = words(o.y, here, T); if (s !== said) { said = s; p.textContent = s; box.setAttribute('aria-label', s); }
  }
  return {
    // o: { from, x, z, y (metres down), cast (metres) }, or null when nothing is out
    show(o, dt) { if (!o) { if (trail.length) trail = []; due = 0; return; } if ((due -= dt) <= 0) { due = STEP; draw(o); } },
  };
}

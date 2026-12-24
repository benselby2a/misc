// 'Post my fish': a picture of it on the mat with its weight, made as soon as it is landed so that it is ready when the button is pressed
// (an iPhone only opens its share sheet inside the tap itself). Portrait, 1080 by 1350, which WhatsApp shows whole.
import { T } from './text.js';
export const W = 1080, H = 1350, SITE = 'benselby2a.github.io/misc/menai-bass';
const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif', WARM = '#f2b35e', INK = '#f5f1e8';

// shot: a canvas of the fish. c: { lb, oz, kg, cm, name, lure, spot, tide, best, lunker, daily }. A canvas back
export function drawCard(shot, c) {
  const el = document.createElement('canvas'); el.width = W; el.height = H; const g = el.getContext('2d');
  const k = Math.max(W / shot.width, H / shot.height); g.drawImage(shot, (W - shot.width * k) / 2, (H - shot.height * k) / 2, shot.width * k, shot.height * k);
  let f = g.createLinearGradient(0, H - 640, 0, H); f.addColorStop(0, 'rgba(6,20,27,0)'); f.addColorStop(.42, 'rgba(6,20,27,.8)'); f.addColorStop(1, 'rgba(6,20,27,.96)'); g.fillStyle = f; g.fillRect(0, H - 640, W, 640);
  f = g.createLinearGradient(0, 0, 0, 210); f.addColorStop(0, 'rgba(6,20,27,.8)'); f.addColorStop(1, 'rgba(6,20,27,0)'); g.fillStyle = f; g.fillRect(0, 0, W, 210);
  const say = (s, x, y, size, weight = 700, colour = INK, most = W - 128) => { g.font = `${weight} ${size}px ${FONT}`; while (g.measureText(s).width > most && size > 24) g.font = `${weight} ${size -= 2}px ${FONT}`; g.fillStyle = colour; g.fillText(s, x, y); return g.measureText(s).width; };
  say(T.name, 64, 92, 46); let y = H - 372;
  const tag = c.lunker ? T.lunkerTag : c.best ? T.best : ''; if (tag) { g.font = `700 36px ${FONT}`; const w = g.measureText(tag).width + 48; g.fillStyle = WARM; g.beginPath(); g.roundRect(64, y - 44, w, 60, 30); g.fill(); say(tag, 88, y - 1, 36, 700, '#1c1a14'); }
  y += 158; let x = 64; for (const [s, size, w] of [[c.lb, 168, 700], ['lb', 66, 500], [c.oz, 168, 700], ['oz', 66, 500]]) x += say(String(s), x, y, size, w) + (size > 99 ? 14 : 34);
  say([c.name, `${c.kg} kg`, `${c.cm} cm`].filter(Boolean).join('  ·  '), 64, y + 66, 42, 650, WARM);
  say([c.lure, c.spot, c.tide?.toLowerCase()].filter(Boolean).join(', '), 64, y + 120, 34, 500, 'rgba(245,241,232,.85)');
  say(c.daily ? T.post.dare : T.post.play, 64, H - 34, 30, 600, 'rgba(245,241,232,.75)', 380); g.textAlign = 'right'; say(SITE, W - 64, H - 34, 30, 600, 'rgba(245,241,232,.75)', 580); g.textAlign = 'left';
  return el;
}

export function createPostcard(photo) {
  let file = null, words = '', turn = 0;
  return {
    get ready() { return !!file; },
    async make(c) {
      const mine = ++turn; file = null; words = T.post.words(c);
      try { const el = drawCard(photo(W, H), c), blob = await new Promise(done => el.toBlob(done, 'image/png')); if (blob && mine === turn) file = new File([blob], 'my-bass.png', { type: 'image/png' }); } catch (e) { console.warn('no picture', e); }
      return mine === turn && !!file;
    },
    forget() { turn++; file = null; },
    // straight from the tap. 'shared', 'saved' (no share sheet here, so it is downloaded) or '' if they changed their mind
    async post() {
      if (!file) return '';
      const text = `${words} https://${SITE}/`;
      try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return 'shared'; } }
      catch (e) { if (e.name === 'AbortError') return ''; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20e3); return 'saved';
    },
  };
}

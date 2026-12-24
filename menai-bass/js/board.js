// The shared high score board, from the browser's side. If it can't be reached the game carries on, and your catches wait here to be sent.
import { cleanName } from './boardrules.js';
import { dayOf } from './daily.js';
const API = 'https://menai-bass-scores.benselby2a.workers.dev', KEY = 'menai-board';
const blank = () => ({ device: '', name: '', sent: { all: 0 }, waiting: [] });

export function createBoard(api = API) {
  let me; try { me = { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { me = blank(); }
  if (!me.device) me.device = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { /* private browsing */ } };
  let tables = null, sending = false;
  async function call(path, body) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 7000);
    try { const r = await fetch(api + path, { signal: stop.signal, ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) }); return { status: r.status, data: await r.json() }; }
    catch { return null; } finally { clearTimeout(t); }
  }
  const board = {
    get name() { return me.name; }, get online() { return !!tables; }, get tables() { return tables; },
    // fetches both tables: { day: [{ name, oz, lure, spot }], all: [...] }, best first. null if there is no getting through
    async load() { const r = await call(`/scores?day=${dayOf()}`); if (r?.status === 200 && Array.isArray(r.data.all) && Array.isArray(r.data.day)) tables = r.data; return tables; },
    // a catch: kept only if it beats what you have on a table
    add({ w, lure, spot, day }) {
      const oz = Math.round(w * 16), waits = d => Math.max(me.sent[d || 'all'] || 0, ...me.waiting.filter(e => (e.day || null) === (d || null)).map(e => e.oz));
      for (const d of day ? [day, null] : [null]) if (oz > waits(d)) me.waiting = me.waiting.filter(e => (e.day || null) !== d).concat({ oz, lure, spot, day: d });
      keep(); return me.waiting.length > 0;
    },
    get waiting() { return me.waiting.length; },
    // sends what is waiting. { ok, rank: { day, all } }, or { taken: a free name } or null
    async send() {
      if (sending || !me.name) return null;
      sending = true; const rank = {}; let ok = false;
      try {
        for (const e of [...me.waiting]) {
          if (e.day && e.day < dayOf(Date.now() - 864e5)) { me.waiting = me.waiting.filter(x => x !== e); continue; }
          const r = await call('/scores', { ...e, name: me.name, device: me.device });
          if (r?.status === 409) { const taken = r.data.suggestion || ''; me.name = ''; keep(); return { taken }; }
          if (!r || r.status === 429 || r.status >= 500) break;
          me.waiting = me.waiting.filter(x => x !== e);
          if (r.status === 200) { ok = true; me.sent[e.day || 'all'] = e.oz; rank[e.day ? 'day' : 'all'] = r.data.rank; }
        }
        for (const d in me.sent) if (d !== 'all' && d < dayOf(Date.now() - 1728e5)) delete me.sent[d];
        keep(); if (ok) await board.load(); return ok ? { ok, rank } : null;
      } finally { sending = false; }
    },
    setName(s) { me.name = cleanName(s); keep(); return me.name; },
  };
  return board;
}

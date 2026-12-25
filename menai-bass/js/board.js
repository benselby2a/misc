// The shared high score board, from the browser's side. If it can't be reached the game carries on, and your catches wait here to be sent.
import { cleanName } from './boardrules.js';
import { dayOf } from './daily.js';
import { HOME } from './scenarios.js';
const API = 'https://menai-bass-scores.benselby2a.workers.dev', KEY = 'menai-board';
const blank = () => ({ device: '', name: '', sent: {}, waiting: [] });
// your best so far is kept for each day and each place. The all-time table takes the best of the places by itself
const slot = e => e.day || e.scenario || HOME, isDay = k => /^\d/.test(k);

export function createBoard(api = API) {
  let me; try { me = { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { me = blank(); }
  if ('all' in me.sent) { me.sent[HOME] = Math.max(me.sent[HOME] || 0, me.sent.all); delete me.sent.all; }      // from before there were places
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
    // fetches the tables: { day: [{ name, oz, lure, spot, scenario }], all: [...], places: { menai: { ..., ts } } }, best first. null if there is no getting through
    async load() { const r = await call(`/scores?day=${dayOf()}`); if (r?.status === 200 && Array.isArray(r.data.all) && Array.isArray(r.data.day)) tables = r.data; return tables; },
    // a catch: kept only if it beats your best for the day or the place
    add({ w, lure, spot, day, scenario = HOME }) {
      const oz = Math.round(w * 16), waits = k => Math.max(me.sent[k] || 0, ...me.waiting.filter(e => slot(e) === k).map(e => e.oz));
      for (const d of day ? [day, null] : [null]) { const k = d || scenario; if (oz > waits(k)) me.waiting = me.waiting.filter(e => slot(e) !== k).concat({ oz, lure, spot, day: d, scenario }); }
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
          if (r.status !== 200) continue;
          const most = Math.max(0, ...Object.keys(me.sent).filter(k => !isDay(k)).map(k => me.sent[k])); ok = true; me.sent[slot(e)] = e.oz;
          if (e.day) rank.day = r.data.rank; else if (e.oz > most) rank.all = r.data.rank;       // best for a place, but not your best of all: nothing to say
        }
        for (const d in me.sent) if (isDay(d) && d < dayOf(Date.now() - 1728e5)) delete me.sent[d];
        keep(); if (ok) await board.load(); return ok ? { ok, rank } : null;
      } finally { sending = false; }
    },
    setName(s) { me.name = cleanName(s); keep(); return me.name; },
  };
  return board;
}

// The Christmas Bass Challenge high score board: one Durable Object holding a few small tables. Rules for what may go in are the game's own (js/boardrules.js).
//   GET  /scores?day=2026-12-24  ->  { day: [{ name, oz, lure, spot, scenario }], all: [...], places: { menai: { ..., ts } } }
//        day and all: the best of each name, heaviest first. places: the biggest ever at each place in js/scenarios.js that has had one
//   POST /scores { name, device, oz, lure, spot, day|null, scenario }  ->  { ok, rank }, or 409 { suggestion } if the name is somebody else's
//   DELETE /scores?name=Someone  with the header Authorization: Bearer <the ADMIN secret>, to take somebody off
import { DurableObject } from 'cloudflare:workers';
import { NAME_MAX, cleanName, validEntry } from '../js/boardrules.js';
import { SCENARIOS, HOME } from '../js/scenarios.js';
const TOP = 25, json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...headers } });

export class Board extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.last = new Map();
    this.sql.exec(`CREATE TABLE IF NOT EXISTS best (key TEXT, day TEXT, name TEXT, oz INTEGER, lure TEXT, spot TEXT, ts INTEGER, scenario TEXT NOT NULL DEFAULT '${HOME}', PRIMARY KEY (key, day));
      CREATE INDEX IF NOT EXISTS heavy ON best (day, oz DESC, ts); CREATE TABLE IF NOT EXISTS names (key TEXT PRIMARY KEY, owner TEXT);
      CREATE TABLE IF NOT EXISTS places (scenario TEXT, key TEXT, name TEXT, oz INTEGER, lure TEXT, spot TEXT, ts INTEGER, PRIMARY KEY (scenario, key));
      CREATE INDEX IF NOT EXISTS biggest ON places (scenario, oz DESC, ts);`);
    // a table from before there were places: all of it was caught at the first
    if (!this.sql.exec('PRAGMA table_info(best)').toArray().some(c => c.name === 'scenario')) {
      this.sql.exec(`ALTER TABLE best ADD COLUMN scenario TEXT NOT NULL DEFAULT '${HOME}'`);
      this.sql.exec('INSERT OR IGNORE INTO places (scenario, key, name, oz, lure, spot, ts) SELECT scenario, key, name, oz, lure, spot, ts FROM best ORDER BY oz DESC, ts');
    }
  }
  table(day) { return this.sql.exec('SELECT name, oz, lure, spot, scenario FROM best WHERE day = ? ORDER BY oz DESC, ts LIMIT ?', day, TOP).toArray(); }
  tables(day) { return { day: day ? this.table(day) : [], all: this.table(''), places: this.places() }; }
  places() {
    const top = id => this.sql.exec('SELECT name, oz, lure, spot, ts FROM places WHERE scenario = ? ORDER BY oz DESC, ts LIMIT 1', id).toArray()[0];
    return Object.fromEntries(SCENARIOS.map(s => [s.id, top(s.id)]).filter(p => p[1]));
  }
  owner(key) { return this.sql.exec('SELECT owner FROM names WHERE key = ?', key).toArray()[0]?.owner; }
  add(e, device, ip, now) {
    const seen = (this.last.get(ip) || []).filter(t => now - t < 36e5);         // at most 8 in ten seconds and 120 an hour from one place
    if (seen.length >= 120 || seen.filter(t => now - t < 1e4).length >= 8) return { status: 429, error: 'slow down' };
    seen.push(now); this.last.set(ip, seen); if (this.last.size > 5000) this.last.clear();
    const key = e.name.toLowerCase(), own = this.owner(key);
    if (own && own !== device) {
      const base = e.name.replace(/\d+$/, '').slice(0, NAME_MAX - 2).trim() || 'Angler'; let i = 2; while (i < 99 && this.owner(`${base}${i}`.toLowerCase())) i++;
      return { status: 409, error: 'name taken', suggestion: `${base}${i}` };
    }
    if (!own) this.sql.exec('INSERT INTO names (key, owner) VALUES (?, ?)', key, device);
    const day = e.day || '', old = this.sql.exec('SELECT oz FROM best WHERE key = ? AND day = ?', key, day).toArray()[0]?.oz || 0;
    if (e.oz > old) this.sql.exec('INSERT OR REPLACE INTO best (key, day, name, oz, lure, spot, ts, scenario) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', key, day, e.name, e.oz, e.lure, e.spot, now, e.scenario);
    const here = this.sql.exec('SELECT oz FROM places WHERE scenario = ? AND key = ?', e.scenario, key).toArray()[0]?.oz || 0;      // everybody's best at each place, so that if one is taken off the next is there
    if (e.oz > here) this.sql.exec('INSERT OR REPLACE INTO places (scenario, key, name, oz, lure, spot, ts) VALUES (?, ?, ?, ?, ?, ?, ?)', e.scenario, key, e.name, e.oz, e.lure, e.spot, now);
    this.sql.exec("DELETE FROM best WHERE day != '' AND ts < ?", now - 60 * 864e5);
    const oz = Math.max(old, e.oz);
    return { status: 200, ok: true, rank: 1 + this.sql.exec('SELECT COUNT(*) AS n FROM best WHERE day = ? AND oz > ?', day, oz).one().n };
  }
  remove(name) { const key = name.toLowerCase(); for (const t of ['best', 'places']) this.sql.exec(`DELETE FROM ${t} WHERE key = ?`, key); return { ok: true }; }
}

const hex = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
export default {
  async fetch(request, env) {
    const url = new URL(request.url), origin = request.headers.get('Origin') || '', allowed = env.ORIGINS.split(',').includes(origin);
    const cors = { 'Cache-Control': 'no-store', Vary: 'Origin', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', ...(allowed && { 'Access-Control-Allow-Origin': origin }) };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (url.pathname === '/') return json({ ok: true, service: 'menai-bass-scores' }, 200, cors);
    if (url.pathname !== '/scores') return json({ error: 'not found' }, 404, cors);
    const board = env.BOARD.get(env.BOARD.idFromName('board'));
    if (request.method === 'GET') { const day = url.searchParams.get('day') || ''; return json(await board.tables(/^\d{4}-\d\d-\d\d$/.test(day) ? day : ''), 200, cors); }
    if (request.method === 'DELETE') {
      if (!env.ADMIN || request.headers.get('Authorization') !== `Bearer ${env.ADMIN}`) return json({ error: 'no' }, 403, cors);
      return json(await board.remove(cleanName(url.searchParams.get('name'))), 200, cors);
    }
    if (request.method !== 'POST') return json({ error: 'no' }, 405, cors);
    if (!allowed) return json({ error: 'origin not allowed' }, 403, cors);
    const body = await request.text(); let data; if (body.length > 600) return json({ error: 'too big' }, 413, cors);
    try { data = JSON.parse(body); } catch { return json({ error: 'bad json' }, 400, cors); }
    const e = validEntry(data); if (!e || !/^[0-9a-f]{32}$/.test(data.device || '')) return json({ error: 'rejected' }, 422, cors);
    const { status, ...out } = await board.add(e, await hex('menai|' + data.device), await hex('ip|' + (request.headers.get('CF-Connecting-IP') || '')), Date.now());
    return json(out, status, cors);
  },
};

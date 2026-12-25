// node tests/board.test.mjs : the swim of the day, what the score board lets on, and the server itself with a real database behind it
import assert from 'node:assert'; import { DatabaseSync } from 'node:sqlite'; import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent("export async function resolve(s, c, n) { return s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }', shortCircuit: true } : n(s, c); }"));
const { swimOf, dayOf, today, SKIES } = await import('../js/daily.js'), { validEntry, cleanName, isRude } = await import('../js/boardrules.js');
const { default: worker, Board } = await import('../server/worker.js');
const { SCENARIOS } = await import('../js/scenarios.js'), { createBoard } = await import('../js/board.js');
const kinds = new Set(); let was;
for (let i = 0; i < 200; i++) { const d = dayOf(Date.UTC(2026, 0, 1 + i)), s = swimOf(d); assert.deepEqual(s, swimOf(d)); assert(SKIES[s.time].includes(s.weather)); assert(!was || was.spot !== s.spot); kinds.add(s.spot + s.time); was = s; }
assert.equal(kinds.size, 9); assert.equal(today({ daily: { day: '2020-01-01', left: 0 } }).left, 12);
const now = Date.now(), good = { name: ' Sian ', oz: 148, lure: 'soft', spot: 'bridge', day: dayOf(now) };
assert.equal(validEntry(good).name, 'Sian'); assert.equal(cleanName('<b>Siân  O\'Neill!'), "bSiân O'Neill"); assert(isRude('sh1t') && !isRude('Penny'));
for (const bad of [null, {}, { ...good, oz: 400 }, { ...good, oz: 40.5 }, { ...good, name: '' }, { ...good, lure: 'maggot' }, { ...good, day: '2020-01-01' }, { ...good, day: 'x' }, { ...good, scenario: 'loch' }, { ...good, scenario: '' }]) assert.equal(validEntry(bad), null);
assert.equal(validEntry(good).scenario, 'menai');

const open = db => new Board({ storage: { sql: { exec(q, ...a) { if (!a.length && /CREATE/.test(q)) { db.exec(q); return; } const r = db.prepare(q).all(...a); return { toArray: () => r, one: () => r[0] }; } } } }, {});
const b = open(new DatabaseSync(':memory:')), env = { ORIGINS: 'https://benselby2a.github.io', ADMIN: 'k', BOARD: { idFromName: () => 0, get: () => b } };
const ask = async (method, body, headers = {}, q = `?day=${good.day}`) => { const r = await worker.fetch(new Request('https://x/scores' + q, { method, body: body && JSON.stringify(body), headers: { Origin: env.ORIGINS, 'CF-Connecting-IP': body?.name || 'a', ...headers } }), env); return { status: r.status, data: await r.json(), cors: r.headers.get('Access-Control-Allow-Origin') }; };
const A = 'a'.repeat(32), B = 'b'.repeat(32);
assert.deepEqual((await ask('POST', { ...good, device: A })).data, { ok: true, rank: 1 }); assert.equal((await ask('POST', { ...good, name: 'Huw', oz: 200, device: B })).data.rank, 1);
assert.equal((await ask('POST', { ...good, oz: 90, device: A })).data.rank, 2); assert.equal((await ask('POST', { ...good, day: null, device: A })).data.rank, 1);
const taken = await ask('POST', { ...good, name: 'sian', device: B }); assert.equal(taken.status, 409); assert.equal(taken.data.suggestion, 'sian2');
const t = await ask('GET'); assert.deepEqual(t.data.day.map(r => [r.name, r.oz]), [['Huw', 200], ['Sian', 148]]); assert.equal(t.data.all.length, 1); assert.equal(t.cors, env.ORIGINS);
assert.deepEqual([t.data.places.menai.name, t.data.places.menai.oz, t.data.all[0].scenario], ['Huw', 200, 'menai']); assert(t.data.places.menai.ts >= now);
assert.equal((await ask('POST', { ...good, device: A }, { Origin: 'https://evil.test' })).status, 403); assert.equal((await ask('POST', { ...good, oz: 999, device: A })).status, 422); assert.equal((await ask('POST', { ...good, device: 'x' })).status, 422);
assert.equal((await ask('DELETE', null, {}, '?name=Huw')).status, 403); await ask('DELETE', null, { Authorization: 'Bearer k' }, '?name=Huw'); const less = (await ask('GET')).data; assert.equal(less.day.length, 1); assert.equal(less.places.menai.name, 'Sian', 'the next biggest takes over');
let last; for (let i = 0; i < 12; i++) last = await ask('POST', { ...good, device: A }); assert.equal(last.status, 429);

// a second place: its own biggest, even from somebody who has done better elsewhere
SCENARIOS.push({ id: 'loch', name: 'Loch' }); const two = open(new DatabaseSync(':memory:')), put = (name, oz, scenario) => two.add(validEntry({ ...good, name, oz, scenario, day: null }), name, name, now);
put('Sian', 150, 'menai'); put('Sian', 60, 'loch'); put('Huw', 40, 'loch'); assert.deepEqual(two.tables('').all.map(r => r.oz), [150, 40]); assert.deepEqual(Object.values(two.tables('').places).map(r => [r.name, r.oz]), [['Sian', 150], ['Sian', 60]]);
// a database from before there were places is brought up to date, once
const old = new DatabaseSync(':memory:'); old.exec("CREATE TABLE best (key TEXT, day TEXT, name TEXT, oz INTEGER, lure TEXT, spot TEXT, ts INTEGER, PRIMARY KEY (key, day)); INSERT INTO best VALUES ('sian', '', 'Sian', 148, 'soft', 'bridge', 5), ('sian', '2026-01-01', 'Sian', 90, 'soft', 'bridge', 5), ('huw', '', 'Huw', 99, 'shad', 'church', 6)");
for (let i = 0; i < 2; i++) { const s = open(old).tables(''); assert.deepEqual({ ...s.places.menai }, { name: 'Sian', oz: 148, lure: 'soft', spot: 'bridge', ts: 5 }); assert.equal(s.all.length, 2); assert.equal(s.all[0].scenario, 'menai'); }

// the browser's side: what is kept to send, place by place
const store = { 'menai-board': JSON.stringify({ device: A, name: 'Sian', sent: { all: 100 }, waiting: [] }) }, sent = []; globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
globalThis.fetch = async (u, o) => { if (o.body) sent.push(JSON.parse(o.body)); return { status: 200, json: async () => o.body ? { ok: true, rank: 3 } : { day: [], all: [], places: {} } }; };
const mine = createBoard('https://x'), fish = { w: 5, lure: 'soft', spot: 'bridge' };
assert.equal(mine.add(fish), false, 'less than the old best'); mine.add({ ...fish, scenario: 'loch' }); mine.add({ ...fish, w: 4, scenario: 'loch' }); assert.equal(mine.waiting, 1);
assert.deepEqual((await mine.send()).rank, {}, 'a best for the place, not of all time'); assert.deepEqual([sent[0].scenario, sent[0].oz], ['loch', 80]);
mine.add({ ...fish, w: 9, day: dayOf() }); assert.equal(mine.waiting, 2); assert.deepEqual((await mine.send()).rank, { day: 3, all: 3 }); assert(sent.slice(1).every(e => e.scenario === 'menai')); assert.equal(mine.waiting, 0);
console.log('board: ok');

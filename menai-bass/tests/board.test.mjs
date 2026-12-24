// node tests/board.test.mjs : the swim of the day, what the score board lets on, and the server itself with a real database behind it
import assert from 'node:assert'; import { DatabaseSync } from 'node:sqlite'; import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent("export async function resolve(s, c, n) { return s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }', shortCircuit: true } : n(s, c); }"));
const { swimOf, dayOf, today, SKIES } = await import('../js/daily.js'), { validEntry, cleanName, isRude } = await import('../js/boardrules.js');
const { default: worker, Board } = await import('../server/worker.js');
const kinds = new Set(); let was;
for (let i = 0; i < 200; i++) { const d = dayOf(Date.UTC(2026, 0, 1 + i)), s = swimOf(d); assert.deepEqual(s, swimOf(d)); assert(SKIES[s.time].includes(s.weather)); assert(!was || was.spot !== s.spot); kinds.add(s.spot + s.time); was = s; }
assert.equal(kinds.size, 9); assert.equal(today({ daily: { day: '2020-01-01', left: 0 } }).left, 12);
const now = Date.now(), good = { name: ' Sian ', oz: 148, lure: 'soft', spot: 'bridge', day: dayOf(now) };
assert.equal(validEntry(good).name, 'Sian'); assert.equal(cleanName('<b>Siân  O\'Neill!'), "bSiân O'Neill"); assert(isRude('sh1t') && !isRude('Penny'));
for (const bad of [null, {}, { ...good, oz: 400 }, { ...good, oz: 40.5 }, { ...good, name: '' }, { ...good, lure: 'maggot' }, { ...good, day: '2020-01-01' }, { ...good, day: 'x' }]) assert.equal(validEntry(bad), null);

const db = new DatabaseSync(':memory:'), exec = (q, ...a) => { if (!a.length && /CREATE/.test(q)) { db.exec(q); return; } const r = db.prepare(q).all(...a); return { toArray: () => r, one: () => r[0] }; };
const b = new Board({ storage: { sql: { exec } } }, {}), env = { ORIGINS: 'https://benselby2a.github.io', ADMIN: 'k', BOARD: { idFromName: () => 0, get: () => b } };
const ask = async (method, body, headers = {}, q = `?day=${good.day}`) => { const r = await worker.fetch(new Request('https://x/scores' + q, { method, body: body && JSON.stringify(body), headers: { Origin: env.ORIGINS, 'CF-Connecting-IP': body?.name || 'a', ...headers } }), env); return { status: r.status, data: await r.json(), cors: r.headers.get('Access-Control-Allow-Origin') }; };
const A = 'a'.repeat(32), B = 'b'.repeat(32);
assert.deepEqual((await ask('POST', { ...good, device: A })).data, { ok: true, rank: 1 }); assert.equal((await ask('POST', { ...good, name: 'Huw', oz: 200, device: B })).data.rank, 1);
assert.equal((await ask('POST', { ...good, oz: 90, device: A })).data.rank, 2); assert.equal((await ask('POST', { ...good, day: null, device: A })).data.rank, 1);
const taken = await ask('POST', { ...good, name: 'sian', device: B }); assert.equal(taken.status, 409); assert.equal(taken.data.suggestion, 'sian2');
const t = await ask('GET'); assert.deepEqual(t.data.day.map(r => [r.name, r.oz]), [['Huw', 200], ['Sian', 148]]); assert.equal(t.data.all.length, 1); assert.equal(t.cors, env.ORIGINS);
assert.equal((await ask('POST', { ...good, device: A }, { Origin: 'https://evil.test' })).status, 403); assert.equal((await ask('POST', { ...good, oz: 999, device: A })).status, 422); assert.equal((await ask('POST', { ...good, device: 'x' })).status, 422);
assert.equal((await ask('DELETE', null, {}, '?name=Huw')).status, 403); await ask('DELETE', null, { Authorization: 'Bearer k' }, '?name=Huw'); assert.equal((await ask('GET')).data.day.length, 1);
let last; for (let i = 0; i < 12; i++) last = await ask('POST', { ...good, device: A }); assert.equal(last.status, 429);
console.log('board: ok');

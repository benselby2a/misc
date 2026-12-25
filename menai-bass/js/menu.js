// The main menu and what opens from it: the swim of the day, high scores, your name for the board, the day's result, and the toast of who is winning.
import { T } from './text.js';
import { ICONS } from './icons.js';
import { SCENARIOS } from './scenarios.js';

const M = T.menu, SHOWS = 5200;      // how long each line of the toast stays up, in ms
export function createMenu({ root, layer, emit, open, close, esc, lbText, rankBar, setMode, byKeys }) {
  const $ = q => root.querySelector(q), oz = n => lbText(n / 16); let turning = 0, tab = 'day', board = null, line = 0;
  const lead = (rows, key) => rows?.[0] && { what: M[key], name: rows[0].name, oz: rows[0].oz };
  // the lines of the toast: the board's leaders, or your own best while there is no board to be had
  function lines(o) {
    const t = o.tables; if (t) return [lead(t.day, 'topDay') || { what: M.topDay, none: M.nobody }, lead(t.all, 'topAll')].filter(Boolean);
    return [o.today.best && { what: M.yourDay, oz: Math.round(o.today.best * 16) }, o.best && { what: M.yourAll, oz: Math.round(o.best * 16) }].filter(Boolean);
  }
  function toast() {
    const el = $('.title .toast'); clearInterval(turning); if (!el) return;
    const all = lines(board); el.hidden = !all.length; if (!all.length) return;
    const show = () => { const l = all[line++ % all.length]; el.innerHTML = `${ICONS.cup}<span><small>${l.what}</small><b>${l.none || `${l.name ? esc(l.name) + ', ' : ''}${oz(l.oz)}`}</b></span>`; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); };
    line = 0; show(); if (all.length > 1) turning = setInterval(() => ($('.title .toast') ? show() : clearInterval(turning)), SHOWS);
  }
  const where = r => [T.lureNames[r.lure], T.spotNames[r.spot]].filter(Boolean).join(', '), date = ts => new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const table = (rows, me) => rows.length ? `<ol class="board">${rows.map((r, i) => `<li class="${r.name === me ? 'me' : ''} ${r.oz >= 128 ? 'big' : ''}"><i>${i + 1}</i><b>${esc(r.name)}</b><span>${oz(r.oz)}</span><small>${esc(where(r))}</small></li>`).join('')}</ol>` : `<p class="empty">${M.nobody}</p>`;
  // the biggest from each place: the board's, or yours if it is bigger or there is no board to be had
  function places(top, own = {}, me) {
    return `<ul class="places">${SCENARIOS.map(s => {
      const r = top?.[s.id], mine = Math.round((own[s.id] || 0) * 16), yours = mine > (r?.oz || 0), n = yours ? mine : r?.oz, holds = yours || r?.name === me;
      const words = !n ? [top ? M.placeNone : M.placeNoneYours] : yours ? [top && M.notUp] : [[where(r), r.ts && date(r.ts)].filter(Boolean).join(', '), mine && !holds && M.yours(oz(mine))];
      return `<li class="${n && holds ? 'me' : ''} ${n >= 128 ? 'big' : ''}"><h3>${esc(s.name)}</h3>${n ? `<b>${yours ? M.you : esc(r.name)}</b><span>${oz(n)}</span>` : ''}${words.filter(Boolean).map(w => `<small>${esc(w)}</small>`).join('')}</li>`;
    }).join('')}</ul>`;
  }

  const menu = {
    // o: { swim: { name, time, weather, casts }, today: { left, best }, best, rank, tutored, tables, name }
    show(o) {
      board = o; setMode('title'); $('.title')?.remove();
      const asks = typeof globalThis.DeviceMotionEvent?.requestPermission === 'function' && !byKeys(), d = o.today, over = d.left <= 0, begun = d.left < o.swim.casts;
      const learn = o.tutored ? `<button class="again" data-go="teach">${M.again}</button>` : `<button class="main lead" data-go="teach">${ICONS.help}<span>${M.learnFirst}</span></button>`, fish = `<button class="${o.tutored ? 'main lead' : 'how'}" data-go="free">${o.tutored ? ICONS.fish : ''}<span>${T.go}</span></button>`;
      layer.insertAdjacentHTML('beforeend', `<section class="title"><div class="name"><button class="toast" data-go="scores" hidden></button><h1>${T.name}</h1><p>${T.strap}</p></div>
        <nav class="setup" aria-label="${M.name}">${o.tutored ? fish : learn}
          <button class="swim" data-go="${over ? 'scores' : 'daily'}"><span class="when">${ICONS[o.swim.time]}<small>${M.swim}</small></span><b>${esc(o.swim.name)}</b>
            <span class="sky">${M.skies[o.swim.time][o.swim.weather]}</span><em>${over ? M.over(d.best ? lbText(d.best) : '') : begun ? M.left(d.left, d.best ? lbText(d.best) : '') : M.rule(o.swim.casts)}</em></button>
          ${o.tutored ? '' : fish}
          <div class="tiles"><button class="tile" data-go="scores">${ICONS.cup}<span>${M.scores}</span></button><button class="tile" data-go="log">${ICONS.log}<span>${T.log}</span></button></div>${o.tutored ? learn : ''}
          ${o.best ? `<div class="standing">${rankBar(o.rank)}</div>` : ''}${asks ? `<p class="ask">${T.motion}</p>` : ''}</nav></section>`);
      root.querySelectorAll('.title [data-go]').forEach(b => { b.onclick = () => {
        const go = b.dataset.go;       // these run inside the tap, so sound and motion can be asked for in them
        if (go === 'free') menu.times(); else if (go === 'scores') emit('scores'); else if (go === 'log') emit('log'); else emit('start', { mode: go });
      }; });
      toast();
    },
    hide() { clearInterval(turning); $('.title')?.remove(); },
    // the board has answered
    fresh(tables, name) { if (board) { board.tables = tables; board.name = name; } if ($('.title')) toast(); },
    times() {
      open('times', T.when, `<div class="choices">${T.times.map(t => `<button class="choice" data-time="${t.id}"><span class="pic">${ICONS[t.id]}</span><span class="words"><b>${t.name}</b><small>${t.tide}</small></span></button>`).join('')}</div>`);
      layer.querySelectorAll('[data-time]').forEach(b => { b.onclick = () => { const time = b.dataset.time; close(); emit('start', { mode: 'free', time }); }; });
    },
    // o: { tables, name, today, best, places (your best at each, lb), waiting }
    scores(o) {
      const draw = () => {
        const t = o.tables, byPlace = tab === 'place', top = t?.places, got = byPlace ? top : t, mine = tab === 'day' ? o.today.best : o.best;
        open('scores', M.scores, `<div class="tabs" role="tablist">${['day', 'all', 'place'].map(k => `<button role="tab" aria-selected="${k === tab}" data-tab="${k}">${M.tabs[k]}</button>`).join('')}</div>
          ${byPlace ? places(top, o.places, o.name) : `<p class="mine">${mine ? M.yours(lbText(mine)) : M.yoursNone}</p>`}${got ? (byPlace ? '' : table(t[tab], o.name)) : `<p class="empty">${o.waiting ? M.loading : M.offline}</p>`}
          ${t && !o.name && mine ? `<button class="main" data-join>${M.join}</button>` : ''}<p class="note">${byPlace ? M.placeRule : M.dayRule}</p>`);
        layer.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { tab = b.dataset.tab; draw(); }; });
        const j = layer.querySelector('[data-join]'); if (j) j.onclick = () => menu.askName('');
      };
      if (o.tab) tab = o.tab; draw(); menu.redraw = x => { if (root.dataset.modal === 'scores') { Object.assign(o, x, { waiting: false }); draw(); } };
    },
    redraw() {},
    // taken: a free name to suggest because theirs has gone
    askName(taken) {
      open('name', M.nameTitle, `<form><p>${taken ? M.taken : M.nameWhy}</p><input name="n" maxlength="14" autocomplete="nickname" autocapitalize="words" spellcheck="false" aria-label="${M.nameTitle}" value="${esc(taken)}"><p class="wrong" role="alert"></p><button class="main">${M.join}</button><button type="button" class="how" data-close>${M.later}</button></form>`);
      const f = layer.querySelector('form'); f.onsubmit = e => { e.preventDefault(); emit('name', f.n.value, s => { f.querySelector('.wrong').textContent = s; }); };
      for (const n of ['keydown', 'keyup']) f.addEventListener(n, e => { if (e.key !== 'Escape') e.stopPropagation(); });
      if (byKeys()) f.n.focus();
    },
    // the day's casts are used up. o: { best, title, swim, day }
    result(o) {
      open('result', M.done, `<p class="swimname">${esc(o.swim.name)}. ${M.skies[o.swim.time][o.swim.weather]}</p><p class="weight">${o.best ? lbText(o.best) : M.blank}</p><p class="place" data-place>${o.best ? esc(o.title) : M.blankMore}</p>
        ${o.best && o.join ? `<button class="main" data-join>${M.join}</button>` : ''}${o.best ? `<button class="${o.join ? 'how' : 'main'}" data-share>${M.share}</button>` : ''}<button class="how" data-close>${M.back}</button><p class="note">${M.tomorrow}</p>`);
      const j = layer.querySelector('[data-join]'); if (j) j.onclick = () => menu.askName('');
      const b = layer.querySelector('[data-share]'), said = M.shareText(o);
      if (b) b.onclick = async () => { try { if (navigator.share) await navigator.share({ text: said, url: location.origin + location.pathname }); else { await navigator.clipboard.writeText(`${said} ${location.origin}${location.pathname}`); b.textContent = M.copied; } } catch { /* they thought better of it */ } };
    },
    place(rank) { const el = layer.querySelector('[data-place]'); if (el && rank) el.textContent = M.placed(rank); },
  };
  return menu;
}

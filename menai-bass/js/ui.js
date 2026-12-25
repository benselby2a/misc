// The interface: title, readouts, control faces, cards and panels. It draws; js/input.js listens to the controls.
import { T } from './text.js';
import { ICONS, LURE_PICS, REEL } from './icons.js';
import { MIN_CM, LUNKER } from './ranks.js';
import { createMenu } from './menu.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp01 = v => Math.min(1, Math.max(0, +v || 0));
export function pounds(lb) {
  const oz = Math.round(lb * 16);
  return { lb: Math.floor(oz / 16), oz: oz % 16, kg: (lb * .45359237).toFixed(2) };
}
const lbText = lb => { const w = pounds(lb); return `${w.lb} lb ${w.oz} oz`; };
const cm = len => Math.round(len < 3 ? len * 100 : len);       // metres in, but centimetres are understood too

// a shallow arc, 0..1 from left to right, with coloured stretches and a needle
const HALF = 39.46, ARC = 'M14 52A166.8 166.8 0 0 1 226 52';
const arc = (id, parts) => `<svg class="arc" viewBox="0 0 240 62" aria-hidden="true"><path d="${ARC}" class="bed"/>
  ${parts.map(([from, to, cls]) => `<path d="${ARC}" pathLength="100" class="${cls}" stroke-dasharray="0 ${from} ${to - from} 200"/>`).join('')}
  <g id="${id}"><path d="M120 1V28" class="needleback"/><path d="M120 2V27" class="needle"/></g></svg>`;
const point = (el, v) => el.setAttribute('transform', `rotate(${(-HALF + 2 * HALF * clamp01(v)).toFixed(2)} 120 180.8)`);

// a hook for Strike, and what is engraved on the cast pad
const HOOK = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="15" cy="4.2" r="1.9"/><path d="M15 6.2V15a4.7 4.7 0 0 1-9.4 0v-3.6L9 14.6"/></svg>';
const DIAL = '<svg class="dial" viewBox="0 0 168 168" aria-hidden="true"><circle class="knurl" cx="84" cy="84" r="77"/><rect class="groove" x="57" y="10" width="54" height="148" rx="27"/></svg>';

const SHOW = {      // which parts are out in which mode
  hud: 'aim cast retrieve fight land', bag: 'aim', arrows: 'aim', pad: 'aim', ring: 'aim',
  reel: 'retrieve strike fight', twitch: 'retrieve', strike: 'retrieve strike', cue: 'strike',
  interest: 'retrieve', tension: 'fight', power: 'aim',
};

export function createUI(root) {
  const L = T.arrows, K = T.keys, ears = {};
  const emit = (n, ...a) => (ears[n] || []).forEach(f => f(...a));
  const icon = (name, words, cls = '', attr = `data-button="${name}"`) => `<button class="icon ${cls}" ${attr} aria-label="${words}" title="${words}">${ICONS[name]}</button>`;
  root.innerHTML = `
  <div class="edge" aria-hidden="true"></div>
  <div class="hud" data-part="hud">
    <button class="lurechip" data-part="bag" data-button="lures" aria-label="${T.changeLure}"><span class="pic"></span><span class="name"></span></button>
    <div class="icons">
      ${icon('spots', T.buttons.spots).replace('<button', '<button data-part="bag"')}${icon('menu', T.buttons.menu, 'home').replace('</button>', `<span>${T.buttons.home}</span></button>`)}
      ${icon('sound', T.soundOn)}${icon('help', T.buttons.help, '', 'data-help')}
    </div>
  </div>
  <div class="casts" hidden></div>
  <div class="ring" data-part="ring" aria-live="off"></div>
  <div class="message" role="status"><b></b><span></span></div>
  <div class="cue" data-part="cue" role="alert"><b>${T.strikeNow}</b></div>
  <div class="middle">
    <button class="hint" hidden><span></span><i>${T.dismiss}</i></button>
    <div class="slot power" data-part="power" role="img" aria-label="${T.power.name}" hidden>${arc('needle-power', [[38, 62, 'good']])}<em></em></div>
    <div class="slot interest" data-part="interest">${ICONS.fish}<div><p></p><small class="what">${T.interestName}</small><div class="bar"><i></i></div><div class="far"><span></span><b></b></div></div></div>
    <div class="slot tension" data-part="tension" role="meter" aria-label="${T.line}" aria-valuemin="0" aria-valuemax="100">
      ${arc('needle-tension', [[13, 68, 'good'], [68.8, 85, 'warn'], [85.8, 100, 'bad']])}<em></em>
      <div class="stamina"><span>${T.fish}</span><div class="bar"><i></i></div></div><span class="out"></span></div>
  </div>
  <div class="left">
    <div class="arrows" data-part="arrows" role="group" aria-label="${T.aimGroup}">
      ${['up', 'left', 'right', 'down'].map(d => `<button data-ctl="${d}" class="go-${d}" aria-label="${L[d]}">${ICONS[d]}</button>`).join('')}</div>
    <button class="round strike" data-part="strike" data-ctl="strike">${HOOK}<span>${T.strike}</span><kbd>${K.strike}</kbd></button>
    <div class="twitches" data-part="twitch" role="group" aria-label="${T.twitch}">${['left', 'right'].map(d => `<button class="round twitch to-${d}" data-ctl="twitch-${d}" aria-label="${T.twitchTo[d]}">${ICONS[d]}<span>${T.twitch}</span></button>`).join('')}</div>
  </div>
  <div class="right">
    <button class="pad" data-part="pad" data-ctl="pad" aria-label="${T.padName}">${DIAL}<i class="up">${ICONS.up}</i>
      <span class="thumb"><b class="idle">${T.cast}</b><b class="flick">${T.castHeld}</b><kbd>${K.cast}</kbd></span><i class="down">${ICONS.down}</i></button>
    <button class="reel" data-part="reel" data-ctl="reel" aria-label="${T.reelName}">${REEL}<span>${T.hold}</span><kbd>${K.reel}</kbd></button>
  </div>
  <div class="here" aria-hidden="true" hidden>${ICONS.down}</div>
  <section class="teach" role="status" hidden><header><small></small><button data-skip></button></header><div class="say"><i class="phone" aria-hidden="true"></i><div><h2></h2><p></p></div></div><button class="main" data-skip>${T.teach.start}</button></section>
  <div class="layer"></div>`;
  const $ = q => root.querySelector(q), layer = $('.layer'), hint = $('.hint'), parts = [...root.querySelectorAll('[data-part]')];
  const needles = { power: $('#needle-power'), tension: $('#needle-tension') };
  const text = (el, s) => { if (el.textContent !== s) el.textContent = s; };
  const last = {};
  const set = (key, v, fn) => { if (last[key] !== v) { last[key] = v; fn(v); } };   // touch the page only when something changed
  let mode = 'title', soundOn = true, panel = null, back = null, msgTimer = 0;
  const under = [$('.hud'), $('.left'), $('.right'), $('.middle')];

  // ---- hints: each once ever, one at a time ----
  let seen = {}, waiting = [], hintKey = null, hintTimer = 0;
  try { seen = JSON.parse(localStorage.getItem('menai-hints')) || {}; } catch { /* private browsing */ }
  const byKeys = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
  const words = h => byKeys() ? h.keys : (root.dataset.motion && h.motion) || h.touch;
  function showHint(s, key = null) {
    clearTimeout(hintTimer); hintKey = key;
    hint.hidden = !s;
    if (s) { text(hint.firstElementChild, s); hintTimer = setTimeout(hideHint, key ? 14000 : 7000); }
  }
  function hideHint() {
    clearTimeout(hintTimer); hint.hidden = true;
    if (hintKey) { seen[hintKey] = 1; try { localStorage.setItem('menai-hints', JSON.stringify(seen)); } catch { /* as above */ } }
    hintKey = null; setTimeout(nextHint, 900);
  }
  function nextHint() {
    if (!hint.hidden || panel || root.dataset.teach) return;
    const key = waiting.shift();
    if (key) { if (seen[key]) nextHint(); else showHint(words(T.hints[key]), key); }
  }
  const HINTS = { aim: ['aim', 'cast'], retrieve: ['wind', 'twitch'], fight: ['fight', 'lean'] };
  hint.addEventListener('click', hideHint);

  // ---- panels ----
  function open(name, title, body, { wide } = {}) {
    if (panel) close(true); else back = document.activeElement;
    panel = name; root.dataset.modal = name;
    layer.insertAdjacentHTML('beforeend', `<div class="scrim"><section class="panel ${name} ${wide ? 'wide' : ''}" role="dialog" tabindex="-1" aria-modal="true" aria-label="${title}">
      <header><h2>${title}</h2><button class="icon" data-close aria-label="${T.close}">${ICONS.close}</button></header><div class="scroll" tabindex="-1">${body}</div></section></div>`);
    under.forEach(e => { e.inert = true; });
    layer.querySelector('.panel').focus({ preventScroll: true });
    emit('panel', true);
  }
  function close(swapping) {
    if (!panel) return;
    panel = null; layer.querySelector('.scrim')?.remove();
    if (swapping === true) return;
    delete root.dataset.modal; under.forEach(e => { e.inert = false; });
    if (back?.isConnected && back.matches?.(':focus-visible')) back.focus({ preventScroll: true });
    emit('panel', false); nextHint();
  }
  layer.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target.classList.contains('scrim')) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && panel) { e.preventDefault(); close(); } });
  const choices = (list, current, row, name) => list.map(o => `<button class="choice ${o.id === current ? 'on' : ''}" data-id="${esc(o.id)}" ${o.id === current ? 'aria-current="true"' : ''}>${row(o)}</button>`).join('');
  const choose = event => layer.querySelectorAll('[data-id]').forEach(b => { b.onclick = () => { const id = b.dataset.id; close(); emit(event, id); }; });
  const idOf = v => v && typeof v === 'object' ? v.id : v;

  function showHelp() {
    const keys = byKeys(), list = keys ? T.helpKeys : T.helpTouch;
    open('help', T.help, `<dl>${list.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${mode === 'aim' ? `<button class="how" data-teach-me>${T.teach.again}</button>` : ''}<p>${T.helpSpots}</p><div class="safety"><h3>${T.helpReal}</h3><p>${T.safety}</p></div>`, { wide: true });
  }
  root.addEventListener('click', e => {
    if (e.target.closest('[data-help]')) showHelp();
    if (e.target.closest('[data-skip]')) emit('skip');
    if (e.target.closest('[data-teach-me]')) emit('teach');
  });

  // a bar from this rank to the next. r: { name, next, at, part }
  const rankBar = r => !r ? '' : `<div class="rank"><p><b>${esc(r.name)}</b>${r.at ? `<span>${T.next(r.next, r.at < 1 ? 0 : r.at)}</span>` : ''}</p><i><em style="width:${Math.round(r.part * 100)}%"></em></i></div>`;
  const ui = {
    on(n, fn) { (ears[n] ||= []).push(fn); return ui; },
    get mode() { return mode; },
    get open() { return !!panel; },
    setMode(m) {
      if (m === 'bite') m = 'strike';
      const was = mode; mode = m; root.dataset.mode = m;
      parts.forEach(p => p.classList.toggle('on', SHOW[p.dataset.part].split(' ').includes(m)));
      if (m !== 'title') $('.title')?.remove();
      if (m !== 'catch') $('.card')?.remove();
      if (m !== 'fight') root.style.setProperty('--strain', 0);
      if (m !== 'aim') ui.power(null);
      if (m === was) return;
      // a hint about something that is over is only in the way
      if (hintKey && !(HINTS[m] || []).includes(hintKey)) { hint.hidden = true; clearTimeout(hintTimer); if (m !== 'strike') seen[hintKey] = 1; hintKey = null; }
      waiting = (HINTS[m] || []).filter(k => !seen[k]);
      if (waiting.length) setTimeout(nextHint, m === 'fight' ? 600 : 1200);
    },
    message(big, small = '', secs = 2.6) {
      if (root.dataset.teach) big = small = '';
      const el = $('.message'); clearTimeout(msgTimer);
      if (!big && !small) return el.classList.remove('on');
      text(el.firstElementChild, big || ''); text(el.lastElementChild, small || ''); el.classList.add('on');
      if (secs) msgTimer = setTimeout(() => el.classList.remove('on'), secs * 1000);
    },
    hint(s) { if (!root.dataset.teach || !s) showHint(s || ''); },
    // the tutorial's card. step: a key of T.teach.steps, or null to put it away
    teach(step, n) {
      const el = $('.teach'), was = root.dataset.teach; el.hidden = !step; ui.here(null);
      if (!step) { delete root.dataset.teach; if (was) for (const m of Object.values(HINTS)) for (const k of m) seen[k] = 1; try { localStorage.setItem('menai-hints', JSON.stringify(seen)); } catch { /* fine */ } return; }
      root.dataset.teach = step; hint.hidden = true; ui.message('');
      const s = T.teach.steps[step], last = step === 'done';
      text(el.querySelector('small'), last ? '' : T.teach.count(Math.min(n, 6))); text(el.querySelector('header button'), last ? '' : T.teach.skip);
      text(el.querySelector('h2'), s.title); text(el.querySelector('p'), words(s)); el.querySelector('.main').hidden = !last;
      root.classList.toggle('tilting', !byKeys() && !!root.dataset.motion && !!s.motion);
      el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    },
    // during the fight the words follow the fish. key: a key of T.teach.fight; how: also say how to lean
    teachLine(key, how) {
      const f = T.teach.fight[key], el = $('.teach'); root.dataset.fight = key;
      text(el.querySelector('h2'), f); text(el.querySelector('p'), words(key === 'wind' ? T.teach.steps.fight : key === 'stop' ? T.teach.stop : T.teach.lean));
    },
    here(at) { const el = $('.here'); el.hidden = !at; if (at) el.style.transform = `translate(${Math.round(Math.min(root.clientWidth - 26, Math.max(26, at[0])))}px,${Math.round(at[1])}px)`; },
    // a running word of advice in a fight, with nothing to dismiss
    coach(s) { if (root.dataset.coach !== s) { root.dataset.coach = s; showHint(s || ''); hint.classList.toggle('coach', !!s); } },
    forgetHints() { seen = {}; try { localStorage.removeItem('menai-hints'); } catch { /* fine */ } },
    ringLabel(s, x, y) {          // x, y (optional): where the ring is on the screen, in CSS pixels
      const el = $('.ring'); set('ring', s || '', v => { text(el, v); el.classList.toggle('empty', !v); });
      if (x === undefined) return set('ringat', '', () => { el.style.transform = ''; el.classList.remove('free'); });
      const w = root.clientWidth, h = root.clientHeight;
      const px = Math.round(Math.min(w - 100, Math.max(100, x))), py = Math.round(Math.min(h - 60, Math.max(104, y)));
      set('ringat', px + ',' + py, () => { el.classList.add('free'); el.style.transform = `translate(${px}px,${py}px) translate(-50%,-100%)`; });
    },
    power(v) {
      const none = v === null || v === undefined, el = $('.power'); el.hidden = none;
      if (none) return;
      point(needles.power, v); text(el.querySelector('em'), v < .38 ? T.power.soft : v > .62 ? T.power.hard : T.power.good);
    },
    tension(v, stamina = 1) {
      v = clamp01(v); point(needles.tension, v);
      const zone = v < .13 ? 'slack' : v < .68 ? 'good' : v < .855 ? 'high' : 'over', el = $('.tension');
      set('zone', zone, () => { el.dataset.zone = zone; text(el.querySelector('em'), T.tension[zone]); });
      set('strain', Math.round(clamp01((v - .62) / .3) * 20) / 20, s => root.style.setProperty('--strain', s));
      set('tens', Math.round(v * 20) * 5, n => el.setAttribute('aria-valuenow', n));
      set('stam', Math.round(clamp01(stamina) * 100), n => { el.querySelector('.stamina i').style.transform = `scaleX(${n / 100})`; });
    },
    interest(v, advice) {
      const el = $('.interest'), n = Math.round(clamp01(v) * 50) / 50;
      set('int', n, () => { el.style.setProperty('--keen', n); el.classList.toggle('hot', n > .7); });
      set('adv', advice && advice !== 'good' ? T.advice[advice] : n > .7 ? T.keen : n > .08 ? T.interested : T.advice.good, s => text(el.querySelector('p'), s));
    },
    // feet: how far the cast went, and what is left to wind
    far(cast, left) { set('cast', cast, n => text($('.far span'), T.castOf(n))); set('left', left, n => text($('.far b'), T.toGo(n))); },
    fishOut(left) { set('out', left, n => text($('.tension .out'), T.fishOut(n))); },
    // which way to twitch to get off a snag: -1 left, 1 right, 0 not snagged
    snag(way) { set('snag', way || 0, v => { root.dataset.snag = v < 0 ? 'left' : v > 0 ? 'right' : ''; }); },
    setLure(l) {
      const id = idOf(l); if (l?.name) ui.lureName = l.name;
      $('.lurechip .pic').innerHTML = LURE_PICS[id]?.() || ''; text($('.lurechip .name'), l?.name || '');
      $('.lurechip').setAttribute('aria-label', `${T.changeLure}${l?.name ? ': ' + l.name : ''}`);
    },
    setSound(on) {
      soundOn = !!on; const b = $('[data-button=sound]'), s = on ? T.soundOn : T.soundOff;
      b.innerHTML = on ? ICONS.sound : ICONS.mute; b.setAttribute('aria-label', s); b.title = s;
    },
    showLures(list, current) {
      open('lures', T.lures, choices(list, idOf(current), l => `<span class="pic">${LURE_PICS[l.id]?.() || ''}</span><span class="words"><b>${esc(l.name)}</b><small>${esc(l.tip)}</small><span class="bars">${Object.entries(T.strengths).map(([k, n]) => `<span role="img" aria-label="${T.outOf(l[k], n)}"><i>${n}</i><u>${'<s></s>'.repeat(l[k])}${'<s class="no"></s>'.repeat(5 - l[k])}</u></span>`).join('')}</span><small class="work">${esc(l.how || '')}</small></span>`));
      choose('lure');
    },
    // before each trip: where, with what, and how. o: from advise() in game.js
    showTips(o) {
      const M = T.tips, row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
      open('tips', M.title, `<p class="when">${esc(o.place)}. ${esc(o.when)}</p><dl>${row(M.where, esc(o.where) + (o.named ? ' <b>' + esc(M.named(o.named)) + '</b>' : ''))}${row(M.lure, `<span class="hotlure"><span class="pic">${LURE_PICS[o.lure.id]?.() || ''}</span><b>${esc(o.lure.name)}</b></span>${esc(o.how)}`)}${row(M.big, M.lean)}</dl>
        <button class="main" data-lure="${o.using ? '' : o.lure.id}">${o.using ? M.go : M.use(o.lure.name)}</button>${o.using ? '' : `<button class="how" data-lure="">${M.keep(o.keep)}</button>`}`);
      layer.querySelectorAll('.tips [data-lure]').forEach(b => { b.onclick = () => { const id = b.dataset.lure; if (id) emit('lure', id); else close(); }; });
    },
    showSpots(list, current) {
      open('spots', T.spots, choices(list, idOf(current), s => `<span class="words"><b>${esc(s.name)}</b><small>${esc(s.about)}</small>${s.id === idOf(current) ? `<em>${T.here}</em>` : ''}</span>`));
      choose('spot');
    },
    // { count, best, lunkers, last: [{ weight, length, name, lure, spot, when }] }; best is a catch or a weight
    showLog(log = {}) {
      const best = log.best?.weight ?? log.best, lastOnes = log.last || log.catches || [];
      const stat = (v, s) => `<div><b>${v}</b><span>${s}</span></div>`;
      open('log', T.log, `<div class="stats">${stat(log.count || 0, T.caught)}${stat(best ? lbText(best) : T.none, T.bestFish)}${stat(log.lunkers || 0, T.lunkers)}</div>${rankBar(log.rank)}${log.away ? `<p class="away">${T.away(lbText(log.away))}</p>` : ''}
        ${log.goals ? `<h3>${T.goals(log.goals.filter(g => g.done).length, log.goals.length)}</h3><ul class="goals">${log.goals.map(g => `<li class="${g.done ? 'done' : ''}"><i aria-label="${g.done ? T.done : T.todo}">${g.done ? '✓' : ''}</i><span><b>${esc(g.name)}</b><small>${esc(g.how)}</small></span></li>`).join('')}</ul>` : ''}
        ${log.top?.length > 1 ? `<h3>${T.top}</h3><ol class="top">${log.top.map((c, i) => `<li class="${c.weight >= LUNKER ? 'big' : ''}"><span>${i + 1}</span><b>${lbText(c.weight)}</b><small>${esc(c.name || '')}</small></li>`).join('')}</ol>` : ''}
        ${lastOnes.length ? `<h3>${T.last}</h3><ol>${lastOnes.map(c => `<li class="${c.weight >= LUNKER ? 'big' : ''}"><b>${lbText(c.weight)}</b><span>${c.length ? cm(c.length) + ' cm' : ''}</span>
          <small>${[c.name, c.lure, c.spot, c.when].filter(Boolean).map(esc).join(', ')}</small></li>`).join('')}</ol>` : `<p class="empty">${T.empty}</p>`}`);
    },
    closePanel: () => close(),
    // the picture of it is ready to send
    canPost() { const b = $('.card .post'); if (b) b.hidden = false; },
    showCatch(c) {
      $('.card')?.remove(); if (!c) return;
      const w = pounds(c.weight), n = cm(c.length), lunker = c.lunker ?? c.weight >= LUNKER;
      layer.insertAdjacentHTML('beforeend', `<section class="card ${lunker ? 'lunker' : ''} ${c.name ? 'named' : ''}" role="dialog" aria-label="${lbText(c.weight)}">
        <div class="tags">${lunker ? `<strong>${T.lunkerTag}</strong>` : ''}${c.best ? `<span>${c.by > .06 ? T.bestBy(lbText(c.by)) : T.best}</span>` : ''}${(c.goals || []).slice(0, c.best && lunker ? 1 : 2).map(g => `<span class="goal">✓ ${esc(g)}</span>`).join('')}</div>
        ${c.name || c.title ? `<h2>${esc(c.name || c.title)}</h2>` : ''}
        <p class="weight"><b>${w.lb}</b> lb <b>${w.oz}</b> oz</p>
        <p class="more">${w.kg} kg <i></i> ${n} cm</p>
        ${c.name && c.title ? `<p class="kind">${esc(c.title)}</p>` : ''}
        <p class="kind"><b>${T.bass}</b> <i>${T.latin}</i></p>
        <dl class="facts">${[[T.card.age, c.age && T.card.years(c.age)], [T.card.lure, c.lure], [T.card.spot, c.spot], [T.card.when, c.tide], [T.card.hooked, c.hooked && `${Math.round(c.hooked * 3.281)} ft`], [T.card.fight, c.fight && T.card.time(c.fight)]]
          .filter(r => r[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        ${!c.best && c.by < 0 && c.by > -1 ? `<p class="off">${T.off(lbText(-c.by))}</p>` : ''}${rankBar(c.rank)}
        ${n < MIN_CM ? `<p class="rule">${T.small}</p>` : ''}${c.fact ? `<p class="rule fact">${esc(c.fact)}</p>` : ''}
        <div class="pair"><button class="how post" data-post hidden>${ICONS.share}<span>${T.post.button}</span></button><button class="main" disabled>${T.put}</button></div></section>`);
      $('.card .post').onclick = e => emit('post', e.currentTarget);
      const b = $('.card .main');
      setTimeout(() => { b.disabled = false; if (b.isConnected && !panel && byKeys()) b.focus({ preventScroll: true }); }, lunker ? 3300 : 1700);   // so a stray strike does not throw it straight back
      const card = $('.card'), look = e => { if (!card.isConnected) return removeEventListener('pointerup', look); if (!panel && !b.disabled && !e.target.closest?.('.card, button')) card.classList.toggle('aside'); };
      addEventListener('pointerup', look);                        // tap the fish to see it without the card, and again to bring it back
      b.onclick = () => { b.disabled = true; emit('release'); };
    },
  };
  ui.menu = createMenu({ root, layer: $('.layer'), emit, open, close, esc, lbText, rankBar, setMode: m => ui.setMode(m), byKeys });
  // 'casts left' in the swim of the day, or null
  ui.casts = n => { const el = $('.casts'); el.hidden = n === null; root.classList.toggle('daily', n !== null); if (n !== null) text(el, T.menu.casts(n)); };
  root.classList.add('ui'); ui.setMode('title'); ui.setSound(true); ui.tension(0, 1); ui.interest(0); ui.ringLabel('');
  return ui;
}

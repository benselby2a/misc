// Every drawing in the interface, as SVG strings.
const line = (d, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/>${extra}</svg>`;
export const ICONS = {
  up: line('M5.5 14.5 12 8l6.5 6.5'), down: line('M5.5 9.5 12 16l6.5-6.5'), left: line('M14.5 5.5 8 12l6.5 6.5'), right: line('M9.5 5.5 16 12l-6.5 6.5'),
  spots: line('M12 21c4.6-4.8 6.8-8.3 6.8-11.3a6.8 6.8 0 1 0-13.6 0C5.2 12.7 7.4 16.2 12 21Z', '<circle cx="12" cy="9.7" r="2.4"/>'),
  log: line('M12 6.5C10 5 7 4.5 3.5 4.7v13.6c3.5-.2 6.5.3 8.5 1.8 2-1.5 5-2 8.5-1.8V4.7C17 4.5 14 5 12 6.5ZM12 6.5v13.6'),
  help: line('M9.2 9.2a2.9 2.9 0 1 1 4.3 2.6c-1 .6-1.5 1.2-1.5 2.3M12 17.3v.1', '<circle cx="12" cy="12" r="9"/>'),
  sound: line('M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.7 7.7 0 0 1 0 11'),
  mute: line('M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM16 9.5l5 5M21 9.5l-5 5'),
  cup: line('M8 4h8v5.5a4 4 0 0 1-8 0ZM8 5.5H4.8c0 3 1.2 4.8 3.4 5M16 5.5h3.2c0 3-1.2 4.8-3.4 5M12 13.5V17M8.5 20h7M9.8 20c.2-1.8 1-3 2.2-3s2 1.2 2.2 3'),
  share: line('M12 15V4M8.200 7.500 12 3.800l3.800 3.700M7 11H5.500v9h13v-9H17'),
  menu: line('M4.5 11 12 4.8 19.5 11M6.5 9.6V19h11V9.6M10 19v-5h4v5'),
  close: line('M6 6l12 12M18 6 6 18'),
  dawn: line('M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 5v4M9.8 7 12 4.8 14.2 7M4.5 11.5l1.5 1M19.5 11.5l-1.5 1'),
  midday: line('M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4', '<circle cx="12" cy="12" r="4.2"/>'),
  evening: line('M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 4.5v4M9.8 6.5 12 8.7 14.2 6.5M4.5 11.5l1.5 1M19.5 11.5l-1.5 1'),
  fish: `<svg viewBox="0 0 64 28" aria-hidden="true"><path fill="currentColor" d="M2 15C9 8 18 5 28 5l4-4 8 5c5 1 9 3 13 6l9-7c-2 6-2 12 0 18l-9-7c-7 6-16 9-26 8C16 23 8 20 2 15Z"/><circle cx="12" cy="12.5" r="1.7" fill="#10222a"/></svg>`,
};

const hook = (x, y) => `<g fill="none" stroke="#c9d3d6" stroke-width="1.3" stroke-linecap="round"><circle cx="${x}" cy="${y}" r="1.5"/><path d="M${x} ${y + 1.5}v5.5c0 3.5-4.5 3.5-4.5.4M${x} ${y + 7}c0 3.5 4.5 3.5 4.5.4"/></g>`;
const eye = (x, y, r = 2.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f2c869"/><circle cx="${x}" cy="${y}" r="${r * .5}" fill="#0f1b20"/>`;
const lure = (id, stops, body) => `<svg class="lurepic" viewBox="0 0 110 44" aria-hidden="true"><defs><linearGradient id="lg-${id}" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient></defs>${body(`url(#lg-${id})`)}</svg>`;
export const LURE_PICS = {
  shad: () => lure('shad', [[0, '#2f5f63'], [.42, '#8fc0b4'], [.62, '#f0f1e6'], [1, '#ffffff']], f =>
    `<path d="M58 11c2-6 8-7 11-2" stroke="#c9d3d6" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M20 18c14-4 28-6 38-7" stroke="#c9d3d6" stroke-width="1.2" fill="none" opacity=".5"/><path d="M6 21C12 11 28 9 44 11c20 2 34 6 46 9 4-1 8-6 13-7 4 5 4 15-1 20-4-2-8-7-13-7-14 3-30 8-48 8C22 34 10 30 6 21Z" fill="${f}"/><path d="M6 21c3-5 8-8 15-9 2 6 2 13-1 19-7-2-12-5-14-10Z" fill="#d8dedb" opacity=".75"/><circle cx="24" cy="9.500" r="2.400" fill="none" stroke="#c9d3d6" stroke-width="1.4"/><path d="M34 21c16 0 34 1 52 1" stroke="#2f5f63" stroke-width="1.6" fill="none" opacity=".45"/>${eye(15, 19, 3.2)}`),
  surface: () => lure('surface', [[0, '#7c8f97'], [.4, '#e9e4d6'], [1, '#fffdf6']], f =>
    `${hook(38, 27)}${hook(88, 25)}<path d="M6 19c4-8 18-10 40-9 26 1 46 4 56 9-10 6-30 9-56 9-22 0-36-2-40-9Z" fill="${f}"/><path d="M6 19c4-8 18-10 40-9 26 1 46 4 56 9-22-5-70-6-96 0Z" fill="#4e6670" opacity=".6"/><path d="M27 12c3 4 3 11 0 15" stroke="#c0533b" stroke-width="2.2" fill="none"/>${eye(17, 17)}`),
  minnow: () => lure('minnow', [[0, '#25505c'], [.38, '#6fa3a4'], [.6, '#e6efe9'], [1, '#f7faf5']], f =>
    `<path d="M10 24 1 35l10-1 9-8Z" fill="#cfe4e8" opacity=".65"/>${hook(40, 27)}${hook(76, 25)}<path d="M8 20c8-9 24-11 42-9 20 2 36 5 50 9-14 5-30 8-50 8-18 0-34-1-42-8Z" fill="${f}"/><path d="M34 12.5l-3 8M44 12l-3 9M54 12.3l-3 9M64 13.3l-3 7M74 15l-2.5 5" stroke="#1d3d47" stroke-width="2" opacity=".55" stroke-linecap="round"/>${eye(18, 18, 3)}`),
  metal: () => lure('metal', [[0, '#f4f8f8'], [.45, '#a9b8bd'], [.55, '#dfe7e8'], [1, '#7a8b92']], f =>
    `${hook(96, 23)}<circle cx="6" cy="21" r="3" fill="none" stroke="#c9d3d6" stroke-width="1.4"/><path d="M9 21c10-7 30-12 52-11 18 1 29 5 33 11-4 7-16 11-33 11-22 0-42-5-52-11Z" fill="${f}"/><path d="M20 20c18-6 42-8 62-3" stroke="#fff" stroke-width="2" fill="none" opacity=".8" stroke-linecap="round"/><path d="M30 26l5 2M42 27.5l5 1.5M54 28l5 .8M66 27.5l5-.2" stroke="#4a5d65" stroke-width="1.6" stroke-linecap="round"/>`),
  soft: () => lure('soft', [[0, '#5b6f45'], [.45, '#a9b48a'], [1, '#eee9d2']], f =>
    `<path d="M8 21c5-6 16-8 32-7 22 1 34 5 46 5 7 0 11-3 16-9 5 6 4 18-3 22-1-7-6-9-13-9-14 0-28 5-46 5-16 0-27-1-32-7Z" fill="${f}"/><path d="M30 15c16 0 32 4 50 5" stroke="#4a5c38" stroke-width="1.6" fill="none" opacity=".6"/><path d="M8 21c6 1 12 0 17-3 6-4 17-6 21-10" stroke="#c9d3d6" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M46 8l-1 5" stroke="#c9d3d6" stroke-width="1.5" stroke-linecap="round"/>${eye(16, 19, 2.2)}`),
};
// the reel from the side: a knurled rim, drilled spool, steel handle and a cork knob
export const REEL = `<svg viewBox="-100 -100 200 200" aria-hidden="true"><defs>
  <linearGradient id="reel-steel" x1=".2" x2=".8" y2="1"><stop offset="0" stop-color="#f4f8f8"/><stop offset=".3" stop-color="#7f8e96"/><stop offset=".52" stop-color="#dbe3e5"/><stop offset=".78" stop-color="#55646c"/><stop offset="1" stop-color="#a9b6bb"/></linearGradient>
  <linearGradient id="reel-face" x2="0" y2="1"><stop offset="0" stop-color="#384c57" stop-opacity=".58"/><stop offset="1" stop-color="#091720" stop-opacity=".62"/></linearGradient>
  <linearGradient id="reel-arm"><stop offset="0" stop-color="#6f7f87"/><stop offset=".35" stop-color="#eef3f4"/><stop offset="1" stop-color="#7b8a92"/></linearGradient>
  <radialGradient id="reel-cork" cx=".4" cy=".34" r=".75"><stop offset="0" stop-color="#eccb9b"/><stop offset=".6" stop-color="#cfa06a"/><stop offset="1" stop-color="#9a6d3f"/></radialGradient>
  <radialGradient id="reel-hub" cx=".5" cy=".2" r=".9"><stop offset="0" stop-color="#456270"/><stop offset="1" stop-color="#12242e"/></radialGradient></defs>
  <circle r="92" fill="url(#reel-face)" stroke="url(#reel-steel)" stroke-width="3"/><circle r="92" class="glow"/><circle r="87" class="knurl"/>
  <circle r="66" class="track"/><circle r="83" class="lip"/><circle r="49" class="lip"/>
  <g class="ticks">${Array.from({ length: 12 }, (_, i) => `<path d="M0-82V-76" transform="rotate(${i * 30})"/>`).join('')}</g>
  <g class="ports">${Array.from({ length: 8 }, (_, i) => `<circle cy="-39" r="5.5" transform="rotate(${i * 45 + 22.5})"/>`).join('')}</g>
  <g class="arm"><path d="M-9 0 L-6-66 A6 6 0 0 1 6-66 L9 0 L7 32 A7 7 0 0 1-7 32Z" fill="url(#reel-arm)" stroke="#33434b"/>
    <circle cy="-66" r="24" fill="url(#reel-cork)" stroke="#6b4a2a" stroke-width="1.5"/><circle cy="-66" r="17.5" class="grain"/><path class="grain" d="M-19-74l2-1M-10-86l1 2M14-81l2 1M20-62l-1 2M7-46l-2 1M-14-53l-1-2M-11-70l1-2M10-59l2 1M3-79h2"/>
    <circle cy="-66" r="8" fill="url(#reel-steel)" stroke="#4a3520"/><path d="M-4-66H4" stroke="#33434b" stroke-width="1.8" stroke-linecap="round"/></g>
  <circle r="27" class="hub" fill="url(#reel-hub)"/></svg>`;

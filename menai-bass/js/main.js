// Start-up, the loop, and how much detail this device can manage.
import * as THREE from '../lib/three.module.min.js';
import { buildScenery } from './scenery.js';
import { createView } from './view.js';
import { createInput } from './input.js';
import { createUI } from './ui.js';
import { createDepthChart } from './depthchart.js';
import { createSound } from './sound.js';
import { createBoard } from './board.js';
import { createGame } from './game.js';
import { createUpdates, CHECK } from './update.js';
import { T } from './text.js';

const canvas = document.getElementById('view'), root = document.getElementById('ui');
const query = new URLSearchParams(location.search), ui = createUI(root);
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch { ui.message('This needs 3D graphics', 'Your browser has WebGL turned off, or does not have it.'); throw new Error('no WebGL'); }
const phone = matchMedia('(pointer: coarse)').matches;
let quality = query.has('q') ? +query.get('q') : phone ? 1 : 2, ratio = Math.min(devicePixelRatio || 1, 2);

// the loading screen says what is being made; each step lets it be drawn first
const step = window.loading?.step || (async () => {});
await step('scenery');
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .05, 1500);
camera.layers.enable(1); scene.add(camera);
const scenery = buildScenery({ renderer, scene, camera, quality });
await step('tackle');
const view = createView({ scene, camera }), input = createInput({ canvas, root }), sound = createSound();
const game = createGame({ view, input, ui, sound, scenery, camera, depths: createDepthChart(root.querySelector('.interest > div'), T.depth), board: createBoard(), photo: (w, h) => view.photograph(renderer, w, h) });

function resize() {
  renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); view.resize(innerWidth, innerHeight);
}
addEventListener('resize', resize); resize();
renderer.setQuality = q => { quality = q; scenery.setQuality(q); };

// if frames are slow for a while, draw fewer pixels, then less detail; never flip back and forth
let slow = 0, seen = 0;
function judge(ms) {
  if (document.hidden || query.has('q') || ++seen < 90) return;
  slow = slow * .97 + (ms > 21 ? .03 : 0);
  if (slow < .6) return;
  slow = 0; seen = 0;
  if (ratio > 1.4) { ratio = Math.max(1.3, ratio - .35); resize(); }
  else if (quality > 0) renderer.setQuality(quality - 1);
  else if (ratio > 1) { ratio = 1; resize(); }
}
let last = 0, time = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (window.hold) { last = now; return; }        // tools/play.mjs steps the game itself
  const ms = now - last; last = now; judge(ms);
  const dt = Math.min(ms / 1000, .05); time += dt;
  game.update(dt, time); if (window.blind) return;               // tests that look at nothing
  scenery.update(dt, time); renderer.render(scene, camera);
  window.ready = true;
}
await step('fish'); view.warm(renderer);
await step('light');
requestAnimationFrame(t => { last = t; frame(t); window.loading?.done(); });
// a new version: at once from the menu or while the phone is away, and between casts if you have been fishing for a while. Never in the lesson,
// with a panel open (you may be typing your name) or with a fish on. Casts used and fish caught are already saved
const updates = createUpdates({
  free: late => !root.dataset.modal && !game.lesson.on && (game.mode === 'title' || (game.mode === 'aim' && (late || document.hidden))),
  go() { if (game.mode !== 'title') ui.message(T.updating); setTimeout(() => location.reload(), document.hidden || game.mode === 'title' ? 0 : 1400); },
});
setTimeout(updates.look, CHECK.first); setInterval(updates.look, CHECK.every); setInterval(updates.step, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) updates.step(); else updates.look(); });
if (query.has('debug')) Object.assign(window, { game, view, renderer, scenery, scene, camera, input, THREE, menuOf: ui.menu, updates });

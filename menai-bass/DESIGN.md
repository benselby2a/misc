# Christmas Bass Challenge: how the parts fit

First person 3D sea bass lure fishing from the rocks of the Menai Strait, North Wales, between Anglesey and the mainland. You stand on a rock ledge on the
Anglesey side: Church Island and its tiny chapel (St Tysilio's) to the west, the Swellies' rocks in front, Telford's suspension bridge (1826) to the east, wooded banks
opposite, Snowdonia's mountains beyond them to the south-east. Distances are squeezed. European sea bass (Dicentrarchus labrax): silver, spiny, two dorsal fins.
Phones first (iPhone Safari, portrait and landscape, 60 fps), desktop too. The goal is lunkers (8 lb and over); double figures is the fish of a lifetime. Every fish goes back.
Plain ES modules, no build step, no CDN, three.js r180 in `lib/`. One job per file, under 500 lines. Everything original: no real tackle brands,
no assets from elsewhere: textures drawn on canvas or in shaders, except the sounds, which are real recordings (sounds/, credited in sounds/CREDITS.md) with synthesised ones for the rest and as a fallback. No emoji in the interface. British spelling, dry and brief.
Map numbers come only from `js/strait.js`. Anything drawn that can be under water uses `murk()` from `js/murk.js`. Metres; water at y = 0.
The time picked sets the tide (`TIDE`): dawn a good flood running east, midday nearly slack, evening a hard ebb running west.

**A turn:** `aim` (arrows move a ring on the water) > flick > `cast` (lure flies) > `retrieve` (wind the handle; speed, pauses and twitches
work the lure; a bass follows, then hits) > strike > `fight` (wind when it tires, lean the rod to turn it) > `land` > `catch` (fish on the wet mat with its rule) > `aim`.

## js/bass.js, js/fight.js (rules, no three.js; tested in Node by tests/fish.test.mjs)
```
LURES = [{ id, name, tip, how }]  // ids: 'surface' (floats; twitch and pause, 'walks'), 'minnow' (hard lure, dives a little; steady wind with pauses), 'metal' (spoon; casts far, sinks, wind fast), 'soft' (weedless soft sandeel; sinks, slow with hops, best in weed)
new Water(rand, time)      // time: 'dawn' | 'midday' | 'evening'
 .fish [{ id, w (lb), len (m), x, z, y (metres BELOW the surface, +), h (heading: moves along cos h, sin h), speed, turn, state, name? }]
 .cast(x, z, lureId)      // lure lands
 .lure null or { id, x, z, y (depth +), speed, h, action 0..1 (how well you are working it now), advice ('slower'|'faster'|'pause'|'twitch'|'good'), caught: null|'weed'|'rock' }
 .update(dt, { wind, twitch, from })  // wind: metres of line a second; twitch: true on the step of a rod twitch; from {x,z}: water below the rod tip
 .interest 0..1           // how keen the nearest following bass is
 .bite null or { fish, t, window }    // it has hit: strike now
 .strike() -> 'hooked' | 'early' | 'nothing'
 .tide                    // -1..1; the current carries lure and fish
 .home                    // true once the lure is back at the rod tip
 .lift()                  // lure out of the water
 .fight null or Fight { fish, tension (lb), limit (lb), stamina 1..0, lean (set it, -1..1), dist, snagged, canLand, result null|'snapped'|'threw'|'snagged' }
 .events []               // drained by the game: {type:'swirl'|'jump'|'miss'|'hit'|'follow'|'run'|'snag'|'shake'|'top', x, z, w}
 .release(fish)
weightText(lb), lengthOf(lb)
```
## js/scenery.js (+ sky.js, water.js, terrain.js, trees.js, plants.js, props.js, bridge.js, island.js)
```
buildScenery({ renderer, scene, camera, quality }) -> {
  setTime('dawn'|'midday'|'evening'), update(dt, t) /* call each frame before rendering; draws the reflection */,
  ripple(x, z, strength 0..1), splash(x, z, size 0..1) /* drops and rings */, setQuality(0|1|2), sun: DirectionalLight }
```
Layer 0 is reflected in the water; put things on layer 1 to leave them out (the main camera sees both).
## js/bassmodel.js, js/tackle.js, js/lures.js, js/ledge.js
```
createBass(weightLb) -> { group (nose along +x, back up +y, origin mid-body, true size), length, update(dt, { speed, turn, mouth 0..1, limp 0..1, flap 0..1 }) , dispose() }
createLure(id) -> { group (nose along +x), update(dt, { speed, action, twitch, depth }) }
createLedge() -> { group, matPos, matYaw } // origin on the flat rock's top where your feet are, looking along -z: a natural slab with rough sides going down 2 m, a tackle bag, a net, and a wet mat with a measuring rule. matPos Vector3 local: middle of the mat's top
createTackle({ scene, camera }) -> { tip: Vector3 (world, valid after update), update(dt, s), setVisible(b) }
  s = { swing 0..1 (rod back over the shoulder), lift -1..1, lean -1..1, bend 0..1, crank (radians, the reel handle), target: Vector3 (world, other end of line),
        slack 0..1 (line sag), aspect, fovScale (tan(fov/2)/tan(baseFov/2): scale the rig's x and y by it so it keeps its size on screen when zoomed) }
```
## index.html, js/ui.js, js/input.js, js/sound.js, style.css
```
createInput({ canvas, root }) -> { aim: {x -1..1, y -1..1} (arrows held: keys or on-screen), wind (turns a second, smoothed, >= 0), crank (radians, total),
  lean -1..1, look: {x, y} (drag since last read; input.takeLook()), tilt (degrees the phone has tipped back during a flick, 0..60),
  on(name, fn), setMode(mode), askMotion() -> Promise<bool> (call in a tap), motion: bool }
  events: 'back' (flick begun), 'flick' {power 0..1, .5 is just right}, 'strike', 'twitch', 'button' (name)
createUI(root) -> { setMode(mode), message(big, small), hint(text), tension(0..1, stamina), interest(0..1, advice), power(null|0..1), ringLabel(text),
  setLure(lure), showLures(LURES, current), showSpots(SPOTS, current), showCatch({ weight, length, title, best, lunker, name }), showLog(log), title({ onStart }), on(name, fn) }
createSound() -> { start() (in a tap), setTime(time), play(name, volume 0..1, pan -1..1), reel(turnsPerSec), drag(0..1), mute(bool) }
  js/recordings.js fetches and picks the recordings (cut by tools/build_sounds.py; names and loop lengths must match), js/awake.js brings the sound back after the phone has stopped it.
  names: 'whoosh','plop','splash','bigsplash','strike','twitch','net','click','fanfare','gull','oystercatcher','snap','slurp'
```
## js/main.js, js/game.js
start-up, loop, camera, turn order. Checks everything together.

`node tools/shot.mjs <page.html> <out.png> [w] [h] [js]` takes a screenshot (the page sets `window.ready = true`). Put trial pages in `trial/` (not committed).

`js/ranks.js`: ranks, goals, and `angler(log)`, which sets how kind the water is (`ease`, `craft`, `lady`). A beginner's small fish come easily; a big bite is rare but possible for anybody; landing it takes skill. `js/handlook.js`: skin, glove and cloth, and the shadows the tackle casts on itself. `js/sleeve.js`: the sleeve, folded from `js/sleevedata.js` (made by `tools/drape.mjs`; never open). `js/line.js`: the line and its drips. `js/postcard.js`: the picture to share. `js/menu.js`: the main menu, high scores and results. `js/daily.js`: the swim of the day. `js/board.js`: the score board from the browser's side; `js/boardrules.js`: what may go on it; `server/`: the board itself (tests/board.test.mjs). `js/scenarios.js`: the places there are to fish, read by the game and the server; add one there and it gets a row under By place on the board. Every score carries its `scenario`; one without is `menai`, and one not on the list is refused. The server keeps everybody's best at each place and sends back the biggest (`places`); your own are in the logbook (`log.places`). `js/game.js` passes `HOME` as the place until there is a choice. `js/bassdetail.js`: how each bass looks, by weight, id and name. `js/spray.js`: crowns, drops, mist and froth. Also: `js/tutorial.js` (the first cast, step by step; its words are `T.teach`), `js/grass.js` (grass and thrift near you), `js/air.js` (haze, mist, texture baking), `js/view.js` (camera and everything that moves), `js/save.js` (logbook on the device), `js/gametext.js` (what the game says; the interface's words are in `text.js`),
`js/icons.js` (drawn icons), `js/modelkit.js` and `js/hands.js` (shared model parts; hands and sleeves).
Notes: `water.update` runs the fight too; `water.land()` takes the beaten fish; `ledge.lay(bass)` puts it on the mat; mode `strike` runs while a fish has the lure.

Tests: `node tests/fish.test.mjs`, `node tests/game.test.mjs`, `node tests/input.test.mjs`, and `node tools/play.mjs outdir 390 760 dawn swellies 1` plays the real page with pictures.

## Updates
The game restarts itself for a new version (`js/update.js`). It only notices one if `js/version.js` has changed, so run `node tools/stamp.mjs` before every commit; `tests/update.test.mjs` fails if you forget.

## Lures and famous fish
`LURES` in `js/bass.js` gives each lure `draw`, `set` and `keep` out of 5 (9 in all); the bars on the lure list are these, and `POWER` and `grip` in `js/fight.js` are what they do. `FAMOUS` holds the named fish, all over 10 lb: two are about on any trip, Big Ben now and then.

## Checking
`node tests/run.mjs` runs everything, one line each (`quick`: no browser; `lesson`: the tutorial too; or name them). Set `window.blind = true` in a browser check once a frame has been drawn: nothing more is drawn and it goes several times faster. Never print `lib/`, `js/sleevedata.js` or `js/version.js`.

## Loading
`js/loader.js` is what the page starts: it downloads every file in `js/version.js` with real progress, then starts `js/main.js`, which says when each part is being made (`step`). New files are picked up by `tools/stamp.mjs`; `groupOf` puts them under a heading.

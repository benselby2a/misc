# Plan: the Christmas Clock as a full 3D adventure

Status: built. `bridgey-christmas-3d.html` now has a 3D scene for all 25 pages, using the three sets below in one renderer (Square, Hall, Tower), with the book text beside the picture and the 2D book as the "Just read" fallback.

Where the build differs from the plan:

- **Panic** is in the Square at night (with a pie table), not the Tower. The story has the crowd outside the cathedral when the clock stops, and Pudding falls into the mince pies, so the Tower did not fit.
- **Countdown** is a small clock-sign chip on the picture ("Four minutes to midnight" and so on) rather than a sign modelled inside the tower, so it also works on the outdoor pages.
- Not yet checked on a real phone or tablet: only a software renderer was available. Frame rate on older devices still needs a manual look.

## Goal

Every page of `bridgey-christmas.html` (25 pages, after the "Real or made up?" page was removed) has a 3D scene beside the book text. Same rules as the 2D book:

- The text stays beside the picture, never scrolls, and "Just read" falls back to the 2D pictures.
- Tap a character to hear their voice.
- Drag to look around, within limits so a 4-year-old cannot get lost.
- Cartoon look: toon shading, black outlines, bright colours, squash and stretch.

## Story shape (as of the restructure)

1. **All is well** (pages 1-4, 8-14): the kingdom in daylight, each character doing their trademark thing.
2. **Mild peril** (pages 15-22): the clock stops at 11:55 and a countdown runs from four minutes to one.
3. **Just in time** (page 23): midnight strikes with three seconds to spare.
4. **Party** (pages 24-31): sleigh, midnight party, morning feast, crackers, carol, bedtime.

## Three sets, one scene

The prototype already builds the tower interior. Wrap it in a group and add two more, switched on and off per page, so there is one renderer, one set of character sprites and one tap-to-speak system.

| Set | Used for | Look |
|---|---|---|
| **Square** (new) | cover, snowfall, court, town, sandwich, tree, choir, verses, louise, grizelda, eve, sleigh, party, carol | Cathedral with a spire, snowy ground, rounded houses, lamp posts, a fir tree, lantern strings. Day sky for the opening, night sky from the eve onward. |
| **Hall** (new) | cook, birdbishop, feast, crackers, night | Warm room: long table, giant prawn sandwich, holly, checked cloth. Bridgey's bed for the last page. |
| **Tower** (done) | clock, stop, panic, crack, legocog, dogrun, noreach, ladder, bonk, midnight | As built. |

Page text and scene are linked by the page key, as now (`W3.setPage(key)`).

## Page map

| Pages | Set | Camera idea | Characters |
|---|---|---|---|
| cover | Square, night | Slow orbit of the cathedral | Bridgey, Super Dog, Keith, tree |
| snowfall | Square, day | Wide, snow falling | Bridgey strolling, moustache twirl |
| court | Square, day | Medium, low | Roger (Lego bricks), Pudding asleep, Keith, Super Dog zooming laps |
| town | Square, day | Street level, track right | Ben bonks a lantern, Louise on a roof, Joanna, Grizelda |
| sandwich | Hall | Push in on the table | Bridgey, cook |
| tree | Square, day | Look up the tree | Ben, Roger, star |
| choir | Hall | Front on | Keith conducting, priests |
| verses | Square, dusk | Over Joanna's shoulder | Joanna, Bridgey |
| louise | Square, night | Rise with Louise above the rooftops | Louise |
| grizelda | Square, dusk | Close, steam rising | Grizelda, Pudding |
| cook | Hall | Pan across the pies and crackers | Cook, cat |
| clock | Tower | Existing intro | Bridgey, Roger |
| birdbishop | Hall | Close on Keith in the mitre | Pudding, Keith |
| eve | Square, night | Crane up the cathedral | Everyone with lanterns |
| stop to bonk | Tower | As built, plus **panic** (new: dolly back, Pudding falls into the pies) | as built |
| midnight | Tower | As built | as built |
| sleigh | Square, night | Louise on the spire, sleigh crosses the moon | Louise, Bridgey |
| **party** | Square, night | Orbit, lantern string above | Bridgey, Super Dog, Keith, Pudding, Ben, Grizelda, Louise looping |
| feast | Hall, day | Table level | Bridgey, Super Dog, all |
| crackers | Hall | Bang pop-up, paper hats | Bridgey, Ben, cat |
| carol | Square, night | Front on | Joanna, Keith |
| night | Hall | Bedroom, nightcap | Bridgey asleep |
| end | Square, night | Pull back to the tower lit up | none |

## Characters

The prototype already draws six as sprites from the comic's own SVG art (Bridgey, Roger, Super Dog, Louise, Ben, cook). Add sprites for Keith (with and without mitre), Pudding (awake and asleep), Joanna, Grizelda, the cat, and priests. Each uses the same voice settings as the 2D book (`char` key). Extra poses (Ben bonked, Pudding asleep) use the existing "alt" texture swap.

## Build phases

1. **Refactor**: wrap the tower in a group, add set switching, sky and lights per set, `lerp` between them. No visual change to the existing 9 pages.
2. **Square set** and its 14 pages. This is the biggest piece: cathedral, houses, snow, lanterns, tree.
3. **Hall set** and its 6 pages.
4. **Peril extras**: the countdown (four minutes, three, two, one) shown as a small clock sign in the tower, the new panic page, and midnight with three seconds to spare.
5. **Party**: lantern strings, dancing bounce, Ben's bonk, confetti.
6. **Polish and test**: check all 31 pages headless, check a 400px phone width, check "Just read", check reduced motion.

## Constraints and risks

- **Performance on older phones.** Keep one renderer, reuse materials, simple geometry, pixel ratio capped at 2, snow as few flat circles.
- **WebGL missing.** The page already falls back to the 2D book.
- **Pinned libraries.** three r128 and OrbitControls are loaded from cdnjs and jsDelivr at pinned versions.
- **Not yet tested on a real tablet or phone.** The sandbox only has a software renderer, so frame rate on real devices needs a manual check.
- **Kids' safety rules stay.** Children's version only. Adult editions are never added to this repo.

## Not in scope yet

- The Old Sarum story (story 1) and the fireworks sequel in 3D. After the Christmas story is done, reuse the same set-switching code.
- A shared 3D launcher.

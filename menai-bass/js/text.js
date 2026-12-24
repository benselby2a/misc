// Every word the player reads in the interface. British, dry, brief. No emoji.
export const T = {
  name: 'Christmas Bass Challenge',
  strap: 'Lure fishing from the rocks of the Menai Strait',
  when: 'When will you fish?',
  times: [
    { id: 'dawn', name: 'Dawn', tide: 'A good flood, running east' },
    { id: 'midday', name: 'Midday', tide: 'Nearly slack. Gentle, and a bit slow' },
    { id: 'evening', name: 'Evening', tide: 'A hard ebb, running west' },
  ],
  go: 'Go fishing',
  lunker: 'A lunker is a bass of 8 lb or more. Most anglers wait years for one.',
  motion: 'Your phone will ask to use its motion sensor. Say yes, and you can cast with a flick of the wrist.',

  cast: 'Cast', castHeld: 'Flick', twitch: 'Twitch', strike: 'Strike', hold: 'Hold',
  reelName: 'Reel handle: turn it in circles, or hold the middle to wind steadily',
  padName: 'Cast: pull down, then flick up and let go',
  arrows: { up: 'Aim further out', down: 'Aim closer in', left: 'Aim left', right: 'Aim right' },
  aimGroup: 'Aim',
  changeLure: 'Change lure', buttons: { menu: 'Main menu', spots: 'Move spot', log: 'Logbook', help: 'Help' },
  soundOn: 'Sound is on', soundOff: 'Sound is off',
  keys: { cast: 'Space', twitch: 'T', strike: 'Enter', reel: 'R' },
  strikeNow: 'Strike!',

  line: 'Line tension', fish: 'Fish',
  tension: { slack: 'Slack: wind', good: 'Good', high: 'Easy now', over: 'Let it run' },
  power: { name: 'Casting power', soft: 'Soft', good: 'Just right', hard: 'Hard' },
  follow: 'Nothing following', interested: 'Something is following', keen: 'It’s right behind it',
  advice: { slower: 'Wind slower', faster: 'Wind faster', pause: 'Let it pause', twitch: 'Give it a twitch', good: 'That’s the way' },

  lures: 'Lures', spots: 'Move spot', close: 'Close', chosen: 'In use', here: 'You are here', dismiss: 'Got it',

  put: 'Put it back', best: 'New best', lunkerTag: 'Lunker', bass: 'European sea bass', latin: 'Dicentrarchus labrax',
  bestBy: w => `New best, by ${w}`, off: w => `${w} off your best`, next: (name, lb) => lb ? `Next: ${name}, ${lb} lb` : `Next: ${name}`, yourBest: w => `Your best: ${w}`,
  goals: (n, all) => `Goals: ${n} of ${all}`, done: 'Done', todo: 'Not yet', top: 'Your biggest', away: w => `The one that got away: ${w}`,
  small: 'Under the 42 cm minimum. Back it goes.',
  weight: 'Weight', length: 'Length',
  card: { age: 'Age', years: n => `About ${n} years`, lure: 'Lure', spot: 'Caught at', when: 'When', hooked: 'Hooked at', fight: 'Fight', time: s => s < 60 ? `${Math.round(s)} seconds` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` },

  log: 'Logbook', caught: 'Bass caught', bestFish: 'Best', lunkers: 'Lunkers', last: 'Last catches',
  empty: 'Nothing yet. The tide will turn.', none: '–',

  help: 'How to fish',
  helpTouch: [
    ['Aim', 'The arrows move the ring. Tap for a nudge, hold to go further. Or drag the view.'],
    ['Cast', 'Hold Cast, tip the phone back, flick it forward, lift your thumb. Or pull down on Cast, flick up and let go.'],
    ['Wind', 'Turn the reel handle with your thumb, or hold its middle for a steady wind. Vary it: pause, then twitch.'],
    ['Strike', 'When a bass hits, jerk the phone up, swipe up, or tap Strike. Too soon and you pull it away.'],
    ['Fight', 'Wind when it tires. Stop when the gauge goes red. Drag left or right, or tilt the phone, to turn its head.'],
  ],
  helpKeys: [
    ['Aim', 'Arrow keys or WASD. Tap for a nudge, hold to go further. Or drag the view.'],
    ['Cast', 'Hold Space and let go near the middle mark. Or drag down on Cast, flick up and release.'],
    ['Wind', 'Hold R or Space, with Shift to go faster, or roll the mouse wheel. T twitches the lure. Vary it, and pause.'],
    ['Strike', 'When a bass hits, press Space or Enter, or click Strike. Too soon and you pull it away.'],
    ['Fight', 'Wind when it tires. Stop when the gauge goes red. A and D lean the rod to turn its head.'],
  ],
  helpSpots: 'Bass sit behind rocks, by the bridge pier and at the edges of weed, facing the tide. Cast past them and bring the lure by.',
  helpReal: 'For real',
  safety: 'Real tides in the Menai Strait are among the fiercest in Britain, and rocks cut off fast. Check tide times, wear a lifejacket and tell someone where you are. Check the current bass rules too: they change.',

  lureNames: { surface: 'Surface walker', minnow: 'Shallow minnow', metal: 'Metal spoon', soft: 'Soft sandeel' }, spotNames: { church: 'Church Island', swellies: 'The Swellies', bridge: 'Under the Bridge' },
  post: { button: 'Post my fish', saved: 'Picture saved', play: 'Fish for yours', dare: 'Swim of the day. Beat that', words: c => `${c.lb} lb ${c.oz} oz bass${c.spot ? `, ${c.spot}` : ''}.${c.daily ? ' My swim of the day.' : ''} Beat that.` },
  updating: 'New version. Back in a moment',
  menu: {
    name: 'Main menu', learn: 'How to fish', learnFirst: 'Learn to fish', scores: 'High scores', swim: 'Swim of the day', casts: n => n === 1 ? 'Last cast' : `${n} casts left`,
    rule: n => `${n} casts. Biggest bass counts. Same water for everyone.`, left: (n, best) => `${n} ${n === 1 ? 'cast' : 'casts'} left${best ? `. Best so far: ${best}` : ''}`, over: best => best ? `Done for today: ${best}. See the board` : 'Done for today. New swim tomorrow',
    skies: { dawn: { fair: 'Dawn, fair', mist: 'Dawn, in mist', showers: 'Dawn, showers about', still: 'Dawn, flat calm' }, midday: { fair: 'Midday, fair', showers: 'Midday, showers about', still: 'Midday, flat calm' }, evening: { fair: 'Evening, fair', showers: 'Evening, showers about', still: 'Evening, flat calm' } },
    topDay: 'Best today', topAll: 'Best of all time', yourDay: 'Your best today', yourAll: 'Your best ever', nobody: 'Nobody on the board yet',
    tabs: { day: 'Today', all: 'All time' }, yours: w => `Yours: ${w}`, yoursNone: 'You’re not on this one yet.', loading: 'Fetching the board', offline: 'The board can’t be reached. Your catches are kept, and go up when it can.',
    dayRule: 'Today’s board is for the swim of the day, and starts again at midnight. All time takes any bass you land.', join: 'Go on the board',
    nameTitle: 'Your name', nameWhy: 'Shown on the high score board, where anyone can see it. A nickname will do.', taken: 'Somebody already has that one. How about this?', badName: 'Try another name.', later: 'Not now',
    done: 'That’s your twelve', blank: 'A blank', blankMore: 'It happens to everyone. There’s a new swim tomorrow.', placed: n => `${n === 1 ? 'Top of' : `Number ${n} on`} today’s board`, share: 'Share it', copied: 'Copied', back: 'Main menu', tomorrow: 'A new swim at midnight. You can go on fishing for the all-time board.',
    shareText: o => `Christmas Bass Challenge, swim of the day: ${o.swim.name}. My best was ${Math.floor(Math.round(o.best * 16) / 16)} lb ${Math.round(o.best * 16) % 16} oz in ${o.swim.casts} casts. Beat that.`,
    onBoard: { day: n => `Number ${n} today`, all: n => `Number ${n} of all time` },
  },

  teach: {
    count: n => `Your first fish: ${n} of 6`, skip: 'Skip', again: 'Show me how to play', start: 'Start fishing',
    steps: {
      aim: { title: 'Aim', touch: 'Use the arrows to move the ring to the marker, beside the rock.', keys: 'Use the arrow keys to move the ring to the marker, beside the rock.' },
      cast: { title: 'Cast', motion: 'Hold your thumb on Cast. Tip the phone back, flick it forward and lift your thumb.', touch: 'Put your thumb on Cast, pull down, then flick up and let go.', keys: 'Hold Space, and let go when the needle is in the green.' },
      wind: { title: 'Wind', touch: 'Turn the handle round and round with your thumb, or hold the middle.', keys: 'Hold R to wind the lure in.' },
      twitch: { title: 'Twitch', touch: 'Stop winding and tap Twitch. It makes the lure look hurt.', keys: 'Stop winding and press T. It makes the lure look hurt.' },
      strike: { title: 'A bass has it. Strike!', motion: 'Jerk the phone up, or tap Strike.', touch: 'Tap Strike.', keys: 'Press Space.' },
      fight: { title: 'Fish on', touch: 'Keep winding while the needle is in the green.', keys: 'Hold R while the needle is in the green.' },
      catch: { title: '', touch: '', keys: '' },
      done: { title: 'That’s all there is to it', touch: 'Cast beside rocks, weed and the bridge, and vary how you wind. Big ones can break you, so let them run. Now find a lunker: 8 lb or more.', keys: 'Cast beside rocks, weed and the bridge, and vary how you wind. Big ones can break you, so let them run. Now find a lunker: 8 lb or more.' },
    },
    fight: { wind: 'Wind it in', stop: 'Stop winding', left: 'It’s going right. Lean left', right: 'It’s going left. Lean right', snag: 'It’s in the rocks. Lean it out' },
    stop: { touch: 'Let go of the handle until it calms down.', keys: 'Let go of R until it calms down.' },
    lean: { motion: 'Drag sideways across the water, or tilt the phone.', touch: 'Drag sideways across the water.', keys: 'Hold A for left, D for right.' },
  },

  // first time only, one at a time. { touch, motion (phone whose sensor works), keys }
  hints: {
    aim: { touch: 'Move the ring with the arrows. Beside a rock or weed is best.', keys: 'Move the ring with the arrow keys. Beside a rock or weed is best.' },
    cast: { motion: 'Hold Cast, tip the phone back, flick it forward, then lift your thumb.', touch: 'Pull down on Cast, then flick up and let go.', keys: 'Hold Space. Let go when the needle is near the middle.' },
    wind: { touch: 'Turn the handle in circles with your thumb. Or just hold the middle.', keys: 'Hold R or Space to wind. Shift is faster.' },
    twitch: { touch: 'Stop now and then, and tap Twitch. Bass like a wounded fish.', keys: 'Stop now and then, and press T. Bass like a wounded fish.' },
    fight: { touch: 'Wind when it tires. In the red, stop and let it run.', keys: 'Wind when it tires. In the red, stop and let it run.' },
    lean: { touch: 'Drag left or right to lean the rod against it.', motion: 'Tilt the phone or drag sideways to lean the rod against it.', keys: 'A and D lean the rod against it.' },
  },
};

// Every word the player reads in the interface. British, dry, brief. No emoji.
export const T = {
  name: 'Menai Bass',
  strap: 'Lure fishing from the rocks, between Anglesey and the mainland',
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
  changeLure: 'Change lure', buttons: { spots: 'Move spot', log: 'Logbook', help: 'Help' },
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
  legal: 'Over the 42 cm minimum. It goes back all the same.',
  small: 'Under the 42 cm minimum. Back it goes, to grow.',
  weight: 'Weight', length: 'Length',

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

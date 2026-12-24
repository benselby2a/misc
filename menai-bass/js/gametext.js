// What the game says as you fish. The interface's own words are in text.js.
export const GAME = {
  good: 'Good cast', short: 'Dropped short', long: 'Gone long',
  beside: { weed: 'Beside the weed', rock: 'Tight to a rock', pier: 'Tight to the pier' },
  on_: { rock: 'on the rock', pier: 'on the pier', bank: 'on dry land' }, margin: 'close to the bank', openWater: 'open water',
  blocked: { rock: 'Off the rock and in', pier: 'Off the pier and in', bank: 'Just short of the bank' },
  showing: 'Fish showing. Cast just past it, not on its head.',
  on: 'Fish on', early: 'Too soon', earlyMore: 'Wait for the thump',
  miss: 'Missed it', missMore: 'Keep winding. It may come again.', jump: 'Stop winding!', run: 'It\u2019s running',
  making: 'It\u2019s in the snags', caughtUp: 'Caught up', free: 'Twitch to pull it free',
  ease: 'Thrashing: stop winding', leanOut: 'Snagged: lean the rod to pull it clear', slackLine: 'Slack line: wind!', tooHard: 'Too tight: ease off',
  leanLeft: 'Going right: lean left', leanRight: 'Going left: lean right', letRun: 'Let it run', windNow: 'It\u2019s tiring: wind',
  lost: { snapped: ['The line\u2019s gone', 'Too much pressure on a running fish.'], threw: ['It threw the hook', 'Keep the line tight, and stop winding when it thrashes.'], snagged: ['Lost in the snags', 'Lean the rod early to turn it.'] },
  tide: { dawn: 'Dawn, flood', midday: 'Midday, slack', evening: 'Evening, ebb' },
  facts: ['Bass grow slowly. A big one is older than most boats here.', 'They hunt sandeels, crabs and prawns, often in water barely over their backs.', 'Mind the first back fin and the gill covers: both are sharp.',
    'The biggest bass are nearly all females.', 'Bass spawn out at sea in late winter and spring, and the young grow up in estuaries.', 'Small ones are called schoolies, because they swim in shoals. Old ones hunt alone.'],
  back: 'Off it goes',
  title: w => w >= 10 ? 'Double-figure lunker' : w >= 8 ? 'Lunker' : w >= 5 ? 'A proper bass' : w >= 3 ? 'A decent bass' : w >= 1.9 ? 'Bass' : 'Schoolie',
};

// The first cast, step by step. Each step points at one control and waits until you have used it. The first fish cannot get away.
import { ROCKS } from './strait.js';

const ROCK = ROCKS[0], MARK = { x: ROCK.x - 2.5, z: ROCK.z - 1.6 }, NEAR = 1.1;   // the ring has to come this close to the mark
const STEPS = ['aim', 'cast', 'wind', 'twitch', 'strike', 'fight', 'catch', 'done'];
export const SPOT = 'swellies', LURE = 'shad';

export function createTutorial({ ui, onEnd }) {
  let step = null, wound = 0, wait = 0, turned = false;
  const go = s => { step = s; wound = 0; wait = 0; ui.teach(s, STEPS.indexOf(s) + 1); };
  return {
    get on() { return !!step; }, get step() { return step; }, mark: MARK,
    start: () => { turned = false; go('aim'); },
    end(done) { if (!step) return; step = null; ui.teach(null); onEnd(done === true); },          // done: played right through, not skipped
    // may you cast yet?
    get canCast() { return !step || step === 'cast' || step === 'done'; },
    // the game reports what happened: mode changes and twitches
    did(what) {
      if (!step) return;
      if (what === 'cast' && step === 'done') this.end(true);
      else if (what === 'retrieve' && step === 'cast') go('wind');
      else if (what === 'twitch' && step === 'twitch') wait = .01;
      else if (what === 'strike') go('strike');
      else if (what === 'fight') go('fight');
      else if (what === 'catch') go('catch');
      else if (what === 'aim' && step === 'catch') go('done');
      else if (what === 'aim' && step !== 'done' && step !== 'aim') go('cast');       // the lure came home early: throw it again
    },
    // true once the ring is there; the game then sets it exactly on the mark
    aim(ring, dt) {
      if (step !== 'aim') return false;
      wait = Math.hypot(ring.x - MARK.x, ring.z - MARK.z) < NEAR ? wait + dt : 0;
      if (wait < .3) return false;
      go('cast'); return true;
    },
    // winding, held back before the lure comes right in. Returns the line to wind
    wind(wind, dt, water, from) {
      if (step !== 'wind' && step !== 'twitch' && step !== 'strike') return wind;
      const l = water.lure; if (!l) return wind;
      l.caught = null; for (const f of water.fish) f.wary = Math.max(f.wary, 3);
      wound += wind * dt;
      if (step === 'wind' && wound > 2) go('twitch');
      if (step === 'twitch' && wait && (wait += dt) > .8) { wait = 0; water.offer(); }
      return Math.hypot(l.x - from.x, l.z - from.z) < 8 ? 0 : wind;
    },
    // nothing is lost while you are learning
    fight(f, lean, advice) {
      if (step !== 'fight') return;
      f.strain = f.slack = f.stuck = 0; f.result = null; turned ||= Math.abs(lean) > .3;
      ui.teachLine(advice || 'wind', !turned);
    },
  };
}

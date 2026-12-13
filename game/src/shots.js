// The screenshot scenes behind ?shot=cover|spots|shop|dusk. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (strike the instant the bobber sinks; reel while the line is safe, let go while the fish
// runs), so the frame is what a real game looks like and the same seed always gives the
// same frame. Nothing here draws a fake scene: every pixel comes from the game itself.
import { STEP } from './config.js';
import {
  EVENT_CAUGHT, EVENT_ESCAPED, EVENT_SNAPPED,
} from './world.js';

const SAMPLE = STEP;
const MAX_STEPS = 60 * 90; // 90 seconds of simulated play per scene, worst case

/** Reel while the tension is safe and the fish is not running; rest otherwise.
 *  Hysteresis (hold to 68, rest to 40) keeps the line working instead of chattering. */
let pilotHeld = false;
function fightPilot(state) {
  const f = state.fish;
  if (!f) { pilotHeld = false; return { reel: false }; }
  if (f.running > 0 || f.tension > 68) pilotHeld = false;
  else if (f.tension < 40) pilotHeld = true;
  return { reel: pilotHeld };
}

/** Play one whole cast from the select screen until it is caught, lost or timed out. */
function playOneCast(world, spot, time) {
  let steps = 0;
  // Select screen: pick the spot and time, then cast.
  while (world.state.phase === 'select' && steps < MAX_STEPS) {
    world.step(SAMPLE, { spot, time, confirm: true });
    steps += 1;
  }
  // Cast flies, then the wait: strike the moment the bobber sinks.
  while ((world.state.phase === 'cast' || world.state.phase === 'wait') && steps < MAX_STEPS) {
    world.step(SAMPLE, { confirm: true });
    steps += 1;
  }
  // The fight, steered by the pilot.
  while (world.state.phase === 'fight' && steps < MAX_STEPS) {
    const events = world.step(SAMPLE, fightPilot(world.state));
    steps += 1;
    if (events & (EVENT_CAUGHT | EVENT_SNAPPED | EVENT_ESCAPED)) break;
  }
  return world.state.phase === 'caught';
}

/** Catch `count` fish, trying again when one gets away. `settle` says where to leave the
 *  world after the last catch: 'select' (ready for the next cast) or 'shop' (the shop
 *  screen that follows a catch). */
function catchFish(world, count, spots, times, settle = 'select') {
  let caught = 0;
  let attempts = 0;
  while (caught < count && attempts < count * 4) {
    const spot = spots[caught % spots.length];
    const time = times[caught % times.length];
    if (playOneCast(world, spot, time)) caught += 1;
    attempts += 1;
    // Caught -> shop -> select, ready for the next cast.
    if (world.state.phase === 'caught') {
      world.step(SAMPLE, { confirm: true }); // to the shop
      if (settle === 'select' || caught < count) world.step(SAMPLE, { confirm: true }); // back to select
    } else if (world.state.phase === 'lost') {
      world.step(SAMPLE, { confirm: true }); // back to select
    }
  }
  return caught;
}

/** Start a fight and freeze it mid-way, line tight and fish on the end of it. */
function freezeMidFight(world, spot, time, stopAtDistance) {
  let steps = 0;
  while (world.state.phase === 'select' && steps < MAX_STEPS) {
    world.step(SAMPLE, { spot, time, confirm: true });
    steps += 1;
  }
  while ((world.state.phase === 'cast' || world.state.phase === 'wait') && steps < MAX_STEPS) {
    world.step(SAMPLE, { confirm: true });
    steps += 1;
  }
  while (world.state.phase === 'fight' && steps < MAX_STEPS) {
    world.step(SAMPLE, fightPilot(world.state));
    steps += 1;
    const f = world.state.fish;
    if (f && f.distance <= stopAtDistance && f.tension > 35 && f.tension < 75) break;
  }
}

/**
 * Set `world` to the named scene (cover, spots, shop or dusk; any other name is spots)
 * and return the best day value to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'spots') {
    world.state.spot = 1;
    world.state.time = 0;
    return { best: 0 };
  }
  if (name === 'shop') {
    catchFish(world, 3, [0, 1, 2], [0, 2, 2], 'shop');
    // Buy the cheapest bait with the morning's takings, so the shop shows a purchase.
    if (world.state.phase === 'shop' && world.state.money >= 6) world.buy('worms');
    return { best: world.state.dayValue };
  }
  if (name === 'dusk') {
    // A dusk fight in Lily Bay, frozen as the bass clears the water.
    let steps = 0;
    while (world.state.phase === 'select' && steps < MAX_STEPS) {
      world.step(SAMPLE, { spot: 1, time: 2, confirm: true });
      steps += 1;
    }
    while ((world.state.phase === 'cast' || world.state.phase === 'wait') && steps < MAX_STEPS) {
      world.step(SAMPLE, { confirm: true });
      steps += 1;
    }
    while (world.state.phase === 'fight' && steps < MAX_STEPS) {
      world.step(SAMPLE, fightPilot(world.state));
      steps += 1;
      const f = world.state.fish;
      // Freeze at the top of the jump arc (jumping counts down from 0.7; the arc peaks at 0.35).
      if (f && f.jumping > 0 && f.jumping <= 0.36) break;
      if (f && f.distance <= 40) break;
    }
    return { best: world.state.dayValue };
  }
  // Cover: three fish already in the log, then a fourth fight frozen mid-reel —
  // water, line, fish, count and day value all in one frame.
  catchFish(world, 3, [0, 1, 2], [0, 2, 2]);
  freezeMidFight(world, 2, 2, 50);
  return { best: world.state.dayValue };
}

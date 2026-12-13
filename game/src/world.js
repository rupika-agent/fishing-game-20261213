// Duskline Lake's rules and state, with no drawing and no browser in it: the day's phases
// (pick a spot and time -> cast -> wait for a bite -> fight on the line -> catch or lose it
// -> shop -> next cast), the catch log, the day's takings and the shop. step() advances one
// fixed step from one action bundle and returns what happened as bit flags, so the caller can
// react (and play sounds) without the world knowing about screens or sound.
import {
  DAY_CASTS, FIGHT, PHASE_CAST, PHASE_CAUGHT, PHASE_DAYEND, PHASE_FIGHT, PHASE_LOST,
  PHASE_SELECT, PHASE_SHOP, PHASE_WAIT, SHOP_ITEMS, SPOTS, TIMES, WATER_TOP,
} from './config.js';
import { pickSpecies, rollFish } from './fish.js';

export const EVENT_CAST = 1;
export const EVENT_SPLASH = 2;
export const EVENT_NIBBLE = 4;
export const EVENT_BITE = 8;
export const EVENT_HOOK = 16;
export const EVENT_CAUGHT = 32;
export const EVENT_SNAPPED = 64;
export const EVENT_ESCAPED = 128;
export const EVENT_BUY = 256;
export const EVENT_JUMP = 512;
export const EVENT_GONE = 1024;

const ROD_TIP = { x: 218, y: 268 };
const CAST_SPOTS = [700, 860, 980]; // default landing x per spot: pier, lilies, deep

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

export function createWorld(random) {
  const state = {
    phase: PHASE_SELECT,
    spot: 0,
    time: 2, // dusk: the lake at its best
    castsLeft: DAY_CASTS,
    money: 0,
    dayValue: 0,
    catches: [],
    gear: { worms: false, lure: false, rod2: false, rod3: false, line: false },
    castAnim: { t: 0, toX: 700, toY: 520 },
    bobber: { x: 700, y: 520, dip: 0 },
    wait: { t: 0, nextNibble: 2, nibblesLeft: 1, bite: false, biteTimer: 0 },
    waitingFish: null,
    fish: null,
    lastCatch: null,
    lastLoss: '',
    message: '',
    messageTimer: 0,
    elapsed: 0,
    particles: [],
    ambient: [], // fish shadows cruising under the water, for life
    bestDay: 0,
  };

  function say(text, seconds = 3) {
    state.message = text;
    state.messageTimer = seconds;
  }

  function splash(x, y, count, power) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y, vx: random.range(-power, power), vy: random.range(-power * 1.6, -power * 0.4),
        life: random.range(0.3, 0.7), max: 0.7,
      });
    }
    if (state.particles.length > 120) state.particles.splice(0, state.particles.length - 120);
  }

  function reset() {
    state.phase = PHASE_SELECT;
    state.spot = 0;
    state.time = 2;
    state.castsLeft = DAY_CASTS;
    state.money = 0;
    state.dayValue = 0;
    state.catches = [];
    state.gear = { worms: false, lure: false, rod2: false, rod3: false, line: false };
    state.fish = null;
    state.waitingFish = null;
    state.lastCatch = null;
    state.lastLoss = '';
    state.particles = [];
    state.elapsed = 0;
    state.ambient = [];
    for (let i = 0; i < 5; i += 1) {
      state.ambient.push({
        x: random.range(380, 1220), y: random.range(WATER_TOP + 40, 690),
        speed: random.range(12, 30) * (random.next() < 0.5 ? 1 : -1),
        size: random.range(14, 30), depth: random.range(0.3, 0.8),
      });
    }
    say('Pick a spot and a time, then cast.', 5);
  }

  function startCast(toX, toY) {
    state.castsLeft -= 1;
    state.castAnim = { t: 0, toX: clamp(toX, 420, 1220), toY: clamp(toY, WATER_TOP + 30, 690) };
    state.phase = PHASE_CAST;
    state.waitingFish = null;
    state.fish = null;
  }

  function beginWait() {
    const time = TIMES[state.time];
    const biteBonus = time.biteBonus * (state.gear.worms ? 1.25 : 1);
    state.wait.t = 0;
    state.wait.nibblesLeft = random.int(FIGHT.nibbles[0], FIGHT.nibbles[1]);
    state.wait.nextNibble = random.range(2.0, 4.5) / biteBonus;
    state.wait.bite = false;
    state.wait.biteTimer = 0;
    state.bobber.x = state.castAnim.toX;
    state.bobber.y = state.castAnim.toY;
    state.bobber.dip = 0;
    state.waitingFish = rollFish(
      random,
      pickSpecies(random, SPOTS[state.spot].id, time.id),
      time.valueBonus,
      state.gear,
    );
    state.phase = PHASE_WAIT;
    say('Wait for it… watch the bobber.', 4);
  }

  function hookFish() {
    state.fish = state.waitingFish;
    state.waitingFish = null;
    state.wait.bite = false;
    state.phase = PHASE_FIGHT;
    say(`Hooked a ${state.fish.species.name}! Hold to reel — ease off when it runs!`, 4);
  }

  function lose(reason) {
    state.lastLoss = reason;
    state.fish = null;
    state.phase = PHASE_LOST;
  }

  function catchFish() {
    const f = state.fish;
    const entry = {
      name: f.species.name, kg: f.kg, value: f.value,
      spot: SPOTS[state.spot].name, time: TIMES[state.time].name,
    };
    state.catches.push(entry);
    state.dayValue += f.value;
    state.money += f.value;
    state.lastCatch = entry;
    state.fish = null;
    splash(state.bobber.x, state.bobber.y, 26, 90);
    state.phase = PHASE_CAUGHT;
    say(`${entry.name}, ${entry.kg.toFixed(2)} kg — worth $${entry.value}!`, 4);
  }

  function buy(itemId) {
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item || state.gear[itemId] || state.money < item.cost) return 0;
    state.money -= item.cost;
    state.gear[itemId] = true;
    say(`${item.name} bought.`, 2.5);
    return EVENT_BUY;
  }

  function gearReelPower() {
    return 1 + (state.gear.rod2 ? 0.3 : 0) + (state.gear.rod3 ? 0.6 : 0);
  }
  function gearTensionFactor() {
    return 1 - (state.gear.rod2 ? 0.15 : 0) - (state.gear.rod3 ? 0.3 : 0);
  }
  function snapLimit() {
    return FIGHT.snapBase + (state.gear.line ? 20 : 0);
  }

  function stepFight(dt, act) {
    const f = state.fish;
    const s = f.species.strength;
    let events = 0;
    f.wiggle += dt * 6;

    // The fish's runs: it bolts, the line screams, and reeling then is a mistake.
    f.runTimer -= dt;
    if (f.runTimer <= 0 && f.running <= 0) {
      f.running = random.range(FIGHT.runLength[0], FIGHT.runLength[1]);
      f.runTimer = random.range(FIGHT.runEvery[0], FIGHT.runEvery[1]);
      if (random.next() < 0.55) {
        f.jumping = 0.7;
        events |= EVENT_JUMP;
        splash(f.x ?? state.bobber.x, WATER_TOP + 4, 14, 70);
      }
    }
    if (f.running > 0) {
      f.running -= dt;
      // A run strains the line, but letting go always bleeds tension off: the correct
      // answer to a run is to stop reeling, never to hold on through it.
      f.tension += FIGHT.runTension * (0.5 + 0.5 * s) * dt;
      f.distance = Math.min(140, f.distance + FIGHT.runGain * (0.5 + 0.5 * s) * dt);
    }
    f.jumpTimer -= dt;
    if (f.jumpTimer <= 0 && f.jumping <= 0 && f.running > 0) {
      f.jumping = 0.7;
      f.jumpTimer = random.range(3, 7);
      events |= EVENT_JUMP;
    }
    if (f.jumping > 0) f.jumping -= dt;

    if (act.reel) {
      f.distance -= FIGHT.reelBase * gearReelPower() * dt;
      // Stronger fish strain the line faster while reeled, but only gently more:
      // a patient angler must still be able to land the lake's biggest fish.
      f.tension += FIGHT.tensionReel * gearTensionFactor() * (0.6 + 0.4 * s) * dt;
      if (f.running > 0) f.tension += FIGHT.runTension * 0.6 * s * dt;
    } else {
      f.tension -= FIGHT.tensionDecay * dt;
      f.distance = Math.min(140, f.distance + FIGHT.fishGain * dt);
    }
    f.tension = clamp(f.tension, 0, 140);

    // The fish's screen position follows its distance: close = near the bank, far = out deep.
    const pull = 1 - f.distance / 140;
    f.x = state.bobber.x - pull * (state.bobber.x - (ROD_TIP.x + 60));
    // A jumping fish clears the surface: the lift grows with its depth, so the peak of
    // the arc is always above the waterline.
    const jumpLift = f.jumping > 0 ? Math.sin((0.7 - f.jumping) / 0.7 * Math.PI) * (90 + f.depth * 220) : 0;
    f.y = WATER_TOP + 30 + f.depth * 240 - jumpLift;

    if (f.tension > snapLimit()) {
      f.snapTimer += dt;
      if (f.snapTimer >= FIGHT.snapTime) {
        lose(`The line snapped at ${Math.round(f.tension)} tension — the ${f.species.name} is gone.`);
        return events | EVENT_SNAPPED;
      }
    } else f.snapTimer = 0;
    if (f.tension < FIGHT.slackLow) {
      f.slackTimer += dt;
      if (f.slackTimer >= FIGHT.slackTime) {
        lose(`Too much slack — the ${f.species.name} shook the hook free.`);
        return events | EVENT_ESCAPED;
      }
    } else f.slackTimer = 0;

    if (f.distance <= 2) {
      catchFish();
      return events | EVENT_CAUGHT;
    }
    return events;
  }

  function step(dt, act) {
    let events = 0;
    state.elapsed += dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const a of state.ambient) {
      a.x += a.speed * dt;
      if (a.x < 360) { a.x = 360; a.speed = Math.abs(a.speed); }
      if (a.x > 1240) { a.x = 1240; a.speed = -Math.abs(a.speed); }
    }

    if (act.spot !== undefined) state.spot = clamp(act.spot, 0, SPOTS.length - 1);
    if (act.time !== undefined) state.time = clamp(act.time, 0, TIMES.length - 1);

    switch (state.phase) {
      case PHASE_SELECT: {
        if (act.confirm && state.castsLeft > 0) {
          const x = act.castX !== undefined ? act.castX : CAST_SPOTS[state.spot];
          const y = act.castY !== undefined ? act.castY : 520;
          startCast(x, y);
          events |= EVENT_CAST;
        }
        break;
      }
      case PHASE_CAST: {
        state.castAnim.t += dt / 0.55;
        const t = Math.min(1, state.castAnim.t);
        const x = ROD_TIP.x + (state.castAnim.toX - ROD_TIP.x) * t;
        const y = ROD_TIP.y + (state.castAnim.toY - ROD_TIP.y) * t - Math.sin(t * Math.PI) * 130;
        state.bobber.x = x;
        state.bobber.y = y;
        if (t >= 1) {
          splash(state.castAnim.toX, state.castAnim.toY, 16, 60);
          beginWait();
          events |= EVENT_SPLASH;
        }
        break;
      }
      case PHASE_WAIT: {
        state.wait.t += dt;
        // Bobber bobs with the water; a nibble dips it briefly, the bite sinks it.
        state.bobber.dip = Math.max(0, state.bobber.dip - dt * 3);
        if (!state.wait.bite) {
          if (state.wait.t >= state.wait.nextNibble) {
            if (state.wait.nibblesLeft > 0) {
              state.wait.nibblesLeft -= 1;
              state.wait.nextNibble = state.wait.t + random.range(1.2, 2.6);
              state.bobber.dip = 1;
              events |= EVENT_NIBBLE;
            } else {
              state.wait.bite = true;
              state.wait.biteTimer = FIGHT.biteWindow;
              state.bobber.dip = 2;
              events |= EVENT_BITE;
              say('STRIKE! Press Space or click — NOW!', 1.6);
            }
          }
        } else {
          state.wait.biteTimer -= dt;
          state.bobber.dip = 2;
          if (act.confirm) {
            hookFish();
            events |= EVENT_HOOK;
          } else if (state.wait.biteTimer <= 0) {
            state.waitingFish = null;
            state.phase = PHASE_SELECT;
            say('Too slow — it took the bait and left.', 3);
            events |= EVENT_GONE;
          }
        }
        break;
      }
      case PHASE_FIGHT: {
        events |= stepFight(dt, act);
        break;
      }
      case PHASE_CAUGHT: {
        if (act.confirm) state.phase = PHASE_SHOP;
        break;
      }
      case PHASE_LOST: {
        if (act.confirm) state.phase = state.castsLeft > 0 ? PHASE_SELECT : PHASE_DAYEND;
        break;
      }
      case PHASE_SHOP: {
        if (act.buy) events |= buy(act.buy);
        if (act.endDay) {
          state.phase = PHASE_DAYEND;
          if (state.dayValue > state.bestDay) state.bestDay = state.dayValue;
        } else if (act.confirm) {
          state.phase = state.castsLeft > 0 ? PHASE_SELECT : PHASE_DAYEND;
          if (state.phase === PHASE_DAYEND && state.dayValue > state.bestDay) state.bestDay = state.dayValue;
        }
        break;
      }
      case PHASE_DAYEND: {
        if (act.restart) reset();
        break;
      }
      default:
        break;
    }
    return events;
  }

  reset();
  return {
    state, reset, step, buy,
    snapLimit, gearReelPower,
    rodTip: ROD_TIP,
  };
}

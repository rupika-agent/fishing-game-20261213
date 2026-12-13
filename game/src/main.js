// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there.
//
// ?seed=N fixes the lake's luck. ?shot=cover|spots|shop|dusk (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, PHASE_DAYEND, STEP, WATER_TOP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import {
  EVENT_BITE, EVENT_BUY, EVENT_CAST, EVENT_CAUGHT, EVENT_ESCAPED, EVENT_HOOK,
  EVENT_JUMP, EVENT_NIBBLE, EVENT_SNAPPED, EVENT_SPLASH,
} from './world.js';
import { ACTION_CONFIRM, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
// Test and screenshot hook: the live world, so a harness can watch a real game being played.
window.__duskline = world;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best day then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let reelTickTimer = 0;
  let prevPhase = world.state.phase;

  function announce(message) {
    status.textContent = message;
  }

  function playEvents(events) {
    if (events & EVENT_CAST) audio.cast();
    if (events & EVENT_SPLASH) audio.splash();
    if (events & EVENT_NIBBLE) audio.nibble();
    if (events & EVENT_BITE) audio.bite();
    if (events & EVENT_HOOK) audio.hook();
    if (events & EVENT_JUMP) audio.jump();
    if (events & EVENT_SNAPPED) audio.snap();
    if (events & EVENT_ESCAPED) audio.escape();
    if (events & EVENT_CAUGHT) {
      audio.catch();
      if (world.state.dayValue > best) {
        best = world.state.dayValue;
        saveBest(best);
      }
    }
    if (events & EVENT_BUY) audio.buy();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const actions = input.takeActions();
    const picks = input.takePicks();
    const click = input.takeClick();
    const state = world.state;

    // Route a click through the current screen's zones first; a click on a card, a shop
    // item or a button is that action, not a cast or a strike.
    let confirm = (actions & ACTION_CONFIRM) !== 0;
    let buy = undefined;
    let endDay = false;
    let restart = false;
    let castX;
    let castY;
    if (click) {
      const zones = renderer.zonesFor(state);
      let hit = null;
      for (const z of zones) {
        if (click.x >= z.x && click.x <= z.x + z.w && click.y >= z.y && click.y <= z.y + z.h) {
          hit = z;
          break;
        }
      }
      if (hit) {
        confirm = hit.id === 'cast' || hit.id === 'confirm' || hit.id === 'next' || hit.id === 'restart';
        if (hit.id === 'buy') buy = hit.data;
        else if (hit.id === 'endday') endDay = true;
        else if (hit.id === 'restart') restart = true;
        else if (hit.id === 'spot') picks.spot = hit.data;
        else if (hit.id === 'time') picks.time = hit.data;
        else if (hit.id === 'cast') { castX = undefined; castY = undefined; }
      } else if (state.phase === 'select' && click.y > WATER_TOP) {
        // Clicked open water on the select screen: cast right there.
        castX = click.x;
        castY = click.y;
      }
    }
    if (state.phase === PHASE_DAYEND && confirm) restart = true;

    const act = {
      confirm,
      reel: input.reelHeld(),
      spot: picks.spot,
      time: picks.time,
      buy,
      endDay,
      restart,
      castX,
      castY,
    };

    while (accumulator >= STEP) {
      const events = world.step(STEP, act);
      // One-shot actions fire on the first step only; holding the reel stays held.
      act.confirm = false;
      act.buy = undefined;
      act.endDay = false;
      act.restart = false;
      act.spot = undefined;
      act.time = undefined;
      act.castX = undefined;
      act.castY = undefined;
      playEvents(events);
      accumulator -= STEP;
      if (world.state.phase === 'fight' && act.reel) {
        reelTickTimer -= STEP;
        if (reelTickTimer <= 0) {
          audio.reelTick();
          reelTickTimer = 0.12;
        }
      }
    }
    if (world.state.phase === 'dayend' && prevPhase !== 'dayend') audio.dayEnd();
    prevPhase = world.state.phase;
    renderer.draw(world.state, best);
  }

  // Leaving the tab pauses nothing (the lake waits), but sound unlocks on the first gesture.
  canvas.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });

  announce('Duskline Lake. Pick a spot and a time, then cast.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

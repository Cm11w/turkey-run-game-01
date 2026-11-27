// Gobble Run — the game loop and the screen manager.
// Boots the world, reads input once per frame, steps the rules at a fixed
// 60 Hz tick, drains the world's sound queue, and draws the current screen.
// In screenshot mode (?shot=title|farm|kitchen|end) it stages one scene with
// the autopilot, renders a single frame and raises window.__shotReady.

import { VIEW_WIDTH, VIEW_HEIGHT, STEP, GOAL_DISTANCE } from './config.js';
import { createWorld, stepWorld, EVENT_OVER } from './world.js';
import { createInput, KEY_JUMP, KEY_DUCK, KEY_DASH, KEY_PAUSE, KEY_MUTE, KEY_RESTART, KEY_START } from './input.js';
import { createAudio } from './audio.js';
import { drawWorld, drawHUD, drawTitle, drawEnd, drawPaused, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') || '1', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 1;
const shotName = params.get('shot');

const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();
let paused = false;
let shotScreen = null;

function playSounds(state) {
  for (const name of state.sounds) {
    if (typeof audio[name] === 'function') audio[name]();
  }
}

function readControls() {
  return {
    move: input.moveDirection(),
    jump: input.wasPressed(KEY_JUMP),
    duck: input.isHeld(KEY_DUCK),
    dash: input.wasPressed(KEY_DASH),
  };
}

function startRun() {
  world.reset();
  world.state.screen = 'play';
  world.state.best = startRun.best;
  paused = false;
  audio.unlock();
  audio.click();
}
startRun.best = 0;

function backToTitle() {
  world.reset();
  world.state.screen = 'title';
  paused = false;
}

function handleMenuClicks() {
  const clicks = input.takeClicks();
  if (clicks.length === 0) return false;
  audio.unlock();
  return true;
}

function frame() {
  const state = world.state;
  try {
    // Global keys.
    if (input.wasPressed(KEY_MUTE)) {
      const muted = audio.toggleMute();
      state.muted = muted;
    }
    if (input.wasPressed(KEY_RESTART) && state.screen !== 'title') startRun();

    if (state.screen === 'title') {
      if (input.wasPressed(KEY_START) || handleMenuClicks()) {
        startRun();
      } else {
        stepWorld(world, STEP, { move: 0, jump: false, duck: false, dash: false });
      }
    } else if (state.screen === 'play') {
      if (input.wasPressed(KEY_PAUSE)) paused = !paused;
      if (!paused) {
        const events = stepWorld(world, STEP, readControls());
        playSounds(state);
        if (events & EVENT_OVER) {
          startRun.best = Math.max(startRun.best, state.overStats.best);
          state.best = startRun.best;
        }
      }
    } else if (state.screen === 'over') {
      if (input.wasPressed(KEY_START) || handleMenuClicks()) startRun();
    }

    // Draw.
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    if (state.screen === 'title') {
      drawTitle(ctx, state);
    } else if (state.screen === 'over') {
      drawEnd(ctx, state);
    } else {
      drawWorld(ctx, state);
      drawHUD(ctx, state);
      if (paused) drawPaused(ctx);
    }
  } catch (error) {
    window.__gameError = String(error && error.message ? error.message : error);
    throw error;
  }
  input.endFrame();
}

function loop() {
  frame();
  requestAnimationFrame(loop);
}

if (shotName) {
  // Screenshot mode: stage the scene, draw one frame, signal readiness.
  try {
    const staged = stageShot(shotName, world, (dt, controls) => stepWorld(world, dt, controls));
    shotScreen = staged.screen;
    world.state.best = staged.best;
    const state = world.state;
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    if (shotScreen === SCREEN_TITLE) drawTitle(ctx, state);
    else if (shotScreen === SCREEN_OVER) drawEnd(ctx, state);
    else {
      drawWorld(ctx, state);
      drawHUD(ctx, state);
    }
    window.__gameReady = true;
    window.__shotReady = true;
  } catch (error) {
    window.__gameError = String(error && error.message ? error.message : error);
  }
} else {
  window.__gameReady = true;
  backToTitle();
  requestAnimationFrame(loop);
}

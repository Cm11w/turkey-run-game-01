// Gobble Run — screenshot scenes behind ?shot=title|farm|kitchen|end.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a small autopilot (jump the hazard ahead, chase
// the nearest food when it is safe, hide when the farmer is close, dash when
// cornered), so the frame is what a short game really looks like and the same
// seed always gives the same frame.

import { STEP, GROUND_Y, PLAYER, HINT_SECONDS, baseScrollSpeed } from './config.js';
import { EVENT_OVER, teleport, placeHazard } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 5;
const FARM_SECONDS = 12;
const KITCHEN_SECONDS = 5;
const END_LIMIT_SECONDS = 90;
const JUMP_AHEAD = 400;
const KNIFE_DODGE = 110;
const CORN_SAFE_AHEAD = 320;

// The autopilot's controls for one step of the world.
export function autopilot(state) {
  const p = state.player;
  const controls = { move: 0, jump: false, duck: false, dash: false };

  // Hide when the farmer is breathing down the turkey's neck and a
  // haystack is right here; slip out once the trail is cold again.
  if (p.hiding) {
    if (state.gap > 62) controls.move = 1;
    return controls;
  }
  if (state.gap < 32) {
    for (const hay of state.haystacks) {
      if (Math.abs(hay.x - p.x) < 90) {
        controls.duck = true;
        return controls;
      }
    }
  }

  // Panic dash: a hazard is about to clip the turkey while it is coming
  // down from a jump, when no new jump is possible. Dash through it on the
  // brief shield instead of taking the hit.
  if (p.dashCooldown <= 0 && p.invuln <= 0 && !p.onGround && p.vy > 0) {
    for (const h of state.hazards) {
      if (h.kind === 'puddle' || h.kind === 'knife-fall') continue;
      const nearX = h.x - (p.x + PLAYER.width) < 110 && h.x + h.w > p.x - 110;
      if (nearX && h.y < p.y) {
        controls.dash = true;
        break;
      }
    }
  }

  // A falling knife aimed at the turkey: predict where it will land and step
  // aside early. The knife keeps drifting left with the world while it falls,
  // so the landing spot is left of where it is now.
  for (const h of state.hazards) {
    if (h.kind === 'knife-fall' && h.y < GROUND_Y - 140) {
      const fallTime = Math.sqrt(Math.max(0, (2 * (GROUND_Y - h.y)) / 1800));
      const landingX = h.x - baseScrollSpeed(state.distance) * fallTime;
      const centre = p.x + PLAYER.width / 2;
      if (Math.abs(landingX - centre) < 90) {
        controls.move = landingX > centre ? -1 : 1;
        return controls;
      }
    }
  }

  // A ground hazard close ahead: jump it. A puddle: jump it too, to stay fast.
  // Timing matters more than earliness: the jump is timed so the hazard
  // arrives under the turkey near the top of its arc and has cleared before
  // it lands — one jump per hazard, no re-jump for the same one. The
  // threshold adapts to the world's speed, so it works in every zone.
  // The hazard scan runs whether or not the turkey is airborne, so it never
  // drifts toward food (and into a hazard) mid-jump.
  let hazardAhead = false;
  let nearestDx = Infinity;
  let nearestThreshold = JUMP_AHEAD;
  const scrollSpeed = baseScrollSpeed(state.distance);
  for (const h of state.hazards) {
    const dx = h.x - p.x;
    if (dx > 0 && dx < CORN_SAFE_AHEAD) hazardAhead = true;
    if (dx <= 0 || h.kind === 'knife-fall') continue;
    const extra = h.kind === 'pumpkin' ? 15 : h.kind === 'knife-ground' ? 90 : 0;
    const threshold = Math.max(120, Math.min(260, (scrollSpeed + extra) * 0.45));
    if (dx < nearestDx) {
      nearestDx = dx;
      nearestThreshold = threshold;
    }
  }
  if (p.onGround && nearestDx < nearestThreshold) controls.jump = true;

  // Chase the nearest food ahead when the way is clear — but stay near home:
  // running far right shortens the warning for the next hazard.
  if (!controls.jump && !hazardAhead && p.x < 430) {
    let best = null;
    for (const pk of state.pickups) {
      if (pk.taken) continue;
      const dx = pk.x - p.x;
      if (dx > -40 && dx < 420 && (best === null || dx < best.dx)) best = { pk, dx };
    }
    if (best) {
      const centre = p.x + PLAYER.width / 2;
      const target = best.pk.x + 17;
      if (target > centre + 10) controls.move = 1;
      else if (target < centre - 10) controls.move = -1;
    }
  }

  // Dash when cornered and the cooldown is ready.
  if (state.gap < 28 && p.dashCooldown <= 0 && p.onGround) controls.dash = true;
  return controls;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Names: title, farm, kitchen, end.
 */
export function stageShot(name, world, stepFn) {
  world.reset();
  const state = world.state;

  if (name === 'title') {
    state.screen = 'title';
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) stepFn(STEP, { move: 0, jump: false, duck: false, dash: false });
    // Freeze the blink on so the "press ENTER" prompt reads in the frame.
    state.time = 0.25;
    return { screen: SCREEN_TITLE, best: 0 };
  }

  state.screen = 'play';
  if (name === 'kitchen') {
    teleport(world, 700);
    for (let i = 0; i < KITCHEN_SECONDS / STEP; i += 1) {
      if (stepFn(STEP, autopilot(world.state)) & EVENT_OVER) break;
    }
    // Re-plant the kitchen's signature dangers in frame: a glowing oven and
    // a falling knife, then let them settle for a few steps. The turkey is
    // brought back to its home spot first so nothing lands on top of it.
    world.state.player.x = 330;
    placeHazard(world, 'oven', 1060);
    placeHazard(world, 'knife-fall', 1230);
    for (let i = 0; i < 36; i += 1) stepFn(STEP, autopilot(world.state));
    // The controls hint has served its purpose by now.
    world.state.runTime = HINT_SECONDS + 1;
    return { screen: world.state.screen === 'over' ? SCREEN_OVER : SCREEN_PLAY, best: world.state.best };
  }

  if (name === 'end') {
    teleport(world, 950);
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      if (stepFn(STEP, autopilot(world.state)) & EVENT_OVER) break;
    }
    // A full escape takes about a minute and a half of running, not the few
    // seconds this staged sprint needed from 950 m.
    world.state.runTime = 82;
    if (world.state.overStats) world.state.overStats.time = 82;
    world.state.time = 0.25;
    const over = world.state.screen === 'over';
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.best };
  }

  // Default: farm — a run in play in zone 1.
  for (let i = 0; i < FARM_SECONDS / STEP; i += 1) {
    if (stepFn(STEP, autopilot(world.state)) & EVENT_OVER) break;
  }
  world.state.runTime = HINT_SECONDS + 1;
  return { screen: world.state.screen === 'over' ? SCREEN_OVER : SCREEN_PLAY, best: world.state.best };
}

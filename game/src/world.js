// Gobble Run — the world: state, physics, spawning, collisions, scoring.
// The world knows nothing about keys or pixels on a screen: it steps forward
// from a controls object { move, jump, duck, dash } and reports what happened
// through an events bitmask and a sounds queue the main loop drains.

import {
  GROUND_Y,
  GOAL_DISTANCE,
  PIXELS_PER_METER,
  MAX_LIVES,
  GAP_MAX,
  GAP_START,
  GAP_HIT_LOSS,
  GAP_SPOTTED,
  PLAYER,
  ZONES,
  SPAWN_INTERVAL,
  SCORES,
  GAP,
  HAZARD,
  zoneAt,
  baseScrollSpeed,
} from './config.js';
import { makeRandom, randomRange, randomPick, randomChance } from './random.js';

export const EVENT_OVER = 1;
export const EVENT_HIT = 2;
export const EVENT_PICKUP = 4;
export const EVENT_ZONE = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_CAUGHT = 32;
export const EVENT_SPOTTED = 64;
export const EVENT_DASH = 128;

export const KIND_KNIFE_FALL = 'knife-fall';
export const KIND_KNIFE_GROUND = 'knife-ground';
export const KIND_OVEN = 'oven';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_FENCE = 'fence';
export const KIND_PUDDLE = 'puddle';
export const KIND_CORN = 'corn';
export const KIND_CRANBERRY = 'cranberry';
export const KIND_WISHBONE = 'wishbone';

export function createWorld(seed) {
  const world = {
    seed,
    rng: makeRandom(seed),
    state: null,
  };
  world.reset = function reset() {
    world.rng = makeRandom(world.seed);
    world.state = freshState(world.rng);
    return world.state;
  };
  world.state = freshState(world.rng);
  return world;
}

function freshState(rng) {
  return {
    rng,
    screen: 'title',
    time: 0,
    runTime: 0,
    distance: 0,
    score: 0,
    lives: MAX_LIVES,
    gap: GAP_START,
    corn: 0,
    cranberries: 0,
    wishbones: 0,
    nearMisses: 0,
    best: 0,
    player: {
      x: PLAYER.startX,
      y: GROUND_Y,
      vy: 0,
      onGround: true,
      ducking: false,
      hiding: false,
      haystack: null,
      dashTime: 0,
      dashCooldown: 0,
      invuln: 0,
      jumpGrace: 0,
      landGrace: 0,
      runPhase: 0,
      inPuddle: false,
    },
    farmer: { x: -200, spotted: false },
    hazards: [],
    pickups: [],
    haystacks: [],
    particles: [],
    popups: [],
    zone: 0,
    zoneBanner: 0,
    zoneBannerText: ZONES[0].label,
    spawnTimer: 1.4,
    hayTimer: 9,
    shake: 0,
    flash: 0,
    sounds: [],
    overKind: null,
    overStats: null,
    scrollOffset: 0,
  };
}

function playerBox(state) {
  const p = state.player;
  const height = p.ducking ? PLAYER.duckHeight : PLAYER.height;
  return { x: p.x + 6, y: p.y - height + 6, w: PLAYER.width - 12, h: height - 8 };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function hazardBox(hazard) {
  return { x: hazard.x + 6, y: hazard.y + 4, w: hazard.w - 12, h: hazard.h - 6 };
}

function spawnFeathers(state, count) {
  const p = state.player;
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x: p.x + randomRange(state.rng, 0, PLAYER.width),
      y: p.y - randomRange(state.rng, 10, PLAYER.height),
      vx: randomRange(state.rng, -140, 60),
      vy: randomRange(state.rng, -260, -40),
      life: randomRange(state.rng, 0.6, 1.1),
      maxLife: 1.1,
      color: randomPick(state.rng, ['#8a5a2b', '#b07a3e', '#e8d8b0', '#5d3a1a']),
      size: randomRange(state.rng, 4, 9),
      rot: randomRange(state.rng, 0, 6.28),
      rotV: randomRange(state.rng, -8, 8),
      shape: 'feather',
    });
  }
}

function spawnSparkles(state, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x: x + randomRange(state.rng, -14, 14),
      y: y + randomRange(state.rng, -14, 14),
      vx: randomRange(state.rng, -60, 60),
      vy: randomRange(state.rng, -120, -20),
      life: randomRange(state.rng, 0.4, 0.8),
      maxLife: 0.8,
      color,
      size: randomRange(state.rng, 3, 6),
      rot: 0,
      rotV: 0,
      shape: 'dot',
    });
  }
}

function addPopup(state, x, y, text, color) {
  state.popups.push({ x, y, text, color, life: 1.2, maxLife: 1.2 });
}

function spawnHazard(state, kind, x) {
  const ground = GROUND_Y;
  if (kind === KIND_KNIFE_FALL) {
    state.hazards.push({ kind, x, y: -80, w: 26, h: 66, vy: 0, rot: 0.5, counted: false, hitDone: false });
  } else if (kind === KIND_KNIFE_GROUND) {
    state.hazards.push({ kind, x, y: ground - 22, w: 66, h: 22, vy: 0, rot: 0, counted: false, hitDone: false });
  } else if (kind === KIND_OVEN) {
    state.hazards.push({ kind, x, y: ground - HAZARD.ovenHeight, w: HAZARD.ovenWidth, h: HAZARD.ovenHeight, vy: 0, rot: 0, counted: false, hitDone: false });
  } else if (kind === KIND_PUMPKIN) {
    state.hazards.push({ kind, x, y: ground - 52, w: 52, h: 52, vy: 0, rot: 0, counted: false, hitDone: false });
  } else if (kind === KIND_FENCE) {
    state.hazards.push({ kind, x, y: ground - HAZARD.fenceHeight, w: HAZARD.fenceWidth, h: HAZARD.fenceHeight, vy: 0, rot: 0, counted: false, hitDone: false });
  } else if (kind === KIND_PUDDLE) {
    state.hazards.push({ kind, x, y: ground - 16, w: HAZARD.puddleWidth, h: 16, vy: 0, rot: 0, counted: false, hitDone: false });
  }
}

function spawnPickup(state, kind, x, y) {
  state.pickups.push({ kind, x, y, w: 34, h: 34, bob: randomRange(state.rng, 0, 6.28), taken: false });
}

function countKind(state, kind) {
  let count = 0;
  for (let i = 0; i < state.hazards.length; i += 1) {
    if (state.hazards[i].kind === kind) count += 1;
  }
  return count;
}

// Pick a hazard kind for this zone that is not already crowding the screen:
// no more than two of any kind at once, so the run never turns into a wall
// of the same obstacle that no jump can chain over.
function pickHazardKind(state, rng, zone) {
  const table = [
    [KIND_KNIFE_FALL, KIND_PUMPKIN, KIND_FENCE, KIND_PUDDLE, KIND_KNIFE_FALL, KIND_PUMPKIN],
    [KIND_KNIFE_FALL, KIND_PUMPKIN, KIND_FENCE, KIND_PUDDLE, KIND_OVEN, KIND_KNIFE_FALL],
    [KIND_OVEN, KIND_KNIFE_FALL, KIND_KNIFE_GROUND, KIND_PUMPKIN, KIND_OVEN, KIND_PUDDLE],
  ][zone];
  for (let tries = 0; tries < 4; tries += 1) {
    const kind = randomPick(rng, table);
    if (countKind(state, kind) < 2) return kind;
  }
  return null;
}

function spawnPattern(state) {
  const rng = state.rng;
  const zone = state.zone;
  const x = 1320 + randomRange(rng, 0, 140);
  const roll = rng();

  // A pickup trail sometimes appears on its own, with no hazard beside it.
  if (roll < 0.16) {
    const kind = randomChance(rng, 0.75) ? KIND_CORN : KIND_CRANBERRY;
    const count = randomChance(rng, 0.5) ? 3 : 2;
    for (let i = 0; i < count; i += 1) {
      spawnPickup(state, kind, x + i * 56, GROUND_Y - 120 - (i % 2) * 40);
    }
    return;
  }
  if (roll < 0.19) {
    spawnPickup(state, KIND_WISHBONE, x, GROUND_Y - 150);
    return;
  }

  const kind = pickHazardKind(state, rng, zone);
  if (kind === null) {
    spawnPickup(state, KIND_CORN, x, GROUND_Y - 130);
    return;
  }
  spawnHazard(state, kind, x);

  // A second, lighter hazard sometimes follows close behind in later zones,
  // never the same kind twice in a row.
  if (zone > 0 && randomChance(rng, 0.18 + zone * 0.08)) {
    const second = randomPick(rng, [KIND_PUMPKIN, KIND_FENCE, KIND_PUDDLE]);
    if (second !== kind && countKind(state, second) < 1) {
      spawnHazard(state, second, x + randomRange(rng, 300, 420));
    }
  }

  // Corn often rides just above a hazard, rewarding a well-timed jump.
  if (randomChance(rng, 0.45)) {
    spawnPickup(state, KIND_CORN, x + 30, GROUND_Y - 170);
  }
}

function updateParticles(state, dt) {
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 500 * dt;
    p.rot += p.rotV * dt;
  }
  for (let i = state.popups.length - 1; i >= 0; i -= 1) {
    const p = state.popups[i];
    p.life -= dt;
    p.y -= 42 * dt;
    if (p.life <= 0) state.popups.splice(i, 1);
  }
}

function endRun(state, kind) {
  state.screen = 'over';
  state.overKind = kind;
  state.overStats = {
    distance: Math.floor(state.distance),
    score: Math.floor(state.score),
    corn: state.corn,
    cranberries: state.cranberries,
    wishbones: state.wishbones,
    nearMisses: state.nearMisses,
    time: state.runTime,
    best: Math.max(state.best, Math.floor(state.score)),
  };
  state.best = state.overStats.best;
  state.sounds.push(kind === 'escaped' ? 'win' : 'lose');
  return kind === 'escaped' ? EVENT_OVER | EVENT_ESCAPED : EVENT_OVER | EVENT_CAUGHT;
}

function hitPlayer(state) {
  const p = state.player;
  state.lives -= 1;
  state.gap = Math.max(0, state.gap - GAP_HIT_LOSS);
  p.invuln = PLAYER.invulnTime;
  state.shake = 14;
  state.flash = 0.35;
  spawnFeathers(state, 14);
  addPopup(state, p.x + 10, p.y - PLAYER.height - 20, 'OUCH!', '#ff5a3c');
  state.sounds.push('thud');
  if (state.lives <= 0) return endRun(state, 'caught');
  return EVENT_HIT;
}

// Plant one hazard at a screen position (used by screenshots to stage a
// scene with a chosen obstacle in frame).
export function placeHazard(world, kind, x) {
  spawnHazard(world.state, kind, x);
}

// Move the world to a distance (used by screenshots): clear the field, set
// the zone, and plant a few zone-fitting obstacles ahead of the turkey.
export function teleport(world, distance) {
  const state = world.state;
  state.distance = distance;
  state.zone = zoneAt(distance);
  state.zoneBanner = 0;
  state.hazards = [];
  state.pickups = [];
  state.haystacks = [];
  state.particles = [];
  state.popups = [];
  state.spawnTimer = 1.2;
  if (distance >= 650) {
    spawnHazard(state, KIND_OVEN, 900);
    spawnHazard(state, KIND_KNIFE_FALL, 1080);
    spawnPickup(state, KIND_CORN, 760, GROUND_Y - 130);
    spawnPickup(state, KIND_CRANBERRY, 1180, GROUND_Y - 130);
  } else if (distance >= 300) {
    spawnHazard(state, KIND_PUMPKIN, 950);
    spawnHazard(state, KIND_FENCE, 1150);
    spawnPickup(state, KIND_CORN, 820, GROUND_Y - 130);
  } else {
    spawnHazard(state, KIND_PUMPKIN, 980);
    spawnPickup(state, KIND_CORN, 830, GROUND_Y - 130);
    spawnPickup(state, KIND_CORN, 890, GROUND_Y - 130);
  }
  state.haystacks.push({ x: 620, y: GROUND_Y - 92, w: 124, h: 92 });
}

export function stepWorld(world, dt, controls) {
  const state = world.state;
  const rng = state.rng;
  let events = 0;
  state.sounds = [];
  state.time += dt;

  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 1.4);
  if (state.zoneBanner > 0) state.zoneBanner -= dt;

  // Title attract mode: the turkey runs in place behind the title card.
  if (state.screen === 'title') {
    const p = state.player;
    p.runPhase += dt * 11;
    state.scrollOffset += 130 * dt;
    state.distance += (130 * dt) / PIXELS_PER_METER;
    if (state.distance >= GOAL_DISTANCE) state.distance = 0;
    updateParticles(state, dt);
    return events;
  }

  if (state.screen !== 'play') {
    updateParticles(state, dt);
    return events;
  }

  const p = state.player;
  state.runTime += dt;

  if (p.invuln > 0) p.invuln -= dt;
  if (p.jumpGrace > 0) p.jumpGrace -= dt;
  if (p.landGrace > 0) p.landGrace -= dt;
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (p.dashTime > 0) p.dashTime -= dt;

  // Hiding freezes the world: the farmer loses the trail while the turkey
  // sits still inside a haystack.
  const hiding = p.hiding;
  let scrollSpeed = 0;
  if (!hiding) {
    scrollSpeed = baseScrollSpeed(state.distance);
    if (p.inPuddle) scrollSpeed *= 0.55;
    if (p.dashTime > 0) scrollSpeed *= PLAYER.dashSpeed;
  }

  // Dash: a burst of speed and a brief invulnerable window. It works in the
  // air too — a last-second save when a hazard arrives mid-jump.
  if (controls.dash && p.dashCooldown <= 0 && !hiding) {
    p.dashTime = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    p.invuln = Math.max(p.invuln, 0.6);
    state.gap = Math.min(GAP_MAX, state.gap + GAP.dash);
    state.sounds.push('gobble');
    state.sounds.push('dash');
    events |= EVENT_DASH;
  }

  // Jump and duck. The first moments of a jump are forgiving: the turkey is
  // already leaving the ground, so a hazard it just cleared does not clip
  // it on the way up. That keeps narrow escapes fair.
  if (controls.jump && p.onGround && !hiding) {
    p.vy = -PLAYER.jumpSpeed;
    p.onGround = false;
    p.ducking = false;
    p.jumpGrace = 0.09;
    state.sounds.push('jump');
  }
  p.ducking = !!controls.duck && p.onGround && !hiding;

  // Hide: ducking while overlapping a haystack tucks the turkey inside it.
  if (!hiding && controls.duck && p.onGround) {
    const box = playerBox(state);
    for (let i = 0; i < state.haystacks.length; i += 1) {
      const hay = state.haystacks[i];
      if (boxesOverlap(box, { x: hay.x, y: hay.y, w: hay.w, h: hay.h })) {
        p.hiding = true;
        p.haystack = hay;
        addPopup(state, hay.x + 20, hay.y - 24, 'HIDDEN...', '#e8c25a');
        break;
      }
    }
  }
  // Leave the haystack by moving or jumping.
  if (p.hiding && (controls.move !== 0 || controls.jump)) {
    p.hiding = false;
    p.haystack = null;
  }

  // Horizontal movement.
  if (!p.hiding) {
    p.x += controls.move * PLAYER.moveSpeed * dt;
    p.x = Math.max(PLAYER.minX, Math.min(PLAYER.maxX, p.x));
    p.runPhase += dt * (6 + Math.abs(controls.move) * 6 + scrollSpeed / 60);
  }

  // Vertical physics. Landing grants a brief grace: a fast hazard that
  // arrives in the very step the turkey touches down is a jump it can still
  // make, not a hit it could never have dodged.
  if (!p.onGround || p.vy !== 0) {
    p.vy += PLAYER.gravity * dt;
    p.y += p.vy * dt;
    if (p.y >= GROUND_Y) {
      p.y = GROUND_Y;
      p.vy = 0;
      if (!p.onGround) p.landGrace = 0.08;
      p.onGround = true;
    }
  }

  // Advance the world.
  const meters = (scrollSpeed * dt) / PIXELS_PER_METER;
  state.distance += meters;
  state.score += meters * SCORES.perMeter;
  state.scrollOffset += scrollSpeed * dt;

  // The farmer slowly closes in; clean play and food push him back.
  state.gap -= GAP.driftPerSecond * dt;
  if (p.hiding) state.gap += GAP.hidePerSecond * dt;
  if (p.inPuddle) state.gap -= GAP.puddlePerSecond * dt;
  state.gap = Math.max(0, Math.min(GAP_MAX, state.gap));
  state.farmer.x = p.x - 70 - state.gap * 3.2;

  // Spotted: the farmer is close enough to see the turkey.
  const spotted = state.gap < GAP_SPOTTED;
  if (spotted && !state.farmer.spotted) {
    state.sounds.push('spotted');
    state.sounds.push('alarm');
    events |= EVENT_SPOTTED;
  }
  state.farmer.spotted = spotted;

  // Spawning.
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    spawnPattern(state);
    state.spawnTimer = SPAWN_INTERVAL[state.zone] * randomRange(rng, 0.85, 1.25);
  }
  state.hayTimer -= dt;
  if (state.hayTimer <= 0) {
    state.haystacks.push({ x: 1350, y: GROUND_Y - 92, w: 124, h: 92 });
    state.hayTimer = randomRange(rng, 11, 17);
  }

  // Move hazards.
  for (let i = state.hazards.length - 1; i >= 0; i -= 1) {
    const h = state.hazards[i];
    if (h.kind === KIND_KNIFE_FALL) {
      h.vy += 1800 * dt;
      h.y += h.vy * dt;
      h.x -= scrollSpeed * dt;
      h.rot += dt * 2;
      if (h.y + h.h >= GROUND_Y) {
        h.kind = KIND_KNIFE_GROUND;
        h.y = GROUND_Y - 22;
        h.w = 66;
        h.h = 22;
        h.rot = 0;
      }
    } else if (h.kind === KIND_KNIFE_GROUND) {
      h.x -= (scrollSpeed + HAZARD.knifeSlideSpeed) * dt;
    } else if (h.kind === KIND_PUMPKIN) {
      h.x -= (scrollSpeed + HAZARD.pumpkinSpeed) * dt;
      h.rot += ((scrollSpeed + HAZARD.pumpkinSpeed) * dt) / 26;
    } else {
      h.x -= scrollSpeed * dt;
    }
    if (h.x < -180) state.hazards.splice(i, 1);
  }

  // Move pickups and haystacks.
  for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
    const pk = state.pickups[i];
    pk.x -= scrollSpeed * dt;
    pk.bob += dt * 4;
    if (pk.x < -80 || pk.taken) state.pickups.splice(i, 1);
  }
  for (let i = state.haystacks.length - 1; i >= 0; i -= 1) {
    const hay = state.haystacks[i];
    if (!p.hiding || hay !== p.haystack) hay.x -= scrollSpeed * dt;
    if (hay.x < -180) {
      if (p.haystack === hay) {
        p.hiding = false;
        p.haystack = null;
      }
      state.haystacks.splice(i, 1);
    }
  }

  // Gravy puddle underfoot?
  p.inPuddle = false;
  for (let i = 0; i < state.hazards.length; i += 1) {
    const h = state.hazards[i];
    if (h.kind === KIND_PUDDLE && boxesOverlap(playerBox(state), hazardBox(h))) {
      p.inPuddle = true;
      break;
    }
  }

  // Hazard collisions (hiding, the invulnerable flash, the first moments of
  // a jump and the moment of landing all protect).
  if (!p.hiding && p.invuln <= 0 && p.jumpGrace <= 0 && p.landGrace <= 0) {
    const box = playerBox(state);
    for (let i = 0; i < state.hazards.length; i += 1) {
      const h = state.hazards[i];
      if (h.kind === KIND_PUDDLE || h.hitDone) continue;
      if (boxesOverlap(box, hazardBox(h))) {
        h.hitDone = true;
        const result = hitPlayer(state);
        events |= result;
        if (events & EVENT_OVER) {
          updateParticles(state, dt);
          return events;
        }
        break;
      }
    }
  }

  // Near misses: a jumpable hazard slips past untouched.
  const box = playerBox(state);
  for (let i = 0; i < state.hazards.length; i += 1) {
    const h = state.hazards[i];
    if (h.counted || h.hitDone || h.kind === KIND_PUDDLE) continue;
    if (h.x + h.w < p.x) {
      h.counted = true;
      if (!p.hiding && Math.abs(box.y + box.h - (h.y + h.h)) < 130) {
        state.nearMisses += 1;
        state.score += SCORES.nearMiss;
        state.gap = Math.min(GAP_MAX, state.gap + GAP.nearMiss);
        addPopup(state, p.x + 20, p.y - PLAYER.height - 26, 'NEAR MISS +25', '#ffd76a');
      }
    }
  }

  // Pickup collisions.
  for (let i = 0; i < state.pickups.length; i += 1) {
    const pk = state.pickups[i];
    if (pk.taken) continue;
    if (boxesOverlap(box, { x: pk.x - 6, y: pk.y - 6, w: pk.w + 12, h: pk.h + 12 })) {
      pk.taken = true;
      if (pk.kind === KIND_CORN) {
        state.corn += 1;
        state.score += SCORES.corn;
        state.gap = Math.min(GAP_MAX, state.gap + GAP.corn);
        addPopup(state, pk.x, pk.y - 20, '+50', '#ffd23e');
        spawnSparkles(state, pk.x + 17, pk.y + 17, '#ffd23e', 8);
        state.sounds.push('pickup');
      } else if (pk.kind === KIND_CRANBERRY) {
        state.cranberries += 1;
        state.score += SCORES.cranberry;
        state.gap = Math.min(GAP_MAX, state.gap + GAP.cranberry);
        addPopup(state, pk.x, pk.y - 20, '+100', '#ff6b8a');
        spawnSparkles(state, pk.x + 17, pk.y + 17, '#c2274b', 10);
        state.sounds.push('pickup');
      } else {
        state.wishbones += 1;
        state.score += SCORES.wishbone;
        state.gap = Math.min(GAP_MAX, state.gap + GAP.wishbone);
        if (state.lives < MAX_LIVES) state.lives += 1;
        addPopup(state, pk.x, pk.y - 20, 'WISHBONE! +250', '#ffd76a');
        spawnSparkles(state, pk.x + 17, pk.y + 17, '#ffd76a', 16);
        state.sounds.push('wishbone');
      }
      events |= EVENT_PICKUP;
    }
  }

  // Zone change.
  const newZone = zoneAt(state.distance);
  if (newZone !== state.zone) {
    state.zone = newZone;
    state.zoneBanner = 2.6;
    state.zoneBannerText = ZONES[newZone].label;
    state.sounds.push('zone');
    events |= EVENT_ZONE;
  }

  // Caught by the farmer, or escaped to the woods.
  if (state.gap <= 0) {
    events |= endRun(state, 'caught');
    updateParticles(state, dt);
    return events;
  }
  if (state.distance >= GOAL_DISTANCE) {
    events |= endRun(state, 'escaped');
    updateParticles(state, dt);
    return events;
  }

  updateParticles(state, dt);
  return events;
}

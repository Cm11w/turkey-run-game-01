// Gobble Run — tuning and world constants.
// One place for every number the rules, the renderer and the screenshots
// agree on, so a balance change never has to be chased across files.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const GROUND_Y = 600;
export const STEP = 1 / 60;
export const GOAL_DISTANCE = 1000;
export const PIXELS_PER_METER = 26;
export const MAX_LIVES = 3;
export const GAP_MAX = 100;
export const GAP_START = 70;
export const GAP_HIT_LOSS = 25;
export const GAP_SPOTTED = 25;
export const HINT_SECONDS = 10;

export const PLAYER = {
  startX: 330,
  minX: 130,
  maxX: 980,
  width: 66,
  height: 78,
  duckHeight: 46,
  moveSpeed: 400,
  jumpSpeed: 1150,
  gravity: 2600,
  dashTime: 0.55,
  dashCooldown: 4,
  dashSpeed: 1.9,
  invulnTime: 2.0,
};

// The three zones of the escape. Each has its own sky, light and ground so
// the run reads as a journey: morning farmyard, dusk barn, warm kitchen.
export const ZONES = [
  {
    name: 'FARMYARD',
    from: 0,
    to: 300,
    label: 'ZONE 1 — THE FARMYARD',
    skyTop: '#79bfe8',
    skyBottom: '#fde9c8',
    sun: '#ffd76a',
    ground: '#7fae4e',
    groundDark: '#679a3e',
    dirt: '#b98a4e',
  },
  {
    name: 'THE BARN',
    from: 300,
    to: 650,
    label: 'ZONE 2 — THE BARN',
    skyTop: '#4d3f7d',
    skyBottom: '#f2a35e',
    sun: '#ff9d5c',
    ground: '#8a6a3f',
    groundDark: '#74572e',
    dirt: '#a87c46',
  },
  {
    name: 'THE KITCHEN',
    from: 650,
    to: 1000,
    label: 'ZONE 3 — THE KITCHEN',
    skyTop: '#6e3319',
    skyBottom: '#e8a04c',
    sun: '#ffb347',
    ground: '#a97a4e',
    groundDark: '#8a5f38',
    dirt: '#7c4f2a',
  },
];

export function zoneAt(distance) {
  for (let i = 0; i < ZONES.length; i += 1) {
    if (distance < ZONES[i].to) return i;
  }
  return ZONES.length - 1;
}

export function zoneOf(distance) {
  return ZONES[zoneAt(distance)];
}

// World scroll speed in pixels per second. It grows with distance so the
// kitchen leg is genuinely faster than the farmyard.
export function baseScrollSpeed(distance) {
  return Math.min(520, 250 + distance * 0.28);
}

// Seconds between hazard spawns per zone. Shorter later: denser danger.
export const SPAWN_INTERVAL = [1.35, 1.1, 0.9];

export const SCORES = {
  perMeter: 2,
  corn: 50,
  cranberry: 100,
  wishbone: 250,
  nearMiss: 25,
};

export const GAP = {
  corn: 4,
  cranberry: 6,
  wishbone: 10,
  nearMiss: 2,
  dash: 6,
  hidePerSecond: 5,
  puddlePerSecond: 3,
  driftPerSecond: 0.7,
};

export const HAZARD = {
  knifeFallSpeed: 620,
  knifeSlideSpeed: 25,
  pumpkinSpeed: 15,
  puddleWidth: 130,
  ovenWidth: 118,
  ovenHeight: 96,
  fenceWidth: 30,
  fenceHeight: 66,
};

export const COLORS = {
  turkeyBody: '#8a5a2b',
  turkeyDark: '#6e4420',
  turkeyLight: '#b07a3e',
  turkeyTail: '#5d3a1a',
  wattle: '#d42b2b',
  beak: '#f2a541',
  farmerShirt: '#4a7ec2',
  farmerOveralls: '#3b5a8a',
  farmerSkin: '#e8b98a',
  farmerHat: '#7a5a2e',
  corn: '#ffd23e',
  cranberry: '#c2274b',
  wishbone: '#ffd76a',
  hay: '#e8c25a',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#5a2e1a',
  ovenBody: '#3a3a44',
  ovenGlow: '#ff7a1a',
  pumpkin: '#e8721c',
  gravy: '#7a4a1e',
};

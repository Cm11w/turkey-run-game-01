// Gobble Run — the screen layer: HUD, zone banners, title and end screens.
// The world is drawn underneath by entities.js; this file draws everything
// that talks to the player: numbers, bars, menus and buttons.

import {
  VIEW_WIDTH,
  VIEW_HEIGHT,
  GROUND_Y,
  GOAL_DISTANCE,
  MAX_LIVES,
  GAP_MAX,
  GAP_SPOTTED,
  HINT_SECONDS,
  ZONES,
  PLAYER,
} from './config.js';
import {
  drawBackground,
  drawGround,
  drawTurkey,
  drawFarmer,
  drawHazard,
  drawPickup,
  drawHaystack,
  drawParticles,
  drawPopups,
} from './entities.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const FONT_TITLE = 'bold 84px Georgia, serif';
const FONT_BIG = 'bold 44px Georgia, serif';
const FONT_MED = 'bold 26px Georgia, serif';
const FONT_SMALL = 'bold 18px Georgia, serif';
const FONT_HUD = 'bold 24px Georgia, serif';

function panel(ctx, x, y, w, h, fill, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha === undefined ? 0.82 : alpha;
  ctx.fillStyle = fill || '#1a1208';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.restore();
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.fillStyle = filled ? '#e83a4a' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-12, -6, -6, -14, 0, -7);
  ctx.bezierCurveTo(6, -14, 12, -6, 0, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// The world scene, shared by every screen.
// ---------------------------------------------------------------------------
export function drawWorld(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state.zone, state.scrollOffset, state.time);
  drawGround(ctx, state.zone, state.scrollOffset);

  for (const hay of state.haystacks) {
    drawHaystack(ctx, hay, state.player.hiding && state.player.haystack === hay);
  }
  for (const pk of state.pickups) drawPickup(ctx, pk);
  for (const h of state.hazards) drawHazard(ctx, h, state.time);

  // The farmer, chasing from the left.
  if (state.farmer.x > -140) {
    drawFarmer(ctx, state.farmer.x, GROUND_Y, state.time * 1.15, state.farmer.spotted);
  }

  drawTurkey(
    ctx,
    state.player.x,
    state.player.y,
    state.player.runPhase,
    state.player.ducking,
    state.player.hiding,
    state.player.invuln,
    state.player.dashTime > 0,
  );
  drawParticles(ctx, state.particles);
  // Floating score popups belong to live play only: on the end screen one can
  // linger behind the results panel and read as stray text, so hide them there.
  if (state.screen !== SCREEN_OVER) drawPopups(ctx, state.popups);
  ctx.restore();

  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 30, ${state.flash * 0.5})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
}

// ---------------------------------------------------------------------------
// HUD: score, distance, lives, farmer gap, corn, dash.
// ---------------------------------------------------------------------------
export function drawHUD(ctx, state) {
  // Top strip.
  panel(ctx, 0, 0, VIEW_WIDTH, 76, '#1a1208', 0.55);

  // Score, left.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd76a';
  ctx.font = FONT_HUD;
  ctx.fillText(`SCORE ${Math.floor(state.score)}`, 24, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT_SMALL;
  ctx.fillText(`BEST ${state.best}`, 24, 60);

  // Distance progress, centre.
  const barX = 400;
  const barY = 22;
  const barW = 480;
  const barH = 20;
  const progress = Math.min(1, state.distance / GOAL_DISTANCE);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 10);
  ctx.fill();
  ctx.fillStyle = '#7fd35a';
  ctx.beginPath();
  ctx.roundRect(barX, barY, Math.max(20, barW * progress), barH, 10);
  ctx.fill();
  // Zone ticks.
  ctx.fillStyle = '#ffffff';
  for (let i = 1; i < ZONES.length; i += 1) {
    const tx = barX + (ZONES[i].from / GOAL_DISTANCE) * barW;
    ctx.fillRect(tx - 1, barY - 3, 2, barH + 6);
  }
  // Forest flag at the end.
  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(barX + barW + 6, barY - 2, 3, 26);
  ctx.fillStyle = '#4caf50';
  ctx.beginPath();
  ctx.moveTo(barX + barW + 9, barY - 2);
  ctx.lineTo(barX + barW + 27, barY + 4);
  ctx.lineTo(barX + barW + 9, barY + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT_SMALL;
  ctx.textAlign = 'center';
  ctx.fillText(
    `${Math.floor(state.distance)} m / ${GOAL_DISTANCE} m  —  ${ZONES[state.zone].name}`,
    barX + barW / 2,
    62,
  );

  // Lives, right.
  ctx.textAlign = 'left';
  ctx.font = FONT_SMALL;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('LIVES', 940, 30);
  for (let i = 0; i < MAX_LIVES; i += 1) {
    heart(ctx, 1005 + i * 30, 24, 22, i < state.lives);
  }

  // Farmer gap bar, right, under the hearts.
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT_SMALL;
  ctx.fillText('FARMER', 940, 58);
  const gapX = 1042;
  const gapW = 128;
  const gapRatio = state.gap / GAP_MAX;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.roundRect(gapX, 46, gapW, 16, 8);
  ctx.fill();
  ctx.fillStyle = gapRatio < GAP_SPOTTED / GAP_MAX ? '#e83a4a' : gapRatio < 0.5 ? '#ff9d2e' : '#7fd35a';
  ctx.beginPath();
  ctx.roundRect(gapX, 46, Math.max(8, gapW * gapRatio), 16, 8);
  ctx.fill();
  // Little farmer face at the left end of the bar.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(gapX - 12, 54, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5a2e';
  ctx.fillRect(gapX - 22, 44, 20, 5);

  // Corn count and dash cooldown, bottom right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd23e';
  ctx.font = FONT_HUD;
  ctx.fillText(`CORN ${state.corn}`, VIEW_WIDTH - 24, VIEW_HEIGHT - 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT_SMALL;
  ctx.fillText('DASH [SHIFT]', VIEW_WIDTH - 24, VIEW_HEIGHT - 26);
  const dashRatio = 1 - Math.max(0, state.player.dashCooldown) / PLAYER.dashCooldown;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.roundRect(VIEW_WIDTH - 184, VIEW_HEIGHT - 20, 160, 10, 5);
  ctx.fill();
  ctx.fillStyle = dashRatio >= 1 ? '#ffd76a' : '#4a7ec2';
  ctx.beginPath();
  ctx.roundRect(VIEW_WIDTH - 184, VIEW_HEIGHT - 20, Math.max(6, 160 * dashRatio), 10, 5);
  ctx.fill();

  // SPOTTED warning.
  if (state.farmer.spotted) {
    const blink = Math.floor(state.time * 6) % 2 === 0;
    if (blink) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.strokeText('SPOTTED!', VIEW_WIDTH / 2, 130);
      ctx.fillStyle = '#ff3b2e';
      ctx.fillText('SPOTTED!', VIEW_WIDTH / 2, 130);
    }
  }

  // Zone banner.
  if (state.zoneBanner > 0) {
    const alpha = Math.min(1, state.zoneBanner);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = FONT_BIG;
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.strokeText(state.zoneBannerText, VIEW_WIDTH / 2, 260);
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(state.zoneBannerText, VIEW_WIDTH / 2, 260);
    ctx.restore();
  }

  // Controls hint during the first seconds of a run.
  if (state.runTime < HINT_SECONDS && state.screen === SCREEN_PLAY) {
    const alpha = state.runTime > HINT_SECONDS - 2 ? (HINT_SECONDS - state.runTime) / 2 : 1;
    ctx.save();
    ctx.globalAlpha = alpha * 0.95;
    panel(ctx, VIEW_WIDTH / 2 - 330, VIEW_HEIGHT - 96, 660, 44, '#1a1208', 0.7);
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT_SMALL;
    ctx.textAlign = 'center';
    ctx.fillText('← → move   ↑ / SPACE jump   ↓ hide in hay   SHIFT dash', VIEW_WIDTH / 2, VIEW_HEIGHT - 68);
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Title screen.
// ---------------------------------------------------------------------------
export function drawTitle(ctx, state) {
  drawWorld(ctx, state);
  ctx.fillStyle = 'rgba(20, 10, 0, 0.45)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // Title.
  ctx.font = FONT_TITLE;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.strokeText('GOBBLE RUN', VIEW_WIDTH / 2, 170);
  const grad = ctx.createLinearGradient(0, 100, 0, 170);
  grad.addColorStop(0, '#ffe9b0');
  grad.addColorStop(1, '#ff9d2e');
  ctx.fillStyle = grad;
  ctx.fillText('GOBBLE RUN', VIEW_WIDTH / 2, 170);

  ctx.font = 'italic bold 30px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A Thanksgiving Escape', VIEW_WIDTH / 2, 215);

  ctx.font = FONT_MED;
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('Thanksgiving dinner is tonight — and YOU are the main course.', VIEW_WIDTH / 2, 268);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('Outrun the farmer for 1000 m, dodge the oven and the carving knife,', VIEW_WIDTH / 2, 300);
  ctx.fillText('and reach the woods before he catches you.', VIEW_WIDTH / 2, 328);

  // Controls card.
  panel(ctx, VIEW_WIDTH / 2 - 330, 360, 660, 150, '#1a1208', 0.78);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT_SMALL;
  ctx.textAlign = 'left';
  const lines = [
    '← →  or  A / D ............ run left and right',
    '↑  /  W  /  SPACE ........ jump',
    '↓  /  S .................... duck — hide in a haystack',
    'SHIFT ..................... Gobble Dash (burst + brief shield)',
    'P pause    M mute    R restart',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW_WIDTH / 2 - 300, 392 + i * 26);
  });

  if (state.best > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a';
    ctx.font = FONT_MED;
    ctx.fillText(`BEST SCORE: ${state.best}`, VIEW_WIDTH / 2, 548);
  }

  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('PRESS ENTER OR CLICK TO RUN', VIEW_WIDTH / 2, 610);
  }

  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Corn +50 · Cranberry +100 · Golden wishbone +250 and a life back', VIEW_WIDTH / 2, 660);
}

// ---------------------------------------------------------------------------
// End screens: escaped and caught, with a score breakdown and restart.
// ---------------------------------------------------------------------------
export function drawEnd(ctx, state) {
  drawWorld(ctx, state);
  const escaped = state.overKind === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(10, 40, 10, 0.55)' : 'rgba(40, 8, 0, 0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  ctx.textAlign = 'center';
  ctx.font = FONT_TITLE;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  const headline = escaped ? 'YOU MADE IT!' : 'CAUGHT!';
  ctx.strokeText(headline, VIEW_WIDTH / 2, 150);
  ctx.fillStyle = escaped ? '#7fd35a' : '#ff5a3c';
  ctx.fillText(headline, VIEW_WIDTH / 2, 150);

  ctx.font = 'italic bold 28px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(
    escaped
      ? 'You reached the woods — Thanksgiving dinner is cancelled!'
      : 'The farmer got you... but the woods are still out there. Run again!',
    VIEW_WIDTH / 2,
    198,
  );

  // Breakdown card.
  const s = state.overStats;
  panel(ctx, VIEW_WIDTH / 2 - 300, 230, 600, 250, '#1a1208', 0.85);
  ctx.fillStyle = '#ffd76a';
  ctx.font = FONT_BIG;
  ctx.fillText(`SCORE ${s.score}`, VIEW_WIDTH / 2, 288);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT_MED;
  ctx.textAlign = 'left';
  const rows = [
    ['Distance', `${s.distance} m of ${GOAL_DISTANCE} m`],
    ['Corn collected', `${s.corn}`],
    ['Cranberries', `${s.cranberries}`],
    ['Golden wishbones', `${s.wishbones}`],
    ['Near misses', `${s.nearMisses}`],
    ['Time', `${Math.floor(s.time)} s`],
  ];
  rows.forEach((row, i) => {
    const y = 326 + i * 26;
    ctx.fillText(row[0], VIEW_WIDTH / 2 - 260, y);
    ctx.textAlign = 'right';
    ctx.fillText(row[1], VIEW_WIDTH / 2 + 260, y);
    ctx.textAlign = 'left';
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = FONT_MED;
  ctx.fillText(`BEST SCORE: ${s.best}`, VIEW_WIDTH / 2, 520);

  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('PRESS ENTER OR CLICK TO RUN AGAIN', VIEW_WIDTH / 2, 590);
  }
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT_BIG;
  ctx.fillText('PAUSED', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 10);
  ctx.font = FONT_MED;
  ctx.fillText('Press P to keep running', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 34);
}

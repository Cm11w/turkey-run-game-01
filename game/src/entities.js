// Gobble Run — vector art drawn on the canvas: the turkey, the farmer,
// the hazards, the pickups and the scenery of the three zones. No images,
// no fonts beyond the system stack: every shape is drawn from code.

import { VIEW_WIDTH, VIEW_HEIGHT, GROUND_Y, COLORS, PLAYER, ZONES } from './config.js';

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.fill();
}

// ---------------------------------------------------------------------------
// The turkey. Drawn facing right, feet at (x, y). The legs alternate with
// runPhase; the tail fans out behind; the wattle bobs as it runs.
// ---------------------------------------------------------------------------
export function drawTurkey(ctx, x, y, runPhase, ducking, hiding, invuln, dashing) {
  if (hiding) return;
  ctx.save();
  if (invuln > 0 && Math.floor(invuln * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  const bob = Math.sin(runPhase * 2) * 2;
  const legSwing = Math.sin(runPhase) * 10;
  const bodyY = y - 34 + bob;
  const heightScale = ducking ? 0.72 : 1;

  // Tail fan, behind the body.
  ctx.save();
  ctx.translate(x + 8, bodyY - 6);
  ctx.scale(1, heightScale);
  for (let i = -2; i <= 2; i += 1) {
    const angle = -Math.PI / 2 + i * 0.32;
    ctx.save();
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = i % 2 === 0 ? COLORS.turkeyTail : '#4a2d14';
    ctx.beginPath();
    ctx.ellipse(0, -26, 9, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.turkeyLight;
    ctx.beginPath();
    ctx.ellipse(0, -44, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Legs, alternating with the run.
  ctx.strokeStyle = '#e8a34c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 28, bodyY + 22);
  ctx.lineTo(x + 28 + legSwing, y - 2);
  ctx.moveTo(x + 42, bodyY + 22);
  ctx.lineTo(x + 42 - legSwing, y - 2);
  ctx.stroke();
  // Feet.
  ctx.fillStyle = '#e8a34c';
  ellipse(ctx, x + 28 + legSwing, y - 2, 8, 3);
  ellipse(ctx, x + 42 - legSwing, y - 2, 8, 3);

  // Body.
  ctx.save();
  ctx.translate(x + 34, bodyY);
  ctx.scale(1, heightScale);
  ctx.fillStyle = COLORS.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = COLORS.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-4, 2, 20, 14, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.turkeyLight;
  ctx.beginPath();
  ctx.ellipse(-4, 0, 14, 9, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head and neck, up front.
  ctx.fillStyle = COLORS.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(x + 58, bodyY - 30, 9, 20, 0.25, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, x + 62, bodyY - 48, 13);
  // Beak.
  ctx.fillStyle = COLORS.beak;
  ctx.beginPath();
  ctx.moveTo(x + 70, bodyY - 52);
  ctx.lineTo(x + 86, bodyY - 47);
  ctx.lineTo(x + 70, bodyY - 42);
  ctx.closePath();
  ctx.fill();
  // Wattle.
  ctx.fillStyle = COLORS.wattle;
  ctx.beginPath();
  ctx.ellipse(x + 66, bodyY - 36 + Math.sin(runPhase * 2) * 1.5, 5, 8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#ffffff';
  circle(ctx, x + 65, bodyY - 52, 4.5);
  ctx.fillStyle = '#1a1a1a';
  circle(ctx, x + 66.5, bodyY - 52, 2.2);

  // Dash flame trail.
  if (dashing) {
    ctx.fillStyle = 'rgba(255, 190, 60, 0.55)';
    ctx.beginPath();
    ctx.ellipse(x - 6, bodyY, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// The farmer. Drawn running, feet at (x, y), facing right, pitchfork in hand.
// ---------------------------------------------------------------------------
export function drawFarmer(ctx, x, y, runPhase, spotted) {
  const legSwing = Math.sin(runPhase * 1.15) * 12;
  const bob = Math.abs(Math.sin(runPhase * 1.15)) * 3;

  // Legs (overalls).
  ctx.strokeStyle = COLORS.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 26, y - 46);
  ctx.lineTo(x + 26 + legSwing, y - 2);
  ctx.moveTo(x + 40, y - 46);
  ctx.lineTo(x + 40 - legSwing, y - 2);
  ctx.stroke();

  // Body: shirt and overalls.
  ctx.fillStyle = COLORS.farmerShirt;
  roundRect(ctx, x + 12, y - 92 + bob, 44, 50, 10);
  ctx.fillStyle = COLORS.farmerOveralls;
  roundRect(ctx, x + 16, y - 62 + bob, 36, 22, 6);

  // Arms: one pumping, one holding the pitchfork.
  ctx.strokeStyle = COLORS.farmerShirt;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x + 16, y - 84 + bob);
  ctx.lineTo(x + 2, y - 62 + bob + Math.sin(runPhase * 1.15) * 6);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 52, y - 88 + bob);
  ctx.lineTo(x + 62, y - 128 + bob);
  ctx.stroke();
  // Pitchfork tines.
  ctx.strokeStyle = '#c8ccd4';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 62 + i * 6, y - 128 + bob);
    ctx.lineTo(x + 62 + i * 7, y - 146 + bob);
    ctx.stroke();
  }

  // Head, beard and hat.
  ctx.fillStyle = COLORS.farmerSkin;
  circle(ctx, x + 34, y - 104 + bob, 15);
  ctx.fillStyle = '#e8e0d0';
  ctx.beginPath();
  ctx.ellipse(x + 34, y - 94 + bob, 12, 9, 0, 0, Math.PI);
  ctx.fill();
  // Hat.
  ctx.fillStyle = COLORS.farmerHat;
  ctx.beginPath();
  ctx.ellipse(x + 34, y - 114 + bob, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, x + 20, y - 132 + bob, 28, 18, 6);
  // Eyes: angry when spotted, worried otherwise.
  ctx.fillStyle = '#1a1a1a';
  if (spotted) {
    ctx.fillRect(x + 38, y - 110 + bob, 4, 3);
    ctx.fillRect(x + 46, y - 110 + bob, 4, 3);
  } else {
    circle(ctx, x + 40, y - 108 + bob, 2);
    circle(ctx, x + 48, y - 108 + bob, 2);
  }

  // "!" bubble when he has the turkey in sight.
  if (spotted) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + 62, y - 158 + bob, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d42b2b';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', x + 62, y - 158 + bob);
  }
}

// ---------------------------------------------------------------------------
// Hazards and pickups.
// ---------------------------------------------------------------------------
export function drawHazard(ctx, h, time) {
  ctx.save();
  if (h.kind === 'knife-fall' || h.kind === 'knife-ground') {
    ctx.translate(h.x + h.w / 2, h.y + h.h / 2);
    ctx.rotate(h.rot || 0);
    // Blade.
    ctx.fillStyle = COLORS.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-4, -30);
    ctx.lineTo(10, -8);
    ctx.lineTo(4, 6);
    ctx.lineTo(-10, -14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9aa4b0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -26);
    ctx.lineTo(6, -6);
    ctx.stroke();
    // Handle.
    ctx.fillStyle = COLORS.knifeHandle;
    roundRect(ctx, -12, 4, 22, 12, 5);
    ctx.restore();
    return;
  }
  if (h.kind === 'oven') {
    const glow = 0.6 + Math.sin(time * 5) * 0.25;
    ctx.fillStyle = COLORS.ovenBody;
    roundRect(ctx, h.x, h.y, h.w, h.h, 8);
    ctx.fillStyle = '#22222a';
    roundRect(ctx, h.x + 10, h.y + 12, h.w - 20, 46, 6);
    ctx.fillStyle = `rgba(255, 122, 26, ${glow})`;
    roundRect(ctx, h.x + 16, h.y + 18, h.w - 32, 34, 4);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(h.x + 26, h.y + 48);
    ctx.quadraticCurveTo(h.x + 34, h.y + 26, h.x + 42, h.y + 48);
    ctx.quadraticCurveTo(h.x + 50, h.y + 30, h.x + 58, h.y + 48);
    ctx.quadraticCurveTo(h.x + 66, h.y + 28, h.x + 74, h.y + 48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c8ccd4';
    for (let i = 0; i < 3; i += 1) circle(ctx, h.x + 26 + i * 18, h.y + 72, 4);
    ctx.fillStyle = '#8a8a96';
    roundRect(ctx, h.x + 8, h.y + 84, h.w - 16, 6, 3);
    // Heat shimmer dots above the oven.
    ctx.fillStyle = 'rgba(255, 160, 60, 0.5)';
    for (let i = 0; i < 3; i += 1) {
      circle(ctx, h.x + 20 + i * 30, h.y - 8 - Math.sin(time * 3 + i) * 4, 3);
    }
    ctx.restore();
    return;
  }
  if (h.kind === 'pumpkin') {
    ctx.translate(h.x + h.w / 2, h.y + h.h / 2);
    ctx.rotate(h.rot || 0);
    ctx.fillStyle = COLORS.pumpkin;
    circle(ctx, 0, 0, 26);
    ctx.strokeStyle = '#b34d0e';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(i * 9, 0, 6, 24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Angry carved face.
    ctx.fillStyle = '#2a1503';
    ctx.beginPath();
    ctx.moveTo(-14, -8);
    ctx.lineTo(-6, -2);
    ctx.lineTo(-14, 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, -8);
    ctx.lineTo(6, -2);
    ctx.lineTo(14, 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-10, 10);
    ctx.lineTo(10, 10);
    ctx.lineTo(0, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }
  if (h.kind === 'fence') {
    ctx.fillStyle = '#8a5a2b';
    roundRect(ctx, h.x, h.y, 8, h.h, 3);
    roundRect(ctx, h.x + h.w - 8, h.y, 8, h.h, 3);
    ctx.fillStyle = '#a9743c';
    roundRect(ctx, h.x - 4, h.y + 10, h.w + 8, 10, 4);
    roundRect(ctx, h.x - 4, h.y + 36, h.w + 8, 10, 4);
    ctx.restore();
    return;
  }
  if (h.kind === 'puddle') {
    ctx.fillStyle = COLORS.gravy;
    ctx.beginPath();
    ctx.ellipse(h.x + h.w / 2, h.y + h.h / 2, h.w / 2, h.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 160, 0.5)';
    ctx.beginPath();
    ctx.ellipse(h.x + h.w / 2 - 18, h.y + h.h / 2 - 2, 26, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawPickup(ctx, pk) {
  const bobY = Math.sin(pk.bob) * 5;
  ctx.save();
  ctx.translate(pk.x + 17, pk.y + 17 + bobY);
  if (pk.kind === 'corn') {
    ctx.fillStyle = '#3f7a2a';
    ctx.beginPath();
    ctx.ellipse(-8, 8, 7, 14, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(8, 8, 7, 14, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.corn;
    ctx.beginPath();
    ctx.ellipse(0, -2, 11, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9a400';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 6, -14);
      ctx.lineTo(i * 6, 10);
      ctx.stroke();
    }
  } else if (pk.kind === 'cranberry') {
    ctx.fillStyle = COLORS.cranberry;
    circle(ctx, -7, 4, 8);
    circle(ctx, 7, 4, 8);
    circle(ctx, 0, -6, 9);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    circle(ctx, -3, -9, 2.5);
    circle(ctx, 4, 1, 2);
    ctx.strokeStyle = '#3f7a2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(6, -20, 12, -18);
    ctx.stroke();
  } else {
    // Golden wishbone.
    ctx.strokeStyle = COLORS.wishbone;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -12);
    ctx.quadraticCurveTo(0, 4, 0, 14);
    ctx.quadraticCurveTo(0, 4, 12, -12);
    ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    circle(ctx, -12, -12, 4);
    circle(ctx, 12, -12, 4);
  }
  ctx.restore();
}

export function drawHaystack(ctx, hay, hidden) {
  ctx.save();
  ctx.fillStyle = '#c99a2e';
  ctx.beginPath();
  ctx.moveTo(hay.x, hay.y + hay.h);
  ctx.quadraticCurveTo(hay.x + hay.w / 2, hay.y - 14, hay.x + hay.w, hay.y + hay.h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.hay;
  ctx.beginPath();
  ctx.moveTo(hay.x + 8, hay.y + hay.h);
  ctx.quadraticCurveTo(hay.x + hay.w / 2, hay.y - 4, hay.x + hay.w - 8, hay.y + hay.h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#a87c1e';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const t = 0.2 + i * 0.15;
    ctx.beginPath();
    ctx.moveTo(hay.x + hay.w * t, hay.y + hay.h * 0.85);
    ctx.lineTo(hay.x + hay.w * (t + 0.05), hay.y + hay.h * 0.35);
    ctx.stroke();
  }
  if (hidden) {
    // Two eyes peeking out of the hay.
    ctx.fillStyle = '#ffffff';
    circle(ctx, hay.x + hay.w / 2 - 8, hay.y + 26, 5);
    circle(ctx, hay.x + hay.w / 2 + 8, hay.y + 26, 5);
    ctx.fillStyle = '#1a1a1a';
    circle(ctx, hay.x + hay.w / 2 - 8, hay.y + 26, 2.2);
    circle(ctx, hay.x + hay.w / 2 + 8, hay.y + 26, 2.2);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Scenery: sky, sun, clouds, hills, and zone dressing, all parallaxed by
// the scroll offset. The kitchen is an interior: warm wall, window, pans.
// ---------------------------------------------------------------------------
export function drawBackground(ctx, zoneIndex, scrollOffset, time) {
  const zone = ZONES[zoneIndex];
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, zone.skyTop);
  sky.addColorStop(1, zone.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y + 4);

  if (zoneIndex === 2) {
    drawKitchenInterior(ctx, scrollOffset, time);
    return;
  }

  // Sun or dusk moon.
  const sunX = 1050;
  const sunY = zoneIndex === 0 ? 110 : 150;
  ctx.fillStyle = zone.sun;
  circle(ctx, sunX, sunY, zoneIndex === 0 ? 52 : 44);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  circle(ctx, sunX, sunY, zoneIndex === 0 ? 66 : 56);

  // Clouds drift slowly.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 360 - scrollOffset * 0.15 + time * 6) % 1500 + 1500) % 1500 - 120;
    const cy = 70 + i * 42;
    ellipse(ctx, cx, cy, 62, 20);
    ellipse(ctx, cx + 34, cy + 6, 44, 16);
    ellipse(ctx, cx - 36, cy + 8, 40, 14);
  }

  // Far hills.
  ctx.fillStyle = zoneIndex === 0 ? '#8fb96a' : '#6a4a72';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_WIDTH; x += 40) {
    const hill = Math.sin((x + scrollOffset * 0.3) * 0.006) * 34;
    ctx.lineTo(x, GROUND_Y - 90 + hill);
  }
  ctx.lineTo(VIEW_WIDTH, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Zone dressing: barn and fences, or bare trees at dusk.
  if (zoneIndex === 0) {
    drawBarn(ctx, 980 - ((scrollOffset * 0.5) % 1600), GROUND_Y);
    drawBarn(ctx, 980 - (((scrollOffset * 0.5) + 900) % 1600), GROUND_Y);
  } else {
    for (let i = 0; i < 3; i += 1) {
      const tx = ((i * 520 - scrollOffset * 0.45) % 1500 + 1500) % 1500 - 110;
      drawBareTree(ctx, tx, GROUND_Y);
    }
  }

  // Fence posts marching past.
  ctx.fillStyle = '#7a5230';
  for (let x = -((scrollOffset * 0.8) % 130); x < VIEW_WIDTH; x += 130) {
    ctx.fillRect(x, GROUND_Y - 52, 8, 52);
    ctx.fillRect(x + 8, GROUND_Y - 40, 122, 7);
  }
}

function drawBarn(ctx, x, groundY) {
  if (x < -220 || x > VIEW_WIDTH + 60) return;
  ctx.fillStyle = '#a03a28';
  ctx.fillRect(x, groundY - 150, 190, 150);
  ctx.fillStyle = '#7c2a1c';
  ctx.beginPath();
  ctx.moveTo(x - 12, groundY - 150);
  ctx.lineTo(x + 95, groundY - 210);
  ctx.lineTo(x + 202, groundY - 150);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8d8b0';
  ctx.fillRect(x + 70, groundY - 96, 50, 96);
  ctx.strokeStyle = '#7c2a1c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 70, groundY - 96);
  ctx.lineTo(x + 120, groundY);
  ctx.moveTo(x + 120, groundY - 96);
  ctx.lineTo(x + 70, groundY);
  ctx.stroke();
  ctx.fillStyle = '#f2e6c8';
  ctx.fillRect(x + 22, groundY - 130, 34, 34);
  ctx.fillRect(x + 134, groundY - 130, 34, 34);
}

function drawBareTree(ctx, x, groundY) {
  ctx.strokeStyle = '#3a2a22';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, groundY);
  ctx.lineTo(x + 6, groundY - 90);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 4, groundY - 60);
  ctx.lineTo(x - 26, groundY - 110);
  ctx.moveTo(x + 5, groundY - 70);
  ctx.lineTo(x + 32, groundY - 118);
  ctx.moveTo(x + 6, groundY - 88);
  ctx.lineTo(x + 2, groundY - 130);
  ctx.stroke();
}

function drawKitchenInterior(ctx, scrollOffset, time) {
  // Warm wall with wainscoting.
  ctx.fillStyle = '#8a4a26';
  ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y);
  ctx.fillStyle = '#6e3319';
  ctx.fillRect(0, GROUND_Y - 120, VIEW_WIDTH, 120);
  ctx.fillStyle = '#a8623a';
  ctx.fillRect(0, GROUND_Y - 126, VIEW_WIDTH, 8);

  // Window with a night sky and the moon.
  ctx.fillStyle = '#2a1e4e';
  roundRect(ctx, 120, 90, 220, 180, 10);
  ctx.fillStyle = '#f2e6c8';
  circle(ctx, 280, 140, 26);
  ctx.fillStyle = '#2a1e4e';
  circle(ctx, 272, 134, 22);
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(230, 90);
  ctx.lineTo(230, 270);
  ctx.moveTo(120, 180);
  ctx.lineTo(340, 180);
  ctx.stroke();

  // Hanging pans and a shelf, scrolling slowly.
  const panX = 700 - ((scrollOffset * 0.4) % 900);
  for (let i = 0; i < 3; i += 1) {
    const px = panX + i * 130;
    if (px < 380 || px > VIEW_WIDTH + 40) continue;
    ctx.strokeStyle = '#3a3a44';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px, 60);
    ctx.lineTo(px, 96);
    ctx.stroke();
    ctx.fillStyle = '#4a4a55';
    circle(ctx, px, 122, 26);
    ctx.fillStyle = '#2e2e36';
    circle(ctx, px, 122, 19);
  }
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(560, 330, 420, 12);
  // Jars on the shelf.
  const jarColors = ['#c2274b', '#e8a04c', '#7fae4e'];
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = jarColors[i];
    roundRect(ctx, 590 + i * 120, 282, 44, 48, 6);
    ctx.fillStyle = '#e8d8b0';
    roundRect(ctx, 590 + i * 120, 282, 44, 10, 5);
  }

  // A warm oven glow washing the floor from the right.
  const glow = ctx.createRadialGradient(1150, GROUND_Y - 40, 20, 1150, GROUND_Y - 40, 320);
  glow.addColorStop(0, `rgba(255, 140, 40, ${0.35 + Math.sin(time * 4) * 0.08})`);
  glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(800, GROUND_Y - 360, 480, 360);
}

export function drawGround(ctx, zoneIndex, scrollOffset) {
  const zone = ZONES[zoneIndex];
  ctx.fillStyle = zone.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
  ctx.fillStyle = zone.groundDark;
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 10);
  // Dirt speckles / floor boards marching past.
  if (zoneIndex === 2) {
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 3;
    for (let x = -((scrollOffset) % 90); x < VIEW_WIDTH; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 14);
      ctx.lineTo(x, VIEW_HEIGHT);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = zone.dirt;
    for (let i = 0; i < 26; i += 1) {
      const dx = ((i * 173 - scrollOffset) % 1400 + 1400) % 1400 - 60;
      const dy = GROUND_Y + 26 + ((i * 47) % 80);
      ellipse(ctx, dx, dy, 9, 4);
    }
    // Grass tufts.
    ctx.strokeStyle = zone.groundDark;
    ctx.lineWidth = 2;
    for (let i = 0; i < 18; i += 1) {
      const dx = ((i * 211 - scrollOffset * 1.2) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath();
      ctx.moveTo(dx, GROUND_Y + 4);
      ctx.lineTo(dx - 4, GROUND_Y - 8);
      ctx.moveTo(dx + 4, GROUND_Y + 4);
      ctx.lineTo(dx + 8, GROUND_Y - 8);
      ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------------------
// Particles and floating score popups.
// ---------------------------------------------------------------------------
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    if (p.shape === 'feather') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      circle(ctx, p.x, p.y, p.size);
    }
    ctx.restore();
  }
}

export function drawPopups(ctx, popups) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of popups) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.font = 'bold 22px Georgia, serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();
}

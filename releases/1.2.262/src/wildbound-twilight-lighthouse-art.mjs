import { TWILIGHT_LIGHTHOUSE } from './wildbound-twilight-edge.mjs';
import { isLighthouseRoom, lighthousePeople } from './wildbound-twilight-lighthouse.mjs';

const { x, y } = TWILIGHT_LIGHTHOUSE;
const rim = { wall: '#647273', shade: '#424a58', dark: '#28343c', light: '#a5a399', trim: '#987b65' };
const poly = (ctx, points, color) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
};
const rect = (ctx, color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
const ellipse = (ctx, color, x, y, width, height) => {
  ctx.beginPath();
  ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
};

function drawOutcrop(ctx) {
  poly(ctx, [[-146, 8], [-102, -55], [-34, -72], [37, -78], [107, -38], [145, 7], [138, 58], [67, 103], [-17, 112], [-93, 85], [-133, 57]], '#42666b');
  poly(ctx, [[-133, 5], [-98, -49], [-25, -68], [38, -67], [102, -34], [137, 10], [125, 58], [62, 95], [-12, 100], [-90, 76], [-124, 47]], '#62665c');
  poly(ctx, [[-126, 14], [-77, -40], [-13, -55], [57, -50], [112, -14], [121, 22], [104, 61], [47, 86], [-9, 91], [-70, 69], [-109, 44]], '#546e59');
  poly(ctx, [[-22, 92], [-18, 56], [-12, 23], [16, 21], [23, 59], [13, 91]], '#8e856a');
  for (let i = 0; i < 43; i++) {
    const x = (i * 61 % 210) - 104, y = (i * 23 % 139) - 47;
    if ((x / 118) ** 2 + ((y - 22) / 70) ** 2 < 1) rect(ctx, i % 3 ? '#687964' : '#4d645c', x, y, 2 + i % 4, 1);
  }
}

function drawDock(ctx) {
  rect(ctx, '#3c383c', 72, -79, 82, 12);
  rect(ctx, '#765c4f', 73, -87, 80, 15);
  rect(ctx, '#a78360', 74, -88, 78, 2);
  for (let i = 0; i < 12; i++) rect(ctx, '#58463f', 77 + i * 6, -87, 1, 14);
  for (const x of [79, 110, 146]) {
    rect(ctx, '#302b35', x, -90, 5, 24);
    rect(ctx, '#aa8969', x + 1, -91, 3, 3);
  }
  rect(ctx, '#bbb087', 82, -88, 64, 1);
}

function drawTowerExterior(ctx, lit, time) {
  ellipse(ctx, '#343d42', 7, 23, 48, 12);
  poly(ctx, [[-32, 35], [-27, -101], [-13, -127], [21, -127], [34, -98], [36, 29], [12, 39]], rim.wall);
  poly(ctx, [[9, 38], [13, -123], [22, -127], [34, -98], [36, 29]], rim.shade);
  poly(ctx, [[-32, 34], [-27, -101], [-13, -123], [-5, -124], [-13, 35]], '#7c8178');
  for (const y of [-92, -61, -28, 5, 29]) {
    rect(ctx, '#424956', -28, y, 64, 4);
    rect(ctx, '#a8a092', -30, y - 2, 62, 2);
    rect(ctx, '#555963', 11, y - 2, 22, 2);
  }
  for (let i = 0; i < 21; i++) {
    const mx = -25 + i * 23 % 52, my = -97 + i * 31 % 122;
    rect(ctx, i % 2 ? '#69746e' : '#525d63', mx, my, 3 + i % 5, 1);
  }
  for (const y of [-73, -38]) {
    rect(ctx, '#b1a18a', -12, y, 17, 19);
    rect(ctx, '#242c3d', -10, y + 2, 13, 15);
    rect(ctx, '#555a68', -8, y + 4, 7, 7);
    rect(ctx, '#9a906f', -12, y + 17, 18, 3);
  }
  rect(ctx, '#332d30', -11, 13, 23, 22);
  rect(ctx, '#80664c', -8, 16, 17, 17);
  rect(ctx, '#4c3c39', 0, 16, 1, 17);
  rect(ctx, '#bd9f6e', 3, 24, 2, 2);
  rect(ctx, '#4b4c4d', -15, 35, 30, 4);
  rect(ctx, '#9e8f78', -16, 35, 32, 1);
  const lens = lit ? '#fada9a' : '#3b4357';
  poly(ctx, [[-39, -108], [-29, -127], [27, -127], [40, -108], [26, -99], [-30, -99]], '#4e4c55');
  rect(ctx, '#352c36', -26, -145, 55, 32);
  rect(ctx, lens, -23, -142, 48, 25);
  rect(ctx, '#687775', -22, -142, 13, 22);
  rect(ctx, '#83715d', -1, -145, 4, 31);
  rect(ctx, '#83715d', 18, -145, 3, 31);
  poly(ctx, [[-34, -144], [-21, -157], [-8, -163], [0, -173], [13, -164], [28, -157], [36, -146], [25, -142]], '#6d504e');
  poly(ctx, [[-34, -144], [-18, -155], [0, -173], [-3, -149]], '#9a6960');
  rect(ctx, '#c09c68', -1, -175, 3, 6);
  if (!lit) return;
  ctx.save();
  ctx.translate(6, -128);
  ctx.rotate(time * .35 % (Math.PI * 2));
  ctx.globalAlpha = .17;
  poly(ctx, [[2, -4], [184, -40], [184, 41], [2, 6]], '#e4c479');
  ctx.globalAlpha = .19;
  poly(ctx, [[2, -1], [142, -11], [142, 12], [2, 2]], '#fff1a4');
  ctx.restore();
}

export function drawTwilightLighthouseGround(ctx, game, bounds) {
  if (x + 180 < bounds.left || x - 180 > bounds.right || y + 115 < bounds.top || y - 175 > bounds.bottom) return;
  ctx.save();
  ctx.translate(x, y);
  drawOutcrop(ctx);
  drawDock(ctx);
  drawTowerExterior(ctx, game.trainTest.twilightLighthouse?.lit, game.time);
  ctx.restore();
}

function drawHatch(ctx, x, y, up) {
  rect(ctx, '#2b272a', x - 14, y - 11, 28, 22);
  rect(ctx, '#968664', x - 14, y - 11, 28, 2);
  rect(ctx, '#81765f', x - 14, y + 7, 28, 4);
  for (const dx of [-5, 5]) rect(ctx, '#c3a771', x + dx, y - 11 - (up ? 8 : 0), 2, 19 + (up ? 8 : 0));
  for (let i = -2; i < 2; i++) rect(ctx, '#a08055', x - 3, y + i * 4 - (up ? 5 : 0), 8, 2);
}

export function drawTwilightLighthouseInterior(ctx, game, bounds) {
  const room = game.trainTest.design.activeRoom;
  if (!isLighthouseRoom(game.trainTest.design)) return;
  const progress = game.trainTest.twilightLighthouse || {};
  ctx.save();
  rect(ctx, '#22232e', bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
  ctx.translate(x, y);
  ellipse(ctx, '#2d303d', 0, 7, 126, 89);
  ellipse(ctx, rim.dark, 0, -5, 121, 88);
  ellipse(ctx, rim.wall, 0, -4, 116, 82);
  ellipse(ctx, '#6f675e', 0, 2, 109, 75);
  ctx.save();
  ctx.clip();
  for (let row = -72; row < 77; row += 9) {
    rect(ctx, row % 2 ? '#736b60' : '#7e7568', -115, row, 230, 8);
    rect(ctx, '#524b4a', -115, row + 8, 230, 1);
    for (let col = -108 + Math.abs(row * 7 % 22); col < 110; col += 38) rect(ctx, '#625950', col, row, 1, 8);
  }
  ctx.restore();
  if (room.endsWith('machine')) {
    drawHatch(ctx, 57, -35, true);
    rect(ctx, '#533a36', -71, -36, 73, 47);
    rect(ctx, '#706e5d', -67, -42, 57, 41);
    rect(ctx, '#333c44', -65, -38, 51, 28);
    ellipse(ctx, '#473a39', -37, -23, 14, 12);
    ellipse(ctx, '#a3885b', -37, -23, 10, 8);
    ellipse(ctx, '#4d5151', -37, -23, 4, 3);
    rect(ctx, progress.powered ? '#aed3a0' : '#a37154', -17, -35, 3, 3);
    rect(ctx, '#82604b', -9, -37, 33, 6);
    rect(ctx, '#9c7c58', 20, -52, 7, 20);
    rect(ctx, '#b79c72', 18, -54, 11, 3);
    rect(ctx, '#332e31', -15, 36, 30, 14);
    rect(ctx, '#a88c65', -17, 45, 34, 3);
  } else if (room.endsWith('keeper')) {
    drawHatch(ctx, -58, 33, false);
    drawHatch(ctx, 57, -35, true);
    rect(ctx, '#634b44', -86, -36, 39, 31);
    rect(ctx, '#aa9c84', -83, -34, 33, 18);
    rect(ctx, '#6e666e', -83, -25, 33, 18);
    rect(ctx, '#59524d', 40, 14, 40, 25);
    rect(ctx, '#8d745a', 39, 11, 42, 19);
    rect(ctx, '#c6b291', 56, 14, 11, 7);
    rect(ctx, '#5e4d43', 66, 23, 5, 2);
    rect(ctx, '#ae9668', 75, 15, 3, 7);
  } else {
    drawHatch(ctx, -58, 33, false);
    ellipse(ctx, '#514e49', 0, -18, 37, 19);
    rect(ctx, '#534b45', -9, -44, 18, 27);
    rect(ctx, '#79684f', -15, -39, 30, 19);
    ellipse(ctx, progress.lit ? '#edca83' : '#343a52', 0, -45, 18, 14);
    ellipse(ctx, progress.lit ? '#fff0bb' : '#687284', -2, -47, 12, 9);
    rect(ctx, '#8a755c', -18, -31, 36, 4);
  }
  ctx.restore();
}

export function drawTwilightIslandPeople(ctx, game, bounds, animator) {
  for (const actor of lighthousePeople(game)) {
    if (actor.x + 55 < bounds.left || actor.x - 55 > bounds.right || actor.y + 30 < bounds.top || actor.y - 55 > bounds.bottom) continue;
    animator.draw(ctx, actor, game.time, actor.empress ? 40 : 43);
  }
}

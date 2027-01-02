import {horseUrgeKick} from './horse-urge.mjs';
import {drawCraftStableChore,drawGreyhavenStableSite} from './greyhaven-stable-site-art.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {drawPintoHorse} from './pinto-horse-art.mjs';

const ink = '#312424';
const timber = ['#352621', '#51362b', '#79523b', '#a4784c', '#c19a66'];
const slate = ['#2f3536', '#444c49', '#59615a', '#747c6a'];
function rect(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function polygon(c, color, points) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(Math.round(points[0][0]), Math.round(points[0][1]));
  for (const [x, y] of points.slice(1)) c.lineTo(Math.round(x), Math.round(y));
  c.closePath();
  c.fill();
}

function drawRider(c, rider, animator, time, fx, fy, seat) {
  const size=PLAYER_RENDER_SIZE*.92;
  animator.draw(c, {...rider, kind: 'player', sprite: 'explorer-teal', x:seat.x, y:seat.y+size*10/48,
    faceX: fx, faceY: fy, hp: Math.max(1, rider.hp || 1), moving: false, walking: false,
    equipment: {...rider.equipment, hand1: null, hand2: null},
    horseRider:true,horseRiderKick:horseUrgeKick(rider.horseUrgeCue),animationAction: 'broom_ride', animationProgress: undefined, poseTime: undefined, playerFrame: undefined,
    moveSpeed: 0, groundHeight: 0, jumpHeight: 0, flash: 0, attack: 0, spin: 0, charge: 0, hit: 0,
    bowAiming: false, bowAimBlend: 0, bowVisualAngle: undefined, dashTime: 0, gatherTime: 0,
  }, time, size);
}

export function drawGreyhavenHorse(c,horse,time,kind,rider,animator){
  const visual=horse.coat?horse:{...horse,coat:kind};
  const paintRider=rider&&animator?seat=>drawRider(c,rider,animator,time,horse.faceX??0,horse.faceY??1,seat):null;
  drawPintoHorse(c,visual,time,undefined,null,paintRider);
}

export function drawGreyhavenStable(c,open,foreground=false,time=0){
  drawGreyhavenStableSite(c,open,foreground,time);
}

export function drawStormLantern(c, player, time) {
  const x = Math.round(player.x + (player.faceX > .1 ? -7 : 7));
  const y = Math.round(player.y - 12);
  const light = c.createRadialGradient(x, y, 1, x, y, 29);
  light.addColorStop(0, '#efbf725c');
  light.addColorStop(.36, '#d6964950');
  light.addColorStop(1, '#d6964900');
  c.fillStyle = light;
  c.fillRect(x - 29, y - 29, 58, 58);
  rect(c, x - 3, y - 3, 6, 8, '#644030');
  rect(c, x - 2, y - 2, 4, 5, '#dd9251');
  rect(c, x - 1, y - 1, 2, 3, Math.sin(time * 8) > 0 ? '#efb66b' : '#ffd38a');
  rect(c, x - 2, y - 5, 4, 1, '#493931');
}

export function drawStableChore(c, chore, time, active = true, full = false) {
  const {x, y, kind} = chore;
  const amber = '#e2bf78';
  c.save();
  c.translate(Math.round(x), Math.round(y));
  const crafted = drawCraftStableChore(c,kind,time,active,full);
  if (!crafted && kind === 'bucket') {
    rect(c, -2, -13, 6, 2, '#9e9b80');
    rect(c, -4, -12, 2, 4, '#736d5c');
    rect(c, 4, -12, 2, 4, '#736d5c');
    polygon(c, ink, [[-6, -8], [7, -8], [5, 0], [-4, 0]]);
    polygon(c, timber[3], [[-5, -7], [6, -7], [4, -1], [-3, -1]]);
    rect(c, -4, -7, 9, 2, '#42433d');
  } else if (kind === 'tracks') {
    for (const [dx, dy] of [[-7, 5], [-1, 0], [5, -4], [10, -7]]) {
      rect(c, dx - 2, dy - 1, 4, 3, '#343b34');
      rect(c, dx - 1, dy - 1, 2, 1, '#cdb988');
      rect(c, dx - 1, dy, 2, 1, '#73867e');
    }
  } else if (kind === 'ring') {
    rect(c, -3, -12, 5, 13, timber[1]);
    rect(c, -2, -12, 2, 13, timber[3]);
    rect(c, 0, -9, 4, 5, '#ac9568');
    rect(c, 1, -8, 2, 3, timber[0]);
  }
  if (active && kind !== 'tracks') {
    const height = kind === 'hay' || kind === 'lantern' ? -27 : -19;
    const rise = height + Math.round(Math.sin(time * 4) * 2);
    polygon(c, ink, [[0, rise - 4], [4, rise], [0, rise + 4], [-4, rise]]);
    polygon(c, amber, [[0, rise - 2], [2, rise], [0, rise + 2], [-2, rise]]);
  }
  c.restore();
}

export function drawRaceFlag(c, point, number, goal, passed, time, count) {
  const {x, y} = point;
  const color = goal ? '#efc179' : passed ? '#78816b' : '#a3765b';
  const wave = Math.round(Math.sin(time * 6 + number) * 2);
  rect(c, x - 14, y - 22, 2, 22, timber[0]);
  rect(c, x + 14, y - 22, 2, 22, timber[0]);
  rect(c, x - 14, y - 23, 2, 3, '#d4af75');
  rect(c, x + 14, y - 23, 2, 3, '#d4af75');
  polygon(c, color, [[x + 14, y - 22], [x + 20, y - 22 + wave], [x + 32, y - 18 + wave], [x + 19, y - 15], [x + 14, y - 15]]);
  if (goal) {
    c.save();
    c.font = 'bold 10px monospace';
    c.textAlign = 'center';
    c.strokeStyle = '#2d2927';
    c.lineWidth = 2;
    const text = count || (number === 7 ? 'FINISH' : number);
    c.strokeText(text, x, y - 27);
    c.fillStyle = '#ffe2a2';
    c.fillText(text, x, y - 27);
    c.restore();
    rect(c, x - 12, y - 1, 25, 2, '#e7be7690');
  }
}

export function drawRaceHurdle(c, point) {
  const {x, y} = point;
  rect(c, x - 16, y - 10, 3, 12, timber[0]);
  rect(c, x + 13, y - 10, 3, 12, timber[0]);
  polygon(c, timber[0], [[x - 23, y - 4], [x - 2, y - 9], [x + 21, y - 2], [x + 21, y + 1], [x - 3, y - 5], [x - 22, y - 1]]);
  polygon(c, timber[3], [[x - 23, y - 4], [x - 2, y - 9], [x + 21, y - 2], [x + 21, y - 1], [x - 3, y - 7], [x - 22, y - 3]]);
}

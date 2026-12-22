import { realWorldPixelIcon } from './wildbound-desktop-items.mjs';

const sprite = [
  '.........ddd.........',
  '.......ddhhhdd.......',
  '......dhllllhhd......',
  '.....dhhlhhbbbhd.....',
  '....dhhlhhhbbbssd....',
  '....dhhlbbbbbsssd....',
  '...dhhlabbbabssssd...',
  '...dhhabababsstssd...',
  '...dhlababbssttssd...',
  '..dhhlbbsbsssstsssd..',
  '..dhhhbsassttsssssd..',
  '..dhhhbbstttsssvvsd..',
  '..dhbsssstssssvvvsd..',
  '...dhbsstttvvvsvvd...',
  '...dhbstvvvsssvvd....',
  '....dbttvvssssvd.....',
  '...dbbtvvssvddd......',
  '..dbbttvsvdd.........',
  '..dbtvsvdd...........',
  '...dbvdd.............',
  '....dd...............',
];

const colors = {
  d: '#382c55', h: '#b0a0e1', l: '#e8f8f1', b: '#9bded9',
  s: '#806ab4', t: '#b1b2ef', v: '#5e4c88', a: '#251f3a',
};

const size = 2;
const edges = sprite.map((line, y) => [...line].map((pixel,x) => pixel !== '.' &&
  [[-1,0],[1,0],[0,-1],[0,1]].some(([dx,dy]) => (sprite[y+dy]?.[x+dx] ?? '.') === '.')));
const pixelIcon = realWorldPixelIcon.flatMap((color, i) => color ? [[i % 24 - 12, Math.floor(i / 24) - 12, color]] : []);

function shimmer(c, x, y, age, seed, covered, fade = 1) {
  c.save();
  c.globalAlpha *= fade * (covered ? .44 : .8);
  for (let i = 0; i < 11; i++) {
    const roll = (i * 29 + seed * 7) % 43;
    const side = (roll - 21) * (.45 + age * .55);
    const up = (i * 0.18 + age) % 1;
    c.fillStyle = i % 3 === 0 ? '#d0f8ef' : i % 3 === 1 ? '#a49adc' : '#7fb6c6';
    c.fillRect(Math.round(x + side), Math.round(y + 21 - up * (34 + age * 12)), i % 3 ? 2 : 3, i % 2 ? 2 : 3);
  }
  c.restore();
}

export function drawDesktopGhost(c, ghost, x, y, layer) {
  const covered = layer === 'below';
  const arrival = Math.max(0, Math.min(1, ghost.age / .9));
  const dying = ghost.dying === undefined ? 0 : Math.min(1, ghost.dying / .46);
  const opacity = (covered ? .55 : .93) * (1 - dying);
  const phase = ghost.age * 4.5 + ghost.seed * 1.7;
  const bob = Math.round(Math.sin(phase) * 2);
  const mirror = ghost.faceX < 0 ? 1 : -1;
  const x0 = Math.round(x), y0 = Math.round(y) + bob;
  c.save();
  if (arrival < 1 || dying > 0) shimmer(c, x0, y0, arrival + dying, ghost.seed, covered, 1 - dying);
  if (arrival > .18) {
    c.globalAlpha *= opacity * Math.min(1, (arrival - .18) / .37);
    for (const [row, line] of sprite.entries()) {
      const tailWave = Math.round(Math.max(0, (row - 10) / 5) * Math.sin(phase - row * .38));
      const dy = (row - 10) * size;
      for (const [column, pixel] of [...line].entries()) {
        if (pixel === '.' || covered && !edges[row][column]) continue;
        const rank = ((row * 7 + column * 11 + ghost.seed * 3) % 17) / 17;
        if (arrival < .8 && rank > arrival * 1.27 || dying > 0 && rank < dying) continue;
        const dx = ((column - 10) * size + tailWave) * mirror;
        const flash = ghost.hit > .06 && (row + column) % 3 === 0;
        c.fillStyle = covered ? (row % 3 === 0 ? '#c7e8e4' : '#a9a9d8') : flash ? '#edf8ee' : colors[pixel];
        c.fillRect(x0 + dx, y0 + dy, size, size);
      }
    }
    if (!covered && !dying && arrival >= 1) {
      c.fillStyle = '#c3efe6';
      c.globalAlpha *= .63;
      for (let i = 0; i < 3; i++) c.fillRect(x0 + (-17 + i * 5) * mirror, y0 + 21 + ((i * 7 + Math.floor(phase)) % 7), 2, 2);
    }
  }
  c.restore();
}

export function drawDesktopGhostLoot(c, loot, x, y, layer) {
  const age = Math.max(0, loot.age);
  c.save();
  c.globalAlpha *= (layer === 'below' ? .56 : .98) * Math.max(0, Math.min(1, (36 - age) / 2));
  const pickupToss = age < .3 ? Math.sin(age / .3 * Math.PI) * 7 : 0;
  const float = Math.round(Math.sin(age * 4.8 + loot.seed) * 2 - pickupToss);
  if (layer !== 'below') {
    c.fillStyle = '#34295855';
    c.fillRect(x - 5, y + 8, 10, 2);
  }
  for (const [dx, dy, color] of pixelIcon) {
    if (layer === 'below' && color !== '#342958' && color !== '#dff9ed') continue;
    c.fillStyle = layer === 'below' ? '#c5b9ed' : color;
    c.fillRect(x + dx, y + dy + float, 1, 1);
  }
  c.restore();
}

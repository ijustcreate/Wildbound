import {guardianIcons} from './guardian-icons.mjs';
import {shieldIcon,shieldIds} from './shield-art.mjs';
import {snackPainters,paintSmallSnack} from './maple-snack-icons.mjs';
import {paintFishingItem} from './fishing-item-art.mjs';
import {rainwrightIcons} from './rainwright-icons.mjs';
import {safariIcons} from './safari-hunter-icons.mjs';
import {vixenIcons} from './vixen-cowl-art.mjs';
// Brushed edges and material planes are drawn directly at the inventory's
// 48 px resolution. The small silhouettes are kept sharp when scaled down.
export const HAND_GEAR_ICON_SIZE = 48;

const INK = '#24242c';
const WOOD = ['#4b302a', '#7c4d36', '#b5774e', '#d9a371'];
const BRASS = ['#58382a', '#aa703c', '#dda854', '#f5d488'];
const SILVER = ['#34404f', '#657786', '#b1bec4', '#e5eded'];

function polygon(c, color, points) {
  c.fillStyle = color;
  const ys = points.map(([, y]) => y);
  for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
    const scan = y + .5;
    const intersections = [];
    for (let i = 0; i < points.length; i++) {
      const [ax, ay] = points[i];
      const [bx, by] = points[(i + 1) % points.length];
      if (scan >= Math.min(ay, by) && scan < Math.max(ay, by)) {
        intersections.push(ax + (scan - ay) * (bx - ax) / (by - ay));
      }
    }
    intersections.sort((a, b) => a - b);
    for (let i = 0; i < intersections.length; i += 2) {
      const left = Math.ceil(intersections[i] - .5);
      const right = Math.ceil(intersections[i + 1] - .5);
      c.fillRect(left, y, right - left, 1);
    }
  }
}

function brush(c) {
  return (color, ...points) => polygon(c, color, points);
}

// Distance along the edge and across its face, measured from the pommel.
function bladeBrush(c) {
  return (color, ...points) => polygon(c, color, points.map(([u, v]) => [8 + u + v, 39 - u + v]));
}

const BLADES = {
  starter_sword: {
    tip: 33, shoulder: 28, width: 3, guard: 7,
    steel: SILVER, metal: ['#3d414a', '#626871', '#939998', '#c6c6b7'],
  },
  greyhaven_practice_sword: {
    tip: 32, shoulder: 28, width: 4, guard: 6, blunt: true,
    steel: ['#483029', '#8b613e', '#c29460', '#ecc58c'],
    metal: ['#432e29', '#704e35', '#a2714e', '#d3a671'],
  },
  starter_dagger: {
    tip: 29, shoulder: 22, width: 3, guard: 5,
    steel: ['#423e3b', '#7f7d73', '#b6b4a7', '#e6dfca'], metal: BRASS,
  },
  ritual_dagger: {
    tip: 32, shoulder: 25, width: 4, guard: 7,
    steel: ['#193e45', '#257c7d', '#60c8ae', '#cdf8db'], metal: BRASS, jewel: '#8de7cd',
  },
  star_dagger: {
    tip: 34, shoulder: 27, width: 3, guard: 6,
    steel: ['#253d57', '#557b96', '#ace4e8', '#effcff'],
    metal: ['#635141', '#aa8a55', '#d4bd7e', '#fff1b8'], jewel: '#d3f5ec',
  },
  thorn_dagger: {
    tip: 30, shoulder: 22, width: 4, guard: 6,
    steel: ['#2f413a', '#627960', '#a6b27c', '#e3e1aa'],
    metal: ['#44332d', '#6d5135', '#998054', '#c4ac6c'], hooked: true, jewel: '#a8c286',
  },
  sun_blade: {
    tip: 34, shoulder: 29, width: 5, guard: 7,
    steel: ['#66402d', '#cc8044', '#efb45d', '#fff1aa'], metal: BRASS, jewel: '#fff2ac',
  },
};

function paintBlade(c, style) {
  const p = bladeBrush(c);
  const { tip, shoulder, width, guard, steel, metal, jewel, hooked, blunt } = style;
  const [edge, shadow, face, light] = steel;
  const [guardEdge, guardShadow, guardFace, guardLight] = metal;
  p(INK, [-3,-2], [2,-3], [8,-2], [8,3], [1,3], [-3,2]);
  p(WOOD[1], [-1,-1], [8,-1], [8,2], [-1,2]);
  p(WOOD[2], [1,-1], [3,-1], [3,2], [2,2]);
  p(WOOD[2], [5,-1], [6,-1], [6,1], [5,2]);
  p(guardFace, [-2,-2], [0,-2], [1,2], [-2,2]);
  p(guardLight, [-2,-2], [0,-2], [0,-1], [-1,0]);

  // The dark back plane and thin honed face separate the edge from the body.
  const tipEdge = blunt ? [[tip,-2], [tip,2]] : [[tip,0]];
  const tipFace = blunt ? [[tip-1,-1], [tip-1,1]] : [[tip-2,0]];
  p(edge, [8,-width+1], [shoulder,-width], ...tipEdge, [tip-3,width-1],
    [shoulder,width+1], [hooked?16:11,width+1], [10,hooked?width+3:width], [9,1]);
  p(shadow, [10,-width+2], [shoulder,-width+1], ...tipFace, [tip-4,width-2],
    [shoulder,width], [12,width], [10,1]);
  p(face, [11,-width+2], [shoulder,-width+1], [tip-2,0], [tip-7,1],
    [13,1], [10,0]);
  p(light, [12,-width+2], [shoulder,-width+1], [tip-2,0],
    [shoulder,-width+2], [13,-width+3]);
  p(face, [15,1], [shoulder-2,1], [tip-5,0], [shoulder-2,2], [15,2]);
  if (hooked) p(face, [10,2], [17,2], [11,width+1], [10,width]);
  p(guardEdge, [7,-guard], [9,-guard-1], [11,-guard+1], [10,-2],
    [10,2], [11,guard-1], [9,guard+1], [7,guard]);
  p(guardShadow, [8,-guard], [10,-guard], [9,1], [10,guard], [8,guard]);
  p(guardFace, [8,-guard], [9,-guard], [9,0], [9,guard-1], [8,guard]);
  p(guardLight, [8,-guard], [9,-guard], [9,-2], [8,-2]);
  if (jewel) p(jewel, [7,-1], [9,-2], [11,0], [9,2], [7,1]);
}

function paintBow(c, reed) {
  const p = brush(c);
  const [, shadow, face, light] = reed
    ? ['#453821', '#7f6335', '#bd9a55', '#e7ce85']
    : ['#413025', '#825034', '#bf7d4d', '#e3ac6e'];
  const x = reed ? 0 : -2;
  const limb = (color, ...points) => p(color, ...points.map(([px, py]) => {
    const flex = !reed && px > 16 ? Math.round(3 - Math.abs(py - 24) / 7) : 0;
    return [px + x + flex, py];
  }));

  // Set the string back from the limbs to keep the open arch readable.
  limb('#776b54', [10,5], [12,6], [11,41], [9,43]);
  limb('#d3bf96', [10,9], [11,9], [10,39], [9,40]);
  limb('#473327', [9,3], [14,3], [26,7], [34,14], [37,21], [37,26], [33,33],
    [25,40], [14,45], [9,44], [9,40], [21,36], [28,30], [31,25],
    [31,21], [28,16], [22,12], [13,8], [9,8]);
  limb(shadow, [10,4], [15,4], [26,8], [33,15], [36,21], [36,26], [32,33],
    [25,39], [14,44], [10,43], [15,40], [24,37], [30,31], [33,25],
    [33,21], [29,15], [22,11], [13,7], [10,7]);
  limb(face, [10,4], [16,5], [26,8], [33,15], [36,22], [34,24], [32,19],
    [29,15], [22,11], [13,7], [10,7]);
  limb(face, [35,25], [34,29], [30,34], [23,39], [13,44], [10,43],
    [10,42], [22,37], [30,31], [33,26]);
  limb(light, [13,5], [20,7], [28,11], [32,16], [29,14], [21,10], [13,7]);
  limb(light, [11,41], [18,38], [25,35], [29,31], [27,35], [19,40], [11,43]);
  const wrap = reed ? ['#42483a', '#768464', '#b1ad76'] : ['#4e3c36', '#827057', '#d5b77e'];
  limb(wrap[0], [31,19], [36,19], [38,21], [37,27], [31,27], [30,25]);
  limb(wrap[1], [31,20], [35,20], [36,22], [35,26], [31,26]);
  limb(wrap[2], [31,22], [36,21], [36,22], [31,23]);
  limb(wrap[2], [31,25], [36,24], [36,25], [31,26]);
  limb(light, [9,4], [14,4], [14,5], [9,6]);
  limb(light, [9,42], [13,41], [13,43], [9,44]);
}

const WAND_FOCI = {
  rasputin_telequary: {wood:['#292528','#514737','#887044','#c0a752'],frame:['#6c5635','#806b3c','#b59a4c','#d6c078'],gem:['#245a32','#43a83b','#75e64c','#dcff8a'],silhouette:[[34,3],[42,7],[44,14],[38,19],[31,16],[29,9]],window:[[35,7],[40,9],[41,13],[37,16],[33,13]],},
  alley_ashwood_wand: {
    wood: ['#372c30', '#5f4943', '#8c6d57', '#b79772'],
    frame: SILVER,
    gem: ['#30493c', '#739767', '#adcb86', '#e4edb9'],
    silhouette: [[34,7], [39,5], [43,9], [42,14], [37,16], [33,12]],
    window: [[35,8], [39,7], [41,9], [40,13], [37,14], [35,11]],
  },
  starter_wand: {
    wood: WOOD, frame: SILVER, pommel: WOOD[2],
    gem: ['#253f68', '#5479b0', '#8bb9e2', '#e1eff5'],
    silhouette: [[33,7], [40,5], [44,9], [42,16], [35,17], [31,12]],
    window: [[34,9], [40,7], [42,10], [40,14], [35,15], [33,12]],
  },
  storm_wand: {
    wood: ['#2b303a', '#4c5058', '#82868a', '#bdb8ab'], frame: SILVER,
    collar: '#839db1',
    gem: ['#214860', '#4a93ae', '#8ce0e8', '#e1fbf5'],
    silhouette: [[37,3], [42,6], [44,13], [38,20], [32,17], [30,12]],
    window: [[37,5], [41,8], [42,12], [38,17], [33,15], [33,11]],
  },
  sun_wand: {
    wood: ['#50352b', '#83543a', '#b97c48', '#dda568'], frame: BRASS,
    pommel: BRASS[2], collar: BRASS[2],
    gem: ['#734435', '#d08145', '#f4b85a', '#fff0a5'],
    silhouette: [[38,3], [40,7], [45,8], [43,12], [44,17],
      [39,16], [35,21], [33,16], [29,13], [33,10], [33,5]],
    window: [[37,7], [41,9], [41,13], [37,16], [33,13], [34,10]],
  },
};

function paintWand(c, style) {
  const p = brush(c);
  const { wood, frame, gem, silhouette, window, pommel, collar } = style;
  p(wood[0], [4,40], [8,34], [18,25], [26,17], [36,9], [39,12],
    [28,22], [21,30], [12,39], [7,44], [4,43]);
  p(wood[1], [6,40], [11,34], [19,27], [28,18], [36,11], [37,12],
    [27,22], [19,31], [11,38], [7,42]);
  p(wood[2], [7,40], [14,33], [18,28], [25,22], [22,27], [15,34], [7,41]);
  p(wood[3], [9,38], [12,35], [14,35], [11,38]);
  if (pommel) {
    p(wood[0], [4,38], [7,38], [10,41], [7,45], [4,43]);
    p(pommel, [5,39], [7,39], [9,41], [7,43], [5,42]);
    p(wood[3], [5,39], [7,39], [7,40], [5,41]);
  }
  if (collar) {
    p(frame[0], [19,26], [21,24], [25,27], [22,30]);
    p(collar, [20,26], [21,25], [24,27], [22,28]);
  }
  p(frame[0], [27,18], [31,13], [35,16], [30,22]);
  p(frame[2], [28,18], [31,15], [33,17], [30,20]);
  p(frame[3], [28,18], [31,15], [32,15], [29,19]);
  p(frame[0], ...silhouette);
  p(frame[2], ...silhouette.map(([x, y]) => [x + Math.sign(37 - x), y + Math.sign(12 - y)]));
  p(gem[0], ...window);
  const [a, b, d, e, f] = window;
  p(gem[1], a, b, d, e, f);
  p(gem[2], a, b, [37,12], e, f);
  p(gem[3], a, b, [38,10], [36,11]);
}

function paintKeeperStaff(c) {
  const p = brush(c);
  p('#2b2735', [7,43],[4,39],[11,34],[17,26],[20,17],[22,11],[26,8],[24,4],
    [28,2],[33,3],[35,7],[39,6],[43,9],[43,14],[40,17],[34,17],[33,22],
    [27,23],[27,28],[20,34],[14,42],[11,45]);
  p('#694e58', [7,40],[13,35],[19,26],[22,15],[26,12],[30,15],[29,20],
    [25,23],[24,28],[18,34],[13,40],[10,43]);
  p('#9d6d73', [7,40],[14,35],[20,26],[23,15],[26,13],[25,20],[22,27],[16,36],[10,41]);
  p('#b78986', [12,37],[17,33],[20,28],[18,33],[14,37]);
  p('#77575d', [23,15],[26,9],[25,5],[28,3],[32,4],[32,7],[36,9],[40,8],
    [42,10],[39,13],[33,14],[29,15],[25,17]);
  p('#563b42', [25,6],[29,3],[32,5],[33,8],[31,12],[27,12],[24,8]);
  p(BRASS[2], [26,6],[29,4],[31,6],[31,9],[29,11],[26,9]);
  p(BRASS[3], [26,6],[28,5],[30,6],[27,8],[26,7]);
  p('#b292a6', [35,12],[36,12],[36,19],[35,19]);
  p('#887996', [29,15],[30,15],[31,23],[30,23]);
  p('#3b6269', [33,18],[36,17],[38,20],[38,23],[34,24],[32,22]);
  p('#90bfc0', [34,18],[36,18],[37,21],[34,21],[33,22]);
  p('#64619a', [28,22],[31,21],[33,23],[33,26],[28,27],[27,24]);
  p('#b4a3df', [28,22],[31,22],[32,24],[28,24]);
}

function paintBoomerang(c, sun) {
  const p = brush(c);
  const [outline, shade, face, highlight] = sun
    ? ['#51352e','#a45837','#e8a84f','#ffe3a0']
    : ['#392d29','#79523a','#ad794d','#d2a76e'];
  // Sweep the leading edge and taper the two ends, with a shallow concave return.
  p(outline,[4,34],[11,25],[17,19],[26,12],[31,12],[37,17],[43,25],
    [45,31],[41,35],[37,34],[31,27],[27,24],[24,24],[17,30],[10,37],[6,38]);
  p(shade,[6,34],[12,26],[19,20],[27,14],[31,14],[36,18],[42,26],
    [43,31],[41,33],[38,32],[32,26],[27,22],[24,22],[16,28],[9,36],[7,36]);
  p(face,[6,34],[13,26],[20,20],[27,15],[30,15],[36,19],[41,26],
    [41,31],[39,30],[32,24],[27,19],[24,20],[16,26],[8,35]);
  p(highlight,[8,32],[14,25],[21,20],[27,15],[30,15],[34,18],[30,17],[27,17],
    [19,23],[13,28],[9,33]);
  p(highlight,[33,18],[38,22],[41,27],[40,29],[38,25],[35,22]);
  if (sun) {
    p('#f6c67b',[15,29],[17,26],[23,21],[26,19],[31,21],[35,26],[32,24],[27,21],[24,22]);
    p('#8b4834',[24,17],[27,15],[29,16],[27,19],[24,19]);
    p('#fff0b2',[26,16],[28,16],[27,18],[25,18]);
  } else {
    p('#735f4c',[10,28],[12,27],[15,30],[13,32]);
    p('#c3a679',[11,28],[12,28],[14,30],[13,31]);
    p('#735f4c',[35,25],[37,23],[39,26],[37,27]);
    p('#c3a679',[36,25],[37,24],[38,25],[37,26]);
  }
}

function paintRifle(c) {
  const p = brush(c);
  p('#332b2b',[3,39],[7,34],[14,31],[18,29],[35,9],[40,5],[43,7],
    [43,11],[26,29],[20,32],[15,32],[14,36],[13,42],[7,45],[3,44]);
  p(WOOD[1],[4,40],[8,35],[15,32],[19,29],[24,24],[27,26],[22,31],
    [16,32],[14,36],[12,41],[7,44],[4,43]);
  p(WOOD[2],[5,40],[9,35],[15,33],[16,34],[13,37],[11,40],[7,43],[4,42]);
  p(WOOD[3],[6,38],[10,35],[14,34],[11,37],[8,39]);
  p('#45362f',[4,40],[8,42],[7,44],[4,43]);
  p(SILVER[0],[16,30],[22,23],[27,20],[28,23],[24,28],[21,31],[17,32]);
  p(SILVER[1],[17,31],[21,25],[25,21],[27,22],[23,27],[20,30]);
  p(SILVER[2],[19,28],[22,25],[24,24],[22,27],[20,29]);
  p(SILVER[0],[24,22],[39,6],[42,7],[43,10],[28,26],[25,26]);
  p(SILVER[1],[25,22],[39,7],[41,8],[41,10],[28,24],[26,25]);
  p(SILVER[2],[25,22],[39,7],[41,7],[39,9],[27,22]);
  p(SILVER[3],[35,11],[39,7],[40,7],[38,9],[36,11]);
  p(BRASS[1],[24,22],[26,20],[28,22],[26,24]);
  p(BRASS[2],[24,22],[25,21],[27,22],[26,23]);
}

function paintStick(c) {
  const p = brush(c);
  p('#3f312a',[7,42],[4,39],[13,32],[22,23],[26,17],[26,12],[32,5],[37,4],
    [40,8],[38,12],[33,14],[31,19],[27,25],[20,32],[13,39],[10,43]);
  p('#785637',[7,39],[14,33],[22,25],[27,17],[28,11],[32,7],[36,5],[38,7],[36,11],
    [32,13],[30,19],[26,25],[18,32],[12,39],[9,41]);
  p('#a57b50',[8,39],[15,33],[22,25],[27,18],[29,12],[36,6],[38,8],[34,9],[30,13],
    [28,19],[23,27],[17,32],[11,39]);
  p('#d5ae79',[32,7],[36,5],[38,7],[37,8],[33,9]);
  p('#4a3b2c',[21,24],[23,17],[22,13],[24,12],[26,17],[25,22]);
  p('#af8758',[22,14],[24,13],[25,17],[24,19],[24,17]);
  p('#b88a58',[10,39],[13,35],[18,31],[15,35],[12,38]);
}

function paintWhip(c,rose){
  const body=rose?'#be4779':'#c74630',light=rose?'#ffabcf':'#ffad64';
  const p=brush(c);
  p(INK,[6,43],[3,39],[13,25],[8,20],[6,13],[9,6],[17,2],[30,2],[39,6],[44,13],[44,24],[39,33],[32,36],[23,35],[18,31],[18,24],[22,19],[29,18],[34,22],[33,26],[30,23],[24,24],[23,28],[28,31],[35,28],[38,22],[37,14],[31,9],[20,8],[14,12],[14,18],[22,26],[11,44]);
  p(body,[14,27],[9,19],[8,13],[11,7],[18,4],[30,4],[38,8],[42,14],[42,24],[38,32],[31,34],[24,33],[20,30],[20,24],[24,20],[29,20],[31,22],[24,22],[21,26],[23,30],[29,32],[36,29],[40,22],[38,13],[31,7],[19,6],[12,11],[12,18],[20,26]);
  p(light,[9,14],[11,8],[18,4],[28,4],[21,5],[13,9]);
  p(light,[35,7],[40,11],[42,18],[39,13]);
  p(WOOD[1],[5,39],[14,27],[19,30],[10,42]);
  for(const [x,y] of [[5,38],[13,26],[15,23]]){
    p(BRASS[2],[x-1,y],[x+1,y-2],[x+7,y+2],[x+5,y+4]);
    p(BRASS[3],[x-1,y],[x+1,y-2],[x+3,y],[x+1,y+1]);
  }
}

const PAINTERS = {
  ...vixenIcons,
  ...safariIcons,
  ...rainwrightIcons,
  ...guardianIcons,
  ...snackPainters,
  ...Object.fromEntries(Object.entries(BLADES).map(([id, style]) => [id, c => paintBlade(c, style)])),
  ...Object.fromEntries(Object.entries(WAND_FOCI).map(([id, style]) => [id, c => paintWand(c, style)])),
  bow: c => paintBow(c, true),
  starter_bow: c => paintBow(c, false),
  keeper_staff: paintKeeperStaff,
  ...Object.fromEntries(shieldIds.map(id=>[id,c=>shieldIcon(c,id,HAND_GEAR_ICON_SIZE)])),
  starter_boomerang: c => paintBoomerang(c, false),
  sun_boomerang: c => paintBoomerang(c, true),
  rifle: paintRifle,
  stick: paintStick,
  succubus_whip: c=>paintWhip(c,true),
  krampus_whip: c=>paintWhip(c,false),
};

function paintFishingPole(c){
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 polygon(c,INK,[[7,42],[4,39],[28,7],[34,4],[36,6],[30,10]]);
 polygon(c,WOOD[1],[[7,40],[6,38],[29,8],[33,6],[30,10]]);
 polygon(c,WOOD[3],[[7,37],[28,9],[31,8],[9,37]]);
 for(let i=0;i<4;i++){r(7+i,35-i,3,1,WOOD[0]);}
 r(11,32,7,7,INK);r(12,33,5,5,BRASS[1]);r(13,34,3,3,BRASS[3]);r(17,35,3,2,INK);
 r(34,7,1,27,SILVER[2]);r(33,33,3,2,SILVER[3]);r(30,35,5,1,SILVER[2]);r(29,32,1,4,SILVER[1]);r(30,31,1,2,SILVER[3]);
 r(33,16,3,6,'#aa5441');r(33,16,3,2,'#ecd3ac');
}
PAINTERS.whale_fishing_pole=paintFishingPole;
for(const type of ['silverfin','amber_perch','blue_darter','castaway_boot'])
 PAINTERS[type]=c=>paintFishingItem(c,type);

PAINTERS.broken_phylactery=c=>{
 const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const ink='#302739',bronze='#977650',gold='#dbaf64',glass='#397954',light='#aaff76';
 polygon(c,ink,[[19,4],[29,4],[31,8],[30,15],[36,20],[38,29],[35,38],[30,43],[17,43],[11,37],[10,27],[13,20],[18,15]]);
 polygon(c,glass,[[19,18],[29,18],[34,23],[35,31],[31,37],[17,38],[13,31],[15,23]]);
 polygon(c,'#70bd65',[[19,20],[24,19],[20,30],[24,35],[17,34],[15,28]]);
 r(18,21,3,5,light);r(26,29,5,4,'#79c85e');
 r(18,7,12,5,bronze);r(19,6,9,2,gold);r(17,13,15,3,bronze);r(18,13,12,1,gold);
 polygon(c,ink,[[29,16],[31,17],[25,24],[28,26],[23,33],[25,26],[22,24]]);
 r(17,38,15,3,bronze);r(18,38,11,1,gold);r(38,18,3,3,gold);r(40,25,2,3,light);
};

// The mirror's crystal is held in a broken saber emitter, at the same native
// 48px inventory grid as the finished blade and its neighbouring materials.
PAINTERS.shadow_kyber_core=c=>{
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 polygon(c,'#211b30',[[23,3],[29,10],[30,24],[34,29],[32,39],[27,44],[17,42],[14,36],[16,28],[17,12]]);
 polygon(c,'#51356d',[[23,5],[27,11],[28,27],[22,33],[18,27],[19,13]]);
 polygon(c,'#9b72c7',[[23,6],[24,13],[22,29],[19,26],[20,13]]);
 polygon(c,'#dbbdf5',[[23,7],[23,13],[21,22],[21,12]]);
 polygon(c,'#68478f',[[25,12],[27,14],[27,25],[23,30]]);
 r(16,29,16,4,'#56606b');r(17,29,6,2,'#c2c7c5');r(28,30,4,3,'#353b48');
 r(17,33,14,7,'#38323f');r(18,34,3,5,'#727481');r(22,34,2,5,'#a18c70');
 r(19,40,10,2,'#8d775b');r(20,40,5,1,'#dec79b');r(27,35,2,2,'#bfa1db');
 r(15,27,4,3,'#aa9575');r(28,26,3,4,'#8f795d');
};

export function hasHandGearIcon(type) {
  return Object.hasOwn(PAINTERS, type);
}

export function paintHandGearIcon(c, type, size = HAND_GEAR_ICON_SIZE) {
  if(size===24&&Object.hasOwn(guardianIcons,type))return guardianIcons[type](c,24);
  if(size===24&&Object.hasOwn(snackPainters,type))return paintSmallSnack(c,type);
  if(size===24&&shieldIds.includes(type))return shieldIcon(c,type,24);
  if (size === HAND_GEAR_ICON_SIZE) {
    PAINTERS[type](c);
    return;
  }

  // The 24 px painter is also used by Studio and small loot fixtures. Match
  // nearest-neighbor sampling without requiring a browser canvas in that API.
  PAINTERS[type]({
    set fillStyle(color) { c.fillStyle = color; },
    fillRect(x, y, width, height) {
      const left = Math.floor(x / 2);
      const right = Math.floor((x + width) / 2);
      const top = Math.floor(y / 2);
      const bottom = Math.floor((y + height) / 2);
      if (right > left && bottom > top) c.fillRect(left, top, right - left, bottom - top);
    },
  });
}

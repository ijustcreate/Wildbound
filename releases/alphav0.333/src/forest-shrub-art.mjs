// Side sprays read against the dark interior, with the brightest leaves on the upper-left planes.
const shrubStyles = [
  {
    colors: ['#20372b', '#304b31', '#405c37', '#536c40', '#6b8249', '#829255'],
    crowns: [[-17, -13, .76], [-7, -21, .93], [10, -17, .88], [21, -10, .7], [0, -10, .81]],
    bloom: '#d7c888',
  },
  {
    colors: ['#233a30', '#30513e', '#41664b', '#527955', '#6b8b5e', '#849665'],
    crowns: [[-18, -10, .77], [8, -22, .94], [-8, -17, .88], [19, -13, .78], [4, -9, .84]],
    bloom: '#b58b96',
  },
  {
    colors: ['#2c3926', '#404e2a', '#506335', '#62743c', '#798647', '#929851'],
    crowns: [[-18, -9, .73], [-9, -20, 1], [9, -17, .9], [20, -10, .76], [2, -8, .75]],
    berry: '#ab5846',
  },
  {
    colors: ['#203a30', '#2c513d', '#3d6449', '#4e7755', '#63875d', '#7b9567'],
    crowns: [[-18, -12, .77], [5, -20, .98], [18, -14, .77], [-9, -12, .85], [8, -8, .71]],
    berry: '#946a84',
  },
  {colors:['#26392b','#3a5035','#4d6340','#627b4b','#78905a','#9da56a'],crowns:[[-16,-12,.82],[-6,-22,.92],[13,-19,.84],[20,-8,.72],[1,-8,.8]]},
  {colors:['#203630','#315047','#406456','#54795e','#6a8e6d','#88a17a'],crowns:[[-20,-9,.74],[-10,-17,.88],[4,-24,.99],[19,-14,.75],[7,-8,.71]]},
  {colors:['#34412a','#475733','#5a6c3c','#708249','#869655','#a0a762'],crowns:[[-18,-10,.8],[-8,-20,1],[13,-19,.83],[20,-8,.69],[0,-9,.81]]},
  {colors:['#243b2d','#38543c','#4b7049','#608458','#779767','#9baa77'],crowns:[[-17,-13,.79],[5,-23,.94],[17,-17,.82],[-8,-9,.82],[12,-8,.68]]},
];

export const WOODLAND_SHRUB_VARIANTS=24;
export function woodlandShrubDetail(variant=0){
 const v=Math.abs(Math.floor(variant))%WOODLAND_SHRUB_VARIANTS;
 const mode=Math.floor(v/8),blooms=['#ead6a5','#d99ca8','#d3a2cf','#b6c8dd','#e2c66e','#e9e6cc'],berries=['#b45a42','#a37086','#cb9149'];
 return {style:v%8,mode,flower:mode===1?blooms[(v*5)%blooms.length]:mode===2?berries[(v*7)%berries.length]:null,sprayStart:(v*7)%5};
}

// Each native foliage pixel is roughly two world units, like surrounding grass.
export function woodlandShrubRaster(worldScale){
 const worldSize=Math.max(18,Math.min(144,Math.round(worldScale*64*1.18)));
 const grid=Math.max(12,Math.min(72,Math.round(worldSize/3.6)*2));
 return {worldSize,grid,rootY:55/64*worldSize,rootX:worldSize/2};
}

const interior = [
  [-28, -8], [-26, -15], [-22, -17], [-20, -21], [-15, -20], [-11, -25],
  [-2, -25], [4, -27], [13, -24], [17, -18], [23, -17], [27, -11],
  [28, -6], [25, -3], [18, 1], [12, -1], [7, 2], [1, 0], [-6, 2],
  [-12, -1], [-18, 1], [-25, -2],
];

const spray = [
  [-13, 1], [-12, -4], [-9, -5], [-9, -8], [-5, -8], [-3, -11],
  [0, -10], [2, -8], [6, -9], [9, -6], [12, -4], [14, 0], [11, 2],
  [9, 5], [6, 4], [3, 7], [0, 5], [-3, 6], [-6, 3], [-8, 4], [-9, 1],
];

// Each leaf is a small connected cluster. The left-hand leaf shapes open away from the stem.
const leafShapes = [
  [[-4, -2], [-1, -2], [-1, -3], [2, -3], [2, -2], [4, -2], [2, 1], [-1, 2], [-1, 1], [-3, 1]],
  [[-3, -4], [-1, -4], [-1, -3], [2, -2], [2, 0], [3, 2], [0, 2], [-2, 1], [-2, -1], [-3, -2]],
  [[-3, 1], [-2, -1], [1, -3], [4, -3], [4, 0], [3, 0], [2, 2], [0, 2], [-1, 3], [-3, 3]],
];

const leafSpray = [
  [-8, -3, 0, 3], [-4, -6, 1, 5], [3, -5, 2, 4], [8, -2, 2, 3],
  [-5, 1, 0, 3], [1, 1, 2, 3], [6, 3, 1, 2], [0, 5, 0, 1],
];

export function paintWoodlandShrub(poly, rect, variant, windPose) {
  const detail=woodlandShrubDetail(variant);
  const { colors, crowns } = shrubStyles[detail.style];
  poly(interior, colors[0]);

  for (let index = 0; index < crowns.length; index++) {
    const [x, y, size] = crowns[index];
    const flip = (variant + index) % 2 === 0 ? 1 : -1;
    const lit = index === 1 || index === 2;
    const offset = windPose * (lit ? 1 : .35);
    const pointsAt = (points, dx, dy, scale = 1) => points.map(([u, v]) => [
      x + dx + u * size * scale * flip,
      y + dy + v * size * scale,
    ]);

    poly(pointsAt(spray, offset, 0), colors[0]);
    poly(pointsAt(spray, offset - .6, -.8, .9), colors[lit ? 2 : 1]);
    for (const [dx, dy, shape, tone] of leafSpray) {
      const upper = dy < -3;
      const exposed = dx * flip < 4;
      const color = colors[Math.max(1, tone - Number(!lit) - Number(!exposed && upper))];
      const tip = offset + (upper ? windPose * (index % 2 ? .6 : .25) : 0);
      poly(pointsAt(leafShapes[shape], dx * size * flip + tip, dy * size, .98), color);
    }

    // Sparse blooms and berries vary independently from leaf palette and crown shape.
    const bloomHere=detail.flower&&(index===detail.sprayStart||index===(detail.sprayStart+2)%5);
    if(bloomHere){
      const fruitX=x+(2+((variant+index)%3))*flip+offset,fruitY=y-3-(variant%2)*2;
      if(detail.mode===1){
        rect(fruitX-3,fruitY,7,3,detail.flower);
        rect(fruitX-1,fruitY-2,3,7,detail.flower);
        rect(fruitX-1,fruitY,3,3,'#b48b4f');
      } else {
        rect(fruitX-2,fruitY-3,4,4,detail.flower);
        rect(fruitX+3,fruitY+1,3,3,detail.flower);
      }
    }
  }

  poly([[-17, -1], [-14, -3], [-8, -3], [-9, 0], [-14, 1]], colors[1]);
  poly([[11, 0], [14, -3], [18, -3], [19, -2], [16, 0]], colors[1]);
}

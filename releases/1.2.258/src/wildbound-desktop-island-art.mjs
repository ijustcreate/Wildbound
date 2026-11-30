import { NOTHING_CUTOUT_WORLD, NOTHING_EMPRESS, NOTHING_EMPRESS_ARRIVAL, NOTHING_HOLE_ISLET_WORLD, NOTHING_HOLE_OUTER_WORLD,
  NOTHING_ISLET_WORLD, NOTHING_OUTER_WORLD, NOTHING_PORTAL } from './wildbound-nothing-layout.mjs';
import {pixelPolygon} from './pixel-shapes.mjs';
import {drawForestAsset} from './forest-props.mjs';
import {drawJungleFern} from './fern-art.mjs';
import {forestHash,forestNoise} from './forest-landscape.mjs';
import {pointInsideNothingShape} from './wildbound-desktop-traversal.mjs';

const palette = { root: '#243632', lip: '#6f6c7d', violet: '#594e67', dark: '#38324d', deep: '#181925', glint: '#bd9dc8' };
const outline=[ '#24273a', '#302c43', '#403952', '#6a5e77', '#84798c' ];
const moss=[ '#303e3c','#48534a','#5a6254','#767963' ];
const pixels=(ctx,points,color)=>pixelPolygon(ctx,points.map(([x,y])=>({x,y})),color);
const fill=(ctx,x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
const variation=(n,salt)=>((Math.imul(n+93,268431313)^Math.imul(salt+27,15377851))>>>0)%997/997;
const path = (ctx, points) => {
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(Math.round(x), Math.round(y)) : ctx.moveTo(Math.round(x), Math.round(y)));
  ctx.closePath();
};

const meadowOrigin={x:NOTHING_PORTAL.x-262,y:NOTHING_PORTAL.y-190};
const meadowWidth=524,meadowHeight=380;
const edgeSegments=NOTHING_OUTER_WORLD.map(([x,y],i)=>{
 const [nextX,nextY]=NOTHING_OUTER_WORLD[(i+1)%NOTHING_OUTER_WORLD.length];
 const dx=nextX-x,dy=nextY-y;
 return {x,y,dx,dy,inv:1/(dx*dx+dy*dy)};
});
const turf=['#3d5543','#4a624a','#5b704f','#687e55','#758760'];
const fractured=['#343740','#454455','#535264','#595b68'];

function distanceFromRim(x,y){
 let distance=Infinity;
 for(const edge of edgeSegments){
  const dx=x-edge.x,dy=y-edge.y,t=Math.min(1,Math.max(0,(dx*edge.dx+dy*edge.dy)*edge.inv));
  distance=Math.min(distance,(dx-edge.dx*t)**2+(dy-edge.dy*t)**2);
 }
 return Math.sqrt(distance);
}

function paintMeadow(ctx){
 const {x,y}=NOTHING_PORTAL;
 for(let gy=meadowOrigin.y;gy<meadowOrigin.y+meadowHeight;gy+=4){
  for(let gx=meadowOrigin.x;gx<meadowOrigin.x+meadowWidth;gx+=4){
   const nx=(gx+2-x)/248,ny=(gy+2-y-9)/170,outer=nx*nx+ny*ny;
   const seed=forestHash(gx,gy),cover=forestNoise(gx/34,gy/31,784);
   if(outer>1.16||outer>.53+cover*.63||pointInsideNothingShape(NOTHING_OUTER_WORLD,gx+2,gy+2))continue;
   const d=distanceFromRim(gx+2,gy+2);
   const green=Math.min(turf.length-1,Math.floor(cover*turf.length));
   // The broken band still has fully opaque terrain underneath. Its few
   // flattened squares end at the actual rim rather than widening the hole.
   if(d<24){
    if(seed>.23+(d-8)*.03)continue;
    ctx.globalAlpha=.86;
    const stone=fractured[Math.min(3,Math.floor(cover*4))];
    if(d<13)fill(ctx,gx,gy,4*(seed<.17?2:1),seed<.11?5:3,stone);
    else fill(ctx,gx+seed*2,gy+1,2+(green%2),2,turf[green]);
    continue;
   }
   if(seed>.69)continue;
   ctx.globalAlpha=outer>.62?.32:.58;
   fill(ctx,gx,gy,4,4,turf[green]);
   if(seed<.2){
    ctx.globalAlpha=outer>.65?.45:.88;
    fill(ctx,gx+1,gy-1,1,3,turf[Math.min(4,green+1)]);
    fill(ctx,gx+2,gy+1,2,1,turf[Math.max(0,green-1)]);
   }
  }
 }
 ctx.globalAlpha=1;
}

const meadowAssets=[
 ['fern',-158,-54,1],['forest_moss_rock_cluster',-182,-55,75],['forest_meadow_tuft',-154,-73,58],
 ['forest_round_shrub_small',-187,-33,81],['forest_moss_rock_scatter',-117,-87,54],['forest_woodland_daisy',-92,-98,46],
 ['forest_meadow_tuft',-54,-114,57],['forest_meadow_tuft',58,-112,56],['fern',88,-97,.86],['forest_moss_rock_pair',108,-97,65],
 ['forest_round_shrub_dwarf',141,-87,80],['forest_meadow_tuft',161,-77,55],['fern',157,-63,.82],
 ['forest_moss_rock_cluster',192,-41,71],['forest_woodland_daisy',201,-21,43],['forest_meadow_tuft',184,17,56],
 ['fern',184,41,.87],['forest_round_shrub_small',160,61,83],['forest_moss_rock_pair',152,71,57],
 ['forest_woodland_daisy',96,104,52],['forest_meadow_tuft',72,113,66],['fern',61,127,.95],
 ['forest_round_shrub_dwarf',45,144,82],['forest_moss_rock_scatter',17,128,66],['forest_meadow_tuft',-19,125,57],
 ['forest_woodland_daisy',-46,107,48],['fern',-64,113,.86],['forest_moss_rock_pair',-85,121,64],
 ['forest_moss_rock_cluster',-154,93,74],['forest_round_shrub_dwarf',-173,80,73],['fern',-183,66,.91],
 ['forest_meadow_tuft',-203,21,65],['forest_moss_rock_scatter',-198,11,66],['forest_woodland_daisy',-182,-4,46],
];
let meadowRaster;

function drawNothingMeadow(ctx,time){
 if(!meadowRaster){
  meadowRaster=typeof OffscreenCanvas==='function'?new OffscreenCanvas(meadowWidth,meadowHeight):document.createElement('canvas');
  meadowRaster.width=meadowWidth;meadowRaster.height=meadowHeight;
  const ground=meadowRaster.getContext('2d');
  ground.translate(-meadowOrigin.x,-meadowOrigin.y);paintMeadow(ground);
 }
 ctx.drawImage(meadowRaster,meadowOrigin.x,meadowOrigin.y);
 for(let i=0;i<meadowAssets.length;i++){
  const [kind,dx,dy,size]=meadowAssets[i],x=NOTHING_PORTAL.x+dx,y=NOTHING_PORTAL.y+dy;
  pixels(ctx,[[x-8,y], [x-6,y-4],[x+4,y-4],[x+9,y-1],[x+8,y+3],[x-4,y+3]],'#263e3b43');
  if(kind==='fern'){
   ctx.save();ctx.translate(x,y);ctx.scale(size,size);
   drawJungleFern(ctx,{x:0,y:0,seed:49+i*7,fernX:Math.sin(time+i*.4)*.65},time,.75);
   ctx.restore();
  }else drawForestAsset(ctx,{x,y,rootY:y,size,forestAsset:kind},time);
 }
}

function paintFractures(ctx,shape,center,outward,seed){
 for(const [i,[x,y]] of shape.entries()){
  const [nextX,nextY]=shape[(i+1)%shape.length],dx=nextX-x,dy=nextY-y,length=Math.hypot(dx,dy);
  const units=Math.ceil(length/10);
  for(let n=0;n<units;n++){
   const fraction=(n+.28+variation(n,i+seed)*.52)/units;
   const px=x+dx*fraction,py=y+dy*fraction;
   const offsetX=px-center.x,offsetY=py-center.y,normal=Math.hypot(offsetX,offsetY)||1;
   const side=outward?1:-1;
   const cast=3+variation(n+6,i+seed)*3,wardX=offsetX/normal*side,wardY=offsetY/normal*side;
   const w=6+Math.round(variation(n+8,i)*7),h=3+Math.round(variation(i,n+83)*3);
   const sx=Math.round(px+wardX*cast),sy=Math.round(py+wardY*cast);
   const light=wardX*-.5+wardY*-.65>.07;
   pixels(ctx,[[sx-w*.57,sy+2],[sx-w*.44,sy-h],[sx-w*.06,sy-h-1],[sx+w*.28,sy-h],
    [sx+w*.53,sy-1],[sx+w*.42,sy+h*.48],[sx-w*.33,sy+h*.47]],outline[0]);
   pixels(ctx,[[sx-w*.48,sy-1],[sx-w*.34,sy-h+1],[sx-w*.06,sy-h],[sx+w*.34,sy-h+1],
    [sx+w*.44,sy-1],[sx+w*.16,sy+1],[sx-w*.12,sy],[sx-w*.36,sy+1]],light?outline[3]:outline[2]);
   fill(ctx,sx-w*.24,sy-h+1,w*.39,1,light?outline[4]:outline[3]);
   if((n+i)%7===2)fill(ctx,sx-1,sy-1,3,1,palette.glint);
  }
 }
}

function paintOuterRim(ctx){
  const { x, y } = NOTHING_PORTAL;
  const around=(scaleX,scaleY,shift=0)=>NOTHING_OUTER_WORLD.map(([px,py])=>[x+(px-x)*scaleX,y+(py-y)*scaleY+shift]);
  pixels(ctx,around(1.04,1.05,3),palette.root);
  pixels(ctx,around(1.01,.993),moss[1]);
  pixels(ctx,around(.977,.938,1),palette.lip);
  pixels(ctx,around(.948,.894,2),palette.violet);
  pixels(ctx,around(.917,.848,3),palette.dark);
  pixels(ctx,around(.892,.813,3),'#282637');
  for(const [i,[px,py]] of NOTHING_OUTER_WORLD.entries()){
   const [nx,ny]=NOTHING_OUTER_WORLD[(i+1)%NOTHING_OUTER_WORLD.length];
   const count=Math.round(Math.hypot(nx-px,ny-py)/5);
   for(let n=0;n<count;n++){
    const t=(n+variation(i,n))/Math.max(1,count);
    const sx=px+(nx-px)*t,sy=py+(ny-py)*t;
    if((i+n)%3===0)fill(ctx,sx-2,sy-1,3+n%4,1+n%2,moss[(i+n)%moss.length]);
   }
  }
  paintFractures(ctx,NOTHING_HOLE_OUTER_WORLD,NOTHING_PORTAL,true,17);
  path(ctx, NOTHING_CUTOUT_WORLD);
  ctx.fillStyle = palette.deep;
  ctx.fill('evenodd');
}

function paintIsletRim(ctx){
  pixels(ctx,NOTHING_HOLE_ISLET_WORLD,outline[2]);
  paintFractures(ctx,NOTHING_HOLE_ISLET_WORLD,NOTHING_EMPRESS,false,29);
  pixels(ctx,NOTHING_ISLET_WORLD.map(([x,y])=>[x,y+5]),'#3f3b4d');
  pixels(ctx,NOTHING_ISLET_WORLD,'#486053');
  pixels(ctx,NOTHING_ISLET_WORLD.map(([px,py])=>[NOTHING_EMPRESS.x+(px-NOTHING_EMPRESS.x)*.86,
    NOTHING_EMPRESS.y+(py-NOTHING_EMPRESS.y)*.9-1]),'#5c705b');
  ctx.save();
  path(ctx,NOTHING_HOLE_ISLET_WORLD);
  ctx.clip();
  ctx.translate(NOTHING_EMPRESS.x,NOTHING_EMPRESS.y);
  paintPearlLanding(ctx);
  ctx.restore();
}

function paintPearlLanding(ctx){
  const patches=[
    {at:[-30,-5],form:[[-7,0],[-6,-4],[-1,-6],[4,-4],[8,-1],[4,3],[-2,3]]},
    {at:[-19,-12],form:[[-8,0],[-5,-5],[3,-5],[9,-1],[6,2],[-1,4]]},
    {at:[26,-3],form:[[-10,0],[-6,-5],[0,-7],[7,-5],[10,0],[6,4],[-1,4]]},
    {at:[19,14],form:[[-9,0],[-6,-2],[1,-5],[7,-4],[10,0],[4,2],[-4,2]]},
    {at:[-28,12],form:[[-6,0],[-4,-4],[-1,-5],[5,-4],[7,0],[2,3]]},
  ];
  for(const [index,{at:[x,y],form}]of patches.entries()){
    pixels(ctx,form.map(([dx,dy])=>[x+dx,y+dy]),index%2?'#465e50':'#425952');
    for(let i=0;i<5;i++){
      const px=x-5+Math.round(variation(i,index+33)*10),py=y-2+Math.round(variation(i+13,index)*3);
      fill(ctx,px,py,2+i%3,1,i%2?'#778362':'#677b5b');
    }
  }

  const firstX=NOTHING_EMPRESS_ARRIVAL.x-NOTHING_EMPRESS.x;
  const firstY=NOTHING_EMPRESS_ARRIVAL.y-NOTHING_EMPRESS.y;
  for(const [x,y,w,h]of [[firstX-6,firstY+1,6,3],[firstX+1,firstY+3,6,3],[-13,9,7,4],[-8,6,5,3],[-2,4,7,3],[5,2,5,3]]){
    pixels(ctx,[[x-w,y],[x-w+2,y-h],[x+w-2,y-h-1],[x+w,y],[x+w-2,y+h],[x-w+2,y+h]],'#3b4a4d');
    pixels(ctx,[[x-w+1,y-1],[x-w+3,y-h],[x+w-3,y-h],[x+w-1,y],[x+w-3,y+h-1],[x-w+3,y+h-1]],'#747782');
    fill(ctx,x-w+3,y-h,Math.max(1,w-1),1,'#a1a69d');
    fill(ctx,x+w-4,y+1,2,1,'#5b636a');
  }
  pixels(ctx,[[-10,1],[-7,-3],[1,-5],[9,-4],[13,-1],[10,3],[3,5],[-7,4]],'#2b414581');
}

function drawPearlMarker(ctx,time){
  const x=NOTHING_EMPRESS.x+23,y=NOTHING_EMPRESS.y+5;
  const gleam=.5+.5*Math.sin(time*.71);
  ctx.save();
  path(ctx,NOTHING_HOLE_ISLET_WORLD);
  ctx.clip();
  pixels(ctx,[[x-11,y+4],[x-9,y-3],[x-3,y-6],[x+6,y-5],[x+10,y-1],[x+7,y+5],[x,y+7]],'#afc9ac31');
  pixels(ctx,[[x-7,y+1],[x-5,y-6],[x-2,y-9],[x+3,y-9],[x+6,y-5],[x+7,y+2],[x+3,y+5],[x-4,y+4]],'#3c504f');
  pixels(ctx,[[x-5,y-1],[x-3,y-8],[x+2,y-8],[x+5,y-4],[x+5,y+1],[x+1,y+3],[x-4,y+2]],'#788880');
  fill(ctx,x-3,y+1,6,1,'#aeb8a3');
  fill(ctx,x-3,y-8,6,5,'#849e92');
  fill(ctx,x-2,y-9,4,5,'#c2d8c3');
  fill(ctx,x-1,y-10,3,3,'#eef5d5');
  ctx.globalAlpha=.35+.45*gleam;
  fill(ctx,x,y-11,1,4,'#fff6e2');
  fill(ctx,x-2,y-9,5,1,'#fff6e2');
  ctx.restore();
}

const rasterOrigin={x:NOTHING_PORTAL.x-169,y:NOTHING_PORTAL.y-99};
function cacheRim(paint){
  const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(338,198):document.createElement('canvas');
  canvas.width=338;canvas.height=198;
  const pen=canvas.getContext('2d');
  pen.translate(-rasterOrigin.x,-rasterOrigin.y);
  paint(pen);
  return canvas;
}

let outerRim,isletRim;
export function drawNothingIsland(ctx, bounds, time) {
  const { x, y } = NOTHING_PORTAL;
  if (x + 262 < bounds.left || x - 262 > bounds.right || y + 190 < bounds.top || y - 190 > bounds.bottom) return;
  outerRim??=cacheRim(paintOuterRim);isletRim??=cacheRim(paintIsletRim);
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  drawNothingMeadow(ctx,time);
  ctx.drawImage(outerRim,rasterOrigin.x,rasterOrigin.y);
  ctx.save();
  path(ctx, NOTHING_CUTOUT_WORLD);
  ctx.clip('evenodd');
  for (let i = 0; i < 54; i++) {
    const px = Math.round(x - 140 + (i * 213 % 280));
    const py = Math.round(y - 82 + (i * 41 % 153));
    ctx.globalAlpha = .15 + .2 * (1 + Math.sin(time * .8 + i)) / 2;
    ctx.fillStyle = i % 6 ? '#827595' : '#cfc0d9';
    ctx.fillRect(px, py, i % 6 ? 1 : 2, 1);
  }
  ctx.restore();
  ctx.drawImage(isletRim,rasterOrigin.x,rasterOrigin.y);
  drawPearlMarker(ctx,time);
  for (let i = 0; i < 21; i++) {
    const start = NOTHING_OUTER_WORLD[(i * 7) % NOTHING_OUTER_WORLD.length];
    const a = (time * .42 + i * .379) % 1;
    const px = Math.round(start[0] + (x - start[0]) * a * .23);
    const py = Math.round(start[1] + (y - start[1]) * a * .17 + a * 9);
    ctx.globalAlpha = .22 * Math.sin(a * Math.PI);
    ctx.fillStyle = i % 4 ? palette.glint : '#d7e7e1';
    ctx.fillRect(px, py, i % 4 ? 1 : 2, i % 7 ? 2 : 3);
  }
  ctx.restore();
}

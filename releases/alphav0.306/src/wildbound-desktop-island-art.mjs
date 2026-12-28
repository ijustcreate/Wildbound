import { NOTHING_CUTOUT_WORLD, NOTHING_EMPRESS, NOTHING_EMPRESS_ARRIVAL, NOTHING_HOLE_ISLET_WORLD, NOTHING_HOLE_OUTER_WORLD,
  NOTHING_ISLET_WORLD, NOTHING_OUTER_WORLD, NOTHING_PORTAL, nothingHoleAt } from './wildbound-nothing-layout.mjs';
import {growthScale} from './strange-mushroom.mjs';
import {pixelPolygon} from './pixel-shapes.mjs';
import {drawForestAsset} from './forest-props.mjs';
import {drawJungleFern} from './fern-art.mjs';
import {forestHash,forestNoise} from './forest-landscape.mjs';
import {nothingDesktopItemAt, pointInsideNothingShape} from './wildbound-desktop-traversal.mjs';
import {drawNothingBackdrop} from './wildbound-nothing-backdrop.mjs';
import { BELOW_FALL_SECONDS } from './wildbound-nothing-below.mjs';
import {desktopExplorerScale} from './wildbound-desktop-platforms.mjs';
import {desktopLanternEffect,paintDesktopHeldLights} from './wildbound-desktop-held-light.mjs';
import { PLAYER_RENDER_SIZE } from './render-settings.mjs';
import { drawItem } from './item-art.mjs';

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
   if(d<43){
    ctx.globalAlpha=(1-d/43)*(.42+cover*.28);
    fill(ctx,gx,gy,4,4,seed>.65?'#8e79cd':'#78549f');
   }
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

function paintFractures(ctx,shape,center,outward,seed,{scale=1,minimumY=-Infinity}={}){
 for(const [i,[x,y]] of shape.entries()){
  const [nextX,nextY]=shape[(i+1)%shape.length],dx=nextX-x,dy=nextY-y,length=Math.hypot(dx,dy);
  const units=Math.ceil(length/(10*scale));
  for(let n=0;n<units;n++){
   const fraction=(n+.28+variation(n,i+seed)*.52)/units;
   const px=x+dx*fraction,py=y+dy*fraction; if(py<minimumY)continue;
   const offsetX=px-center.x,offsetY=py-center.y,normal=Math.hypot(offsetX,offsetY)||1;
   const side=outward?1:-1;
   const cast=(3+variation(n+6,i+seed)*3)*scale,wardX=offsetX/normal*side,wardY=offsetY/normal*side;
   const w=(6+Math.round(variation(n+8,i)*7))*scale,h=(3+Math.round(variation(i,n+83)*3))*scale;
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
  pixels(ctx,NOTHING_HOLE_ISLET_WORLD.map(([x,y])=>[x,y+2]),'#3f3b4d');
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
  // The same small rock facets as the outer Nothing bank, scaled to the
  // castaway island. Keep every new chip within its exact native cutout:
  // this is surface material, not extra walkable ground.
  ctx.save();
  path(ctx,NOTHING_HOLE_ISLET_WORLD);
  ctx.clip();
  for(const [i,[x,y]] of NOTHING_HOLE_ISLET_WORLD.entries()){
    const [nx,ny]=NOTHING_HOLE_ISLET_WORLD[(i+1)%NOTHING_HOLE_ISLET_WORLD.length];
    const count=Math.ceil(Math.hypot(nx-x,ny-y)/4);
    for(let n=0;n<count;n++){
      const t=(n+.5)/count,px=x+(nx-x)*t,py=y+(ny-y)*t;
      if(py<NOTHING_EMPRESS.y+1)continue;
      const ux=NOTHING_EMPRESS.x-px,uy=NOTHING_EMPRESS.y-py,len=Math.hypot(ux,uy)||1;
      fill(ctx,px+ux/len-2,py+uy/len-1,3+n%3,2+(n+i)%2,outline[(i+n)%2]);
    }
  }
  paintFractures(ctx,NOTHING_HOLE_ISLET_WORLD,NOTHING_EMPRESS,false,607,{scale:.78,minimumY:NOTHING_EMPRESS.y-4});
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

function makeRimEmitters(contour, normalSign, seed){
  const emitters=[];
  for(const [index,[x,y]] of contour.entries()){
    const [nextX,nextY]=contour[(index+1)%contour.length];
    const dx=nextX-x,dy=nextY-y,length=Math.hypot(dx,dy);
    const tx=dx/length,ty=dy/length,nx=-ty*normalSign,ny=tx*normalSign;
    const count=Math.ceil(length/10);
    for(let n=0;n<count;n++){
      const id=seed+index*13+n;
      const fraction=(n+.22+variation(id,31)*.56)/count;
      const lipX=x+dx*fraction,lipY=y+dy*fraction;
      // Part of the far islet rim meets the outer bank. Only exposed stone sheds pixels.
      if(!nothingHoleAt(lipX+nx*2,lipY+ny*2)||nothingHoleAt(lipX-nx,lipY-ny))continue;
      emitters.push({
        x:lipX,y:lipY,tx,ty,nx,ny,
        phase:variation(id,64),rate:.44+variation(id,53)*.27,
        reach:8+variation(id,2)*10,fall:24+variation(id,19)*20,
        curl:(variation(id,81)-.5)*7,large:variation(id,13)>.56
      });
    }
  }
  return emitters;
}

const rimEmitters=[
  ...makeRimEmitters(NOTHING_HOLE_OUTER_WORLD,1,117),
  ...makeRimEmitters(NOTHING_HOLE_ISLET_WORLD,-1,607)
];

function drawNothingRimChips(ctx,time,attached){
  for(const {x,y,tx,ty,nx,ny,phase,rate,reach,fall,curl,large} of rimEmitters){
    const cycle=time*rate+phase;
    const age=cycle-Math.floor(cycle);
    if(attached){
      // A short, pixel-stepped ledge sheds its tip as the next chip pulls away.
      if(age>.74||age<.1){
        ctx.globalAlpha=Math.min(1,age>.74?(age-.74)*7:(.1-age)*10);
        fill(ctx,x+nx*.5-1,y+ny*.5,large?4:3,1,'#2c2539');
        fill(ctx,x+nx*1.6,y+ny*1.6,large?2:1,1,'#554663');
      }
      if(age>.38)continue;
      // The fresh chip leaves a short, stepped nick in the stone at the lip.
      ctx.globalAlpha=Math.min(1,age*18,(.38-age)*8);
      fill(ctx,x-nx*1.5,y-ny*1.5,large?3:2,1,'#211a30');
      fill(ctx,x-nx-1,y-ny,2,1,'#3f304e');
      fill(ctx,x-nx*2+tx,y-ny*2+ty,1,1,'#776289');
      continue;
    }

    // A quick pull into the gap eases out while the chips accelerate down the screen.
    const inward=reach*age*(2-age);
    const down=fall*age*age;
    const sideways=curl*age;
    const px=x+nx*inward+tx*sideways,py=y+ny*inward+ty*sideways+down;
    const size=large&&age<.59?3:age<.77?2:1;
    ctx.globalAlpha=Math.min(1,age*14,(1-age)*2.8);
    fill(ctx,px-1,py-1,size+2,size+1,'#251f36');
    fill(ctx,px,py,size,size,'#68536f');
    fill(ctx,px,py,Math.max(1,size-1),1,large?'#d3bad6':'#ad95bc');
    if(size===3)fill(ctx,px+1,py+2,2,1,'#68536f');

    const dustAge=age-.14;
    if(dustAge<=0)continue;
    const dustInward=reach*dustAge*(2-dustAge);
    ctx.globalAlpha*=.73;
    fill(ctx,x+nx*dustInward-tx*2,y+ny*dustInward-ty*2+fall*dustAge*dustAge,1,1,'#a58bb1');
    if(large)fill(ctx,px+tx*3,py+ty*3+2,1,2,'#776289');
  }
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
export function drawNothingIsland(ctx, bounds, time, renderer) {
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
  drawNothingBackdrop(ctx, bounds, renderer);
  for (let i = 0; i < 27; i++) {
    const px = Math.round(x - 140 + (i * 213 % 280));
    const py = Math.round(y - 82 + (i * 41 % 153));
    ctx.globalAlpha = .15 + .2 * (1 + Math.sin(time * .8 + i)) / 2;
    ctx.fillStyle = i % 6 ? '#827595' : '#cfc0d9';
    ctx.fillRect(px, py, i % 6 ? 1 : 2, 1);
  }
  drawNothingRimChips(ctx,time,false);
  ctx.restore();
  ctx.drawImage(isletRim,rasterOrigin.x,rasterOrigin.y);
  ctx.save();
  drawNothingRimChips(ctx,time,true);
  ctx.restore();
  drawPearlMarker(ctx,time);
  ctx.restore();
}

import {paintPearlRecall} from './nothing-pearl-recall.mjs';
let belowSprite;
export function drawBelowNothingPlayers(ctx, game, renderer) {
  for (const player of game.players) {
    const state = player.nothingDesktop;
    if (state?.mode !== 'below') continue;
    const spriteSize=Math.ceil(80*growthScale(player)),anchorX=spriteSize/2,anchorY=59*spriteSize/80;
    if(!belowSprite)belowSprite=document.createElement('canvas');
    if(belowSprite.width!==spriteSize||belowSprite.height!==spriteSize)belowSprite.width=belowSprite.height=spriteSize;
    const pen = belowSprite.getContext('2d');
    pen.clearRect(0, 0, spriteSize, spriteSize);
    const fall = state.fallTime / BELOW_FALL_SECONDS;
    const pose = { ...player, id: 'below-' + player.id, x: anchorX, y: anchorY, faceX: state.faceX, faceY: state.faceY,
      moving: state.moving, step: state.step, moveSpeed: state.moving ? 84 : 0, movementGait: state.moving ? 'walk' : 'idle',
      animationAction: fall < 1 ? 'jump_fall' : state.moving ? 'walk' : 'idle' };
    const heldLights=[],sizeFactor=desktopExplorerScale(state);
    if(state.pearlReturn)paintPearlRecall(pen,pose.x,pose.y,PLAYER_RENDER_SIZE,state.pearlReturn.age);
    renderer.animator.draw(pen, pose, game.time, PLAYER_RENDER_SIZE,false,torch=>heldLights.push({...torch,x:torch.x-pose.x,y:torch.y-pose.y,kind:'torch'}));
    const lantern=desktopLanternEffect(player,PLAYER_RENDER_SIZE,heldLights.length);if(lantern)heldLights.push(lantern);
    const lightActor={heldLights,sizeFactor,lightTime:game.time};
    const lightLayer=(x,y)=>nothingHoleAt(x,y)?'opening':'below';
    paintDesktopHeldLights(ctx,lightActor,state.x,state.y,'glow',lightLayer);
    paintDesktopHeldLights(ctx,lightActor,state.x,state.y,'behind',lightLayer);
    const left = Math.round(state.x - anchorX*sizeFactor), top = Math.round(state.y - anchorY*sizeFactor),span=Math.round(spriteSize*sizeFactor);
    ctx.save();
    path(ctx, NOTHING_CUTOUT_WORLD);
    ctx.clip('evenodd');
    ctx.globalAlpha *= .84;
    for (const item of state.items) {
      const visible = nothingDesktopItemAt(item, game.time);
      if (!visible) continue;
      ctx.save();
      ctx.globalAlpha *= 1 - visible.dissolving;
      drawItem(ctx, item.type, item.x, item.y - 3, 10, item.dye);
      ctx.restore();
    }
    ctx.drawImage(belowSprite, left, top,span,span);
    ctx.restore();

    // Outside the opening only the explorer's faint silhouette shows through
    // the ground. Trees, residents, and other surface objects paint above it.
    pen.save();
    pen.globalCompositeOperation = 'source-in';
    pen.fillStyle = '#acbac9';
    pen.fillRect(0, 0, spriteSize, spriteSize);
    pen.restore();
    ctx.save();
    path(ctx, NOTHING_CUTOUT_WORLD);
    ctx.rect(left, top, span, span);
    ctx.clip('evenodd');
    ctx.globalAlpha *= .31;
    ctx.drawImage(belowSprite, left, top,span,span);
    ctx.restore();
    paintDesktopHeldLights(ctx,lightActor,state.x,state.y,'front',lightLayer);
  }
}


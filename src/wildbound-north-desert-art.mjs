import {FOUR_ISLANDS,FOUR_ISLAND_PROPS,fourIslandIntersects,fourIslandAt,fourIslandMargin,fourIslandCoreMargin,fourIslandBiome} from './wild-four-islands-layout.mjs';
import {DESERT_CLUTTER,drawDesertClutter,drawDesertSand,drawDesertWind} from './desert-art.mjs';
import {forestGroundTone} from './forest-art.mjs';
import {forestHash,forestNoise} from './forest-landscape.mjs';
import {nearestTrainTrack} from './train-track.mjs';
import {wildLandsSurface,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {wildSandTone} from './wild-sand-art.mjs';
import {wildDesertQuicksandAt} from './wild-desert-quicksand.mjs';
import {desertSandTone,NORTH_DESERT_ART_SEED,NORTH_DESERT_BOUNDS,NORTH_DESERT_JOIN_BOUNDS,NORTH_PYRAMID,
 northDesertBeachWidth,northDesertBiome,northDesertMargin,northDesertWoodlandMargin} from './wildbound-north-desert.mjs';

const transition=230;
const forestPlan={seed:42,routeField:new Float32Array(10000).fill(200)};
const smooth=(start,end,value)=>{
 const factor=Math.max(0,Math.min(1,(value-start)/(end-start)));
 return factor*factor*(3-2*factor);
};
const mix=(a,b,t)=>{
 if(t<=0)return a;
 if(t>=1)return b;
 const from=parseInt(a.slice(1),16),to=parseInt(b.slice(1),16);
 const channels=[16,8,0].map(shift=>{
  const start=(from>>shift)&255,end=(to>>shift)&255;
  return Math.round(start+(end-start)*t).toString(16).padStart(2,'0');
 });
 return '#'+channels.join('');
};

export function northDesertIntersects({left,top,right,bottom},pad=transition){
 return fourIslandIntersects(left,top,right,bottom,pad)||[NORTH_DESERT_BOUNDS,NORTH_DESERT_JOIN_BOUNDS].some(bounds=>
  left<bounds.right+pad&&top<bounds.bottom+pad&&right>bounds.left-pad&&bottom>bounds.top-pad);
}

function dryGrassRamp(x,y,woodland){
 const cut=104*(forestNoise(x/98,y/96,281)-.5)+28*Math.sin(x*.019+y*.017);
 return smooth(-225,132,woodland+cut);
}

function oceanIslandTone(x,y){
 const island=fourIslandAt(x,y);if(!island)return null;
 const shore=fourIslandMargin(x,y,4),core=fourIslandCoreMargin(x,y,island);
 const beach=mix('#a58f71',wildSandTone(x,y),smooth(0,46,shore));
 return Number.isFinite(core)?mix(beach,desertSandTone(x,y),smooth(-33,27,core)):beach;
}
export function northDesertGroundTone(x,y){
 const added=oceanIslandTone(x,y);if(added)return added;
 const margin=northDesertMargin(x,y,transition),woodland=northDesertWoodlandMargin(x,y,transition);
 const biome=northDesertBiome(x,y,margin,woodland);
 // Meet the mainland on both sides of the surveyed edge. A missing desert
 // biome here means the mainland owns the pixel, not necessarily open water.
 if(y>650&&margin>-48&&margin<70&&woodland<-110){
  const fringe=margin+12*Math.sin(x*.036+y*.021)+7*Math.sin(x*.079-y*.047);
  const ground=forestGroundTone(forestPlan,x,y);
  const strength=smooth(650,775,y)*smooth(110,195,-woodland);
  const native=biome?nativeDuneTone(x,y,margin,woodland,biome):ground;
  const sand=mix('#a58f71',wildSandTone(x,y),smooth(0,51,margin));
  const fringeTone=mix(ground,sand,smooth(-43,46,fringe));
  return mix(native,fringeTone,strength*smooth(-48,-24,margin)*(1-smooth(26,70,margin)));
 }
 // At the western tip both sides of the woodland contour are grass.
 // The beach painter already owns the shoreline there.
 if(x>6250&&x<7600&&y>400&&y<940&&woodland>-42&&woodland<42&&margin<-130){
  const fringe=woodland+9*Math.sin(x*.051-y*.034)+4*Math.sin(x*.13+y*.083);
  const ground=forestGroundTone(forestPlan,x,y);
  return mix(ground,wildSandTone(x,y),smooth(6250,6700,x)*(1-smooth(-28,27,fringe)));
 }
 return biome?nativeDuneTone(x,y,margin,woodland,biome):null;
}

function nativeDuneTone(x,y,margin,woodland,biome){
 if(biome==='forest'&&margin<-130)return forestGroundTone(forestPlan,x,y);
 const sand=desertSandTone(x,y);
 const grass=dryGrassRamp(x,y,woodland);
 let dry=sand;
 if(grass>0){
  const ground=forestGroundTone(forestPlan,x,y);
  const straw=mix(sand,'#9d935f',smooth(0,.45,grass));
  dry=mix(straw,ground,smooth(.29,.93,grass));
 }
 if(biome==='forest'){
  const west=smooth(7900,8000,x)*(1-smooth(8540,8640,x))*smooth(0,140,y)*(1-smooth(720,860,y));
  return mix(dry,forestGroundTone(forestPlan,x,y),.32*(1-west*(1-smooth(0,38,woodland))));
 }
 const beachWidth=northDesertBeachWidth(x,y);
 const coastal=(1-smooth(beachWidth-42,beachWidth+54,margin))*(1-smooth(-125,-16,woodland));
 if(!coastal)return dry;
 // Dark wet sand transitions to pale sand, dry ripples and inland dune faces.
 const beach=mix('#a58f71',wildSandTone(x,y),smooth(0,51,margin));
 return mix(dry,beach,coastal);
}

export function northDesertMapTone(x,y){
 const added=fourIslandBiome(x,y);if(added)return added==='beach'?mix('#dfc493','#f5e2b4',.35+.22*Math.sin(x*.036+y*.028)):desertSandTone(x,y);
 if(northDesertBiome(x,y)!=='beach')return null;
 return mix('#dfc493','#f5e2b4',.35+.22*Math.sin(x*.036+y*.028));
}

export function drawNorthDesertTile(c,d,x,y,originX,originY,scale){
 if(d.activeRoom||!northDesertIntersects({left:x,top:y,right:x+32,bottom:y+32}))return;
 if(fourIslandIntersects(x,y,x+32,y+32,10)){
  const site=fourIslandAt(x+16,y+16);
  if(site&&fourIslandCoreMargin(x+16,y+16,site)>45&&fourIslandMargin(x+16,y+16)>38){c.save();c.scale(1/scale,1/scale);drawDesertSand(c,x,y,32,32,NORTH_DESERT_ART_SEED,originX,originY);c.restore();}
  else for(let yy=y;yy<y+32;yy+=4)for(let xx=x;xx<x+32;xx+=4){const tone=oceanIslandTone(xx+2,yy+2);if(tone&&wildLandsSurfaceAt(d,xx+2,yy+2)==='grass'){c.fillStyle=tone;c.fillRect((xx-originX)/scale,(yy-originY)/scale,4/scale,4/scale);}}
  // Sparse world-fixed beach shells and desert pebbles; never paint into water.
  c.save();c.beginPath();c.rect((x-originX)/scale,(y-originY)/scale,32/scale,32/scale);c.clip();c.scale(1/scale,1/scale);
  for(let cy=Math.floor((y-12)/58);cy<=Math.floor((y+44)/58);cy++)for(let cx=Math.floor((x-12)/58);cx<=Math.floor((x+44)/58);cx++){const chance=forestHash(cx+341,cy-229),px=cx*58+12+Math.floor(chance*29),py=cy*58+8+Math.floor(forestHash(cx-31,cy+52)*34);if(chance<.72||fourIslandMargin(px,py,10)<14)continue;const kind=fourIslandBiome(px,py);if(!kind)continue;const kinds=kind==='beach'?['salt_crust','shale','thorn_branch']:DESERT_CLUTTER;drawDesertClutter(c,kinds[Math.floor(forestHash(cx+23,cy-16)*kinds.length)],px-originX,py-originY,Math.floor(chance*100));}
  c.restore();return;
 }
 const margin=northDesertMargin(x+16,y+16,transition);
 const join=northDesertWoodlandMargin(x+16,y+16,transition);
 if(margin<-50&&join<-50)return;
 const coversTile=margin>266&&join<-310;
 if(coversTile){
  c.save();c.scale(1/scale,1/scale);
  drawDesertSand(c,x,y,32,32,NORTH_DESERT_ART_SEED,originX,originY);
  c.restore();
 }else{
  for(let yy=y;yy<y+32;yy+=4)for(let xx=x;xx<x+32;xx+=4){
   const px=xx+2,py=yy+2;
   const tone=northDesertGroundTone(xx,yy);
   if(!tone||wildLandsSurfaceAt(d,px,py)!=='grass')continue;
   c.fillStyle=tone;c.fillRect((xx-originX)/scale,(yy-originY)/scale,4/scale,4/scale);
  }
 }

 // Fixed world lattice keeps small props and ripples seamless across chunks.
 c.save();c.beginPath();c.rect((x-originX)/scale,(y-originY)/scale,32/scale,32/scale);c.clip();
 c.scale(1/scale,1/scale);
 for(let cy=Math.floor((y-15)/47);cy<=Math.floor((y+46)/47);cy++){
  for(let cx=Math.floor((x-15)/47);cx<=Math.floor((x+46)/47);cx++){
   const chance=forestHash(cx+133,cy-91);
   const px=cx*47+8+Math.floor(forestHash(cx-188,cy)*30),py=cy*47+8+Math.floor(forestHash(cx,cy+86)*30);
   if(px<x-14||px>x+46||py<y-14||py>y+46||Math.hypot(px-NORTH_PYRAMID.x,py-NORTH_PYRAMID.y)<116)continue;
   const edge=northDesertMargin(px,py,transition),margin=northDesertWoodlandMargin(px,py,transition);
   const biome=northDesertBiome(px,py,edge,margin);
   if(!biome||biome==='forest'&&margin>84||chance<.54||wildDesertQuicksandAt(px,py)||wildLandsSurfaceAt(d,px,py)!=='grass')continue;
   const grass=dryGrassRamp(px,py,margin);
   const kinds=biome==='beach'?['salt_crust','shale','dry_grass','thorn_branch']:
    grass>.25?['dry_grass','thorn_branch','red_shards']:DESERT_CLUTTER;
   drawDesertClutter(c,kinds[Math.floor(forestHash(cx+16,cy-49)*kinds.length)],px-originX,py-originY,Math.floor(chance*100));
  }
 }
 c.restore();
}

const landmarkProps=[
 ['palm',8894,-1689,122],['palm',8917,-1601,96],['palm',9269,-1738,112],
 ['rock',9236,-1670,51],['dune',9268,-1550,57],['cactus',8892,-1518,39],
 ['rock',8805,-1641,57],['cactus',9177,-1560,35],['dune',9010,-1531,48],
];
const woodlandGroups=[
 [5745,1082,138],[6100,1050,155],[6630,990,171],[6890,963,139],[7142,1051,164],[7310,910,158],
 [7488,845,164],[7675,590,170],[7833,422,159],[8000,330,133],[8075,590,171],[8160,822,165],
 [8330,1015,160],[8030,1145,145],[7740,1218,175],[9718,1028,149],[9940,927,175],
 [10095,721,155],[10280,522,166],[10470,183,147],[10613,36,173],[10717,282,157],
 [10830,598,166],[10523,860,154],[10364,1122,165],
];

export function northDesertProps(t){
 const props=[];
 const routes=[t.route,...(t.otherRoutes||[])];
 const add=(kind,x,root,size,biome='desert')=>{
  const margin=northDesertMargin(x,root);
  const terrain=northDesertBiome(x,root);
  if((biome==='forest'?terrain!=='forest':terrain==='forest'||margin<20)||wildDesertQuicksandAt(x,root)||wildLandsSurface(t.design,x,root)!=='grass')return;
  if(routes.some(route=>nearestTrainTrack(route,x,root).distance<150))return;
  const seed=Math.round(forestHash(x,root)*100001),y=root-size*.19;
  props.push({id:'north-desert:'+x+':'+root,kind,x,y,rootY:root,size,seed,variant:seed%4,
   procedural:true,_biome:biome,nativeSource:biome,
   ...(kind==='palm'?{coconuts:seed%4}:kind==='tree'?{treeType:seed%6===0?'birch':'oak',season:'summer'}:{})});
 };
 for(const entry of landmarkProps)add(...entry);
 for(const [i,[x,y,size]] of woodlandGroups.entries()){
  add('tree',x,y,size,'forest');
  add('bush',x+(i%2?49:-45),y+29+i%3*5,40+i%4*3,'forest');
  add('rock',x+(i%2?-56:57),y+43,35+i%4*4,'forest');
  if(i%2===0)add('tree',x-83,y+74,112+(i%4)*12,'forest');
 }
 const {left,top,right,bottom}=NORTH_DESERT_BOUNDS;
 for(let y=top+95;y<bottom;y+=147)for(let x=left+77;x<right;x+=154){
  const rate=forestHash(x,y),px=x+Math.round((forestHash(x+44,y)-.5)*112);
  const py=y+Math.round((forestHash(x,y-23)-.5)*104);
  if(Math.hypot(px-NORTH_PYRAMID.x,py-NORTH_PYRAMID.y)<315||rate<.29)continue;
  const margin=northDesertMargin(px,py);
  const pocket=forestNoise(px/210,py/180,146);
  const kind=margin<128||pocket>.65?'palm':rate<.52?'dune':rate<.71?'rock':'cactus';
  if(kind==='palm'&&(rate<.63||py>580))continue;
  const size=kind==='palm'?90+Math.round(rate*54):kind==='cactus'?28+Math.round(rate*27):25+Math.round(rate*45);
  add(kind,px,py,size);
 }
 for(const o of FOUR_ISLAND_PROPS){
  const biome=fourIslandBiome(o.x,o.rootY),site=fourIslandAt(o.x,o.rootY);if(!site||fourIslandMargin(o.x,o.rootY,12)<18||routes.some(route=>nearestTrainTrack(route,o.x,o.rootY).distance<150))continue;
  const seed=Math.round(forestHash(o.x,o.rootY)*100001);
  props.push({...o,y:o.rootY-o.size*.19,seed,variant:seed%4,procedural:true,_biome:biome,nativeSource:biome,...(o.kind==='palm'?{coconuts:seed%3}:{})});
 }
 return props;
}

export function drawNorthDesertWind(c,g,bounds,zoom){
 if(zoom<.39||!northDesertIntersects(bounds,0))return;
 const view={
  left:Math.max(bounds.left,NORTH_DESERT_BOUNDS.left),right:Math.min(bounds.right,NORTH_DESERT_BOUNDS.right),
  top:Math.max(bounds.top,NORTH_DESERT_BOUNDS.top),bottom:Math.min(bounds.bottom,NORTH_DESERT_BOUNDS.bottom),
 };
 if(view.left<view.right&&view.top<view.bottom)drawDesertWind(c,{time:g.time,seed:NORTH_DESERT_ART_SEED},view,1,(x,y)=>northDesertBiome(x,y)==='desert');
 for(const i of FOUR_ISLANDS)if(i.inland.length){const b=i.edge,clip={left:Math.max(bounds.left,b.left),right:Math.min(bounds.right,b.right),top:Math.max(bounds.top,b.top),bottom:Math.min(bounds.bottom,b.bottom)};if(clip.left<clip.right&&clip.top<clip.bottom)drawDesertWind(c,{time:g.time,seed:NORTH_DESERT_ART_SEED},clip,1,(x,y)=>fourIslandBiome(x,y)==='desert');}
}

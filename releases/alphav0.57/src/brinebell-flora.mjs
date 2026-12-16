import {drawForestAsset} from './forest-props.mjs';
import {drawGrassProp} from './tall-grass.mjs';
import {forEachWheatStalk} from './wheat-grass.mjs';
import {vegetationWind,vegetationWindStrength} from './vegetation-motion.mjs';
import {noise,workshop,raster,leaf,timber} from './brinebell-pixel-workshop.mjs';

// Four seeded clumps per species share a handful of wind poses. Roots never slide.
const art=new Map();
function clump(pen,kind,seed,wind,players){
 const b=workshop(pen),spike=kind==='tide_lavender',bell=kind==='amber_bellflower';
 b.oval(50,47,32,10,'#283d3660');
 let i=0;
 forEachWheatStalk({tuftSeed:95+seed},(dx,dy,h,lean)=>{
  const n=noise(i++,seed),x=50+dx*.9,y=46+dy*.74;
  let bend=0;
  for(const p of players||[]){
   const dx=x-50-p.x,dy=y-46-p.y,force=Math.max(0,1-Math.hypot(dx,dy*1.35)/25);
   if(force>Math.abs(bend))bend=(dx<0?-1:1)*force;
  }
  const a=lean+wind*(.5+n*.44)+bend*21,tx=x+a,ty=y-h*(spike?.55:bell?.44:.28)*(1-.55*Math.abs(bend));
  const greens=spike?['#33564c','#57806c','#9ab989']:['#334f40','#638340','#b3bc60'];
  for(const sign of [-1,1]){
   const u=x+a*.65+sign*(4+n*5),v=y-h*.2-n*4;
   b.l(x,y,u,v,greens[0],3);b.l(x,y-2,u,v-1,greens[1],2);b.l(u,v-1,u-sign*3,v+2,greens[2]);
  }
  if(!spike&&n<.59)return;
  b.l(x,y-2,tx,ty,greens[0],2);b.l(x-1,y-5,tx,ty,greens[2]);
  if(spike){
   for(let bud=0;bud<4;bud++){
    const u=tx+bud*a*.06,v=ty-bud*2;
    b.r(u-1,v,bud===3?2:4,3,n>.48?'#604178':'#514374');
    b.r(u-1,v,2,2,n>.48?'#ae7ecd':'#8c79cf');b.r(u-1,v-1,1,2,bud>1?'#e5c2ed':'#c8a5f1');
   }
  }else if(bell){
   b.l(tx,ty,tx+4,ty+1,greens[1],2);
   b.oval(tx+4,ty+4,3,3,'#a05634');b.r(tx+1,ty+3,5,3,'#f3a33f');
   b.r(tx+2,ty+2,2,4,'#ffe289');b.r(tx+1,ty+6,7,1,'#e38638');b.r(tx+4,ty+7,1,2,'#ffe5af');
  }else{
   for(const sign of [-1,0,1]){
    b.oval(tx+sign*2,ty+Math.abs(sign),2,3,'#7198ae');
    b.oval(tx+sign*2,ty-1+Math.abs(sign),1.8,2,n>.8?'#fff2cc':'#c9e4e1');
   }
   b.r(tx-2,ty+1,4,2,'#dda254');b.r(tx-1,ty,2,2,'#fff097');
  }
 });
}
function flower(c,x,y,kind,seed,g,small=false,players=g?.players,wx=x,wy=y){
 const sway=vegetationWind(wx,wy,g?.time||0,vegetationWindStrength(g||{}));
 const player=players?.find(p=>Math.abs(p.x-x)<25&&Math.abs(p.y-y)<13);
 const wind=player?(player.x<x?7:-7):Math.max(-4,Math.min(4,Math.round(sway*3)));
 seed&=3;
 const key=kind+','+seed+','+wind;
 if(!art.has(key))art.set(key,raster(100,64,pen=>clump(pen,kind,seed,wind)));
 c.save();c.imageSmoothingEnabled=false;
 const s=small?.42:1;c.drawImage(art.get(key),Math.round(x-50*s),Math.round(y-46*s),Math.round(100*s),Math.round(64*s));c.restore();
}
export function drawHarborPlant(c,p,g){
 if(g.trainTest?.cutHarborPlants?.[p.id])return drawGrassProp(c,{...p,kind:'tall_grass',cut:true},g.time,'forest',g);
 if(p.kind==='short_grass'||p.kind==='tall_grass')drawGrassProp(c,p,g.time,'forest',g);
 else if(p.kind.startsWith('forest_'))drawForestAsset(c,p,g.time,g);
 else {
  c.save();c.translate(p.x,p.rootY);const z=p.size/54;c.scale(z,z);
  const players=(g.players||[]).filter(a=>Math.abs(a.x-p.x)<60*z&&Math.abs(a.y-p.rootY)<32*z).map(a=>({x:(a.x-p.x)/z,y:(a.y-p.rootY)/z}));
  if(players.length){
   c.translate(-50,-46);
   clump(c,p.kind,p.seed&3,Math.round(vegetationWind(p.x,p.rootY,g.time||0,vegetationWindStrength(g))*3),players);
  }else flower(c,0,0,p.kind,p.seed,g,false,players,p.x,p.rootY);
  c.restore();
 }
}
export function drawHerbPlot(c,f,g){
 const b=workshop(c),x=f.x+f.w/2,foot=f.y+f.h;
 if(f.brinebellPart==='herbpots'){
  b.barrel(x,foot,10,16,true);
  flower(c,x,foot-16,'tide_lavender',f.plantIndex,g,true);return;
 }
 b.box(f.x,foot,f.w,f.h);
 b.r(f.x+3,f.y+3,f.w-6,f.h-10,'#523a32');
 for(let n=0;n<3;n++){
  const species=['shell_poppy','tide_lavender','amber_bellflower','tide_lavender'][f.plantIndex];
  flower(c,x,f.y+12+n*16,species,f.plantIndex+n,g);
 }
 b.l(f.x+1,foot-6,f.x+f.w-2,foot-6,timber[4]);
 for(const u of [3,f.w-5]){b.r(f.x+u,foot-5,2,3,timber[0]);b.r(f.x+u,foot-5,1,1,'#bcb692');}
}

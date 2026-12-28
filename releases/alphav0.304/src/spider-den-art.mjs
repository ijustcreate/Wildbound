import {biteTime,DROP_TIME,DROP_TRAVEL,CLIMB_TIME,queenLift} from './silk-queen-motion.mjs';
import {dragline,impactFloor,impactSubjects} from './silk-queen-effects.mjs';
import {neighbors} from './maple-court-people.mjs';
import {paintResident} from './maple-court-home-art.mjs';
import {bundles,DECK_HALF,bridges,islands,DEN_GATE,denFloor,denTile} from './spider-den.mjs';
import {drawGroundWeb} from './spider-web-art.mjs';
import {silkfallWebAnchorStrength,drawSilkfallPillarWebs} from './silkfall-pillar-webs.mjs';
import {sling,trestle,chasmSilk,deckPoint,nestSilk,post,rail,weave} from './silkfall-webs.mjs';
import {drawSpiderEgg} from './spider-egg-art.mjs';
import {SILKFALL_NESTS,SILKFALL_EGGS,silkfallEggBroken,drawBrokenSilkfallEgg} from './silkfall-floor-eggs.mjs';

import {paintWalls,wallAt,drawLowerCavern,paintCrossing,landing,rimChips,candles} from './silkfall-stone.mjs';
import {drawCavernLight} from './cavern-light.mjs';
import {drawCaveFloorCell,caveFloorEdges} from './cave-floor-art.mjs';

import {realmProp,realmHash} from './realm-layout.mjs';
import {drawRealmProp,drawRealmSprite,realmSpritePainter} from './realm-art.mjs';

import {drawPortal} from './portal-art.mjs';

const exit={x:8000,y:5600,color:'#66c6d7',closing:null};
const lamps=[{x:8129,y:5428,z:32},{x:7842,y:5498,z:32},{x:8370,y:4868,z:34},
 {x:7680,y:4624,z:34},{x:7520,y:4390,z:32},{x:7952,y:4100,z:34}];

// Each group is anchored at the foot of a ledge. Keep the main path open.
const clusters=[
 [7910,5352,'cave_crystal'],[8170,5578,'stalagmite'],[7780,5560,'cave_mushroom'],
 [8290,5208,'amber_crystal'],[8500,5092,'stalagmite'],[8544,5272,'cave_crystal'],
 [8210,4710,'cave_crystal'],[8448,4802,'cave_mushroom'],[8372,4672,'stalagmite'],
 [7710,4830,'amber_crystal'],[7550,4570,'stalagmite'],[7450,4796,'cave_crystal'],
 [7410,4212,'cave_mushroom'],[7610,4178,'cave_crystal'],[7684,4360,'amber_crystal'],
 [8188,4152,'cave_crystal'],[7930,4002,'stalagmite'],[8096,3970,'amber_crystal'],
 [7740,3904,'stalagmite'],[7632,3616,'cave_crystal'],[7840,3360,'stalagmite'],
 [8100,3300,'amber_crystal'],[8336,3460,'cave_crystal'],[8420,3712,'stalagmite'],
 [8280,3930,'amber_crystal'],[7770,3658,'cave_mushroom'],[8200,3522,'cave_mushroom'],
];
clusters.push([7650,5450,'stalagmite'],[8720,5170,'cave_mushroom'],[8600,4600,'amber_crystal'],
 [7250,4640,'stalagmite'],[7280,4240,'cave_crystal'],[8560,3610,'cave_crystal'],[7510,3670,'amber_crystal']);
export const denProps=clusters.flatMap(([x,y,kind],i)=>{
 if(kind.endsWith('_crystal')){
  const wall=wallAt(x,y);
  const {dx,dy}=wall;
  return [-1,0,1].map((j)=>{
   const offset=j*14;
   const u=wall.x+dx*6+offset*dy,v=wall.y+dy*6-offset*dx;
   return realmProp(kind,u,v,i*3+j+1,{size:j===0?54:j<0?34:28,wall,lean:-dx*.59+j*.32});
  });
 }
 const side=i%2?1:-1;
 return [realmProp(kind,x,y,i*3),realmProp('cave_rubble',x-side*30,y+9,i*3+1),
  realmProp(i%3?'cave_mushroom':'cave_drip',x+side*39,y+12,i*3+2)];
});
const floorProps=denProps.filter(p=>!p.wall);
const crystalLights=denProps.filter(p=>p.wall&&p.size===54);
const nests=SILKFALL_NESTS;
const decks=bridges.map(({a,b,dx,dy,length},i)=>{
 const {start,bend,span}=bridges[i];
 return {x:a+dx*start,y:b+dy*start,angle:Math.atan2(dy,dx),span,bend};
}).filter(d=>d.span>66);

const rails=decks.flatMap(deck=>[-1,1].map(side=>{
 const count=Math.max(2,Math.round(deck.span/78));
 return Array.from({length:count+1},(_,i)=>deckPoint(deck,6+(deck.span-12)*i/count,side*(DECK_HALF-1)));
}));
// Spun silk wound in alternating directions, lit from the upper left.
function cocoonSprite(){
 const {s,poly:p,rect:r}=realmSpritePainter();
 s.anchorY=2/64;
 p([[29,1],[35,1],[36,10],[43,18],[46,29],[42,45],[36,55],[31,60],[25,54],[20,41],[17,26],[21,16],[28,9]],'#222437');
 p([[30,3],[33,3],[35,12],[41,19],[43,30],[40,43],[32,56],[26,51],[22,41],[19,26],[23,17],[29,11]],'#62617b');
 p([[30,7],[35,16],[38,28],[34,45],[30,51],[25,39],[21,24],[25,16]],'#a2a1b4');
 for(let i=0;i<11;i++){
  const y=9+i*4,w=Math.round(3+9*Math.sin(i*.31)),a=i%2?4:-4;
  p([[32-w,y],[32+w,y+a],[32+w-1,y+a+3],[32-w+1,y+3]],i%3?'#777991':'#babac8');
  r(33-w,y,Math.max(2,w-2),1,'#e0e1df');r(32+w-3,y+a+2,3,1,'#454865');
 }
 r(28,2,8,2,'#c3c6d1');r(28,5,7,1,'#f1ebde');r(23,21,2,4,'#efecdf');
 return s;
}
const silkLibrary={silk_cocoon:cocoonSprite()};
// Bake small local patches at one world pixel per source pixel. Neighbor
// samples always use world cells so cracks and contact shade cross seams.
const patches=new Map(),span=256;
function groundPatch(cx,cy){
 const key=cx+':'+cy;
 if(patches.has(key))return patches.get(key);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=span;
 const c=canvas.getContext('2d'),x=cx*span,y=cy*span;
 c.translate(-x,-y);c.imageSmoothingEnabled=false;
 paintWalls(c,x,y);
 // Only the nearby crossings contribute silk to this ground patch.
 for(const deck of decks){
  const mid=deckPoint(deck,deck.span/2,0);
  if(Math.abs(mid.x-x-128)>530||Math.abs(mid.y-y-128)>530)continue;
  for(const side of [-1,1])chasmSilk(c,deck,side);
  const index=decks.indexOf(deck);
  const side=Math.cos(deck.angle)>0?1:-1;
  trestle(c,rails[index*2+(side===1?1:0)]);
  const knot=sling(c,deck,index%2?side:-side);
  drawRealmSprite(c,'silk_cocoon',knot.x,knot.y,40+index*3,silkLibrary);
 }
 for(let tx=cx*8;tx<cx*8+8;tx++)for(let ty=cy*8;ty<cy*8+8;ty++){
  if(denFloor(tx,ty))drawCaveFloorCell(c,tx*32,ty*32,32,42,tx,ty,caveFloorEdges(tx,ty,denFloor));
 }
 rimChips(c,x,y);
 for(const d of decks)if(Math.abs(d.x-x-128)<d.span+260&&Math.abs(d.y-y-128)<d.span+260){
  landing(c,d,0,-1);landing(c,d,d.span,1);paintCrossing(c,d);
 }
 if(Math.abs(8030-x-128)<540&&Math.abs(3660-y-128)<540){
  c.save();c.globalAlpha=.36;
  const anchors=Array.from({length:23},(_,i)=>{
   const a=(i+realmHash(i,51)*.45)*Math.PI*2/23;
   const r=300+realmHash(i,42)*86;
   return {x:8030+Math.cos(a)*r,y:3660+Math.sin(a)*r*.84};
  });
  weave(c,{x:8000,y:3686},anchors,44,14);
  c.restore();
 }
 nests.forEach(([nx,ny],i)=>{
  if(Math.abs(nx-x-128)<288&&Math.abs(ny-y-128)<260)nestSilk(c,nx,ny,i);
 });
 if(patches.size>=48)patches.delete(patches.keys().next().value);
 patches.set(key,canvas);return canvas;
}
export function drawDen(c,bounds,g){
 drawLowerCavern(c,bounds);
 c.save();c.imageSmoothingEnabled=false;
 for(let x=Math.floor(bounds.left/span);x*span<bounds.right;x++)
  for(let y=Math.floor(bounds.top/span);y*span<bounds.bottom;y++)c.drawImage(groundPatch(x,y),x*span,y*span);
 // Deep violet ambient shade leaves the mineral and candle lights warm.
 c.fillStyle='#110d292e';c.fillRect(bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);
 for(const [x,y] of nests){
  if(x<bounds.left-142||x>bounds.right+142||y<bounds.top-142||y>bounds.bottom+142)continue;
  const glow=c.createRadialGradient(x,y,0,x,y,142);
  glow.addColorStop(0,'#aba2e737');glow.addColorStop(1,'#8a98dc00');
  c.fillStyle=glow;c.fillRect(x-142,y-142,284,284);
 }
 drawCavernLight(c,{bounds,props:floorProps,portal:exit,time:g.time,tileAt:(x,y)=>denTile(Math.floor(x/32),Math.floor(y/32))});
 // A seam of crystals straddles the rock face. Its light reaches both sides of the lip.
 c.globalCompositeOperation='screen';
 for(const {x,rootY:y,kind} of crystalLights){
  if(x<bounds.left-96||x>bounds.right+96||y<bounds.top-96||y>bounds.bottom+96)continue;
  const glow=c.createRadialGradient(x,y-9,2,x,y-9,84);
  glow.addColorStop(0,kind==='amber_crystal'?'#ffad5780':'#51dceb73');
  glow.addColorStop(1,'#00000000');
  c.fillStyle=glow;c.fillRect(x-84,y-93,168,168);
 }
 c.restore();
}

// Indexed 64px forest sprite, using the native realm palette and foot anchor.
function mouthSprite(){
 const {s,poly:p,rect:r}=realmSpritePainter();
 const ink='#202e30',deep='#344344',stone='#596964',face='#87958a',sun='#bcc0a6';
 p([[1,59],[4,43],[9,39],[12,25],[21,19],[39,16],[50,22],[56,35],[58,46],[63,51],[62,60]],ink);
 p([[5,55],[7,43],[14,39],[15,26],[23,21],[39,18],[49,24],[54,35],[56,49],[60,56]],stone);
 p([[8,43],[15,38],[16,26],[25,21],[39,19],[47,24],[33,25],[21,31],[18,40]],face);
 p([[8,53],[13,44],[19,44],[20,34],[28,27],[42,25],[50,29],[53,40],[50,51],[55,58],[9,59]],deep);
 p([[17,57],[19,41],[25,32],[37,28],[44,32],[48,45],[46,58]],'#16222b');
 p([[21,58],[23,44],[28,36],[36,33],[41,39],[45,56]],'#090f1a');
 for(const [x,y,w] of [[3,54,10],[8,47,8],[13,37,7],[21,27,10],[34,24,9],[45,30,6],[49,46,9],[47,55,13]]){
  p([[x-1,y+4],[x,y-2],[x+4,y-5],[x+w,y-3],[x+w+2,y+4]],ink);
  r(x+1,y,w,3,stone);r(x+2,y-2,w-2,2,face);r(x+3,y-3,4,1,sun);
 }
 for(const [x,y,w] of [[9,40,8],[14,26,10],[22,21,14],[33,20,9],[43,24,6],[51,42,5],[3,53,10]]){
  r(x,y,w,3,'#40583d');r(x+2,y-1,w-2,2,'#789154');
  r(x+3,y-2,4,1,'#b1b66a');r(x+1,y+2,2,4,'#617946');r(x+w-3,y+1,1,7,'#52693d');
 }
 for(let i=0;i<3;i++){
  r(21-i*2,55+i*2,22+i*4,2,deep);r(22-i*2,55+i*2,20+i*4,1,i===2?face:stone);
 }
 return s;
}
const gateLibrary={silkfall_mouth:mouthSprite()};
export function drawDenGate(c,x,y,library){
 drawRealmSprite(c,'silkfall_mouth',x,y,160,library?.silkfall_mouth?library:gateLibrary);
 for(const side of [-1,1]){
  const at=(u,v)=>({x:x+u*side,y:y-v});
  weave(c,at(36,46),[at(0,77),at(20,82),at(43,76),at(53,65),at(60,41),at(66,22),at(33,7),at(27,30)],side*7,6,false);
 }
}

function disk(c,x,y,r,h,color){
 c.fillStyle=color;
 for(let i=-h;i<=h;i+=2){
  const span=2*Math.round(r*Math.sqrt(1-i*i/(h*h))/2);
  c.fillRect(Math.round(x)-span,Math.round(y)+i,span*2,2);
 }
}
function warning(c,p,r,f){
 disk(c,p.x,p.y,r,r,'#09041188');
 c.save();c.translate(Math.round(p.x),Math.round(p.y));c.scale(1,1.37);
 drawGroundWeb(c,{x:0,y:0,radius:r});
 c.restore();
 disk(c,p.x,p.y,r*f,r*f,'#e440423d');
 for(let i=0;i<64;i++){
  const a=i*Math.PI/32;
  c.fillStyle=i%4?'#eb8659':'#ffdb96';
  c.fillRect(Math.round(p.x+Math.cos(a)*r)-2,Math.round(p.y+Math.sin(a)*r)-2,4,4);
 }
}
export function drawDenGroundEffects(c,g,animator){
 const s=g.trainTest.spiderDen;if(!s)return;
 for(const {actor,delay,wall} of s.arrivals)if(!wall&&delay<=0)disk(c,actor.x,actor.y,16,7,'#10092199');
 const q=s.climber||g.enemies.find(e=>e.denQueen&&e.hp>0);
 if(q?.strike)warning(c,q.strike,74,1-q.windup/biteTime(q));
 if(s.phase==='drop'){
  const lift=queenLift('drop',s.timer);
  if(animator&&lift<380){
   const airTime=Math.max(0,1-(DROP_TIME-s.timer)/DROP_TRAVEL);
   animator.drawPlayerShadow(c,{...q,air:'drop',airTime},g.time,156,
    {overhead:true,alpha:.68*(1-lift/380)});
  }
  warning(c,q,108,s.timer/DROP_TIME);
 }
 if(s.impact)impactFloor(c,s.impact);
}
function drawBundle(c,b,time){
 c.save();c.translate(b.x,b.y);
 const sway=Math.sin(time*15)*Math.max(0,Math.cos(time*3));
 const widths=[5,8,9,9,8,6,10,13,13,12,12,11,10,10,9,8,7,7,6,5,5,4];
 widths.forEach((w,i)=>{
  const x=Math.round(sway*(22-i)*.22)-w,y=i*3-66;
  c.fillStyle='#42405c';c.fillRect(x-1,y,2*w+2,4);
  c.fillStyle='#878ba9';c.fillRect(x,y,2*w,3);
  c.fillStyle='#c7cee2';c.fillRect(x+1,y,Math.floor(w*1.4),3);
  for(let j=0;j<w*2;j+=2){
   const d=Math.floor((j-w)/3)*(i%2?1:-1);
   c.fillStyle=j<w?'#f4f2fc':'#abb2cc';
   c.fillRect(x+j,y+d,2,2);
  }
 });
 c.restore();
}
export function denSubjects(g,inside,animator,visible){
 const subjects=[];
 const add=(depth,denPaint)=>subjects.push({depth,denPaint});
 function prop(p,w,h,paint){
  add(p.y,c=>{
   c.save();
   if(g.players.some(a=>a.y<p.y&&a.y>p.y-h&&Math.abs(a.x-p.x)<w))c.globalAlpha*=.36;
   paint(c);c.restore();
  });
 }
 const lamp=p=>prop(p,18,44,c=>candles(c,p,g.time));
 const {x,y}=inside?{x:8000,y:5620}:DEN_GATE;
 if(visible({x,y},190)){
  if(!inside){
   prop({x,y},86,114,c=>drawDenGate(c,x,y,g.spriteLibrary));
   const anchors=silkfallWebAnchorStrength(g.webs,x,y);
   if(anchors.left>0||anchors.right>0)prop({x,y:y+3},118,120,c=>drawSilkfallPillarWebs(c,x,y,anchors));
  }
  else prop(exit,28,72,c=>drawPortal(c,exit,g.time,''));
  for(const side of [-1,1])lamp({x:x+side*66,y:y+12,z:33});
 }
 if(!inside)return subjects;
 const silk=g.trainTest.silkBundles;
 bundles.forEach((b,i)=>{
  if(!visible(b,130))return;
  if(!silk?.opened[i])add(b.y,c=>drawBundle(c,b,g.time+i));
  else if(silk.reveal?.i===i&&silk.reveal.until>g.trainTest.time){
   const kind=silk.contents[i],age=6+g.trainTest.time-silk.reveal.until;
   add(b.y,c=>{
    c.save();c.globalAlpha*=Math.min(1,6-age);
    if(kind==='brood'){
     for(let j=0;j<200;j++){
      const r=age*(18+j%56);
      if(r>115)continue;
      const x=Math.round(b.x+r*Math.cos(j*2.4)),y=Math.round(b.y+r*Math.sin(j*2.4));
      c.fillStyle='#16101f';c.fillRect(x-2,y-2,4,4);c.fillRect(x-4,y,8,1);
      c.fillStyle='#ea825d';c.fillRect(x,y-1,1,1);
     }
    }else if(animator){
     const actor=neighbors[kind==='neighbor'?13:0].actor;
     paintResident(c,{...actor,...b,faceX:0,faceY:1},g.time,animator);
    }
    c.restore();
   });
  }
 });
 for(const p of lamps)if(visible(p,96))lamp(p);
 for(const row of rails)row.forEach((p,i)=>{
  if(!visible(p,125))return;
  const prev=row[i-1];
  if(prev)add((prev.y+p.y)/2-.5,c=>rail(c,prev,p,i===1||i===row.length-1));
  prop(p,10,34,c=>post(c,p));
 });
 for(const item of denProps){
  const base={x:item.x,y:item.rootY};
  if(!visible(base,110))continue;
  if(item.wall){
   prop(base,item.size*.34,item.size*.8,c=>{
    c.save();c.translate(base.x,base.y);c.rotate(item.lean);
    drawRealmSprite(c,item.kind,0,0,item.size,g.spriteLibrary);
    c.restore();
    drawRealmSprite(c,'cave_rubble',base.x,base.y+2,26,g.spriteLibrary);
   });
  }else prop(base,item.size*.35,item.size*.7,c=>drawRealmProp(c,item,g.time,g));
 }
 for(const egg of SILKFALL_EGGS)if(visible(egg,90)){
  if(silkfallEggBroken(g,egg)){
   const burst=g.effects?.find(f=>f.silkfallEggBurst===egg.id&&f.life>0);
   prop(egg,11,24,c=>drawBrokenSilkfallEgg(c,egg,g.time,burst));
  }else prop(egg,11,24,c=>drawSpiderEgg(c,{...egg,eggPhase:g.time+realmHash(egg.nx,egg.ny)*3+egg.index}));
 }
 const s=g.trainTest.spiderDen;if(!s)return subjects;
 for(const {actor,delay,wall,angle,remaining} of s.arrivals){
  if(delay>0)continue;
  const f=remaining/1.3;
  const pose={...actor,moving:true,step:f*18,faceX:wall?-Math.cos(angle):0,faceY:wall?-Math.sin(angle):1,
   x:actor.x+(wall?Math.cos(angle)*f*110:0),y:actor.y+f*(wall?Math.sin(angle)*110+35:-340)};
  if(!visible(pose,60))continue;
  add(wall?pose.y:actor.y+340*f,c=>{
   if(!wall){
    const x=Math.round(pose.x),y=Math.round(pose.y)-10;
    for(let i=0;i<8;i++){
     c.fillStyle=['#dfdeedbe','#dfdeeda8','#dfdeed94','#dfdeed80','#dfdeed65','#dfdeed4a','#dfdeed2a','#dfdeed13'][i];
     c.fillRect(x,y-40*(i+1),1,40);
    }
   }
   animator.draw(c,pose,g.time,43);
  });
 }
 if(s.impact)impactSubjects(add,s.impact);
 const q=s.climber;
 if(q&&s.phase!=='brood'){
  const lift=queenLift(s.phase,s.timer);
  const airTime=s.phase==='drop'?Math.max(0,1-(DROP_TIME-s.timer)/DROP_TRAVEL):s.timer/CLIMB_TIME;
  if(lift<760)add(q.y+lift,c=>{
   const y=q.y-lift;
   c.save();
   if(s.phase==='climb'){
    c.globalAlpha*=Math.min(1,(1-airTime)*7);
    disk(c,q.x,y+8,62,58,'#080b18a6');
   }
   if(s.phase==='drop')dragline(c,Math.round(q.x),y,airTime);
   animator.draw(c,{...q,y,air:s.phase,airTime},g.time,156);
   c.restore();
  });
 }
 return subjects;
}

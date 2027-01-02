import {applyCinematicWorldBlur} from './cinematic-depth-blur.mjs';
import {paintActorAO,paintAmbientContact} from './ambient-occlusion.mjs';
import {ALIEN_CAVE_BOUNDS as B,ALIEN_CAVE_ENTRY,ALIEN_CAVE_POOL as P,ALIEN_CAVE_RETURN,ALIEN_CAVE_ALIEN,ALIEN_CAVE_CHEST,ALIEN_CAVE_THAW_SECONDS,alienCaveFloorDepth,alienCavePoolDepth,alienCaveState,alienCaveNPC,alienCaveChestOpen} from './frozen-alien-cave.mjs';
import {drawIceChest} from './ice-chest-art.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {drawSwimmer,drawBreath} from './swim-render.mjs';
import {drawInteractionPrompts} from './interaction-prompts.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
const pixel=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
function poly(c,points,color){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill();}
let caveCanvas;
function crystal(c,x,y,scale=1){
 c.save();c.translate(x,y);c.scale(scale,scale);c.imageSmoothingEnabled=false;
 poly(c,[[-13,3],[-11,-17],[-5,-24],[2,-15],[4,2]],'#477d96');
 poly(c,[[-5,-24],[-1,-16],[0,2],[-7,3]],'#8fc7d3');
 poly(c,[[-11,-17],[-5,-24],[-7,3],[-11,-3]],'#c0e0e2');
 poly(c,[[-1,4],[3,-31],[10,-39],[18,-28],[17,3]],'#4d829e');
 poly(c,[[10,-39],[13,-28],[11,3],[4,4]],'#9bd0d9');
 poly(c,[[3,-31],[10,-39],[4,4],[1,-7]],'#d1e8e5');
 poly(c,[[14,4],[19,-13],[22,-18],[29,-6],[27,4]],'#70a5b5');
 pixel(c,16,-25,2,8,'#94c4cd');pixel(c,-7,-18,2,8,'#d5efef');
 c.restore();
}
function makeFloor(){
 if(caveCanvas)return caveCanvas;
 const canvas=document.createElement('canvas');canvas.width=B.w;canvas.height=B.h;
 const p=canvas.getContext('2d');p.imageSmoothingEnabled=false;p.translate(-B.x,-B.y);
 pixel(p,B.x,B.y,B.w,B.h,'#122935');
 // Stepped strata, each pixel cluster sized to the 2px native world terrain.
 const palette=['#5e8292','#678b9b','#7096a3','#638997','#7da0ac'];
 for(let y=B.top;y<B.bottom;y+=2)for(let x=B.left;x<B.right;x+=2){
  const floor=alienCaveFloorDepth(x,y);if(floor<-.16)continue;
  if(floor<-.08){pixel(p,x,y,2,2,'#263d4c');continue;}
  if(floor<0){pixel(p,x,y,2,2,'#405f73');continue;}
  const water=alienCavePoolDepth(x,y);
  if(water>0){
   const tone=water>.45?'#275a75':water>.21?'#306f88':water>.07?'#498b9e':'#b5d7dc';
   pixel(p,x,y,2,2,tone);continue;
  }
  const v=Math.sin(x*.029+y*.036)+Math.cos(x*.061-y*.032)+.28*Math.sin(x*.22+y*.16);
  const index=Math.max(0,Math.min(4,Math.floor((v+2.5)*.94)));
  pixel(p,x,y,2,2,floor<.03?'#b5d8de':floor<.077?'#95bac8':palette[index]);
 }
 // Layered stalactite walls hug the north bank without placing blockers in
 // the traversal lane. Dark base pockets and facets alternate irregularly.
 for(let x=B.left+70;x<B.right-44;x+=29){
  const j=Math.round(x*.19)%9,base= B.top+45+Math.abs(x-8705)*.21;
  poly(p,[[x-17,base-48-j],[x+12,base-57],[x+23,base-15],[x+10,base+10],[x-8,base+2]],'#31566c');
  poly(p,[[x-17,base-48-j],[x+5,base-52],[x+7,base-10],[x-8,base+2]],'#75a3b5');
  poly(p,[[x+5,base-52],[x+12,base-57],[x+10,base+10],[x+7,base-10]],'#406c86');
  pixel(p,x-6,base-30,3,17,'#b0d5dd');
 }
 for(const [x,y,z] of [[8540,1533,1.1],[8834,1538,1.05],[8884,1630,.75],[8532,1685,.7],[8651,1495,.66]])crystal(p,x,y,z);
 // Discrete fracture seams in dry stone, not high-frequency noise.
 for(const [x,y] of [[8620,1618],[8786,1598],[8848,1650],[8560,1652],[8700,1565]]){
  poly(p,[[x-14,y-3],[x-4,y+1],[x+3,y-2],[x+15,y+5],[x+4,y],[x-4,y+3]],'#527687');
  pixel(p,x+2,y-3,9,1,'#8bafb9');
 }
 caveCanvas=canvas;return canvas;
}
export function drawAlienCaveGround(c,g){
 c.save();c.imageSmoothingEnabled=false;c.drawImage(makeFloor(),B.x,B.y);
 c.strokeStyle='#86c9cf66';c.lineWidth=1;
 const t=g.time||0;
 for(let i=0;i<7;i++){
  const x=P.x-54+i*17,y=P.y+Math.sin(i*3)*25+Math.sin(t*1.7+i)*2;
  if(alienCavePoolDepth(x,y)>.24){c.beginPath();c.moveTo(x-5,y);c.lineTo(x+4,y);c.stroke();}
 }
 // A submerged stone arch marks the passage under the pool, visible without
 // revealing the exterior secret to walkers above the northern lake.
 c.fillStyle='#152e45';c.beginPath();c.ellipse(ALIEN_CAVE_RETURN.x,ALIEN_CAVE_RETURN.y,19,9,0,0,Math.PI*2);c.fill();
 c.strokeStyle='#6c9eb5';c.lineWidth=2;c.beginPath();c.ellipse(ALIEN_CAVE_RETURN.x,ALIEN_CAVE_RETURN.y-1,17,7,0,Math.PI,Math.PI*2);c.stroke();
 c.restore();
}
function frozenBlock(c,x,y,amount){
 const a=Math.max(.18,1-amount*.7),h=Math.round(47-amount*27);
 c.save();c.translate(x,y);c.globalAlpha*=a;poly(c,[[-22,3],[-27,-7],[-24,-h],[-13,-h-6],[17,-h-4],[24,-h+6],[23,-5],[15,3]],'#98cedd66');
 poly(c,[[-22,3],[-27,-7],[-24,-h],[-15,-h-4],[-14,-6]],'#bfe8ec88');
 poly(c,[[-13,-h-6],[17,-h-4],[24,-h+6],[3,-h+8],[-17,-h+3]],'#d6f3f1a6');
 poly(c,[[17,-h-4],[24,-h+6],[23,-5],[15,3],[12,-h+10]],'#509ab399');
 pixel(c,-19,-h+9,2,Math.max(4,h-17),'#e9ffff');pixel(c,15,-h+14,2,Math.max(3,h-28),'#b7e9ea');
 if(amount>.25){poly(c,[[-9,-h+2],[-3,-h+13],[-13,-h+22],[-6,-h+28],[-3,-h+13],[-11,-h+4]],'#e3ffff');}
 c.restore();
}
export function drawAlienExteriorPassage(c,g,party,owners){
 if(g.trainTest?.design?.activeRoom||!party.some(p=>(!owners?.length||owners.includes(p.id))&&p.swimming&&(p.underWildIce||(p.diveDepth||0)>.12)&&Math.hypot(p.x-ALIEN_CAVE_ENTRY.x,p.y-ALIEN_CAVE_ENTRY.y)<82))return;
 const {x,y}=ALIEN_CAVE_ENTRY;c.save();c.globalAlpha*=.55;
 c.fillStyle='#123347';c.beginPath();c.ellipse(x,y,18,7,0,0,Math.PI*2);c.fill();
 c.strokeStyle='#a6cbd4';c.lineWidth=2;c.beginPath();c.ellipse(x,y-1,17,6,0,Math.PI,Math.PI*2);c.stroke();c.restore();
}
export function drawAlienCaveScene(r,g,w,h,bounds,party,promptFor){
 const c=r.ctx,s=alienCaveState(g);drawAlienCaveGround(c,g);
 if(g.liveEditView?.shadows!==false)paintAmbientContact(c,{x:ALIEN_CAVE_CHEST.x,y:ALIEN_CAVE_CHEST.y,rx:24,ry:8,material:'snow',box:true});
 r.drawWorldLoot(g,w,h);
 const owner=party.find(p=>r.cameraOwnerIds?.includes(p.id))||party[0];
 const subjects=[
 {depth:ALIEN_CAVE_CHEST.y,draw:()=>drawIceChest(c,ALIEN_CAVE_CHEST.x,ALIEN_CAVE_CHEST.y,alienCaveChestOpen(owner),.85)},
 {depth:ALIEN_CAVE_ALIEN.y,draw:()=>{
  const actor=alienCaveNPC(g);c.save();c.globalAlpha=s.thawed?1:.75;
  r.animator.draw(c,actor,g.time,PLAYER_RENDER_SIZE*.74);c.restore();
  if(!s.thawed)frozenBlock(c,actor.x,actor.y,s.thaw/ALIEN_CAVE_THAW_SECONDS);
 }},
 ...party.filter(p=>p.hp>0).map(p=>({depth:p.y,draw:()=>{
  if(p.swimming)drawSwimmer(c,p,g.time,a=>r.animator.draw(c,a,g.time,PLAYER_RENDER_SIZE));
  else{if(g.liveEditView?.shadows!==false)paintActorAO(c,p,PLAYER_RENDER_SIZE,{},'snow');c.save();c.fillStyle='#24394850';c.beginPath();c.ellipse(p.x,p.y+2,10,3,0,0,Math.PI*2);c.fill();c.restore();r.animator.draw(c,p,g.time,PLAYER_RENDER_SIZE);}
  drawBreath(c,p);
 }}))
 ].sort((a,b)=>a.depth-b.depth);
 for(const q of subjects)q.draw();
 c.restore();applyCinematicWorldBlur(r,g,w,h,party);drawPortalFlash(c,g,w,h,r.cameraOwnerIds);
 c.save();pixel(c,12,10,146,26,'#183743ed');c.fillStyle='#d7eeef';c.font='bold 12px system-ui';c.fillText('Secret ice cavern',20,27);c.restore();
 drawInteractionPrompts(c,r,w,h,party.map(player=>({player,prompt:promptFor(g,player)})));
}

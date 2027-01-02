import {wildHomestead,wildHomesteadBoardTable,wildHomesteadYardAt,wildHomesteadPoolAt} from './wild-homestead-layout.mjs';
import {wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {expeditionPlayers} from './expedition-player-layers.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {emitGameplayFx} from './gameplay-fx.mjs';
export const LIGHTNING_ROD_CARD='wild-8',LIGHTNING_ROD_REWARD='storm_wand';
const near=(p,q,r)=>Math.hypot(p.x-q.x,p.y-q.y)<=r;
const surface=g=>!!(g?.trainTest?.design?.wildLands&&!g.trainTest.design.activeRoom&&!g.trainTest.activeTwilightReality);
export const isLightningRodQuest=q=>q?.card?.id===LIGHTNING_ROD_CARD;
const floorAt=(house,x,y,pad=0)=>house?.floors.some(f=>x>=f.x-pad&&x<=f.x+f.w+pad&&y>=f.y-pad&&y<=f.y+f.h+pad);
const onFoot=p=>p&&p.hp>0&&!p.fate&&!p.room&&!p.wildLandsRoom&&!p.swimming&&!p.trainRide&&!p.vehicleId&&!p.broomMount&&!p.wingHover&&!p.pirateRide&&!(p.jumpHeight>2)&&!p.ui;
function clear(g,x,y){return !g.blocked(x,y,8,false,true);}
export function rodIsOutdoors(g,x,y){
 if(!surface(g))return false;const d=g.trainTest.design,h=wildHomestead(d);
 return !!h&&wildHomesteadYardAt(d,x,y)&&!floorAt(h,x,y,12)&&!wildHomesteadPoolAt(d,x,y)&&wildLandsSurfaceAt(d,x,y)==='grass'&&clear(g,x,y);
}
export function rodOrigin(g){
 if(!surface(g))return null;const d=g.trainTest.design,h=wildHomestead(d),b=wildHomesteadBoardTable(d);if(!h||!b)return null;
 const center={x:b.x+b.w/2,y:b.y+b.h/2},candidates=[];
 for(const r of [44,54,66,78,90,105,124])for(let i=0;i<16;i++){
  const a=i*Math.PI/8,x=Math.round(center.x+Math.cos(a)*r),y=Math.round(center.y+Math.sin(a)*r);
  if(floorAt(h,x,y,-10)&&clear(g,x,y)&&!near({x,y},center,43))candidates.push({x,y});
 }
 return candidates[0]??null;
}
export function ensureLightningRod(g,q){
 if(!isLightningRodQuest(q)||q.done||!surface(g))return null;
 if(!q.rod){
  const p=rodOrigin(g);if(!p)return null;
  q.index=0;q.steps=[{...p,label:'Carry the lightning rod outside'}];delete q.carrier;delete q.dropped;delete q.heldAt;delete q.lastStrike;
  q.rod={...p,origin:{...p},carrier:null,placed:false,rewardDropped:false};
 }
 return q.rod;
}
export function lightningRodPoint(q){
 if(!q.rod)return q.steps[0]||q;
 return {x:q.rod.x,y:q.rod.y,label:q.rod.carrier!=null?'Carry the rod outside':'Take lightning rod'};
}
function questFor(g,p){
 if(!surface(g)||!onFoot(p))return null;
 const quests=(g.trainTest.homesteadBoard?.quests||[]).filter(q=>isLightningRodQuest(q)&&!q.done&&!q.room);
 return quests.find(q=>ensureLightningRod(g,q)?.carrier===p.id)??quests.find(q=>{const r=ensureLightningRod(g,q);return r&&r.carrier==null&&near(p,r,31);})??null;
}
export function rodPlacement(g,p){
 if(!onFoot(p))return null;
 const n=Math.hypot(p.faceX||0,p.faceY||0)||1,fx=(p.faceX||0)/n,fy=(p.faceY??1)/n;
 // Place at the player's feet or just ahead, always in genuine open yard.
 // A carrier indoors cannot reach across a wall to trigger the strike.
 if(!rodIsOutdoors(g,p.x,p.y))return null;
 for(const r of [20,15,10,0]){
  const x=Math.round(p.x+fx*r),y=Math.round(p.y+fy*r);
  if(rodIsOutdoors(g,x,y)&&[[6,0],[-6,0],[0,6],[0,-6]].every(([dx,dy])=>rodIsOutdoors(g,x+dx,y+dy)))return{x,y};
 }
 return null;
}
const nearDoor=(g,p)=>wildHomestead(g.trainTest.design)?.doors.some(d=>!d.destroyed&&near(p,{x:d.x+d.w/2,y:d.y+d.h/2},64));
export function lightningRodPrompt(g,p){
 const q=questFor(g,p);if(!q)return'';
 return q.rod.carrier===p.id?(rodPlacement(g,p)?'PLACE LIGHTNING ROD':nearDoor(g,p)?'':'CARRY LIGHTNING ROD OUTSIDE'):'TAKE LIGHTNING ROD';
}
export function interactLightningRod(g,p,complete){
 const q=questFor(g,p);if(!q)return false;const r=q.rod;
 if(r.carrier==null){
  r.carrier=p.id;r.x=p.x;r.y=p.y;g.message?.('Carry the lightning rod out into the open yard.');g.onSound?.('loot',p);g.persist?.();return true;
 }
 const point=rodPlacement(g,p);
 if(!point){if(nearDoor(g,p))return false;g.message?.('Find a clear spot outside for the lightning rod.');return true;}
 // Explicit placement by its carrier, after a real pickup, is the only
 // path to completion. The reward and board mark share a single save.
 Object.assign(r,point,{carrier:null,placed:true});
 if(!r.rewardDropped){
  const loot=g.dropLoot(point.x,point.y,LIGHTNING_ROD_REWARD,1,'Lightning rod strike',true);
  if(!loot){r.placed=false;r.carrier=p.id;return true;}
  Object.assign(loot,point);r.rewardDropped=true;
 }
 q.index=q.steps.length;g.trainTest.lightningRodStrike={...point,at:g.trainTest.time,seed:q.group};
 emitGameplayFx(g,'salvage',point,{life:.55,scale:.3});g.onSound?.('magic',point);complete(g,q);return true;
}
export function tickLightningRod(g,q){
 const r=ensureLightningRod(g,q);if(!r)return;
 if(r.carrier==null)return;
 const p=expeditionPlayers(g).find(a=>a.id===r.carrier);
 if(!p||p.hp<=0||p.fate||p.wildLandsRoom||p.room||p.activeTwilightReality||p.trainRide||p.vehicleId||p.swimming){
  // A split-room transfer or downed carrier releases at the last safe
  // ground position, not at a remote room's reused world coordinates.
  r.carrier=null;if(!clear(g,r.x,r.y)||!wildHomesteadYardAt(g.trainTest.design,r.x,r.y))Object.assign(r,r.origin);
  g.persist?.();return;
 }
 if(wildHomesteadYardAt(g.trainTest.design,p.x,p.y)&&clear(g,p.x,p.y)){r.x=p.x;r.y=p.y;}
}
export function drawLightningRod(c,point,carried=false){
 const x=Math.round(point.x),y=Math.round(point.y);
 c.save();c.translate(x,y);
 if(carried){c.translate(11,-12);c.rotate(-.36);}else{c.fillStyle='#27363b58';c.beginPath();c.ellipse(0,0,9,3,0,0,Math.PI*2);c.fill();}
 // Copper shaft, gold tip and dark iron tripod; native 1px clusters.
 pixelLine(c,{x:0,y:-33},{x:0,y:-4},'#392d2a',4);
 pixelLine(c,{x:0,y:-32},{x:0,y:-5},'#bf8145',2);
 pixelLine(c,{x:-1,y:-31},{x:-1,y:-8},'#edba76');
 pixelPolygon(c,[{x:-3,y:-30},{x:0,y:-38},{x:3,y:-30}],'#f4d583');
 pixelLine(c,{x:0,y:-4},{x:-7,y:0},'#34404a',3);
 pixelLine(c,{x:0,y:-4},{x:7,y:0},'#34404a',3);
 pixelLine(c,{x:0,y:-4},{x:0,y:3},'#34404a',3);
 c.fillStyle='#91a4ad';c.fillRect(-6,-2,3,1);c.fillRect(4,-2,3,1);c.fillRect(-1,0,2,1);
 c.restore();
}
export function activeRodStrike(g){
 const t=g.trainTest,s=t?.lightningRodStrike;
 return surface(g)&&s&&t.time-s.at<.85?{...s,age:Math.max(0,t.time-s.at)}:null;
}
export function drawLightningRodStrike(c,s){
 const f=Math.max(0,1-s.age/.85),x=s.x,y=s.y;
 // Keep the just-placed physical rod visible through the first flash,
 // then let the wand remain in the scorched impact circle.
 if(s.age<.24)drawLightningRod(c,s,false);
 c.save();
 const ring=10+58*s.age;c.strokeStyle='rgba(193,232,255,'+(.65*f)+')';c.lineWidth=2;c.beginPath();c.ellipse(x,y,ring,ring*.38,0,0,Math.PI*2);c.stroke();
 // One authored lightning strike from sky to rod tip. Three low-cost
 // branches, restrained additive glow, white hot core and brief sparks.
 const bolt=[{x:x-22,y:y-174},{x:x-5,y:y-145},{x:x-17,y:y-118},{x:x+9,y:y-91},{x:x-3,y:y-66},{x,y:y-35}];
 const flash=s.age<.24?1-s.age/.24:0;
 c.globalAlpha=Math.min(1,.9*flash+.18*f);
 for(let i=1;i<bolt.length;i++){pixelLine(c,bolt[i-1],bolt[i],'#79b8e8',9);pixelLine(c,bolt[i-1],bolt[i],'#c4efff',5);pixelLine(c,bolt[i-1],bolt[i],'#fffceb',2);}
 pixelLine(c,bolt[2],{x:x-46,y:y-88},'#c2e5ff',2);pixelLine(c,bolt[3],{x:x+34,y:y-65},'#d4f4ff',2);
 c.globalAlpha=f;
 for(let i=0;i<12;i++){const a=i*2.399,rr=8+s.age*(32+i%3*9);c.fillStyle=i%3?'#bce8fa':'#fff9bd';c.fillRect(Math.round(x+Math.cos(a)*rr),Math.round(y-5+Math.sin(a)*rr*.42),2,2);}
 c.restore();
}

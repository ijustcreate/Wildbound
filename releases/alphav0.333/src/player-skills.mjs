// Starter skill trial. Character-owned field data; transient world magic remains
// in WeakMaps and is never serialized or shared between worlds/characters.
import {actorRadius,collisionOffset,clearShot} from './navigation.mjs';
import {damageEnemy} from './enemy-damage.mjs';
import {applyCombatFrost} from './frost-shatter.mjs';
import {applyPoison} from './timed-status.mjs';
import {playerCombatTargets,isCharmed} from './succubus-charm.mjs';
import {creatures} from './definitions.mjs';
export const PLAYER_SKILLS=Object.freeze([
 {id:'blink',name:'Blink',icon:'✦',color:'#c9acff',cooldown:4,description:'Step through clear space.'},
 {id:'ward',name:'Ward wall',icon:'▥',color:'#72e4d6',cooldown:12,description:'Raise a breakable wall.'},
 {id:'fire',name:'Fire cone',icon:'♨',color:'#ff9c55',cooldown:3,description:'Scorch enemies ahead.'},
 {id:'frost',name:'Frost',icon:'❄',color:'#92dcff',cooldown:5,description:'Briefly freeze enemies.'},
 {id:'trap',name:'Place trap',icon:'',color:'#d6bb90',cooldown:.7,description:'Deploy the selected carried trap.'},
 {id:'poison',name:'Poison',icon:'✺',color:'#a0d664',cooldown:5,description:'Poison enemies ahead.'}
].map(Object.freeze));
export const SKILL_HOLD_MS=400;
const ids=PLAYER_SKILLS.map(s=>s.id), skills=new Map(PLAYER_SKILLS.map(s=>[s.id,s]));
const state=new WeakMap(),worlds=new WeakMap();
export function skillRecord(p){
 const raw=p.field?.playerSkills;
 const unlocked=Array.isArray(raw?.unlocked)?ids.filter(i=>raw.unlocked.includes(i)):ids.slice();
 return {unlocked,selected:unlocked.includes(raw?.selected)?raw.selected:unlocked[0]||null};
}
function write(p,r){(p.field??={}).playerSkills=r;}
export function learnPlayerSkill(p,id){if(!skills.has(id))return false;const r=skillRecord(p);if(r.unlocked.includes(id))return false;r.unlocked.push(id);r.selected??=id;write(p,r);return true;}
export function selectPlayerSkill(p,id){const r=skillRecord(p);if(!r.unlocked.includes(id))return false;r.selected=id;write(p,r);return true;}
const scene=g=>g.trainTest?.design?.activeRoom||'outside';
function data(g){let d=worlds.get(g);if(!d)worlds.set(g,d={scene:scene(g),wards:[],fx:[],pending:new Map()});if(d.scene!==scene(g)){d.scene=scene(g);d.wards=[];d.fx=[];d.pending.clear();}return d;}
const hostile=(g,e)=>(g.enemies.includes(e)||(g.ghosts||[]).includes(e)&&e.faction==='hostile')&&!e.allyOwner&&e.controlledBy==null&&!['ally','neutral'].includes(e.faction||creatures[e.kind]?.faction)&&!e.practiceTarget;
export const playerSkillContext=(g,p)=>!!p&&g.players.includes(p)&&['play','won'].includes(g.phase)&&!g.paused&&!g.roll&&!g.openingBoard&&!g.worldTravel&&!g.trainTest?.preparing&&!g.trainTest?.boardInvitation&&!p.ui&&p.hp>0&&p.fate!=='ghost'&&!p.spectator&&!p.unavailable&&!p.room&&!p.bedRest&&!p.courtSeat&&!p.rvCabin&&!p.wingHover&&!p.stableHorseId&&!p.brinebellBoat&&!p.fishing&&!p.waterFishing&&!p.northernAquarium&&!p.northernTunnel&&!p.consumeInput&&!p.boardDisplacementPending&&!p.swimming&&!p.trainRide&&!p.trainDeck&&!p.vehicleId&&!p.pirateRide&&!p.broomMount&&!p.jumpHeight&&!p.stun&&!p.frozen&&!p.sleeping&&!p.rooted&&!p.controlMainLoadout&&!isCharmed(p)&&!/arena|duell|ashen-duel|guild-endless|felix-arcade|lobby|quidditch/.test(scene(g));
export const canUsePlayerSkill=(g,p)=>playerSkillContext(g,p)&&!(p.attack>0)&&!(p.charge>0)&&!p.bowAiming&&!p.dashTime;
function actorState(p){let s=state.get(p);if(!s)state.set(p,s={until:0});return s;}
export const skillCooldown=(g,p)=>Math.max(0,actorState(p).until-(g.time||0));
function heading(p,aim){const dx=Number.isFinite(aim?.x)?aim.x-p.x:p.faceX||0,dy=Number.isFinite(aim?.y)?aim.y-p.y:p.faceY??1,n=Math.hypot(dx,dy);return n>.01?{x:dx/n,y:dy/n}:{x:0,y:1};}
function free(g,p,x,y){return !g.blocked(x,y,actorRadius(p),false,false,false,collisionOffset(g,p),p.groundHeight||0,false,p)&&![...g.players,...g.enemies].some(e=>e!==p&&e.hp>0&&(e.room??null)===(p.room??null)&&Math.hypot(e.x-x,e.y-y)<actorRadius(p)+actorRadius(e));}
function flash(g,fx){const d=data(g);if(d.fx.length>=32)d.fx.shift();d.fx.push({...fx,until:g.time+.45});}
function blink(g,p,v){
 const from={x:p.x,y:p.y},max=100;let last=0;
 // Use vertically aligned native collision, never skip intermediate locked wall.
 for(let k=4;k<=max;k+=4){if(!free(g,p,from.x+v.x*k,from.y+v.y*k))break;last=k;}
 if(last<20)return false;
 const moved=g.moveActor(p,v.x*last,v.y*last);
 if(moved<10)return false;
 p.slideX=p.slideY=0;
 flash(g,{type:'blink',x:from.x,y:from.y,x2:p.x,y2:p.y,color:skills.get('blink').color});return true;
}
function wardHit(w,x,y,r){const dx=x-w.x,dy=y-w.y;return Math.abs(dx*w.fx+dy*w.fy)<5+r&&Math.abs(-dx*w.fy+dy*w.fx)<30+r;}
function ward(g,p,v){const d=data(g),x=p.x+v.x*42,y=p.y+v.y*42;
 if(d.wards.some(w=>w.owner===p.id&&w.hp>0&&w.until>g.time))return false;
 for(let i=-28;i<=28;i+=7)if(!free(g,p,x-v.y*i,y+v.x*i))return false;
 if(!clearShot(g,p,{x,y}))return false;
 if(d.wards.length>=6)return false;
 d.wards.push({x,y,fx:v.x,fy:v.y,owner:p.id,hp:72,until:g.time+9,hitAt:new WeakMap()});return true;
}
export function skillWardBlocks(g,actor,x,y,radius){const d=worlds.get(g);if(!d||d.scene!==scene(g)||!d.wards.length||!actor||!hostile(g,actor))return false;return d.wards.some(w=>w.hp>0&&w.until>g.time&&wardHit(w,x,y,radius));}
export function strikeSkillWard(g,actor,x,y,radius){
 const d=worlds.get(g);if(!d||d.scene!==scene(g)||!d.wards.length||!actor||!hostile(g,actor))return;
 for(const w of d.wards){if(w.hp<=0||w.until<=g.time||!wardHit(w,x,y,radius))continue;
  if((w.hitAt.get(actor)??-Infinity)>g.time)continue;w.hitAt.set(actor,g.time+.85);
  w.hp=Math.max(0,w.hp-14);flash(g,{type:'impact',x:w.x,y:w.y,color:'#b1f8f0'});g.onSound?.('shield',actor);
 }
}
export function castPlayerSkill(g,p,aim){
 if(!canUsePlayerSkill(g,p)||skillCooldown(g,p)>0)return false;
 const id=skillRecord(p).selected,s=skills.get(id);if(!s)return false;
 const v=heading(p,aim);let ok=true;
 if(id==='blink')ok=blink(g,p,v);
 else if(id==='ward')ok=ward(g,p,v);
 else if(id==='trap'){const x=p.x+v.x*34,y=p.y+v.y*34;if(!free(g,p,x,y)||!clearShot(g,p,{x,y})||g.traps?.some(t=>t.life>0&&Math.hypot(t.x-x,t.y-y)<16))return false;const old=[p.faceX,p.faceY];p.faceX=v.x;p.faceY=v.y;try{ok=g.trap(p);}finally{[p.faceX,p.faceY]=old;}}
 else {
  const range=id==='fire'?88:98;
  let n=0;
  for(const e of playerCombatTargets(g,p)){
   if(n>=8||!hostile(g,e)||e.hp<=0||(p.room??null)!==(e.room??null)||Math.abs((p.groundHeight||0)-(e.groundHeight||0))>22)continue;
   const dx=e.x-p.x,dy=e.y-p.y,len=Math.hypot(dx,dy);
   if(len>range||dx*v.x+dy*v.y<len*.67||!clearShot(g,p,e))continue;
   const dealt=damageEnemy(e,id==='fire'?24:id==='frost'?12:10,id==='fire'?'fire':id==='frost'?'ice':'poison',{g,p});
   if(dealt>0){n++;if(e.hp>0&&id==='frost')applyCombatFrost(g,e,1.25,p.id);if(e.hp>0&&id==='poison')applyPoison(e,4,3);}
  }
  flash(g,{type:'cone',x:p.x,y:p.y,fx:v.x,fy:v.y,range,color:s.color});
 }
 if(!ok)return false;
 if(!p.field?.playerSkills)write(p,skillRecord(p));actorState(p).until=g.time+s.cooldown;g.onSound?.('magic',p);return true;
}
export function requestPlayerSkill(g,p,aim){if(!canUsePlayerSkill(g,p))return false;data(g).pending.set(p,{aim,scene:scene(g),profile:p.profileId});return true;}
export function tickPlayerSkills(g){
 if(!worlds.has(g))return;const d=data(g);
 for(let i=d.wards.length-1;i>=0;i--)if(d.wards[i].hp<=0||d.wards[i].until<=g.time)d.wards.splice(i,1);
 for(let i=d.fx.length-1;i>=0;i--)if(d.fx[i].until<=g.time)d.fx.splice(i,1);
 for(const [p,q] of d.pending){d.pending.delete(p);if(q.scene===scene(g)&&q.profile===p.profileId)castPlayerSkill(g,p,q.aim);}
}
export function drawPlayerSkills(c,g,visible=()=>true){
 const d=worlds.get(g);if(!d||d.scene!==scene(g))return;
 c.save();
 for(const w of d.wards){if(w.hp<=0||w.until<=g.time||!visible(w,48))continue;
  const a=Math.min(1,(w.until-g.time)*2);c.globalAlpha=a*.7;c.strokeStyle='#38596d';c.lineWidth=7;c.beginPath();c.moveTo(w.x+w.fy*30,w.y-w.fx*30);c.lineTo(w.x-w.fy*30,w.y+w.fx*30);c.stroke();
  for(let i=-26;i<=26;i+=13){const x=Math.round(w.x-w.fy*i),y=Math.round(w.y+w.fx*i),h=18+(i%2?0:4);c.globalAlpha=a*.8;c.fillStyle='#357b8e';c.fillRect(x-5,y-h,10,h);c.fillStyle='#90eed5';c.fillRect(x-4,y-h,2,h-1);c.fillStyle='#d9fff1';c.fillRect(x-3,y-h,7,2);c.fillStyle='#216279';c.fillRect(x+3,y-h+3,2,h-3);}
  c.globalAlpha=a;c.fillStyle='#213947';c.fillRect(w.x-20,w.y-31,40,4);c.fillStyle='#8ce8d2';c.fillRect(w.x-19,w.y-30,38*w.hp/72,2);
 }
 for(const f of d.fx){if(f.until<=g.time||!visible(f,115))continue;const t=1-(f.until-g.time)/.45;c.globalAlpha=Math.max(0,1-t);c.fillStyle=f.color;
  if(f.type==='blink'){for(let i=0;i<=10;i++){const k=i/10;c.fillRect(Math.round(f.x+(f.x2-f.x)*k)-1,Math.round(f.y+(f.y2-f.y)*k)-12,3,5);}}
  else if(f.type==='cone'){for(let i=0;i<24;i++){const a=Math.atan2(f.fy,f.fx)+(i%7-3)*.16,dist=f.range*(.18+.8*((i*13%23)/23))*Math.min(1,.35+t*1.7);const x=Math.round(f.x+Math.cos(a)*dist),y=Math.round(f.y+Math.sin(a)*dist-8);c.fillRect(x,y,2+(i%3),2+(i%2));}}
  else for(let i=0;i<8;i++)c.fillRect(Math.round(f.x+Math.cos(i*.785)*t*18),Math.round(f.y-10+Math.sin(i*.785)*t*18),3,3);
 }
 c.restore();
}

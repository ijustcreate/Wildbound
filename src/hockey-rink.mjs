import {nativeIceAt,nativeWildIceDepthAt,nativeWildProps} from './wild-native-biomes.mjs';
import {wildIceMeltDepthAt,wildIceRenderPatches} from './wild-ice-heat.mjs';
import {wildIceSurfaceProtectedAt} from './wild-ice-rail-cover.mjs';
import {waterAt} from './environment.mjs';
import {meleeCanHit,meleeContact} from './melee-geometry.mjs';
import {drawFlooFlame} from './floo-art.mjs';
import {clearShot} from './navigation.mjs';
import {emitGameplayFx} from './gameplay-fx.mjs';
import {openWorldChest} from './world-chest.mjs';
import {dropIceRecipe} from './ice-crafting.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {playerHockeyBladeWorld} from './player-motion.mjs';
import {growthScale} from './strange-mushroom.mjs';
import {shrinkingScale} from './shrinking-candy.mjs';
import {championPower} from './arena-drink-state.mjs';

export const HOCKEY_CHEST_PROP_ID='wild-native:surface:ice:ice:5:1:winter:15:44';
export const HOCKEY_CHEST=Object.freeze({id:'frostmere-hockey-cache',x:8496,y:3033.31});
export const HOCKEY_COACH=Object.freeze({id:'frostmere-coach-finn',name:'Coach Finn',x:8418,y:3013,kind:'player',sprite:'player',hp:1,maxHp:1,faceX:.4,faceY:1,equipment:{},appearance:{...DEFAULT_APPEARANCE,shirt:'#345e7c',pants:'#3c4e59',shoes:'#364650',hair:'crop',hairColor:'#82766b',skin:'#bd9470',facialHair:'shortbeard'}});
export const HOCKEY_CENTER=Object.freeze({x:8792,y:2584});
export const HOCKEY_BOUNDS=Object.freeze({left:HOCKEY_CENTER.x-512,right:HOCKEY_CENTER.x+512,top:HOCKEY_CENTER.y-208,bottom:HOCKEY_CENTER.y+208});
export const HOCKEY_GOALS=Object.freeze([-1,1].map(side=>Object.freeze({side,x:HOCKEY_CENTER.x+side*480,y:HOCKEY_CENTER.y,halfMouth:34,depth:24})));
export const HOCKEY_SECONDS=300,HOCKEY_PUCK_RADIUS=6;
export const HOCKEY_LOOT=Object.freeze(['hockey_stick_pink','hockey_stick_wood','hockey_stick_blue','hockey_stick_gray','hockey_puck','hockey_skates_pink','hockey_skates_pink','hockey_skates_teal','hockey_skates_teal','puck_summoner']);
const states=new WeakMap(),stickIds=new Set(HOCKEY_LOOT.slice(0,4));
const surface=g=>!!(g?.trainTest?.design?.wildLands&&!g.trainTest.design.activeRoom&&!g.trainTest.activeTwilightReality&&!g.trainTest.wildLandsOverview);
const onFoot=p=>p&&p.hp>0&&p.fate!=='ghost'&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.broomMount&&!p.wingHover&&!p.swimming&&!p.underWildIce&&!p.trainDeck&&!p.underBridge&&!p.stableHorseId&&!p.mapleHorseId&&!p.mapleWagonId&&!(p.jumpHeight>0)&&!(p.groundHeight>0);
const tFor=g=>g.trainTest;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const snap=n=>Math.floor(n/16)*16+8;
function ensureState(g){const t=tFor(g);let s=states.get(t);if(!s){s={puck:null,rink:null,lastTick:-Infinity,bladeSamples:new Map()};states.set(t,s);}return s;}
export function hockeyState(g){return surface(g)?states.get(tFor(g))??null:null;}
function expire(g,s){if(s?.rink&&tFor(g).time>=s.rink.until){s.rink=null;if(s.puck?.rinkOwned!==false)s.puck=null;s.respawnAt=null;}}
const insideRink=p=>p.x>=HOCKEY_BOUNDS.left&&p.x<=HOCKEY_BOUNDS.right&&p.y>=HOCKEY_BOUNDS.top&&p.y<=HOCKEY_BOUNDS.bottom;
const safeIce=(g,x,y)=>{const t=tFor(g);return [[0,0],[6,0],[-6,0],[0,6],[0,-6],[4,4],[-4,4],[4,-4],[-4,-4]].every(([dx,dy])=>nativeIceAt(t,x+dx,y+dy))&&!g.blocked?.(x,y,HOCKEY_PUCK_RADIUS,false,true,false,0);};
function spawnSpot(g,point,max=96,accept=()=>true){
 const valid=(x,y)=>accept({x,y})&&safeIce(g,x,y)&&!(g.players||[]).some(p=>p.hp>0&&!p.room&&Math.hypot(p.x-x,p.y-y)<22);
 if(valid(point.x,point.y))return {...point};const x=snap(point.x),y=snap(point.y);
 for(let r=0;r<=Math.ceil(max/16);r++)for(let i=0;i<(r?16:1);i++){
  const angle=i*Math.PI/8,nx=x+Math.round(r*Math.cos(angle))*16,ny=y+Math.round(r*Math.sin(angle))*16;
  if(valid(nx,ny))return{x:nx,y:ny};
 }
 return null;
}
function placePuck(s,spot,rinkOwned=false){
 s.puck={...spot,vx:0,vy:0,hitRadius:HOCKEY_PUCK_RADIUS,kind:'hockey_puck',lastTouch:null,holderId:null,heldAt:-Infinity,releasedBy:null,releasedAt:-Infinity,trail:[],trailSample:-Infinity,rinkOwned};
 s.respawnAt=null;
}
function resetPuck(g,s,point){const spot=spawnSpot(g,point,96,q=>!s.rink||!netBlocked(s.rink,q.x,q.y,HOCKEY_PUCK_RADIUS));if(!spot){s.puck=null;s.respawnAt=tFor(g).time+.25;return false;}placePuck(s,spot,!!s.rink);return true;}
export function spawnHockeyPuck(g,p){
 if(!surface(g)||!onFoot(p))return{ok:false,message:'Stand near solid ice on foot to summon a puck.'};
 const s=ensureState(g);expire(g,s);
 const f=Math.hypot(p.faceX||0,p.faceY||0),fx=f?(p.faceX||0)/f:0,fy=f?(p.faceY||0)/f:1;
 const point={x:p.x+fx*34,y:p.y+fy*34};
 // Search near the actual player, not the distant rink centre. Calling a puck
 // anywhere on ice never duplicates it or disrupts a running rink's timer.
 const spot=spawnSpot(g,point,110,q=>dist(p,q)<=92&&clearShot(g,p,q)&&
  (!s.rink||!netBlocked(s.rink,q.x,q.y,HOCKEY_PUCK_RADIUS)));
 if(!spot)return{ok:false,message:'No clear solid ice nearby. Move closer to intact ice.'};
 placePuck(s,spot,!!s.rink&&insideRink(spot));
 return{ok:true,message:'Puck ready on the ice near you.'};
}
export function hockeyShotVector(p,puck,contact,swing){
 const f=Math.hypot(p.faceX||0,p.faceY||0),fx=f?(p.faceX||0)/f:1,fy=f?(p.faceY||0)/f:0;
 const dx=contact.x-p.x,dy=contact.y-p.y,n=Math.hypot(dx,dy)||1;
 const sideX=-fy,sideY=fx,lateral=(dx*sideX+dy*sideY)/n;
 // A stick shot follows its aiming direction, with gentle off-centre
 // deviation from actual resolved contact. Incoming side momentum and the
 // skater's drift carry through without reversing or over-speeding a shot.
 const speed=163+65*Math.min(1,Math.max(0,(swing.charge||0)/1.2));
 const drift=(p.slideX||0)*sideX+(p.slideY||0)*sideY;
 const carry=(puck.vx||0)*sideX+(puck.vy||0)*sideY;
 const sideways=Math.max(-speed*.27,Math.min(speed*.27,speed*lateral*.27+drift*.10+carry*.12));
 const length=Math.hypot(speed,sideways)||1;
 return {vx:(fx*speed+sideX*sideways)*speed/length,vy:(fy*speed+sideY*sideways)*speed/length};
}
export function strikeHockeyPuck(g,p,swing){
 if(!surface(g)||!onFoot(p)||!stickIds.has(swing?.weaponId)||!Number.isFinite(swing.range)||!Number.isFinite(swing.arc))return false;
 const s=hockeyState(g);if(!s)return false;expire(g,s);const puck=s.puck;if(!puck)return false;
 const own=puck.holderId===p.id&&dist(p,puck)<=swing.range+HOCKEY_PUCK_RADIUS+8;
 if(!own&&!meleeCanHit(p,puck,swing,q=>clearShot(g,p,q)&&(!s.rink||!netBlocked(s.rink,q.x,q.y,HOCKEY_PUCK_RADIUS,p))))return false;
 const contact=own?{x:puck.x,y:puck.y}:meleeContact(p,puck,swing);if(!contact)return false;
 const previous=puck.holderId;
 Object.assign(puck,hockeyShotVector(p,puck,contact,swing),{lastTouch:p.id,strikeAt:tFor(g).time,holderId:null,stealBlockId:null,releasedBy:p.id,releasedAt:tFor(g).time,priorHolder:previous});

 g.onSound?.('hit',p);return true;
}
// One ground-plane directional preview, aligned with the exact shot vector
// when the puck is held or in reach. No projectile probes or canvas cache.
export function hockeyAimLine(g,p,time=0){
 if(!surface(g)||!onFoot(p)||!p.bowAiming||p.ui||p.attack>0||!stickIds.has(p.equipment?.hand1)||!nativeIceAt(tFor(g),p.x,p.y))return null;
 const s=hockeyState(g),puck=s?.puck,blade=hockeyBladeFootprint(p,time);
 const own=puck?.holderId===p.id,profile={range:54*1.15*growthScale(p),arc:110};
 const contact=puck&&(own?{x:puck.x,y:puck.y}:meleeContact(p,puck,profile));
 const origin=contact&&puck?{x:puck.x,y:puck.y}:blade.anchor;
 const v=hockeyShotVector(p,contact?puck:{vx:0,vy:0},contact||origin,{charge:p.charge||0}),speed=Math.hypot(v.vx,v.vy)||1;
 const length=70+(speed-163)*.7;
 return {origin,x:origin.x+v.vx/speed*length,y:origin.y+v.vy/speed*length,dx:v.vx/speed,dy:v.vy/speed};
}
export function drawHockeyAim(c,g,p,time=0){
 const a=hockeyAimLine(g,p,time);if(!a)return false;
 c.save();c.strokeStyle='#d5f9ff';c.fillStyle='#d5f9ff';c.globalAlpha=.8;c.lineWidth=1.5;c.setLineDash([4,5]);c.beginPath();c.moveTo(a.origin.x,a.origin.y);c.lineTo(a.x,a.y);c.stroke();c.setLineDash([]);
 c.beginPath();c.moveTo(a.x,a.y);c.lineTo(a.x-a.dx*8-a.dy*4,a.y-a.dy*8+a.dx*4);c.lineTo(a.x-a.dx*8+a.dy*4,a.y-a.dy*8-a.dx*4);c.closePath();c.fill();c.restore();return true;
}
function setupRink(g){const s=ensureState(g);s.rink={until:tFor(g).time+HOCKEY_SECONDS,goals:[0,0],nets:HOCKEY_GOALS.map(goal=>({...goal,fallenAt:null})),baseClip:null};resetPuck(g,s,HOCKEY_CENTER);return s.rink;}
export function hockeyPrompt(g,p){
 if(!surface(g)||!onFoot(p))return '';
 const chest=Math.hypot(p.x-HOCKEY_CHEST.x,p.y+14-HOCKEY_CHEST.y),coach=dist(p,HOCKEY_COACH);
 if(chest<48&&chest<=coach)return 'OPEN HOCKEY SUPPLIES';
 if(coach<48)return 'TALK TO COACH FINN';
 return '';
}
function chestProp(g){return (g.scenery||[]).find(o=>o.id===HOCKEY_CHEST_PROP_ID)||(tFor(g).visibleForest||[]).find(o=>o.id===HOCKEY_CHEST_PROP_ID);}
function openHockeyCache(g,p){
 const t=tFor(g),data=t.wildExploration??={opened:new Set(),discovered:new Set(),nextCheck:0},boxes=data.chests??={},prop=chestProp(g);
 const box=boxes[HOCKEY_CHEST.id]??=( {x:HOCKEY_CHEST.x,y:HOCKEY_CHEST.y,loot:prop?.loot?structuredClone(prop.loot):prop?.used?[]:[{type:'potion',qty:1+Math.floor(g.random()*2)},...(g.random()<.1?[{type:'santa_hat',qty:1}]:[])]} );
 if(!box.hockeyAdded){box.loot??=[];box.loot.push(...HOCKEY_LOOT.map(type=>({type,qty:1})));box.hockeyAdded=true;}
 if(prop){prop.used=true;prop.loot=box.loot;}data.opened.add(HOCKEY_CHEST.id);
 const ok=openWorldChest(g,p,{kind:'site',index:HOCKEY_CHEST.id},'Frostmere hockey supplies');if(ok){dropIceRecipe(g,p,p.x,p.y+20);g.onSound?.('loot',p);g.persist?.();}return ok;
}
export function interactFrostmereHockey(g,p){const prompt=hockeyPrompt(g,p);if(!prompt)return false;if(prompt.startsWith('OPEN'))return openHockeyCache(g,p);p.ui={shop:'npc-dialogue',hockeyCoach:true,npcId:HOCKEY_COACH.id,ownerDevice:p.device,index:0};p.consumeInput=true;p.moving=false;p.charge=0;g.onSound?.('ui',p);return true;}
const activeCoach=(g,p)=>surface(g)&&onFoot(p)&&p.ui?.shop==='npc-dialogue'&&p.ui.hockeyCoach&&p.ui.ownerDevice===p.device&&dist(p,HOCKEY_COACH)<63;
export function hockeyCoachDialogueView(g,p){return activeCoach(g,p)?{npc:HOCKEY_COACH,title:HOCKEY_COACH.name,text:hockeyState(g)?.rink?'Want me to reset the rink for another five minutes?':'Good day for hockey! I can set up the rink, two nets and a puck for five minutes. Ready?',choices:[{label:'Set up rink',action:'hockey:setup'},{label:'Not right now',action:'close'}]}:{text:'Coach Finn is out of reach.',choices:[{label:'Leave',action:'close'}]};}
export function tickHockeyCoachDialogue(g,p){if(!activeCoach(g,p)){p.ui=null;p.consumeInput=true;}}
export function hockeyCoachDialogueAction(g,p,action){if(!activeCoach(g,p)||action==='close'){p.ui=null;p.consumeInput=true;return true;}const ui=p.ui,choices=hockeyCoachDialogueView(g,p).choices;if(['next','prev','down','up'].includes(action)){ui.index=(ui.index+(['next','down'].includes(action)?1:-1)+choices.length)%choices.length;return true;}if(action==='use')action=choices[ui.index]?.action;if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;if(action==='hockey:setup'){setupRink(g);const t=tFor(g);t.notice='Coach Finn: Rink ready for five minutes!';t.noticeUntil=t.time+3;g.onSound?.('loot',p);}else if(action!=='close')return true;p.ui=null;p.consumeInput=true;return true;}
export function syncHockeyChestProp(t,prop){if(prop.id===HOCKEY_CHEST_PROP_ID&&(t.wildExploration?.chests?.[HOCKEY_CHEST.id]?.hockeyAdded||t.wildExploration?.chests?.[HOCKEY_CHEST.id]?.originalUsed)){prop.used=true;prop.loot=t.wildExploration.chests[HOCKEY_CHEST.id].loot;}return prop;}
function goalHit(rink,puck,nx,ny){for(const goal of rink.nets){if(goal.fallenAt!==null)continue;const a=(puck.x-goal.x)*goal.side,b=(nx-goal.x)*goal.side;if(a<=0&&b>0){const u=-a/(b-a),y=puck.y+(ny-puck.y)*u;if(Math.abs(y-goal.y)<=goal.halfMouth-HOCKEY_PUCK_RADIUS)return goal;}}return null;}
// Three grounded net walls: rear and two sides. The mouth is deliberately
// open. A circle/capsule test makes the collision match the visible posts.
function netWallDistance(goal,x,y){
 const a=(x-goal.x)*goal.side,b=y-goal.y,d=goal.depth,m=goal.halfMouth;
 const rear=Math.hypot(a-d,b-Math.max(-m,Math.min(m,b)));
 const side=Math.hypot(a-Math.max(0,Math.min(d,a)),Math.abs(b)-m);
 return Math.min(rear,side);
}
function crossesNetWall(goal,from,x,y,r){
 if(!from||Math.hypot(x-from.x,y-from.y)>80)return false;
 const a=(from.x-goal.x)*goal.side,b=from.y-goal.y,c=(x-goal.x)*goal.side,d=y-goal.y;
 const cross=(start,end,fixed,alongStart,alongEnd,lo,hi)=>{
  // When starting precisely on a wall, allow escape to either open side.
  if((start-fixed)*(end-fixed)>=0)return false;
  const u=(fixed-start)/(end-start),k=alongStart+(alongEnd-alongStart)*u;
  return k>=lo-r-2&&k<=hi+r+2;
 };
 return cross(a,c,goal.depth,b,d,-goal.halfMouth,goal.halfMouth)||
  cross(b,d,goal.halfMouth,a,c,0,goal.depth)||cross(b,d,-goal.halfMouth,a,c,0,goal.depth);
}
function netBlocked(rink,x,y,r,from=null){
 for(const goal of rink.nets){if(goal.fallenAt!==null)continue;
  if(crossesNetWall(goal,from,x,y,r))return true;
  if(Math.abs(x-goal.x)>goal.depth+r+4||Math.abs(y-goal.y)>goal.halfMouth+r+4)continue;
  const distance=netWallDistance(goal,x,y);if(distance>=r+2)continue;
  // If a net was set up on an actor, always allow an escape away from its
  // nearest wall. Entering or moving deeper into the frame stays blocked.
  if(from&&netWallDistance(goal,from.x,from.y)<r+2&&distance>netWallDistance(goal,from.x,from.y)+.001)continue;
  return true;
 }
 return false;
}
export function hockeyNetBlocked(g,x,y,radius=7,height=0,from=null){
 if(height>=22||from?.underWildIce||from?.swimming)return false;
 const rink=hockeyState(g)?.rink;
 return !!(rink&&tFor(g).time<rink.until&&netBlocked(rink,x,y,radius,from));
}
// Match the equipment painter's exact rendered blade rather than the
// much longer melee attack sector. The puck contacts the taped toe, not
// the player's body. Compute poses only for eligible nearby skaters.
export function hockeyBladeFootprint(p,time=0){
 const {heel,toe}=playerHockeyBladeWorld(p,time,43*growthScale(p)*shrinkingScale(p)*championPower(p));
 const dx=toe.x-heel.x,dy=toe.y-heel.y,n=Math.hypot(dx,dy)||1;
 // The rim of the rubber disc touches the end of the blade.
 const anchor={x:toe.x+dx/n*3,y:toe.y+dy/n*3};
 return {heel,toe,anchor};
}
const bladeRadius=8,stealGrace=.27;
function distanceToSegment(x,y,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,dd=dx*dx+dy*dy;
 const f=dd?Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/dd)):0;
 return Math.hypot(x-(a.x+f*dx),y-(a.y+f*dy));
}
function contactDistance(x,y,b,swept=true){
 let d=Math.min(distanceToSegment(x,y,b.heel,b.toe),dist({x,y},b.anchor));
 if(swept&&b.previous){
  d=Math.min(d,distanceToSegment(x,y,b.previous.heel,b.heel),distanceToSegment(x,y,b.previous.toe,b.toe),distanceToSegment(x,y,b.previous.anchor,b.anchor));
 }
 return d;
}
function sampleBlades(g,s,dt,puck){
 const out=[],live=new Set();
 for(const p of g.players||[]){
  if(!onFoot(p)||!stickIds.has(p.equipment?.hand1)||p.attack>0||p.ui||dist(p,puck)>130*growthScale(p)||!nativeIceAt(tFor(g),p.x,p.y))continue;
  live.add(p.id);
  const old=s.bladeSamples.get(p.id),geometry=hockeyBladeFootprint(p,g.time||0),moved=old?dist(old.actor,p):Infinity;
  const previous=moved<45?old:null,dx=previous?geometry.anchor.x-previous.anchor.x:0,dy=previous?geometry.anchor.y-previous.anchor.y:0,m=Math.hypot(dx,dy),scale=previous&&dt>0?Math.min(1/dt,200/Math.max(m,.001)):0;
  const blade={p,...geometry,previous,vx:dx*scale,vy:dy*scale};
  s.bladeSamples.set(p.id,{...geometry,actor:{x:p.x,y:p.y}});out.push(blade);
 }
 for(const id of s.bladeSamples.keys())if(!live.has(id))s.bladeSamples.delete(id);
 return out;
}
function blockedPuck(g,s,from,x,y){
 return !!((s.rink&&netBlocked(s.rink,x,y,HOCKEY_PUCK_RADIUS,from))||g.blocked?.(x,y,HOCKEY_PUCK_RADIUS,false,true,false,0));
}
// Validate short swept segments before attachment or transfer. Keeps even
// fast turns/steals from snapping a puck across the back of a net or hole.
function attachmentRoute(g,s,from,to,allowGoal=false){
 const length=dist(from,to);if(length>65)return {ok:false};
 const steps=Math.max(1,Math.ceil(length/4)),t=tFor(g);let previous=from;
 for(let i=1;i<=steps;i++){
  const x=from.x+(to.x-from.x)*i/steps,y=from.y+(to.y-from.y)*i/steps;
  if(blockedPuck(g,s,previous,x,y)||!nativeIceAt(t,x,y))return {ok:false};
  const goal=allowGoal&&s.rink&&goalHit(s.rink,previous,x,y);
  if(goal)return {ok:true,goal};
  previous={x,y};
 }
 return {ok:true};
}
function releasePuck(puck,time,id=puck.holderId,stop=false){
 puck.stealBlockId=null;puck.holderId=null;puck.releasedBy=id;puck.releasedAt=time;
 if(stop)puck.vx=puck.vy=0;
}
function takePuck(puck,b,time){
 puck.holderId=b.p.id;puck.lastTouch=b.p.id;puck.heldAt=time;puck.x=b.anchor.x;puck.y=b.anchor.y;
 puck.vx=b.vx;puck.vy=b.vy;
}
function bestContact(g,s,puck,blades,t,x=puck.x,y=puck.y){
 let best=null,score=Infinity;
 for(const b of blades){
  if(puck.holderId===b.p.id||puck.stealBlockId===b.p.id||puck.releasedBy===b.p.id&&t-(puck.releasedAt??-Infinity)<.28||puck.priorHolder===b.p.id&&t-(puck.strikeAt??-Infinity)<.16)continue;
  // A contested pickup needs actual blade contact; a temporary grace period
  // prevents two touching blades from transferring ownership every frame.
  if(puck.holderId!=null&&t-(puck.heldAt??-Infinity)<stealGrace)continue;
  const d=contactDistance(x,y,b);if(d>bladeRadius)continue;
  if(puck.holderId!=null){
   const old=b.previous?contactDistance(x,y,b.previous,false):Infinity;
   const approach=Math.hypot(b.vx-puck.vx,b.vy-puck.vy);
   if(old<=bladeRadius&&approach<6)continue;
  }
  if(!attachmentRoute(g,s,{x,y},b.anchor).ok)continue;
  if(d<score-1e-5||Math.abs(d-score)<1e-5&&String(b.p.id)<String(best?.p.id)){
   best=b;score=d;
  }
 }
 return best;
}
function wetPuck(g,x,y){if(wildIceSurfaceProtectedAt(tFor(g),x,y))return false;const wet=wildIceMeltDepthAt(tFor(g),x,y)||waterAt(g,x,y);return wet==='water'||wet==='shallow';}
function recover(g,s,puck,goal){
 if(goal){
  s.rink.goals[goal.side>0?0:1]++;goal.scoredAt=tFor(g).time;
  g.onSound?.('hockeyGoal',goal);
 }else{emitGameplayFx(g,'splash',puck,{particle:'jump-splash',life:.45,scale:.15,waterImpact:.27});g.onSound?.('splash',puck);}
 s.puck=null;s.respawnAt=s.rink&&(goal||puck.rinkOwned!==false)?tFor(g).time+.7:null;
}
export function tickHockeyRink(g,dt){
 const t=tFor(g),s=t&&states.get(t);if(!s)return;expire(g,s);if(!surface(g)||s.lastTick===t.time)return;s.lastTick=t.time;
 if(s.rink)for(const goal of s.rink.nets)if(goal.fallenAt===null){const supports=[[-0,-goal.halfMouth],[0,goal.halfMouth],[goal.depth,-goal.halfMouth],[goal.depth,goal.halfMouth]];const failed=supports.find(([dx,dy])=>!nativeIceAt(t,goal.x+goal.side*dx,goal.y+dy));if(failed){goal.fallenAt=t.time;goal.fallSide=failed[1]<0?-1:1;const loc={x:goal.x+goal.side*failed[0],y:goal.y+failed[1]};emitGameplayFx(g,'splash',loc,{particle:'jump-splash',life:.7,scale:.3,waterImpact:.6});g.onSound?.('splash',loc);}}
 if(!s.puck){if(s.rink&&s.respawnAt!=null&&t.time>=s.respawnAt)resetPuck(g,s,HOCKEY_CENTER);return;}
 const puck=s.puck,time=t.time,blades=sampleBlades(g,s,dt,puck);
 if(puck.stealBlockId!=null){const blockedBlade=blades.find(b=>b.p.id===puck.stealBlockId);if(!blockedBlade||contactDistance(puck.x,puck.y,blockedBlade,false)>14)puck.stealBlockId=null;}
 puck.trail=(puck.trail||[]).filter(q=>time-q.at<.28);
 if(Math.hypot(puck.vx,puck.vy)>20&&time-(puck.trailSample??-Infinity)>=.045){puck.trailSample=time;puck.trail.push({x:puck.x,y:puck.y,at:time});if(puck.trail.length>7)puck.trail.shift();}
 if(wetPuck(g,puck.x,puck.y)){recover(g,s,puck,null);return;}
 if(puck.holderId!=null){
  const holder=blades.find(b=>b.p.id===puck.holderId);
  if(holder){
   // An opposing blade may intercept either the puck's old position or the
   // path it occupies during this step, before updating the holder anchor.
   const old={x:puck.x,y:puck.y},route=attachmentRoute(g,s,puck,holder.anchor,true);
   if(route.ok){
    const opponent=bestContact(g,s,puck,blades,time)||bestContact(g,s,puck,blades,time,holder.anchor.x,holder.anchor.y);
    if(opponent){const prior=puck.holderId;takePuck(puck,opponent,time);puck.releasedBy=prior;puck.releasedAt=time;puck.stealBlockId=prior;return;}
    if(route.goal){recover(g,s,puck,route.goal);return;}
    puck.x=holder.anchor.x;puck.y=holder.anchor.y;
    const v=dt>0?Math.min(1/dt,200/Math.max(.001,dist(old,puck))):0;
    puck.vx=(puck.x-old.x)*v;puck.vy=(puck.y-old.y)*v;
    return;
   }
   releasePuck(puck,time,puck.holderId,true);
  }else releasePuck(puck,time);
 }
 const caught=bestContact(g,s,puck,blades,time);
 if(caught){takePuck(puck,caught,time);return;}
 if(!puck.vx&&!puck.vy)return;
 const steps=Math.max(1,Math.min(18,Math.ceil(dt/.01))),step=Math.min(.18,dt)/steps;
 const blocked=(x,y)=>blockedPuck(g,s,puck,x,y);
 for(let i=0;i<steps;i++){
  const nx=puck.x+puck.vx*step,ny=puck.y+puck.vy*step;
  const goal=s.rink&&goalHit(s.rink,puck,nx,ny);if(goal&&!blocked(nx,ny)){recover(g,s,puck,goal);return;}
  if(wetPuck(g,nx,ny)){puck.x=nx;puck.y=ny;recover(g,s,puck,null);return;}
  if(blocked(nx,puck.y))puck.vx*=-.68;else puck.x=nx;
  if(blocked(puck.x,ny))puck.vy*=-.68;else puck.y=ny;
  const catcher=bestContact(g,s,puck,blades,time);
  if(catcher){takePuck(puck,catcher,time);return;}
  const slowing=Math.max(0,1-Math.hypot(puck.vx,puck.vy)/55);
  const drag=Math.exp(-(nativeIceAt(t,puck.x,puck.y)?.22+.35*slowing:2.7)*step);puck.vx*=drag;puck.vy*=drag;
 }
 if(Math.hypot(puck.vx,puck.vy)<7)puck.vx=puck.vy=0;
}
export function hydrateHockeyChestLegacy(g){
 const t=tFor(g),old=(g.scenery||[]).find(o=>o.id===HOCKEY_CHEST_PROP_ID);
 if(!t||!old||(!old.used&&!old.loot))return;
 const data=t.wildExploration??={opened:new Set(),discovered:new Set(),nextCheck:0},boxes=data.chests??={};
 boxes[HOCKEY_CHEST.id]??={x:HOCKEY_CHEST.x,y:HOCKEY_CHEST.y,loot:structuredClone(old.loot||[]),originalUsed:!!old.used};
}
export function drawHockeyRinkGround(c,g,bounds){
 const s=hockeyState(g),r=s?.rink,b=HOCKEY_BOUNDS,t=tFor(g);if(!r||t.time>=r.until||bounds.right<b.left||bounds.left>b.right||bounds.bottom<b.top||bounds.top>b.bottom)return;
 if(!r.baseClip){
  const path=new Path2D();let count=0;
  for(let y=Math.floor(b.top/16)*16;y<b.bottom+16;y+=16)for(let x=Math.floor(b.left/16)*16;x<b.right+16;x+=16)if(nativeWildIceDepthAt(t,x+8,y+8)){path.rect(x,y,16,16);count++;}
  if(count<1000)return;r.baseClip=path;
 }
 const clip=new Path2D();clip.rect(b.left-8,b.top-8,b.right-b.left+16,b.bottom-b.top+16);
 for(const p of wildIceRenderPatches(t,b))if(p.open)clip.rect(p.x,p.y,p.size,p.size);
 c.save();c.clip(r.baseClip);c.clip(clip,'evenodd');
 const x=HOCKEY_CENTER.x,y=HOCKEY_CENTER.y;
 c.lineWidth=2;c.strokeStyle='#5f90a6';c.globalAlpha=.72;
 c.beginPath();c.roundRect(b.left,b.top,b.right-b.left,b.bottom-b.top,25);c.stroke();
 c.strokeStyle='#a35b69';c.beginPath();c.moveTo(x,b.top);c.lineTo(x,b.bottom);c.stroke();
 c.strokeStyle='#5f90a6';c.beginPath();c.arc(x,y,65,0,Math.PI*2);c.stroke();
 c.fillStyle='#a35b69';c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fill();
 for(const goal of r.nets){if(goal.fallenAt!==null)continue;c.strokeStyle='#a35b69';c.beginPath();c.moveTo(goal.x,goal.y-goal.halfMouth-9);c.lineTo(goal.x,goal.y+goal.halfMouth+9);c.stroke();}
 c.restore();
}
export function hockeyDrawables(g,visible){
 if(!surface(g))return[];
 const s=hockeyState(g),out=[];
 if(visible(HOCKEY_COACH,54))out.push({hockeyCoach:HOCKEY_COACH,depth:HOCKEY_COACH.y});
 if(s?.rink&&tFor(g).time<s.rink.until)for(const goal of s.rink.nets)if(visible(goal,65)&&(goal.fallenAt===null||tFor(g).time-goal.fallenAt<.85))out.push({hockeyNet:{...goal,now:tFor(g).time,sink:goal.fallenAt===null?0:Math.min(1,(tFor(g).time-goal.fallenAt)/.85)},depth:goal.y+goal.halfMouth});
 if(s?.puck&&visible(s.puck,55))out.push({hockeyPuck:{...s.puck,now:tFor(g).time},depth:s.puck.y+2});
 return out;
}
// 2px pearl-white woven net on red steel frame, fixed E/W side profile;
// contact shadows ground the posts, with clear unpainted mouth.
export function drawHockeyNet(c,goal){
 c.save();if(goal.sink){c.globalAlpha*=Math.max(0,1-goal.sink);c.translate(goal.x,goal.y+14*goal.sink);c.rotate((goal.fallSide||1)*.5*goal.sink);c.translate(-goal.x,-goal.y);}
 const {x,y,side,halfMouth:m,depth:d}=goal,pt=(dx,dy)=>({x:x+side*dx,y:y+dy}),line=(a,b,col,w=1)=>pixelLine(c,a,b,col,w);
 const a=pt(0,-m),b=pt(0,m),j=pt(d,-m),k=pt(d,m),at=pt(0,-m-22),bt=pt(0,m-22),jt=pt(d,-m-15),kt=pt(d,m-15);
 pixelPolygon(c,[a,j,k,b],'rgba(37,66,86,.14)');
 // Reuse the same short flicker as the lobby fireplace, behind the mesh.
 // This is celebratory light only, never environmental fire or heat.
 const age=(goal.now??0)-goal.scoredAt;
 if(!goal.sink&&age>=0&&age<1.2){
  const fade=Math.max(0,1-age/1.2);
  c.save();c.globalAlpha*=fade;
  pixelPolygon(c,[a,j,k,b],'rgba(255,203,111,.22)');
  c.translate(x+side*d*.54,y);c.scale(.62,.67);
  drawFlooFlame(c,age,false);c.restore();
 }
 pixelPolygon(c,[j,jt,kt,k],'rgba(59,84,98,.28)');
 pixelPolygon(c,[at,jt,kt,bt],'rgba(109,139,147,.24)');
 for(let i=-m;i<=m;i+=5)line(pt(0,i-22),pt(d,i-15),'#d6e2df');
 for(let i=4;i<d;i+=5)line(pt(i,-m-22+7*i/d),pt(i,m-22+7*i/d),'#a7bdc0');
 for(let i=-m;i<=m;i+=5)line(pt(d,i),pt(d,i-15),'#d5e3df');
 for(let h=0;h<=15;h+=5)line(pt(d,-m-h),pt(d,m-h),'#8fa6ab');
 for(const q of [-m,m]){pixelPolygon(c,[pt(0,q),pt(d,q),pt(d,q-15),pt(0,q-22)],'rgba(162,189,193,.32)');for(let i=4;i<d;i+=5)line(pt(i,q),pt(i,q-22+7*i/d),'#d6e2df');for(let h=4;h<18;h+=5)line(pt(0,q-h),pt(d,q-h*.68),'#b0c3c3');}
 for(const [p,q] of [[a,at],[b,bt],[at,bt],[at,jt],[bt,kt],[jt,kt],[j,jt],[k,kt],[j,k]]){line(p,q,'#742c3a',4);line({x:p.x,y:p.y-1},{x:q.x,y:q.y-1},'#d26065',2);}
 c.restore();
}
export function drawHockeyPuck(c,puck){
 const x=Math.round(puck.x),y=Math.round(puck.y);
 for(const q of puck.trail||[]){const remaining=Math.max(0,1-(puck.now-q.at)/.28);if(!remaining)continue;c.fillStyle='rgba(226,242,241,'+(.38*remaining)+')';c.fillRect(Math.round(q.x)-2,Math.round(q.y),4,2);c.fillStyle='rgba(73,123,151,'+(.14*remaining)+')';c.fillRect(Math.round(q.x)-1,Math.round(q.y)+2,3,1);}
 // A horizontal rubber cylinder: shallow ellipse on the ground plane,
 // slightly visible near-facing black side, subtle rim and contact shadow.
 const row=(dx,dy,w,color)=>{c.fillStyle=color;c.fillRect(x+dx,y+dy,w,1);};
 row(-5,2,11,'rgba(24,47,61,.19)');row(-6,3,13,'rgba(24,47,61,.22)');row(-4,4,9,'rgba(24,47,61,.12)');
 row(-4,-4,9,'#17232e');row(-6,-3,13,'#17232e');row(-6,-2,13,'#17232e');
 row(-6,-1,13,'#17232e');row(-6,0,13,'#17232e');row(-5,1,11,'#17232e');row(-4,2,9,'#17232e');
 row(-4,-3,9,'#647583');row(-5,-2,11,'#424e59');row(-5,-1,11,'#394550');
 row(-4,0,9,'#313d47');row(-4,1,9,'#202c36');row(-3,-3,5,'#9ba8ad');
}

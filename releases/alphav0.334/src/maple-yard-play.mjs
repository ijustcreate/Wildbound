import {LEFT_NEIGHBOR_BALL_KEY} from './maple-yard-layout.mjs';
import {mapleWestActive} from './car-time.mjs';
import {yardBroken} from './maple-court.mjs';
import {give} from './items.mjs';
import {lots,onCourt} from './maple-court.mjs';
import {expeditionRoom,expeditionReality} from './expedition-player-layers.mjs';
import {initializeYardParking,rememberYardRide,updateYardRidePosition,rideTransferred,transferRememberedRides} from './yard-ride-parking.mjs';
import {scooterRiderGeometry} from './scooter-rider-pose.mjs';
import {startJump,releaseJump,tickJump} from './jumping.mjs';
import {bicycleRiderGeometry,bicycleWheelContact} from './bicycle-rider-pose.mjs';
import {playerModelFor,playerProjector,facingIndex} from './player-motion.mjs';
import {championPower} from './arena-drink-state.mjs';
import {shrinkingScale} from './shrinking-candy.mjs';
import {growthScale} from './strange-mushroom.mjs';
import {tickYardTireTracks} from './car-tire-tracks.mjs';

// Ride ownership is transient; parking is durable per expedition scene.
const sessions=new WeakMap();
const stateOf=g=>g.trainTest?.finalGame??g;
const authored=()=>lots.flatMap(l=>l.props);
function rideScene(g,p=null){
 const t=g.trainTest;
 if(!t?.finalGame||expeditionRoom(g,p)||expeditionReality(g,p))return null;
 if(t.finalGame.neighborhood&&!t.finalGame.opened)return (p?.mapleWest??t.finalGame.western)?null:'court';
 return 'wild';
}
function session(g){
 const key=stateOf(g);
 if(!sessions.has(key)){
  const source=authored(),records=initializeYardParking(key,source),byId=new Map(source.map(f=>[f.yardKey,f]));
  sessions.set(key,{users:new Map(),courtParked:new Map(records.court.map(r=>[byId.get(r.rideId),r])),
   wildParked:new Map(records.wild.map(r=>[r,r])),used:new Map()});
 }
 return sessions.get(key);
}
const parkMap=(s,scene)=>scene==='court'?s.courtParked:scene==='wild'?s.wildParked:null;
const emptyParking=new Map();
export const activity=(g,p)=>sessions.get(stateOf(g))?.users.get(p);
export const hasYardActivity=(g,p)=>!!activity(g,p);
export function visibleYardActivity(g,p){const job=activity(g,p);return job&&(!mobile(job)||rideScene(g,p)===job.scene)?job:null;}
export const ridingBicycle=(g,p)=>activity(g,p)?.action==='ride';
export const ridingWheeledYard=(g,p)=>['ride','scoot'].includes(activity(g,p)?.action);
// Expose only genuine active radios; no background music outside a live
// interaction or across the alternate western era.
export function yardRadioSources(g){
 if(!onCourt(g.trainTest))return [];
 const live=sessions.get(g.trainTest.finalGame);if(!live)return [];
 const rows=[];
 for(const [p,s] of live.users)if(s.action==='radio'&&g.players.includes(p)&&p.hp>0&&!p.room&&!p.wildLandsRoom&&!p.nothingDesktop&&!p.vehicleId&&!p.broomMount&&!p.stun&&!p.frozen&&!mapleWestActive(g,p)&&!yardBroken(g,s.f)){
  rows.push({activity:s,x:s.f.cx,y:s.f.cy});
 }
 return rows;
}
export function borrower(g,f){
 for(const [p,s] of sessions.get(stateOf(g))?.users||[])if(s.f===f&&p.hp>0&&g.players.includes(p))return s;
}
export function parking(g){
 const map=parkMap(session(g),rideScene(g));
 if(!map)return emptyParking;
 for(const [f] of map)if(yardBroken(g,f))map.delete(f);
 return map;
}
export const yardRideAway=(g,f)=>rideTransferred(stateOf(g),f)||parking(g).has(f)||!!borrower(g,f);
export function transferYardRides(g,inside){
 const state=stateOf(g),s=session(g),changed=!!state.courtRides?.length||[...s.users.values()].some(mobile);
 // Active riders park at the last legal point before the physical map
 // changes. Only bikes actually inside the homestead travel with it.
 // Rides left elsewhere stay in Maple's saved scene, not duplicated here.
 for(const [p,job] of [...s.users])if(mobile(job))stop(g,p,{persist:false});
 transferRememberedRides(state,inside);sessions.delete(state);
 if(changed)g.persist?.();
}
export function wildRideTarget(g,p){
 const t=g.trainTest;
 if(rideScene(g,p)!=='wild'||!t.finalGame?.homeRides?.length||p.ui||p.room||p.hp<=0||p.vehicleId||p.broomMount||p.trainRide||p.pirateRide||p.swimming||p.jumpHeight>0)return;
 if(activity(g,p))return {label:'DISMOUNT'};
 let best=32,target;
 for(const [yard,d] of parking(g)){
  const distance=dist(p,d.x,d.y);
  if(distance<best){best=distance;target={yard,label:actions[yard.kind][1]};}
 }
 return target;
}
const actions={
 bike:['ride','RIDE BIKE'],repair:['ride','BORROW BIKE'],scooter:['scoot','RIDE SCOOTER'],
 pingpong:['rally','PLAY PING PONG'],grill:['grill','LIGHT BARBECUE'],oven:['bake','BAKE BREAD'],
 picnic:['picnic','HAVE A PICNIC','Strawberry sandwiches!'],ball:['bounce','BOUNCE BALL'],
 sand:['dig','BUILD SANDCASTLE'],cooler:['picnic','GET A DRINK','Ice-cold lemonade!'],
 tools:['repair','TUNE BIKE','The chain runs smoothly.'],radio:['radio','PLAY RADIO'],
 roses:['water','WATER ROSES'],tea:['picnic','DRINK TEA','A cup of rose tea.'],
 mint:['water','WATER MINT'],herbs:['water','WATER HERBS'],lilies:['water','WATER LILIES'],
 lemon:['pick','PICK LEMON','You picked a ripe lemon.'],chalk:['hop','HOPSCOTCH'],
 desk:['write','WRITE A NOTE','You left a thank-you note for Moe.'],
 books:['read','READ A BOOK','Chapter one. The Mystery of the Missing Mitt.'],
 dough:['knead','KNEAD DOUGH','The dough is ready for the oven.'],
 feeder:['feed','FEED BIRDS'],bath:['fill','FILL BIRDBATH','The birds have fresh water.']
};
const dist=(p,x,y)=>Math.hypot(p.x-x,p.y-y);
const mobile=s=>s.action==='ride'||s.action==='scoot';
const cooking=s=>s.action==='grill'||s.action==='bake';
const GRILL_TIME=1.5,GRILL_COUNT=3;
const SAND_WORK_TIME=2.4;
export function sandcastleStage(g,f){
 const n=g.trainTest?.finalGame?.sandcastles?.[f?.yardKey];
 return f?.kind==='sand'&&!yardBroken(g,f)&&Number.isInteger(n)&&n>=1&&n<=3?n:0;
}
function sandcastleLabel(g,f){return ['BUILD SANDCASTLE','MAKE IT BETTER','MAKE IT BETTER','DESTROY SANDCASTLE'][sandcastleStage(g,f)];}
function sandWorkLabel(s){return s.sandFrom===3?'DESTROYING…':s.sandFrom===0?'BUILDING…':'IMPROVING…';}
function completeSandcastle(g,p,s){
 const st=g.trainTest.finalGame,from=sandcastleStage(g,s.f);
 if(from!==s.sandFrom||yardBroken(g,s.f))return stop(g,p);
 const to=from===3?0:from+1;
 if(to)(st.sandcastles??={})[s.f.yardKey]=to;
 else if(st.sandcastles)delete st.sandcastles[s.f.yardKey];
 g.message(['The sandbox is bare again.','A little sandcastle!','Your sandcastle has more towers.','Your sandcastle has a keep, flag and moat!'][to]);
 g.onSound?.('dig',{x:s.f.cx,y:s.f.cy});
 stop(g,p);g.persist?.();
}
// An actual grill owns its batch, not the current player session. finalGame
// is already checkpointed as part of the expedition; no profile reward ledger.
function grillRecord(g,f,create=false){
 const st=g.trainTest?.finalGame;
 if(!st||f?.kind!=='grill'||!f.yardKey||yardBroken(g,f))return null;
 const b=st.grillBatches?.[f.yardKey];
 if(b&&Number.isInteger(b.remaining)&&b.remaining>0&&b.remaining<=GRILL_COUNT&&Number.isFinite(b.age)&&b.age>=0&&typeof b.flipped==='boolean')return b;
 if(!create)return null;
 return (st.grillBatches??={})[f.yardKey]={remaining:GRILL_COUNT,age:0,flipped:false};
}
export function grillPresentation(g,f){
 const b=grillRecord(g,f);
 return b?{remaining:b.remaining,age:b.age,flipped:b.flipped,ready:b.flipped&&b.age>=GRILL_TIME}:null;
}
function grillLabel(g,f,active){
 const b=grillPresentation(g,f);
 if(!b)return 'LIGHT BARBECUE';
 if(b.ready)return 'TAKE HAMBURGER · '+b.remaining+' LEFT';
 if(!b.flipped&&b.age>=GRILL_TIME)return 'FLIP BURGERS';
 return active?'COOKING…':'TEND BARBECUE';
}
function syncGrillSession(s,b){s.age=b.age;s.flipped=b.flipped;s.remaining=b.remaining;}
function takeGrillBurger(g,p,s,b){
 if(!b.flipped||b.age<GRILL_TIME||b.remaining<=0)return false;
 if(!give(p.inventory,'maple_hamburger')){g.message('Make space in your backpack, then take the burger.');return false;}
 b.remaining--;syncGrillSession(s,b);
 g.message('Smoky backyard hamburger added to your backpack!'+(b.remaining?' '+b.remaining+' left.':''));
 if(!b.remaining){delete g.trainTest.finalGame.grillBatches[s.f.yardKey];stop(g,p);}
 g.persist?.();return true;
}
export function yardTarget(g,p,actors){
 const s=activity(g,p);
 if(s){
  let label='STOP';
  if(mobile(s))label='DISMOUNT';
  if(s.action==='rally')label=(s.dir===1&&s.phase>.6?'HIT! ':'SWING ')+s.you+'–'+s.them;
  if(s.action==='dig')label=sandWorkLabel(s);
  if(s.action==='grill')label=grillLabel(g,s.f,true);
  else if(cooking(s))label=s.age<1.5?'COOKING…':'EAT';
  return {yard:s.f,label};
 }
 const parked=parking(g);
 let best=32,target;
 for(const l of lots)for(const f of l.props){
  if(f.yardKey===LEFT_NEIGHBOR_BALL_KEY||yardBroken(g,f)||!actions[f.kind]||borrower(g,f)||rideTransferred(stateOf(g),f))continue;
  const dock=parked.get(f);
  const child=f.kind==='bike'&&actors.find(a=>a.yardUse?.f===f);
  const x=dock?.x??(child?child.x:f.cx),y=dock?.y??(child?child.y:f.cy);
  const dx=Math.max(0,Math.abs(p.x-x)-(dock?0:f.w/2));
  const dy=f.kind==='chalk'?Math.max(y-p.y,p.y-y-60,0):Math.max(0,Math.abs(p.y-y)-(dock?0:f.h/2));
  const d=Math.hypot(dx,dy);
  if(d>=best)continue;
  if(f.kind==='pingpong'&&Math.abs(p.x-x)<50)continue;
  if(!dock&&(p.x<l.left||p.x>l.right||p.y<l.top||p.y>l.bottom))continue;
  best=d;target={yard:f,label:f.kind==='grill'?grillLabel(g,f,false):f.kind==='sand'?sandcastleLabel(g,f):actions[f.kind][1]};
 }
 return target;
}
function resetRideTracks(g,p){delete p.trackImpulse;p.trackPosition={x:p.x,y:p.y,wildSnow:!!g.trainTest?.design.wildLands};}
function stop(g,p,{persist=true}={}){
 const s=session(g),job=s.users.get(p);
 if(job&&mobile(job)){
  // Last valid ground position is recorded continuously. A room/realm
  // jump, KO, or disconnect must not carry the bike to a different map.
  const map=parkMap(s,job.scene);
  if(job.record&&map)map.set(job.f,job.record);
  resetRideTracks(g,p);
 }
 s.users.delete(p);
 Object.assign(p,{moving:false,walking:false,moveSpeed:0});
 if(job&&mobile(job)&&persist)g.persist?.();
}
function invalidRide(g,p,s){
 return p.hp<=0||!g.players.includes(p)||p.room||p.vehicleId||p.broomMount||p.wingHover||p.trainRide||p.pirateRide||p.swimming||p.stun>0||p.frozen>0||rideScene(g,p)!==s.scene;
}
// Called outside per-player/tile partition updates, so a portal, KO or
// disconnected owner is recovered even if their normal movement tick skips.
export function reconcileYardRides(g){
 const s=sessions.get(stateOf(g));if(!s?.users.size)return;
 let parked=false;
 for(const [p,job] of [...s.users])if(mobile(job)&&invalidRide(g,p,job)){stop(g,p,{persist:false});parked=true;}
 if(parked)g.persist?.();
}
function snack(g,p,s,text){
 const used=session(g).used;
 let timers=used.get(p);
 if(!timers)used.set(p,timers=new Map());
 const heal=g.time>=(timers.get(s.f)??0)?Math.min(cooking(s)?25:8,p.maxHp-p.hp):0;
 if(heal>0){p.hp+=heal;timers.set(s.f,g.time+60);}
 g.message(text+(heal>0?'  +'+heal+' HP':''));
}
export function beginYard(g,p,f,actors){
 if(f.yardKey===LEFT_NEIGHBOR_BALL_KEY||yardBroken(g,f)||borrower(g,f)||activity(g,p))return false;
 if(onCourt(g.trainTest)&&rideTransferred(stateOf(g),f))return false;
 const [action]=actions[f.kind];
 const s={action,f,age:0,spin:0};
 const newGrill=action==='grill'&&!grillRecord(g,f);
 const grill=action==='grill'?grillRecord(g,f,true):null;
 if(action==='grill'&&!grill)return false;
 if(grill)syncGrillSession(s,grill);
 if(action==='dig')s.sandFrom=sandcastleStage(g,f);
 if(action==='rally'){
  const side=p.x<f.cx?-1:1;
  const x=f.cx+side*72;
  if(g.blocked?.(x,f.cy,8)){g.message('That end of the table is blocked.');return true;}
  const opponent=actors.find(a=>a.yardUse?.f===f&&(a.x-f.cx)*side<0);
  Object.assign(s,{side,opponent:opponent?.name,you:0,them:0,phase:0,dir:-1,hits:0,from:0,to:0});
  Object.assign(p,{x,y:f.cy,faceX:-side,faceY:0});
  g.message((s.opponent??'Solo practice')+' · Move up or down and use Interact as the ball arrives. First to 3. Jump to leave.');
 }else if(action==='hop'){
  s.direction=p.y<f.cy+30?1:-1;
  if(Math.abs(p.x-f.cx)>20||Math.abs(p.y-f.cy-30)>32){g.message('Step onto the chalk squares first.');return true;}
  p.faceX=0;p.faceY=s.direction;
 }else if(mobile(s)){
  s.scene=rideScene(g,p);
  if(!s.scene)return false;
  // Resolve the existing canonical record before removing the parked view.
  // A save while mounted records this exact vehicle as parked on reload.
  session(g);s.record=rememberYardRide(stateOf(g),s.scene,f,p);
  if(!s.record)return false;
  parkMap(session(g),s.scene)?.delete(f);
  resetRideTracks(g,p);
  if(action==='scoot')Object.assign(s,{vx:0,vy:0,speed:0,throttle:0,kickBlend:0,safeX:p.x,safeY:p.y});
  if(action==='ride')s.distance=0;
  g.message((action==='scoot'?'Steer and coast with movement. Jump to hop aboard. Interact to park.':'Steer with movement. Interact to park.')+(onCourt(g.trainTest)?' Park anywhere; your ride stays where you leave it.':''));
 }else{
  const dx=f.cx-p.x,dy=f.cy-p.y,len=Math.hypot(dx,dy)||1;
  Object.assign(p,{faceX:dx/len,faceY:dy/len});
  if(cooking(s))g.message(action==='grill'?'Wait for the prompt, then flip and serve.':'Wait for the loaf to brown, then take it out.');
  if(action==='dig'){g.message(sandWorkLabel(s));g.onSound?.('dig',{x:f.cx,y:f.cy});}
 }
 Object.assign(p,{moving:false,walking:false,moveSpeed:0,dashTime:0,charge:0,blocking:false,bowAiming:false});
 session(g).users.set(p,s);
 if(newGrill)g.persist?.();
 // A ready batch remains collectible after leaving/rejoining. The Take
 // prompt actually grants one burger on that interaction, not a second click.
 if(grill?.flipped&&grill.age>=GRILL_TIME)takeGrillBurger(g,p,s,grill);
 if(mobile(s))g.persist?.();
 return true;
}
function drive(g,p,s,input,dt,blocked){
 const x=input.x||0,y=input.y||0,n=Math.hypot(x,y);
 const speed=s.action==='ride'?185:144;
 const length=n>.14?Math.min(1,n)*speed*dt:0;
 const startX=p.x,startY=p.y;
 if(length){
  p.faceX=x/n;p.faceY=y/n;
  for(let left=length;left>0;left-=3){
   const step=Math.min(left,3),nx=p.x+step*p.faceX,ny=p.y+step*p.faceY;
   if(!blocked(nx,p.y))p.x=nx;
   if(!blocked(p.x,ny))p.y=ny;
  }
 }
 const moved=dist(p,startX,startY);
 s.spin+=moved/10;p.moving=moved>.01;p.moveSpeed=moved/(dt||1);
 if(s.action==='ride'){
  s.distance=(s.distance||0)+moved;p.walking=false;
  if(moved>.01){p.faceX=(p.x-startX)/moved;p.faceY=(p.y-startY)/moved;}
  if(!(moved>.01)){tickYardTireTracks(g,p,s,null,0);return;}
  const model=playerModelFor(p),size=(p.shackBoggart?(p.boggartSize??p.size):p.size)||(p.trainPuppy?36:p.trainStudent?52:43);
  const scale=size*championPower(p)*shrinkingScale(p)*growthScale(p)/48*(model.gameplayScale??1);
  const geometry=bicycleRiderGeometry(model,p,s,facingIndex(p.faceX,p.faceY),scale);
  if(geometry)tickYardTireTracks(g,p,s,bicycleWheelContact(p,geometry,playerProjector(model)),moved);
 }
 p.step=(p.step||0)+moved/8;
}
// Scooter motion is session-local: no saved ride schema or shared rider state.
const SCOOT_SPEED=144,SCOOT_ACCEL=720,SCOOT_COAST=360;
function driveScooter(g,p,s,input,jump,dt,blocked){
 const x=input.x||0,y=input.y||0,n=Math.hypot(x,y),throttle=n>.14?Math.min(1,n):0;
 s.throttle=throttle;
 if(jump)startJump(p);
 if(!input.jump)releaseJump(p);p.jumpHeld=!!input.jump;
 const wasAir=p.jumpHeight>0;
 tickJump(p,dt,g);
 const air=p.jumpHeight>0,carry=wasAir||air;
 // Preserve takeoff speed through the hop when the player releases steering.
 // In-flight steering is deliberately gentle; ordinary ground coasting brakes.
 if(!carry||throttle){
  const tx=throttle?x/n*SCOOT_SPEED*throttle:0,ty=throttle?y/n*SCOOT_SPEED*throttle:0;
  const dx=tx-s.vx,dy=ty-s.vy,d=Math.hypot(dx,dy);
  const rate=(throttle?SCOOT_ACCEL:SCOOT_COAST)*(carry?.25:1),ratio=d>0?Math.min(1,rate*dt/d):0;
  s.vx+=dx*ratio;s.vy+=dy*ratio;
 }
 const h=p.jumpHeight||p.groundHeight||0;
 // A landing on a blocking wall is not permitted. Restore the most recent
 // legal ground position if the normal collision query now rejects contact.
 if(wasAir&&!air&&blocked(p.x,p.y,h)&&!blocked(s.safeX,s.safeY,0)){
  p.x=s.safeX;p.y=s.safeY;s.vx=s.vy=0;
 }
 const sx=p.x,sy=p.y,dist=Math.hypot(s.vx,s.vy)*dt,steps=Math.max(1,Math.ceil(dist/3));
 for(let i=0;i<steps;i++){
  const dx=s.vx*dt/steps,dy=s.vy*dt/steps;
  if(dx&&!blocked(p.x+dx,p.y,h))p.x+=dx;else if(dx)s.vx=0;
  if(dy&&!blocked(p.x,p.y+dy,h))p.y+=dy;else if(dy)s.vy=0;
  if(!blocked(p.x,p.y,0)){s.safeX=p.x;s.safeY=p.y;}
 }
 s.speed=Math.hypot(s.vx,s.vy);
 const kickTarget=!air&&s.speed>1?throttle:0;
 s.kickBlend+=(kickTarget-s.kickBlend)*Math.min(1,8*dt);
 if(s.kickBlend<.001)s.kickBlend=0;
 if(s.speed>.01){p.faceX=s.vx/s.speed;p.faceY=s.vy/s.speed;}
 else if(throttle){p.faceX=x/n;p.faceY=y/n;}
 const moved=Math.hypot(p.x-sx,p.y-sy);
 s.spin+=moved/10;p.moving=moved>.01;p.walking=false;p.moveSpeed=moved/(dt||1);p.step=(p.step||0)+moved/8;
 if(!air&&moved>.01){
  const model=playerModelFor(p),size=(p.shackBoggart?(p.boggartSize??p.size):p.size)||(p.trainPuppy?36:p.trainStudent?52:43);
  const scale=size*championPower(p)*shrinkingScale(p)*growthScale(p)/48*(model.gameplayScale??1);
  const geometry=scooterRiderGeometry(model,p,s,facingIndex(p.faceX,p.faceY));
  if(geometry)tickYardTireTracks(g,p,s,bicycleWheelContact(p,{...geometry,scale},playerProjector(model)),moved);
 }else tickYardTireTracks(g,p,s,null,0);

}
export function pongBall(s){
 const k=Math.min(1,s.phase);
 return {x:(2*k-1)*s.dir*s.side*56,y:s.from+(s.to-s.from)*k,z:Math.abs(Math.sin(k*Math.PI*2))*9};
}
function rally(g,p,s,input,use,dt,blocked){
 const {f}=s;
 const y=f.cy+Math.max(-23,Math.min(23,p.y-f.cy+(input.y||0)*100*dt));
 if(!blocked(p.x,y))p.y=y;
 s.phase+=dt*(1.18+Math.min(5,s.hits)*.08);
 if(use&&s.dir===1&&s.phase>=.67&&Math.abs(p.y-f.cy-s.to)<15)s.swing=true;
 if(s.phase<1.08)return;
 const returning=s.dir===1;
 const beaten=s.hits>=3&&Math.abs(s.to-s.from)>14||s.hits>=5;
 if(returning?!s.swing:beaten){
  if(returning)s.them++;else s.you++;
  const end=Math.max(s.you,s.them)===3;
  g.message((end?(s.you>s.them?'You win!':'Good game!'):returning?'Missed!':'Your point!')+'  '+s.you+' – '+s.them);
  if(end)return stop(g,p);
  Object.assign(s,{phase:0,dir:-1,hits:0,from:0,to:0,swing:false});return;
 }
 if(returning)s.hits++;
 s.dir*=-1;s.phase=0;s.from=s.to;s.swing=false;
 s.to=returning?Math.round((p.y-f.cy)*.88):[0,16,-16,10,-10][s.hits%5];
}

export function tickYard(g,p,input,use,jump,dt,blocked){
 const s=activity(g,p);
 if(!s)return false;
 if(yardBroken(g,s.f)){stop(g,p);return false;}
 if(mobile(s)?invalidRide(g,p,s):!onCourt(g.trainTest)||p.hp<=0||p.room||p.vehicleId||p.broomMount||p.stun>0||p.frozen>0){stop(g,p);return false;}
 s.age+=dt;
 const {f,action}=s;
 if(mobile(s)){
  if(action==='scoot'&&use&&p.jumpHeight>0)s.parkOnLanding=true;
  if((action==='ride'&&(use||jump))||(action==='scoot'&&!p.jumpHeight&&(use||s.parkOnLanding))){
   if(!p.jumpHeight&&!blocked(p.x,p.y,0))updateYardRidePosition(s.record,p);
   stop(g,p);
  }else{
   if(action==='scoot')driveScooter(g,p,s,input,jump,dt,blocked);
   else drive(g,p,s,input,dt,blocked);
   if(!p.jumpHeight&&!blocked(p.x,p.y,0))updateYardRidePosition(s.record,p);
  }
 }else if(jump){stop(g,p);}
 else if(action==='rally')rally(g,p,s,input,use,dt,blocked);
 else if(Math.hypot(input.x||0,input.y||0)>.2){stop(g,p);}
 else if(cooking(s)){
  if(action==='grill'){
   const b=grillRecord(g,f);if(!b){stop(g,p);return true;}
   const wasReady=b.flipped&&b.age>=GRILL_TIME;
   b.age=Math.min(GRILL_TIME,b.age+Math.max(0,dt));syncGrillSession(s,b);
   if(!wasReady&&b.flipped&&b.age>=GRILL_TIME)g.persist?.();
   if(use&&b.age>=GRILL_TIME){
    if(!b.flipped){b.flipped=true;b.age=0;syncGrillSession(s,b);g.message('Flipped! Let the other side brown.');g.persist?.();}
    else takeGrillBurger(g,p,s,b);
   }
  }else if(use&&s.age>=1.5){snack(g,p,s,'Freshly baked bread!');stop(g,p);}
 }else if(action==='dig'){
  if(use)stop(g,p);
  else if(s.age>=SAND_WORK_TIME)completeSandcastle(g,p,s);
 }else if(use)stop(g,p);
 else if(action==='hop'){
  const y=p.y+dt*43*s.direction;
  if(Math.abs(y-f.cy-30)>31||blocked(p.x,y))stop(g,p);
  else p.y=y;
 }else if(action==='radio'){
  // Audio owns the continuous spatial loop; the ordinary activity keeps
  // its original Interact/jump/move-to-stop behavior.
 }else if(s.age>=2.4&&action!=='bounce'&&action!=='read'&&action!=='feed'){
  const text=actions[f.kind][2];
  if(action==='picnic'||action==='pick')snack(g,p,s,text);
  else g.message(text||'Watered!');
  stop(g,p);
 }
 return true;
}

// Keep a resident on the other end of the table. The other player steps aside.
export function sharedGoal(g,goal){
 const job=goal?.yardUse;
 if(!job)return goal;
 const {f}=job,s=borrower(g,f);
 if(yardBroken(g,f))return {...goal,yardUse:null};
 if(!s&&!parking(g).has(f)&&!rideTransferred(stateOf(g),f))return goal;
 if(job.action==='rally'&&job.faceX===s.side){
  return {...goal,y:f.cy+(s.dir===-1?s.to*Math.min(1,s.phase):s.from*(1-Math.min(1,s.phase)))};
 }
 return {...goal,x:job.x,y:job.y,faceX:job.faceX,faceY:job.faceY,yardUse:null,
  ...(job.action==='rally'?{x:f.cx+job.faceX*-112,y:f.cy-30}:
     job.action==='ride'?{x:f.cx+34}:job.action==='grill'||job.action==='bake'?{x:job.x-36}:
     job.action==='repair'||job.action==='water'?{x:job.x+32}:{})};
}

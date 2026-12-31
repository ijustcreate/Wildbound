import {mapleWestActive} from './car-time.mjs';
import {yardBroken} from './maple-court.mjs';
import {give} from './items.mjs';
import {lots,onCourt} from './maple-court.mjs';
import {onHomesteadProperty} from './wild-homestead-layout.mjs';
import {startJump,releaseJump,tickJump} from './jumping.mjs';

// Equipment belongs to the current expedition, never to a saved character.
const sessions=new WeakMap();
function session(g){
 const key=g.trainTest?.finalGame??g;
 if(!sessions.has(key))sessions.set(key,{users:new Map(),parked:new Map(key.homeRides?.map(f=>[f,f])),used:new Map()});
 return sessions.get(key);
}
export const activity=(g,p)=>session(g).users.get(p);
export function borrower(g,f){
 for(const [p,s] of session(g).users)if(s.f===f&&p.hp>0&&g.players.includes(p))return s;
}
export function parking(g){
 const {parked}=session(g);
 for(const [f,d] of parked)if(yardBroken(g,f))parked.delete(f);else if(g.time>=d.until){
  if(onHomesteadProperty(g.trainTest?.design,d))delete d.until;
  else parked.delete(f);
 }
 return parked;
}
export function transferYardRides(g,inside){
 const parked=parking(g),rides=[];
 for(const [f,d] of parked)if(inside(d)){
  const {x,y,faceX,faceY}=d;
  rides.push({kind:f.kind,x,y,faceX,faceY});
 }
 g.trainTest.finalGame.homeRides=rides;
 sessions.delete(g.trainTest.finalGame);
}
export function wildRideTarget(g,p){
 const t=g.trainTest;
 if(mapleWestActive(g,p)||!t.finalGame?.homeRides?.length||t.design.activeRoom||p.ui||p.room||p.hp<=0||p.vehicleId||p.broomMount||p.trainRide||p.pirateRide||p.swimming||p.jumpHeight>0)return;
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
 pingpong:['rally','PLAY PING PONG'],grill:['grill','LIGHT BBQ'],oven:['bake','BAKE BREAD'],
 picnic:['picnic','HAVE A PICNIC','Strawberry sandwiches!'],ball:['bounce','BOUNCE BALL'],
 sand:['dig','BUILD CASTLE','Your sandcastle has a moat.'],cooler:['picnic','GET A DRINK','Ice-cold lemonade!'],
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
export function yardTarget(g,p,actors){
 const s=activity(g,p);
 if(s){
  let label='STOP';
  if(mobile(s))label='DISMOUNT';
  if(s.action==='rally')label=(s.dir===1&&s.phase>.6?'HIT! ':'SWING ')+s.you+'–'+s.them;
  if(cooking(s))label=s.age<1.5?'COOKING…':s.action==='grill'&&!s.flipped?'FLIP BURGER':s.action==='grill'?'TAKE HAMBURGER':'EAT';
  return {yard:s.f,label};
 }
 const parked=parking(g);
 let best=32,target;
 for(const l of lots)for(const f of l.props){
  if(yardBroken(g,f)||!actions[f.kind]||borrower(g,f))continue;
  const dock=parked.get(f);
  const child=f.kind==='bike'&&actors.find(a=>a.yardUse?.f===f);
  const x=dock?.x??(child?child.x:f.cx),y=dock?.y??(child?child.y:f.cy);
  const dx=Math.max(0,Math.abs(p.x-x)-(dock?0:f.w/2));
  const dy=f.kind==='chalk'?Math.max(y-p.y,p.y-y-60,0):Math.max(0,Math.abs(p.y-y)-(dock?0:f.h/2));
  const d=Math.hypot(dx,dy);
  if(d>=best)continue;
  if(f.kind==='pingpong'&&Math.abs(p.x-x)<50)continue;
  if(!dock&&(p.x<l.left||p.x>l.right||p.y<l.top||p.y>l.bottom))continue;
  best=d;target={yard:f,label:actions[f.kind][1]};
 }
 return target;
}
function stop(g,p){
 session(g).users.delete(p);
 Object.assign(p,{moving:false,walking:false,moveSpeed:0});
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
 if(yardBroken(g,f)||borrower(g,f)||activity(g,p))return false;
 const [action]=actions[f.kind];
 const s={action,f,age:0,spin:0};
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
  parking(g).delete(f);
  if(action==='scoot')Object.assign(s,{vx:0,vy:0,speed:0,throttle:0,kickBlend:0,safeX:p.x,safeY:p.y});
  g.message((action==='scoot'?'Steer and coast with movement. Jump to hop aboard. Interact to park.':'Steer with movement. Interact to park.')+(onCourt(g.trainTest)?' Park at your house to keep it. Elsewhere it returns in 30 seconds.':''));
 }else{
  const dx=f.cx-p.x,dy=f.cy-p.y,len=Math.hypot(dx,dy)||1;
  Object.assign(p,{faceX:dx/len,faceY:dy/len});
  if(cooking(s))g.message(action==='grill'?'Wait for the prompt, then flip and serve.':'Wait for the loaf to brown, then take it out.');
 }
 Object.assign(p,{moving:false,walking:false,moveSpeed:0,dashTime:0,charge:0,blocking:false,bowAiming:false});
 session(g).users.set(p,s);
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
 const retained=g.trainTest.finalGame?.homeRides?.includes(s.f);
 if((!onCourt(g.trainTest)&&!retained)||p.hp<=0||p.room||p.vehicleId||p.broomMount||p.stun>0||p.frozen>0){
  if(retained)parking(g).set(s.f,s.f);
  stop(g,p);return false;
 }
 s.age+=dt;
 const {f,action}=s;
 if(mobile(s)){
  if(action==='scoot'&&use&&p.jumpHeight>0)s.parkOnLanding=true;
  if((action==='ride'&&(use||jump))||(action==='scoot'&&!p.jumpHeight&&(use||s.parkOnLanding))){
   const pose={x:p.x,y:p.y,faceX:p.faceX,faceY:p.faceY};
   parking(g).set(f,retained?Object.assign(f,pose):{...pose,until:g.time+30});
   stop(g,p);
  }else{
   if(action==='scoot')driveScooter(g,p,s,input,jump,dt,blocked);
   else drive(g,p,s,input,dt,blocked);
   if(retained&&(action!=='scoot'||(!p.jumpHeight&&!blocked(p.x,p.y,0))))Object.assign(f,{x:p.x,y:p.y,faceX:p.faceX,faceY:p.faceY});
  }
 }else if(jump){stop(g,p);}
 else if(action==='rally')rally(g,p,s,input,use,dt,blocked);
 else if(Math.hypot(input.x||0,input.y||0)>.2){stop(g,p);}
 else if(cooking(s)){
  if(use&&s.age>=1.5){
   if(action==='grill'&&!s.flipped){s.flipped=true;s.age=0;g.message('Flipped! Let the other side brown.');}
   else if(action==='grill'){
     if(!give(p.inventory,'maple_hamburger'))g.message('Make space in your backpack, then take the burger.');
     else{g.message('Smoky backyard hamburger added to your backpack!');stop(g,p);g.persist?.();}
    }else{snack(g,p,s,'Freshly baked bread!');stop(g,p);}
  }
 }else if(use)stop(g,p);
 else if(action==='hop'){
  const y=p.y+dt*43*s.direction;
  if(Math.abs(y-f.cy-30)>31||blocked(p.x,y))stop(g,p);
  else p.y=y;
 }else if(action==='radio'){
  const note=Math.floor(s.age*4);
  if(note!==s.note){
   s.note=note;
   g.onSound?.({synthesis:'lobby-bell',key:'yard-radio',gain:.16,rate:2**([0,4,7,12,9,7,4,2][note%8]/12)},p);
  }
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
 if(!s&&!parking(g).has(f))return goal;
 if(job.action==='rally'&&job.faceX===s.side){
  return {...goal,y:f.cy+(s.dir===-1?s.to*Math.min(1,s.phase):s.from*(1-Math.min(1,s.phase)))};
 }
 return {...goal,x:job.x,y:job.y,faceX:job.faceX,faceY:job.faceY,yardUse:null,
  ...(job.action==='rally'?{x:f.cx+job.faceX*-112,y:f.cy-30}:
     job.action==='ride'?{x:f.cx+34}:job.action==='grill'||job.action==='bake'?{x:job.x-36}:
     job.action==='repair'||job.action==='water'?{x:job.x+32}:{})};
}

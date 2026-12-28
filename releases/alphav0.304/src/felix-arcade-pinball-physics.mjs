// Original Wildbound pinball layout, rules and collision-world adapter.
// The vendored MIT Planck runtime is unmodified (license adjacent).
import {World, Vec2, Edge, Circle, Polygon, RevoluteJoint} from './vendor/planck-1.5.1.mjs';
export const PINBALL_FIELD=Object.freeze({w:154,h:204,ballRadius:3.4});
const P=10, STEP=1/120, R=PINBALL_FIELD.ballRadius;
// One short coil stroke survives a brief tap. This is the actual revolute
// drive, not a fake collision kick; fast end-of-travel braking avoids chatter.
const FLIP_MOTOR_TORQUE=3400, FLIP_BRAKE_ACCEL=410, FLIP_MIN_STROKE=.065;
const v=(x,y)=>Vec2(x/P,y/P), clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const len=(x,y)=>Math.hypot(x,y), pos=b=>({x:b.getPosition().x*P,y:b.getPosition().y*P});
export const PINBALL_RAILS=Object.freeze([
 [[13,4],[138,4]],[[138,4],[149,16]],[[149,16],[149,195]],[[149,195],[137,195]],
 [[137,195],[137,52]],[[137,52],[129,33]],[[129,33],[112,18]],
 [[13,4],[5,18]],[[5,18],[5,147]],[[5,147],[24,169]],
 [[24,169],[42,181]],[[102,181],[119,169]],[[119,169],[130,153]],[[130,153],[130,139]],
 [[5,164],[18,194]],[[18,194],[41,204]],[[110,204],[126,195]],[[126,195],[124,169]],
]);
const freezeLayout=o=>Object.freeze(o);
export const PINBALL_TABLES=Object.freeze({
 west:freezeLayout({id:'wildwest-pinball',title:'WILD WEST',subtitle:'Dust & thunder',bank:'SALOON',bonus:'GOLD RUSH',ramp:'MINE RAIL',
    bumpers:[[43,49,9],[93,48,9],[69,82,9]],
    targets:[[23,87,-.90],[19,110,-.8],[24,133,-.65]],
    posts:[[48,103,3],[102,99,3],[36,125,3],[110,125,3]],
    ramps:[[[104,25],[123,45],[127,77],[119,92]],[[93,24],[110,42],[115,76],[109,92]]],
    rollovers:[[120,68,5],[67,19,6],[20,44,6]],
    slings:[[[24,139],[40,158]],[[118,139],[101,158]]], multiplierText:'Saloon targets unlock GOLD RUSH'
 }),
 jungle:freezeLayout({id:'jungle-temple-pinball',title:'JUNGLE TEMPLE',subtitle:'The emerald vault',bank:'IDOLS',bonus:'TEMPLE AWAKENS',ramp:'SERPENT PATH',
    bumpers:[[37,63,8],[105,64,8],[71,38,10]],
    targets:[[57,100,.16],[71,97,0],[85,100,-.16]],
    posts:[[31,102,3],[111,105,3],[46,132,3],[98,132,3],[71,116,3]],
    ramps:[[[13,28],[13,58],[22,77]],[[26,28],[26,55],[35,77]]],
    rollovers:[[19,40,6],[51,19,6],[108,20,6]],
    slings:[[[24,141],[38,157]],[[118,141],[104,157]]], multiplierText:'Idol targets awaken the vault'
 })
});
const DEF={density:0,friction:.12,restitution:.66};
export function createPinballPhysics(theme,{onEvent=()=>{}}={}){
 const layout=PINBALL_TABLES[theme];if(!layout)throw Error('Unknown pinball table');
 const world=new World({gravity:Vec2(0,25),allowSleep:false});let time=0,sequence=0,bank=0,multiball=false,score=0,events=[],balls=[],flips=[],entities=[],queue=[],cooldown=new Map(),rolloverMask=0,flash=0;
 const safeEvent=e=>{events.push(e);if(events.length>80)events.shift();try{onEvent(e)}catch{}};
 function addScore(points,reason,x,y){let value=points*(multiball?2:1);score+=value;safeEvent({type:reason,points:value,x,y,time});}
 const staticBody=world.createBody();
 function segment(a,b,kind='wall',i=0){const fix=staticBody.createFixture(Edge(v(...a),v(...b)),DEF);fix.setUserData({kind,i,a,b});return fix}
 PINBALL_RAILS.forEach((r,i)=>segment(...r,'wall',i));
 layout.ramps.forEach((path,j)=>path.slice(1).forEach((p,i)=>segment(path[i],p,'rampRail',j)));
 layout.slings.forEach((r,i)=>segment(...r,'sling',i));
 function circle(x,y,r,kind,i,sensor=false){const body=world.createBody({position:v(x,y)}),fix=body.createFixture(Circle(r/P),{...DEF,isSensor:sensor});fix.setUserData({kind,i,x,y});const e={body,kind,i,x,y,r,lit:0,active:true};entities.push(e);return e}
 layout.bumpers.forEach((b,i)=>circle(...b,'bumper',i));
 layout.posts.forEach((b,i)=>circle(...b,'post',i));
 layout.rollovers.forEach((b,i)=>circle(...b,'rollover',i,true));
 layout.targets.forEach(([x,y,angle],i)=>{const body=world.createBody({position:v(x,y),angle});const f=body.createFixture(Polygon([v(-5,-2),v(5,-2),v(5,2),v(-5,2)]),DEF);f.setUserData({kind:'target',i,x,y});entities.push({body,kind:'target',i,x,y,r:5,angle,active:true,lit:0});});
 function flipper(x,y,side){
  // Tapered capsule-like paddle, genuine motorized revolute joint.
  const left=side===0,rest=left?.35:Math.PI-.35,up=left?-.62:Math.PI+.62;
  const body=world.createDynamicBody({position:v(x,y),angle:rest,angularDamping:.25,gravityScale:0});
  const f=body.createFixture(Polygon([v(-2,-3),v(1,-4),v(21,-2.1),v(22.5,0),v(21,2.1),v(1,4),v(-2,3)]),{density:3,friction:.10,restitution:.54});f.setUserData({kind:'flipper',i:side,x,y});
  const j=world.createJoint(RevoluteJoint({enableMotor:true,maxMotorTorque:FLIP_MOTOR_TORQUE,enableLimit:true,lowerAngle:Math.min(0,up-rest)-.012,upperAngle:Math.max(0,up-rest)+.012},staticBody,body,v(x,y)));
  const o={body,j,x,y,side,rest,up,held:false,inputHeld:false,pulseUntil:0};flips.push(o);return o;
 }
 flipper(42,183,0);flipper(102,183,1);
 function addBall(x=143,y=184,vx=0,vy=0,waiting=false){
  const body=world.createDynamicBody({position:v(x,y),linearVelocity:v(vx,vy),bullet:true,linearDamping:.09,angularDamping:.1,fixedRotation:false,gravityScale:waiting?0:1});
  const fixture=body.createFixture(Circle(R/P),{density:1.7,restitution:.60,friction:.04});
  const ball={id:++sequence,body,waiting,age:0,stalled:0,last:{x,y}};fixture.setUserData({kind:'ball',ball});balls.push(ball);return ball.id;
 }
 function serve(){return addBall(143,184,0,0,true)}
 function launch(power=.65){
  const b=balls.find(b=>b.waiting);if(!b)return false;
  b.waiting=false;b.body.setGravityScale(1);b.body.setLinearVelocity(v(0,-(335+clamp(power,0,1)*175)));b.body.setAwake(true);safeEvent({type:'launch',x:143,y:184,power,time});return true;
 }
 function markBall(contact){
  let a=contact.getFixtureA().getUserData(),b=contact.getFixtureB().getUserData();if(a?.kind!=='ball')[a,b]=[b,a];if(a?.kind==='ball'&&b?.kind&&b.kind!=='ball')queue.push([a.ball,b]);
 }
 world.on('begin-contact',markBall);
 function burstBall(b,x,y,strength){const p=pos(b.body),dx=p.x-x,dy=p.y-y,mag=len(dx,dy)||1,vel=b.body.getLinearVelocity();b.body.setLinearVelocity(Vec2(vel.x*.44+dx/mag*strength,vel.y*.44+dy/mag*strength));}
 function hit(b,e){if(b.waiting||!balls.includes(b))return;
  const k=b.id+':'+e.kind+':'+e.i;if((cooldown.get(k)??-999)+.12>time)return;cooldown.set(k,time);
  const p=pos(b.body),ent=entities.find(o=>o.kind===e.kind&&o.i===e.i);
  if(e.kind==='bumper'){ent.lit=.38;burstBall(b,e.x,e.y,24);addScore(theme==='west'?150:175,'bumper',e.x,e.y)}
  else if(e.kind==='sling'){const x=(e.a[0]+e.b[0])/2,y=(e.a[1]+e.b[1])/2;burstBall(b,x,y,20);addScore(40,'sling',x,y)}
  else if(e.kind==='target'&&ent?.active){ent.lit=.65;ent.active=false;ent.body.setActive(false);bank|=1<<e.i;addScore(350,'target',e.x,e.y);
   if(bank===7){const fresh=!multiball;multiball=true;flash=2;score+=2500;safeEvent({type:'bonus',x:73,y:108,points:2500,time});for(const q of entities){if(q.kind==='target'){q.active=true;q.body.setActive(true);q.lit=.65}}bank=0;if(fresh)while(balls.length<3)addBall(70+(balls.length-2)*22,27,balls.length%2?-61:58,40,false);}
  }else if(e.kind==='rollover'&&ent){ent.lit=.5;rolloverMask|=1<<e.i;addScore(200,'rollover',e.x,e.y);
   if(rolloverMask===7){rolloverMask=0;flash=1.1;addScore(1000,'route',73,19)}
  }else if(e.kind==='flipper'){safeEvent({type:'flip-contact',x:p.x,y:p.y,time})}
  else if(e.kind==='wall'||e.kind==='post'||e.kind==='rampRail'){const vel=b.body.getLinearVelocity();if(len(vel.x,vel.y)>8)safeEvent({type:'wall',x:p.x,y:p.y,time})}
 }
 function removeBall(b){const at=pos(b.body);world.destroyBody(b.body);balls=balls.filter(x=>x!==b);for(const k of cooldown.keys())if(k.startsWith(b.id+':'))cooldown.delete(k);safeEvent({type:'drain',x:at.x,y:204,time});}
 function setFlip(f,inputHeld){
  if(inputHeld&&!f.inputHeld){f.pulseUntil=time+FLIP_MIN_STROKE;safeEvent({type:'flipper',x:f.x,y:f.y,time});}
  f.inputHeld=inputHeld;
  const held=inputHeld||time<f.pulseUntil,desired=held?f.up:f.rest,error=desired-f.body.getAngle();
  const max=held?34:28,speed=Math.min(max,Math.abs(error)*(held?85:65),Math.sqrt(2*FLIP_BRAKE_ACCEL*Math.abs(error)));
  f.j.setMotorSpeed(Math.sign(error)*speed);f.held=held;
 }
 function step({left=false,right=false,nudge=0}={}){
  time+=STEP;flash=Math.max(0,flash-STEP);
  flips.forEach((f,i)=>setFlip(f,i===0?left:right));
  if(nudge)for(const b of balls)if(!b.waiting)b.body.applyLinearImpulse(Vec2(Math.sign(nudge)*.35,-.36),b.body.getWorldCenter(),true);
  for(const e of entities)e.lit=Math.max(0,e.lit-STEP);
  world.step(STEP,9,4);const q=queue;queue=[];q.forEach(([b,e])=>hit(b,e));
  for(const b of [...balls]){
   const p=pos(b.body),vel=b.body.getLinearVelocity();b.age+=STEP;
   if(b.waiting){b.body.setPosition(v(143,184));b.body.setLinearVelocity(Vec2());continue}
   // If a gentle plunge returns to the physical chute, allow a new
   // charge using the same ball; never teleport a live ball into play.
   if(p.x>140&&p.y>188&&vel.y>0&&b.age>1.6){b.waiting=true;b.body.setGravityScale(0);b.body.setLinearVelocity(Vec2());continue;}
   const speed=len(vel.x,vel.y);if(speed>51)b.body.setLinearVelocity(Vec2(vel.x*51/speed,vel.y*51/speed));
   if(p.y>211||p.x<-10||p.x>165||!Number.isFinite(p.x+p.y)){removeBall(b);continue;}
   if(speed<1.0&&len(p.x-b.last.x,p.y-b.last.y)<.12)b.stalled+=STEP;else b.stalled=0;
   if(b.stalled>2){b.body.applyLinearImpulse(Vec2(p.x<73?.40:-.40,.46),b.body.getWorldCenter(),true);b.stalled=0;}
   b.last=p;
  }
  if(multiball&&balls.filter(b=>!b.waiting).length<2){multiball=false;safeEvent({type:'multiball-end',x:73,y:108,time})}
 }
 function inspect(){return{time,score,bank,multiball,rolloverMask,flash,balls:balls.map(b=>({...pos(b.body),id:b.id,waiting:b.waiting,vx:b.body.getLinearVelocity().x*P,vy:b.body.getLinearVelocity().y*P})),flippers:flips.map(f=>({x:f.x,y:f.y,angle:f.body.getAngle(),held:f.held})),entities:entities.map(({kind,i,x,y,r,angle,lit,active})=>({kind,i,x,y,r,angle,lit,active})),events:[...events]}}
 return Object.freeze({layout,step,serve,launch,addBall,inspect,getScore:()=>score,hasWaiting:()=>balls.some(b=>b.waiting),ballCount:()=>balls.length});
}

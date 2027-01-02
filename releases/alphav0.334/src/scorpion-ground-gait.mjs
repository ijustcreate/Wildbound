// Native scorpion-boss locomotion. World contact points are advanced only by
// actual post-collision displacement, with a short stationary settle for
// a step already in flight. The visual pose never modifies actor collision.
import donor from './scorpion_boss-donor-data.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2;
const facing=(x=0,y=1)=>((Math.round(Math.atan2(-x,y)/(Math.PI/4))%8)+8)%8;
const rest=[];for(const side of ['L','R'])for(let i=0;i<4;i++){const p=donor.joints['foot'+i+side].position;rest.push({side,i,key:'foot'+i+side,x:p[0],y:p[1],group:(i+(side==='R'?1:0))%2});}
const nominal=.96,ground=(x,y,d,p)=>{const a=d*Math.PI/4,c=Math.cos(a),s=Math.sin(a);return {x:x+nominal*(p.x*c-p.y*s),y:y+nominal*(p.x*s+p.y*c)*.5};};
const local=(x,y,d,X,Y,scale=nominal)=>{const a=d*Math.PI/4,c=Math.cos(a),s=Math.sin(a),dx=(X-x)/scale,dy=(Y-y)*2/scale;return [dx*c+dy*s,-dx*s+dy*c];};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const airborne=e=>e.jumpHeight>0||e.night?.phase==='jump';
function reset(e,carrier,d,time){const {x,y}=carrier;const contacts=rest.map(r=>({...ground(x,y,d,r),key:r.key,group:r.group,phase:'stance',progress:1,lift:0,age:0}));return e.scorpionGait={v:1,x,y,d,contacts,travel:0,group:0,lastMove:time,lastTick:time,dx:0,dy:0,room:e.room||null,air:airborne(carrier)||airborne(e)};}
function validState(q){return q?.v===1&&q.contacts?.length===8&&q.contacts.every(f=>Number.isFinite(f.x+f.y)&&['stance','swing'].includes(f.phase));}
function turnSteps(a,b){const t=Math.abs(a-b);return Math.min(t,8-t);}
function goalFor(x,y,d,r,dx,dy,lead){const g=ground(x,y,d,r);return {x:g.x+dx*lead,y:g.y+dy*lead};}
function beginSwing(f,goal,stride){Object.assign(f,{phase:'swing',progress:0,fromX:f.x,fromY:f.y,toX:goal.x,toY:goal.y,stride,lift:0,age:0});}
function advanceSwing(f,amount){f.progress=clamp(f.progress+amount/Math.max(1,f.stride));const t=f.progress,s=t*t*(3-2*t);f.x=f.fromX+(f.toX-f.fromX)*s;f.y=f.fromY+(f.toY-f.fromY)*s;f.lift=Math.sin(Math.PI*t)*5.0;if(t>=1){f.phase='stance';f.lift=0;f.age=0;}}
function solve(e,carrier,time,travel,dx,dy,dt=0){
 const d=facing(carrier.faceX??e.faceX,carrier.faceY??e.faceY),q=e.scorpionGait,air=airborne(carrier)||airborne(e),teleport=validState(q)&&Math.hypot(carrier.x-q.x,carrier.y-q.y)>55;
 // A discontinuous teleport, layer change, a jump/landing or a >90°-snap
 // turn re-seeds safe feet rather than dragging crossed feet through the body.
 if(!validState(q)||teleport||q.room!==(e.room||null)||q.air!==air||turnSteps(q.d,d)>2){reset(e,carrier,d,time);return;}
 q.x=carrier.x;q.y=carrier.y;q.d=d;q.air=air;if(air)return;
 const moving=travel>.001,turned=q.lastD!==undefined&&q.lastD!==d;q.lastD=d;
 if(moving){q.travel+=travel;q.lastMove=time;q.dx=dx;q.dy=dy;}
 // Existing swings advance by travel, or gently settle if the creature
 // actually stops. A standing, planted foot never advances with a clock.
 const amount=moving?travel:time-q.lastMove>.065?Math.min(1.2,dt*31):0;
 if(amount>0)for(const f of q.contacts){if(f.phase==='swing')advanceSwing(f,amount);else f.age+=amount;}
 if(!moving&&!turned&&time-q.lastMove<.065)return;
 const run=e.movementGait==='run'||carrier.movementGait==='run',stride=run?10.2:8.6,lead=moving?(run?8.2:6.4):0,threshold=run?7.8:6.4;
 // Alternate the two diagonal sets; at least four feet remain planted.
 let slots=4-q.contacts.filter(f=>f.phase==='swing').length;if(slots<=0)return;
 const candidates=[];
 for(let i=0;i<q.contacts.length;i++){
  const f=q.contacts[i],r=rest[i];if(f.phase!=='stance')continue;
  const nominal=ground(q.x,q.y,d,r),err=distance(f,nominal),lp=local(q.x,q.y,d,f.x,f.y),crossed=lp[0]*(r.side==='L'?-1:1)<4;
  if(err>(moving?threshold:turned?3.6:12)||crossed){const goal=goalFor(q.x,q.y,d,r,moving?dx:0,moving?dy:0,lead);candidates.push({f,goal,err,crossed,score:err+(crossed?24:0)+(f.group===q.group?2.5:0)});}
 }
 candidates.sort((a,b)=>b.score-a.score);
 for(const a of candidates){if(slots<=0)break;if(a.err<10&&a.f.group!==q.group&&candidates.some(b=>b!==a&&b.f.group===q.group&&b.f.phase==='stance'&&b.err>threshold*.85))continue;
  beginSwing(a.f,a.goal,stride);slots--;
 }
 if(!q.contacts.some(f=>f.phase==='swing'&&f.group===q.group))q.group^=1;
}
export function trackScorpionTravel(g,e,carrier,oldX,oldY){
 if(e?.kind!=='scorpion_boss'||e.hp<=0)return;
 const dx=carrier.x-oldX,dy=carrier.y-oldY,travel=Math.hypot(dx,dy),time=g.time||0;
 solve(e,carrier,time,travel,travel?dx/travel:0,travel?dy/travel:0,0);
}
export function tickScorpionGaitIdle(g,e,dt){
 if(e?.kind!=='scorpion_boss'||e.hp<=0)return;
 const q=e.scorpionGait,time=g.time||0;if(q?.lastTick===time)return;
 solve(e,e,time,0,0,0,dt);if(e.scorpionGait)e.scorpionGait.lastTick=time;
}
export function scorpionGroundContactPose(e,pose){
 const q=e.scorpionGait;if(!validState(q)||q.air||airborne(e)||e.hp<=0)return null;
 const d=facing(e.faceX,e.faceY),scale=e.scorpionRenderScale||nominal,result={};
 // Exact inverse of the game native projected ground-plane transform:
 // reprojecting a stance foot gives the same stored world pixel.
 for(const f of q.contacts){const [x,y]=local(e.x,e.y,d,f.x,f.y,scale);result[f.key]=[x,y,f.lift||0];}
 return result;
}
export function scorpionGaitWorldFoot(e,v,d=facing(e.faceX,e.faceY),scale=e.scorpionRenderScale||nominal){const a=d*Math.PI/4,c=Math.cos(a),s=Math.sin(a);return {x:e.x+scale*(v[0]*c-v[1]*s),y:e.y+scale*(v[0]*s+v[1]*c)*.5};}

import {DAY_LENGTH} from './day-clock-phase.mjs';
// Same dusk/dawn clock as the renderer, but this leaf module avoids loading the
// lighting/world dependency graph from the 4Hz content tick.
function daylight(g){
 const t=((g.sky?.elapsed||0)%DAY_LENGTH+DAY_LENGTH)%DAY_LENGTH;
 return t<240?1:t<300?1-(t-240)/60:t<450?0:(t-450)/30;
}
import {expeditionRoom,expeditionReality,expeditionPlayers} from './expedition-player-layers.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import {STORY_LANDMARKS} from './environmental-story-landmarks.mjs';

const momentDetails=[
 ['jade-court',4.4,.58,'#b6df9b'],
 ['cemetery-cache',5.4,.45,'#a4ebd9'],
 ['greywake-trail',4.2,.55,'#ffbd71'],
 ['grotto',3.9,1.1,'#92efe7']
];
export const STORY_MOMENTS=Object.freeze(momentDetails.map(([id,duration,light,color])=>Object.freeze({
 ...STORY_LANDMARKS.find(s=>s.id===id),duration,light,color,range:126,reset:232
})));
const states=new WeakMap();
const empty=Object.freeze([]);
const clamp=n=>Math.max(0,Math.min(1,n));
const envelope=(t,d)=>Math.min(clamp(t/.6),clamp((d-t)/.85));
const dist2=(p,s)=>(p.x-s.x)**2+(p.y-s.y)**2;
const eligible=(g,p,s)=>p.hp>0&&p.fate!=='ghost'&&!p.room&&!p.trainRide&&!p.vehicleId&&!p.broomMount&&!p.wingHover&&!p.swimming&&!p.pirateRide&&
 expeditionRoom(g,p)===s.room&&!expeditionReality(g,p);

// Called by the existing expedition exploration tick (4 Hz), never by
// renderer or per-player draw. Decorative encounters are shared across the
// party; leaving all viewers outside reset range rearms the next visit.
// State intentionally not serialized: this is transient atmosphere, no rewards.
export function tickStoryMoments(g){
 const t=g.trainTest;if(!t?.design?.wildLands||t.wildLandsOverview)return;
 let state=states.get(t);if(!state){state=new Map();states.set(t,state);}
 const now=t.time||0,day=daylight(g),players=expeditionPlayers(g);
 for(const s of STORY_MOMENTS){
  // The existing discovery cadence is shared by partitioned co-op. Evaluate
  // each explorer's own room/reality, even if another room initiated this tick.
  let r=state.get(s.id);if(!r){r={start:-1,armed:true};state.set(s.id,r);}
  const nearby=players.filter(p=>eligible(g,p,s));
  const outside=nearby.every(p=>dist2(p,s)>s.reset*s.reset);
  if(outside){r.armed=true;r.start=-1;continue;}
  if(day>s.light){r.start=-1;continue;}
  if(r.armed&&nearby.some(p=>dist2(p,s)<s.range*s.range)){
   r.start=now;r.armed=false;
  }
 }
}
export function activeStoryMoments(g,bounds){
 const t=g.trainTest,state=t&&states.get(t);
 if(!state||t.wildLandsOverview||t.activeTwilightReality)return empty;
 const result=[];
 for(const s of STORY_MOMENTS){
  if(s.room!==(t.design.activeRoom||null)||s.x+s.rx+50<bounds.left||s.x-s.rx-50>bounds.right||s.y+s.ry+80<bounds.top||s.y-s.ry-100>bounds.bottom||daylight(g)>s.light)continue;
  const r=state.get(s.id),elapsed=(t.time||0)-(r?.start??-1);
  if(r?.start<0||!r||elapsed<0||elapsed>=s.duration)continue;
  result.push({s,elapsed,alpha:envelope(elapsed,s.duration)});
 }
 return result;
}
const pt=(x,y)=>({x,y});
const L=(c,x,y,u,v,color,w=1)=>pixelLine(c,pt(x,y),pt(u,v),color,w);
const P=(c,p,color)=>pixelPolygon(c,p.map(v=>pt(...v)),color);
function R(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
function jewel(c,x,y,alpha,color){
 c.save();c.globalAlpha*=alpha;
 R(c,x-4,y-1,9,3,color);R(c,x-1,y-4,3,9,color);R(c,x-2,y-2,5,5,'#fff9cf');
 c.restore();
}
export function drawStoryMomentGround(c,moments){
 for(const {s,elapsed:e,alpha:a} of moments){
  c.save();c.translate(s.x,s.y);c.globalAlpha*=a;
  if(s.id==='jade-court'){
   // Light travels along the actual dragon inlay, one segment at a time.
   const lead=Math.floor(e*10);
   for(let i=Math.max(0,lead-8);i<Math.min(23,lead+1);i++){
    const x=-40+i*3,y=Math.round(7*Math.sin(i*.37));
    R(c,x,y,4,3,'#c9ef91');R(c,x,y+1,3,1,'#f5ffd0');
   }
   if(lead>=20&&e<3.6){R(c,37,-6,2,2,'#fff9ca');jewel(c,39,-6,.7,'#b6df9b');}
  }else if(s.id==='grotto'){
   // Sequential mineral luminescence follows the actual fossil whorl.
   const lead=Math.floor(e*9);
   for(let i=Math.max(0,lead-5);i<Math.min(18,lead+1);i++){
    let q=i*.42,r=32-i*1.4,x=Math.round(-15+Math.cos(q)*r),y=Math.round(Math.sin(q)*r*.55);
    R(c,x-3,y-2,6,2,'#a7f6da');R(c,x-2,y-2,2,1,'#dfffdc');
   }
   if(lead>12)for(const [x,y,h] of [[42,-11,8],[49,-7,12],[54,0,5],[-51,11,7],[-57,8,4]])jewel(c,x+1,y-h,.4+.3*Math.sin(e*5+x),'#90e6d0');
  }
  c.restore();
 }
}
function ghost(c,x,y,age,alpha,seed){
 if(age<=0||age>1)return;
 const fade=alpha*Math.sin(Math.PI*age)*.62;
 const sway=Math.round(Math.sin(age*3.4+seed)*5),rise=Math.round(age*42);
 c.save();c.translate(x+sway,y-rise);c.globalAlpha*=fade;
 P(c,[[-6,-17],[-4,-22],[2,-23],[6,-19],[7,-12],[10,-5],[8,0],[2,-4],[-2,2],[-4,-3],[-10,0],[-8,-7]],'#87bcb8');
 P(c,[[-4,-17],[-2,-20],[3,-19],[5,-14],[3,-9],[-3,-10]],'#c4e7d3');
 R(c,-2,-16,2,2,'#739c96');R(c,2,-16,2,2,'#739c96');
 L(c,-6,-6,-3,-12,'#c1e6cc');L(c,6,-6,4,-10,'#c1e6cc');
 for(let n=0;n<3;n++)R(c,Math.round(Math.sin(n+age*8)*6),n*5+3,2,1,'#9aced1');
 c.restore();
}
export function storyMomentSubjects(moments){
 const items=[];
 for(const {s,elapsed:e,alpha:a} of moments){
  if(s.id==='cemetery-cache'){
   for(let i=0;i<3;i++){
    const x=s.x-41+i*45,y=s.y-4+i%2*7,age=(e-.45-i*.35)/3.6;
    if(age<=0||age>=1)continue;
    items.push({depth:y,courtPaint:c=>ghost(c,x,y,age,a,i)});
   }
  }else if(s.id==='greywake-trail'){
   // A tiny eldritch expedition signal: a lost spark climbs from the pennant
   // pole, then hovers and burns out; no new collidable lantern.
   const height=4+Math.round(25*clamp(e/1.3)),x=s.x+20+Math.round(Math.sin(e*2)*3),y=s.y+8;
   items.push({depth:y,courtPaint:c=>{
    c.save();c.globalAlpha*=a;c.translate(x,y-height);
    P(c,[[-3,2],[-4,-2],[-1,-8],[1,-3],[3,-5],[5,0],[3,4],[-1,5]],'#d78b47');
    P(c,[[-1,2],[-2,-1],[1,-5],[3,-1],[2,3]],'#ffe5a2');R(c,0,-1,2,2,'#fff9d3');
    for(let n=0;n<4;n++){const age=(e*.6+n*.23)%1;c.globalAlpha=a*(1-age)*.8;R(c,Math.sin(age*7+n)*6,-8-age*15,1,2,'#f8c57d');}
    c.restore();
   }});
  }
 }
 return items;
}
export function storyMomentLights(moments){
 return moments.filter(m=>m.alpha>.06).map(({s,elapsed:e,alpha:a})=>({
  x:s.x+(s.id==='greywake-trail'?20:0),y:s.y,height:s.id==='greywake-trail'?25:s.id==='cemetery-cache'?18:4,
  radius:s.id==='cemetery-cache'?68:54,intensity:a*.48,color:s.color,owner:'story-moment:'+s.id
 }));
}

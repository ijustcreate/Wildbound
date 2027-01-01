// Temporary sand grooves only: use the footprint layer's visibility and
// lifetime, not poison/slime, collision, saved actors or persistent state.
import {GROUND_FOOTFALL_LIFE} from './ground-footfalls.mjs';
import {wildLandsGround,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {stationHardscapeHeightAt} from './railway-station.mjs';
export const DESERT_SNAKE_TRAIL_LIFE=GROUND_FOOTFALL_LIFE;
export const DESERT_SNAKE_TRAIL_LIMIT=256;
const stride=4,amplitude=2.1,period=22;
const worlds=new WeakMap();
const point=(x,y)=>({x,y});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ground=(d,x,y)=>wildLandsGround(d,x,y)==='desert'&&wildLandsSurfaceAt(d,x,y)==='grass'&&!stationHardscapeHeightAt(d,x,y);
const contact=(a)=>a.hp>0&&!a.room&&!a.swimming&&!a.ghost&&!a.spiritGhost&&!a.broomMount&&!a.wingHover&&!a.flyingMounted&&!a.vehicleId&&!a.trainRide&&!a.pirateRide&&!(a.jumpHeight>0)&&!(a.groundHeight>0)&&!(a.trainGround>0);
function start(a,time){return {x:a.x,y:a.y,time,travel:0,nextAt:stride,last:null};}
export function tickDesertSnakeTrails(g){
 const w=g.trainTest,d=w?.design;
 if(!w||!d?.wildLands)return;
 if(d.activeRoom){worlds.delete(w);return;}
 let s=worlds.get(w);
 if(!s){s={observed:new WeakMap(),marks:[]};worlds.set(w,s);}
 const time=g.time;
 s.marks=s.marks.filter(m=>time-m.time>=0&&time-m.time<DESERT_SNAKE_TRAIL_LIFE);
 for(const a of g.enemies||[]){
  // Desert spawn table assigns Brown Rattlesnake to ordinary small snakes.
  // Other snakes, anacondas, and pets never use this emitter.
  if(a.kind!=='snake')continue;
  if(a.snakeVariant!=='rattlesnake'){s.observed.delete(a);continue;}
  if(!contact(a)){s.observed.delete(a);continue;}
  let old=s.observed.get(a);
  if(!old){if(ground(d,a.x,a.y))s.observed.set(a,start(a,time));continue;}
  const dt=time-old.time,delta=distance(a,old);
  // Mark real displacement, never teleports, scene re-entry, or idle frames.
  if(dt<0||dt>.24||delta>Math.min(42,Math.max(12,dt*(a.speed||90)*3+4))||!ground(d,a.x,a.y)){
   s.observed.delete(a);if(ground(d,a.x,a.y))s.observed.set(a,start(a,time));continue;
  }
  old.time=time;
  if(delta<.01)continue;
  const dx=(a.x-old.x)/delta,dy=(a.y-old.y)/delta;
  const end=old.travel+delta;
  while(old.nextAt<=end+1e-7){
   const u=old.nextAt,offset=Math.max(0,Math.min(delta,u-old.travel)),lateral=Math.sin(u*Math.PI*2/period)*amplitude;
   const next=point(old.x+dx*offset-dy*lateral,old.y+dy*offset+dx*lateral);
   if(ground(d,next.x,next.y)){
    const prev=old.last;
    if(prev&&distance(prev,next)>.5&&distance(prev,next)<stride+amplitude*2+2){
     const mid=point((prev.x+next.x)*.5,(prev.y+next.y)*.5);
     if(ground(d,mid.x,mid.y))s.marks.push({...mid,ax:prev.x,ay:prev.y,bx:next.x,by:next.y,time});
    }
    old.last=next;
   }else old.last=null;
   old.nextAt+=stride;
  }
  old.travel=end;
  old.x=a.x;old.y=a.y;
 }
 if(s.marks.length>DESERT_SNAKE_TRAIL_LIMIT)s.marks.splice(0,s.marks.length-DESERT_SNAKE_TRAIL_LIMIT);
}
export const desertSnakeTrailMarks=g=>worlds.get(g.trainTest)?.marks||[];
export function drawDesertSnakeTrails(c,g,visible=()=>true){
 const alpha=c.globalAlpha,marks=desertSnakeTrailMarks(g);
 // No canvas paths or transient images; two pixel-aligned bands show
 // disturbed sand and a lighter lip, like the existing sand footsteps.
 for(const m of marks){
  if(!visible(m))continue;
  const age=g.time-m.time;if(age<0||age>=DESERT_SNAKE_TRAIL_LIFE)continue;
  const fade=(1-age/DESERT_SNAKE_TRAIL_LIFE)**2;
  const d=Math.hypot(m.bx-m.ax,m.by-m.ay)||1,n=Math.max(1,Math.ceil(d)),nx=-(m.by-m.ay)/d,ny=(m.bx-m.ax)/d;
  // Omit last shared sample (next segment paints it once).
  c.globalAlpha=alpha*fade*.32;c.fillStyle='#f4d7a6';
  for(let i=0;i<n;i++){const u=i/n;c.fillRect(Math.round(m.ax+(m.bx-m.ax)*u+nx*1.3),Math.round(m.ay+(m.by-m.ay)*u+ny*1.3),1,1);}
  c.globalAlpha=alpha*fade*.56;c.fillStyle='#8c6b47';
  for(let i=0;i<n;i++){const u=i/n;c.fillRect(Math.round(m.ax+(m.bx-m.ax)*u),Math.round(m.ay+(m.by-m.ay)*u),1,1);}
 }
 c.globalAlpha=alpha;
}

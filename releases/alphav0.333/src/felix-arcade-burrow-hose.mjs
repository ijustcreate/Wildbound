// Presentation-only cable and fall-over helpers for the native 16px tunnels.
// Collision, inflation and scoring remain in the regular Burrow engine.
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),smooth=n=>n*n*(3-2*n),px=Math.round;
export const BURROW_HOSE_TIMING=Object.freeze({throw:.115,hold:.04,recoil:.12,gap:.055});
export const BURROW_DOWN_SECONDS=.42;
export function makeBurrowHose(){return {phase:'idle',age:0,dir:0,length:0,reach:0,from:0};}
export function resetBurrowHose(h){Object.assign(h,makeBurrowHose());}
export function burrowHoseReach(grid,p,d,max=52,tile=16){
 // Only the open cardinal tunnel is reachable: stop just before first soil,
 // rock or boundary. Range remains measured from the real actor anchor.
 const open=n=>grid.isEmpty(Math.floor((p.x+d.x*n)/tile),Math.floor((p.y+d.y*n)/tile));
 if(!open(0))return 0;
 for(let n=.5;n<=max;n+=.5)if(!open(n))return Math.max(0,n-1);
 return max;
}
export function updateBurrowHose(h,dt,p,beam,holding,grid,dirs,max=52,tile=16){
 const timing=BURROW_HOSE_TIMING;
 const reach=dir=>burrowHoseReach(grid,p,dirs[dir],max,tile);
 const start=()=>{h.phase='throw';h.age=0;h.dir=p.dir;h.length=0;h.reach=reach(h.dir);};
 const retract=()=>{h.phase='recoil';h.age=0;h.from=h.length;};
 if(beam?.latch){
  h.phase='latched';h.age+=dt;h.dir=p.dir;h.reach=reach(h.dir);h.length=Math.min(h.reach,Math.hypot(beam.x-p.x,beam.y-p.y));return;
 }
 if(h.phase==='latched')retract();
 if(h.phase==='idle'&&beam&&holding)start();
 if(h.phase==='idle')return;
 h.reach=reach(h.dir);
 if((h.phase==='throw'||h.phase==='hold')&&p.dir!==h.dir)retract();
 h.age+=dt;
 if(h.phase==='throw'){
  h.length=h.reach*(1-(1-clamp(h.age/timing.throw))**2);
  if(h.age>=timing.throw){h.phase='hold';h.age=0;h.length=h.reach;}
 }else if(h.phase==='hold'){
  h.length=h.reach;if(h.age>=timing.hold)retract();
 }else if(h.phase==='recoil'){
  // A quick springy whip: length accelerates inwards instead of vanishing.
  h.length=Math.min(h.reach,h.from*(1-clamp(h.age/timing.recoil)**1.65));
  if(h.age>=timing.recoil){h.phase='gap';h.age=0;h.length=0;}
 }else if(h.phase==='gap'){
  if(h.age>=timing.gap){if(beam&&holding)start();else resetBurrowHose(h);}
 }
}
function rect(c,x,y,w,k,color){c.fillStyle=color;c.fillRect(px(x),px(y),w,k);}
export function drawBurrowHose(c,p,h,dirs,fieldY){
 if(h.length<=2||h.phase==='idle'||h.phase==='gap')return;
 const d=dirs[h.dir],r={x:-d.y,y:d.x},root=Math.min(6,h.length),length=h.length-root,latched=h.phase==='latched';
 const curl=h.phase==='recoil'?2.7*Math.sin(Math.PI*clamp(h.age/BURROW_HOSE_TIMING.recoil)):h.phase==='throw'?1.2*(1-clamp(h.age/BURROW_HOSE_TIMING.throw)):0;
 const samples=[];
 for(let i=0;i<=Math.ceil(length);i++){
  const t=clamp(i/Math.max(1,length)),u=root+t*length,off=Math.sin(t*Math.PI)*curl;
  samples.push({x:p.x+d.x*u+r.x*off,y:p.y+fieldY+d.y*u+r.y*off});
 }
 // Layer the whole outline before the core so adjacent pixels cannot erase it.
 for(const {x,y} of samples)rect(c,x-1,y-1,4,4,'#26333c');
 for(const {x,y} of samples)rect(c,x,y,2,2,'#969da0');
 for(let i=0;i<samples.length;i+=5)rect(c,samples[i].x,samples[i].y,1,1,latched?'#b9e6d0':'#e5e1d1');
 const x=p.x+d.x*h.length,y=p.y+fieldY+d.y*h.length;
 rect(c,x-1,y-1,3,3,'#5e747c');rect(c,x,y,2,2,latched?'#c1ecce':'#e0d9cd');
}
export function burrowDownOffset(grid,p,attacker,dirs,tile=16){
 let dx=attacker?p.x-attacker.x:-dirs[p.dir].x,dy=attacker?p.y-attacker.y:-dirs[p.dir].y;
 if(Math.hypot(dx,dy)<.01){dx=-dirs[p.dir].x;dy=-dirs[p.dir].y;}
 const n=Math.hypot(dx,dy)||1;dx/=n;dy/=n;let range=0;
 // Limit visible recoil to the actual open space without changing actor
 // collision or advancing the physical tile coordinate during the down beat.
 for(let i=1;i<=8;i++)if(grid.isEmpty(Math.floor((p.x+dx*i)/tile),Math.floor((p.y+dy*i)/tile)))range=i;else break;
 return {dx:dx*range,dy:dy*range,side:dx<-.05?-1:1};
}
export function burrowFallPose(down){
 const t=clamp(down.age/BURROW_DOWN_SECONDS),fall=smooth(clamp(t/.67));
 return {dx:down.dx*fall,dy:down.dy*fall+Math.sin(Math.PI*fall)*-3,angle:down.side*Math.round(fall*4)*Math.PI/8,frame:Math.min(3,Math.floor(t*4))};
}
export function validBurrowDown(down,lives){return down==null||down&&['x','y','dx','dy','side','age'].every(k=>Number.isFinite(down[k]))&&down.age>=0&&down.age<=BURROW_DOWN_SECONDS&&Math.hypot(down.dx,down.dy)<=8.001&&[-1,1].includes(down.side)&&typeof down.fatal==='boolean'&&down.fatal===(lives===0)&&(down.attacker===null||Number.isInteger(down.attacker));}

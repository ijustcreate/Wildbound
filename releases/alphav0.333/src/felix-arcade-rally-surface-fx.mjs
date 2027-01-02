// Cosmetic, deterministic micro-pixel vehicle surface effects. Separate RNG
// and bounded transient pool never affect vehicle physics, save, or course AI.
export const RALLY_SPRAY_LIMIT=96;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const WATER=['#a5dbe1','#d5f4ed','#78b6c4','#6697ab'];
const MUD=['#876247','#a88056','#624735','#cc9a65'];
export function createRallySurfaceFx(){
 let drops=[],clocks=new Map(),serial=0,seed=0x66a9f41b,counts={water:0,mud:0};
 function rnd(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296;}
 function reset(){drops=[];clocks.clear();serial=0;seed=0x66a9f41b;counts={water:0,mud:0};}
 function emit(r,q,dt){
  const wet=r.surface==='water'||r.surface==='mud'?r.surface:null,speed=Math.hypot(r.vx,r.vy);
  if(!wet||r.offroad||speed<23||r.finishTime!=null){clocks.delete(r.driver);return;}
  const rate=wet==='water'?(.030+30/Math.max(speed,50)*.05):(.052+25/Math.max(speed,50)*.04);
  let slot=clocks.get(r.driver);if(!slot||slot.wet!==wet)slot={wet,acc:rate};slot.acc+=dt;clocks.set(r.driver,slot);
  const fx=r.vx/speed,fy=r.vy/speed,back=(q.fx*fx+q.fy*fy>=0?1:-1),strength=clamp(speed/145,.25,1.4);
  for(let tick=0;tick<3&&slot.acc>=rate;tick++){
   slot.acc-=rate;
   for(const side of [-1,1])for(let blob=0;blob<(wet==='water'||speed>82?2:1);blob++){
    const x=r.x-q.fx*q.halfLength*.63*back+q.rx*q.halfWidth*.79*side,y=r.y-q.fy*q.halfLength*.63*back+q.ry*q.halfWidth*.79*side;
    const spread=(wet==='water'?23:12)+rnd()*(wet==='water'?32:22),trail=(15+rnd()*35)*strength;
    const life=wet==='water'?.31+rnd()*.23:.37+rnd()*.22;
    const item={id:serial++,kind:wet,x,y,z:1.4,vx:-fx*trail+q.rx*side*spread,vy:-fy*trail+q.ry*side*spread,vz:(wet==='water'?44:23)+rnd()*(wet==='water'?30:18),life,age:0,color:Math.floor(rnd()*4),size:wet==='water'?1+Number(rnd()>.8):2+Number(rnd()>.66)};
    if(drops.length>=RALLY_SPRAY_LIMIT)drops.shift();drops.push(item);counts[wet]++;
   }
  }
 }
 function tick(dt){
  for(const d of drops){d.age+=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z=Math.max(0,d.z+d.vz*dt);d.vz-=174*dt;if(d.z<=0){d.vz=0;d.vx*=.71;d.vy*=.71;}}
  drops=drops.filter(d=>d.age<d.life);
 }
 function draw(c,screen,{ground=false,zoom=1}={}){
  c.save();const baseAlpha=c.globalAlpha;for(const d of drops){if(ground!==(d.z<.4))continue;const q=screen(d.x,d.y);if(q.x<-12||q.x>396||q.y<-15||q.y>231)continue;
   const p=clamp(d.age/d.life,0,1),fade=clamp((1-p)*2,0,1),x=Math.round(q.x),y=Math.round(q.y-d.z*zoom),size=d.size;
   c.globalAlpha=baseAlpha*fade*(ground?.45:.93);c.fillStyle=(d.kind==='water'?WATER:MUD)[d.color];
   if(ground){if(d.kind==='water'){c.fillRect(x-1,y,3,1);c.fillRect(x+2,y+1,1,1);}else{c.fillRect(x-1,y,3,2);c.fillRect(x,y-1,1,1);}}
   else if(d.kind==='water'){c.fillRect(x,y,size,Math.max(1,size));if(d.vz>0)c.fillRect(x,y+1,1,2);c.globalAlpha=baseAlpha*fade*.44;c.fillStyle='#d8fbef';c.fillRect(x,y-1,1,1);}
   else{c.fillRect(x,y,size,Math.max(1,size-1));c.fillRect(x+1,y-1,size-1,1);c.globalAlpha=baseAlpha*fade*.63;c.fillStyle='#cb9a65';c.fillRect(x+1,y-1,1,1);}
  }c.restore();
 }
 return Object.freeze({reset,emit,tick,draw,inspect:()=>({count:drops.length,emitted:{...counts},drops:drops.map(d=>({...d}))})});
}
// Short wind lines live behind/outside the body in projected travel direction,
// never across the whole screen or across the car's readable silhouette.
export function drawRallyBoostStreaks(c,r,q,screen,time){
 const speed=Math.hypot(r.vx,r.vy);if(!(r.boost>0)||speed<25)return 0;
 const fx=r.vx/speed,fy=r.vy/speed,back=q.fx*fx+q.fy*fy>=0?1:-1,strength=clamp(speed/140,.3,1.55),fade=clamp(r.boost/.22,0,1),colors=['#8edbd3','#e8f7c9','#efcb83'];
 c.save();c.lineWidth=1;let n=0;
 for(let i=0;i<8;i++){
  const side=i%2?1:-1,k=Math.floor(i/2),phase=(time*10+k*.37+i*.19)%1,lateral=q.halfWidth+3+k*2.6;
  const backstep=(q.halfLength*.13+k*3+phase*8),x=r.x-q.fx*back*backstep+q.rx*lateral*side,y=r.y-q.fy*back*backstep+q.ry*lateral*side;
  const l=(13+k*2+phase*9)*strength,front=screen(x,y),tail=screen(x-fx*l,y-fy*l);
  c.globalAlpha=fade*(.49+.40*(1-phase));c.strokeStyle=colors[i%3];c.beginPath();c.moveTo(Math.round(front.x),Math.round(front.y));c.lineTo(Math.round(tail.x),Math.round(tail.y));c.stroke();n++;
  if(k===1||k===3){const gleam=screen(x-fx*l*.28,y-fy*l*.28);c.globalAlpha=fade*.88;c.strokeStyle='#fff0be';c.beginPath();c.moveTo(Math.round(front.x),Math.round(front.y));c.lineTo(Math.round(gleam.x),Math.round(gleam.y));c.stroke();}
 }c.restore();return n;
}

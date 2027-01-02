// Transient, visual-only world ground splats. WeakMap means no saved actor
// fields, hibernation data, or terrain/gameplay mutation.
const trails=new WeakMap(),CAP=192,SPACING=12,LIFE=3.2;
const scene=g=>(g.trainTest?.activeTwilightReality?'twilight:':'')+(g.trainTest?.design?.activeRoom||'surface');
function state(g){let s=trails.get(g);if(!s){s={marks:[],actors:new WeakMap()};trails.set(g,s);}return s;}
const hash=(n,i)=>Math.sin(n*13.719+i*7.133)*.5+.5;
export function recordMudGolemTravel(g,a,oldX,oldY,moved){
 if(a.kind!=='mud_golem'||!(moved>.01)||!Number.isFinite(moved))return;
 const s=state(g),key=scene(g),now=g.time||0;
 let carry=s.actors.get(a);if(!carry||carry.scene!==key)carry={distance:0,scene:key};s.actors.set(a,carry);
 s.marks=s.marks.filter(p=>now-p.time<LIFE);
 for(let d=SPACING-carry.distance,n=0;d<=moved&&n<8;d+=SPACING,n++){
  const t=d/moved,x=oldX+(a.x-oldX)*t,y=oldY+(a.y-oldY)*t,z=Math.round(x*13+y*7);
  const off=hash(z,1)*4-2;s.marks.push({x:x+off,y:y+hash(z,2)*2-1,time:now,key,seed:z});
 }
 carry.distance=(carry.distance+moved)%SPACING;
 if(s.marks.length>CAP)s.marks.splice(0,s.marks.length-CAP);
}
export function mudGolemTrailCount(g){return trails.get(g)?.marks.length||0;}
export function drawMudGolemTrail(c,g,time,visible=()=>true){
 const s=trails.get(g);if(!s?.marks.length)return 0;
 const now=Number.isFinite(time)?time:g.time||0,key=scene(g),alpha=c.globalAlpha;
 s.marks=s.marks.filter(p=>now-p.time<LIFE);
 c.save();let count=0;
 for(const p of s.marks){
  const fade=1-Math.max(0,now-p.time)/LIFE;if(!fade||p.key!==key||!visible(p,13))continue;
  const x=Math.round(p.x),y=Math.round(p.y),w=Math.max(1,Math.round((4+hash(p.seed,3)*3)*Math.sqrt(fade))),h=Math.max(1,Math.round(w*.43));c.globalAlpha=alpha*fade*.72;
  c.fillStyle='#654330';c.fillRect(x-w+1,y-h,2*w-2||1,2*h+1);c.fillRect(x-w,y-h+1,2*w+1,Math.max(1,2*h-1));
  c.fillStyle='#a97548';c.fillRect(x-w+2,y-h+1,Math.max(1,w+1),Math.max(1,h));
  c.fillStyle='#c89a62';c.fillRect(x-w+2,y-h,Math.max(1,Math.min(4,w)),1);
  c.fillStyle='#815739';for(let i=0;i<2;i++){const n=hash(p.seed,4+i),sign=i?1:-1;c.fillRect(x+sign*(w+1+Math.round(n*3)),y+Math.round(n*h)-1,1+Math.round(n),1);}
  count++;
 }
 c.restore();return count;
}

import {HUNT_WORLD_WIDTH,HUNT_WORLD_HEIGHT} from './felix-arcade-survivor-world.mjs';
// Fixed-step flame trail: one damage tick per foe, even where patches overlap.
export const FLAME_CAP=48;
const STEP=.4,SPACING=11;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function flamePathStats(level,stats){return {damage:stats.damage,r:stats.range,duration:2.2+(level-1)*.72+(level===5?.5:0)};}
export function validFlamePath(d){
 return !!d&&Number.isFinite(d.clock)&&d.clock>=0&&d.clock<STEP+1e-6&&Array.isArray(d.patches)&&d.patches.length<=FLAME_CAP&&d.patches.every(p=>
  ['x','y','r','damage','t','max'].every(k=>Number.isFinite(p[k]))&&p.x>=0&&p.x<=HUNT_WORLD_WIDTH&&p.y>=0&&p.y<=HUNT_WORLD_HEIGHT&&p.r>0&&p.r<=64&&p.damage>0&&p.damage<=10000&&p.t>0&&p.max<=6&&p.t<=p.max);
}
export function createFlamePath(){
 const patches=[],free=[],affected=new Map();let clock=0;
 function reset(){while(patches.length)free.push(patches.pop());clock=0;affected.clear();}
 function deposit(x,y,a){
  const prev=patches[patches.length-1];if(prev&&Math.hypot(prev.x-x,prev.y-y)<SPACING)return false;
  // Loops cannot stack arbitrarily; refresh the same ground without multiplying damage.
  const nearby=patches.find(p=>Math.hypot(p.x-x,p.y-y)<SPACING*.72);
  if(nearby){Object.assign(nearby,{r:a.r,damage:a.damage,t:a.duration,max:a.duration});return false;}
  const patch=free.pop()||(patches.length>=FLAME_CAP?patches.shift():{});
  Object.assign(patch,{x,y,r:a.r,damage:a.damage,t:a.duration,max:a.duration});patches.push(patch);return true;
 }
 function update(dt,query,damage){
  if(!patches.length){clock=0;return;}
  clock+=dt;
  if(clock+1e-9>=STEP){clock=Math.max(0,clock-STEP);affected.clear();
    for(const p of patches)for(const e of query(p.x,p.y,p.r+18))if(!e.dead&&Math.hypot(e.x-p.x,e.y-p.y)<p.r+(e.def?.r||0)){
      affected.set(e,Math.max(affected.get(e)||0,p.damage));
    }
    for(const [e,amt] of affected)damage(e,amt);
    affected.clear();
  }
  for(let i=patches.length-1;i>=0;i--){const p=patches[i];p.t-=dt;if(p.t<=0){patches.splice(i,1);free.push(p);}}
 }
 function exportSave(){return {clock,patches:patches.map(p=>({...p}))};}
 function importSave(d){if(!validFlamePath(d))return false;reset();clock=d.clock;
  for(const p of d.patches)patches.push(Object.assign(free.pop()||{},p));return true;
 }
 return {patches,reset,deposit,update,exportSave,importSave};
}
// Native 384x216 canvas: limited stepped alpha bands create a soft, readable
// feathered glow, not a full solid overlay or a gradient allocation every frame.
function circle(c,x,y,r,alpha,color){if(r<=0||alpha<=0)return;c.globalAlpha=alpha;c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill?.();}
function rim(c,x,y,r,alpha,color){c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=1;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();}
export function drawHuntArea(c,x,y,r,color,progress,kind='impact'){
 progress=clamp(progress,0,1);x=Math.round(x);y=Math.round(y);
 const impact=kind==='impact',fade=impact?Math.pow(1-progress,.85):.75;
 const radius=impact?r*(.34+.66*progress):r;
 // Preserve true circular collision footprint. The growing impact reaches
 // exactly the same outer circle as the telegraph/damage radius.
 circle(c,x,y,radius,.10*fade,color);
 circle(c,x,y,radius*.88,.14*fade,color);
 circle(c,x,y,radius*.67,.13*fade,color);
 rim(c,x,y,radius,.56*fade,color);
 if(!impact){rim(c,x,y,r*.96,.43+.15*progress,color);circle(c,x,y,r*.92*progress,.12,color);}
 else if(progress<.78)rim(c,x,y,radius*.78,.23*fade,color);
 c.globalAlpha=1;
}
// Cache at most a handful of radius variants; all flame patches use a single
// pre-rasterized native texture per draw instead of repeatedly rasterizing circles.
const flameStamps=new Map();
function flameStamp(r){
 const n=Math.max(1,Math.min(32,Math.ceil(r))),size=n*2+2;
 if(flameStamps.has(n))return flameStamps.get(n);
 if(typeof OffscreenCanvas!=='function')return null;
 const stamp=new OffscreenCanvas(size,size),g=stamp.getContext('2d');
 if(!g)return null;
 const grad=g.createRadialGradient(n+1,n+1,0,n+1,n+1,n);
 grad.addColorStop(0,'rgba(255,179,81,.38)');grad.addColorStop(.52,'rgba(230,108,42,.30)');grad.addColorStop(.82,'rgba(229,100,37,.16)');grad.addColorStop(1,'rgba(229,100,37,0)');
 g.fillStyle=grad;g.fillRect(0,0,size,size);flameStamps.set(n,stamp);return stamp;
}
export function drawFlamePatch(c,p,cx,cy,time){
 const x=Math.round(p.x-cx),y=Math.round(p.y-cy),fade=clamp(p.t/.8,0,1),r=p.r;
 const stamp=flameStamp(r);if(stamp){c.globalAlpha=fade;c.drawImage(stamp,Math.round(x-stamp.width/2),Math.round(y-stamp.height/2));}else{circle(c,x,y,r,.13*fade,'#f57c36');circle(c,x,y,r*.80,.19*fade,'#e7853d');circle(c,x,y,r*.53,.18*fade,'#ffd381');}
 // Low-frequency, deterministic pixel embers; no new particles or random state.
 const hash=Math.floor(p.x*11+p.y*17),frame=Math.floor(time*6)+hash;
 c.globalAlpha=.92*fade;c.fillStyle='#f79b4b';
 for(let i=0;i<2;i++){const dx=((hash+i*13)%11)-5,dy=((hash+i*7)%7)-3;
   const h=2+((frame+i*2)%3+3)%3;c.fillRect(x+dx-1,y+dy-h,3,h);c.fillRect(x+dx,y+dy-h-1,1,2);}
 c.globalAlpha=.85*fade;c.fillStyle='#ffe2a3';c.fillRect(x+((hash%7)-3),y-2,1,2);c.globalAlpha=1;
}

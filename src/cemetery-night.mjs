import {cemeteryTrainObstacles,divertCemeteryTrainMist,deflectCemeteryTrainDust} from './cemetery-train-flow.mjs';
// World-space density material. Keep the field on a fixed lattice as the camera
// moves, and share its alpha with the character pass without a GPU readback.
const fields=new WeakMap();
const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=n=>{const u=clamp(n);return u*u*(3-2*u);};
const mix=(a,b,t)=>a+(b-a)*t;
function hash(x,y){
 let h=Math.imul(x,374761393)^Math.imul(y,668265263);
 h=Math.imul(h^(h>>>13),1274126177);
 return ((h^(h>>>16))>>>0)/4294967296;
}
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
 return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
}
// Routes use the loaded grave plots, independent of the camera crop.
// The same clock samples the head, light and every point in the tail.
const routesByView=new WeakMap();
const tau=Math.PI*2;
export function graveFlights(markers){
 const groups=new Map(),routes=[];
 for(const p of markers){
  if(p.kind!=='gravestone'||p.depleted)continue;
  const key=p.id.startsWith('cemetery-cache:')?'garden':Math.floor(p.x/800)+':'+Math.floor(p.y/800);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(p);
 }
 for(const [key,stones] of groups){
  if(stones.length<2)continue;
  const cx=stones.reduce((v,p)=>v+p.x,0)/stones.length,cy=stones.reduce((v,p)=>v+p.y,0)/stones.length;
  stones.sort((a,b)=>Math.atan2(a.y-cy,a.x-cx)-Math.atan2(b.y-cy,b.x-cx));
  const stops=[];
  let period=0;
  for(const [i,p] of stones.entries()){
   const next=stones[(i+1)%stones.length];
   const turns=1+(hash(p.x,p.y)>.5?1:0),orbit=turns*3.6;
   const travel=Math.max(1.8,Math.hypot(next.x-p.x,next.y-p.y)/78);
   stops.push({p,next,start:period,turns,orbit,travel});
   period+=orbit+travel;
  }
  const count=Math.ceil(stones.length/3);
  for(let n=0;n<count;n++){
   const phase=hash(cx+n,cy)*tau;
   routes.push({id:'wisp:'+key+':'+n,phase,stops,period,offset:period*(n+.23)/count,sign:n%2?-1:1});
  }
 }
 return routes;
}
function flights(view,markers){
 const old=routesByView.get(view);
 const active=[];
 for(const p of markers)if(p.kind==='gravestone'&&!p.depleted)active.push(p);
 if(old&&old.active.length===active.length&&active.every((p,i)=>p===old.active[i]&&p.x===old.x[i]&&p.y===old.y[i]))return old.routes;
 const routes=graveFlights(active);
 routesByView.set(view,{active,x:active.map(p=>p.x),y:active.map(p=>p.y),routes});
 return routes;
}
export function wispAt(route,time){
 const shift=route.transfer;
 if(shift&&time<shift.end){
  if(time<shift.start){const u=clamp(time-(shift.start-1))*32,i=Math.min(31,Math.floor(u)),a=shift.history[i],b=shift.history[i+1]||a;return {x:mix(a.x,b.x,u-i),y:mix(a.y,b.y,u-i),ground:mix(a.ground,b.ground,u-i)};}
  const u=smooth((time-shift.start)/(shift.end-shift.start));return {x:mix(shift.from.x,shift.to.x,u),y:mix(shift.from.y,shift.to.y,u)-8*Math.sin(Math.PI*u)**2,ground:mix(shift.from.ground,shift.to.ground,u)};
 }
 if(route.idle){const t=time-route.idle.at;return {x:route.idle.x+5*Math.sin(t*.7),y:route.idle.y-3*Math.sin(t*1.4),ground:route.idle.ground};}

 const {period,offset,stops,sign,phase}=route;
 const clock=((time+offset)%period+period)%period;
 const stop=stops.find(s=>clock<s.start+s.orbit+s.travel)||stops.at(-1);
 const {p,next,orbit,travel}=stop,local=clock-stop.start;
 let x,ground,lift=0;
 if(local<orbit){
  const a=sign*tau*local/3.6;
  x=p.x+30*Math.cos(a);
  ground=p.y+17*Math.sin(a);
 }else{
  const u=(local-orbit)/travel,f=smooth(u);
  // The curved transfer leaves and arrives on the orbit tangent.
  x=mix(p.x,next.x,f)+30+Math.sin(Math.PI*u)**2*12*sign;
  ground=mix(p.y,next.y,f)+sign*17*tau/3.6*travel*u*(1-u)*(1-2*u);
  lift=18*Math.sin(Math.PI*u)**2;
 }
 return {x,y:ground-19-lift-3*Math.sin(time*3.2+phase),ground};
}
function glow(c,x,y,r,rgb,opacity){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'rgba('+rgb+','+opacity+')');
 g.addColorStop(.37,'rgba('+rgb+','+opacity*.38+')');
 g.addColorStop(1,'rgba('+rgb+',0)');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
// Shared by the cemetery lights and the spectral skull. The sampler returns
// historical world positions, so the tail follows turns in either case.
export function drawSpectralTrail(c,head,sample,t,phase,alpha=1,scale=1){
 const lilac=phase>4.5,rgb=lilac?'183,149,255':'62,239,219';
 if(scale>2){
  // Wide spectral ribbons keep the enlarged trail soft and continuous.
  const points=[];
  for(let i=0;i<=40;i++){const q=sample(i*.875*scale/40);if(!q)break;points.push(q);}
  if(points.length<2)return;
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=alpha;
  const strength=c.globalAlpha;
  c.lineCap='round';c.lineJoin='round';
  for(let i=0;i<points.length-1;i+=4){
   const f=1-i/40,end=Math.min(i+4,points.length-1);
   for(const [width,opacity] of [[20,.045],[10,.075],[3,.14]]){
    c.globalAlpha=strength*f*f*opacity;c.strokeStyle='rgb('+rgb+')';c.lineWidth=width*(.3+.7*f);
    c.beginPath();c.moveTo(points[i].x,points[i].y);
    for(let j=i+1;j<=end;j++)c.lineTo(points[j].x,points[j].y);
    c.stroke();
   }
   if(i%8===0){c.globalAlpha=strength*f*f;glow(c,points[i].x,points[i].y,34*f+5,rgb,.20);}
  }
  for(let i=1;i<points.length;i+=2){
   const f=1-i/40,q=points[i];
   c.globalAlpha=strength*f*f*.48;c.fillStyle=lilac?'#c9aaff':'#79ffeb';
   c.fillRect(Math.round(q.x+Math.sin(t*3+i)*4*f),Math.round(q.y+Math.cos(t*3+i)*4*f),2,2);
  }
  c.restore();return;
 }
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=alpha;
 const strength=c.globalAlpha;
 glow(c,head.x,head.y,(34+4*Math.sin(t*4+phase))*scale,rgb,.42);
 for(let i=25;i>=0;i--){
  const f=1-i/26,q=sample(i*.035*scale);
  if(!q)continue;
  const u=Math.round(q.x),v=Math.round(q.y+Math.sin(t*6-i*.47)*i*.18*scale);
  c.globalAlpha=strength*Math.pow(f,scale>1?1.15:2)*.48;
  c.fillStyle=lilac?'#c9aaff':'#79ffeb';
  const r=(i>10?1:2)*scale;c.fillRect(Math.round(u-r),Math.round(v-r),Math.round(r*2),Math.round(r*2));
  if(i%4===0)c.fillRect(u+Math.round(Math.sin(i)*6),v+4,1,1);
 }
 c.restore();
}
export function drawWisp(c,w){
 const {route,t,alpha}=w,head=wispAt(route,t),phase=route.phase,lilac=phase>4.5;
 drawSpectralTrail(c,head,age=>wispAt(route,t-age),t,phase,alpha);
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=alpha;
 const u=Math.round(head.x),v=Math.round(head.y);
 c.fillStyle=lilac?'#b993ff':'#52d9cf';c.fillRect(u-3,v-2,7,5);c.fillRect(u-2,v-4,5,8);
 c.fillStyle='#e5fff5';c.fillRect(u-1,v-3,3,5);c.fillRect(u,v-5,2,3);
 c.fillRect(u+Math.round(Math.sin(t*5+phase)),v-7,1,2);
 c.restore();
}
// Reuse soft halos, so hundreds of motes do not create
// hundreds of radial gradients per frame.
function mote(rgb,r){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=14;
 glow(canvas.getContext('2d'),7,7,4+r,rgb,.36);
 return canvas;
}
function material(view,bounds,minStep=4){
 const step=Math.max(minStep,Math.ceil((bounds.right-bounds.left)/256),Math.ceil((bounds.bottom-bounds.top)/150));
 const w=Math.ceil((bounds.right-bounds.left)/step)+15,h=Math.ceil((bounds.bottom-bounds.top)/step)+15;
 let m=fields.get(view);
 if(!m||m.w!==w||m.h!==h||m.step!==step){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const pen=canvas.getContext('2d');
  m={step,w,h,canvas,pen,image:pen.createImageData(w,h),flowX:new Float32Array(w*h),
   flowY:new Float32Array(w*h),mask:new Float32Array(w*h),region:new Map(),fringe:new Map(),
   cool:mote('112,231,219',1),warm:mote('255,181,84',1),bright:mote('112,231,219',2)};
  fields.set(view,m);
 }
 return m;
}
// Bend the noise coordinates along the sides of each footprint. A soft
// exclusion zone removes fog from the solid interior and gathers it at the rim.
function divert(m,p){
 const b=p.graveyardFootprint;
 if(!b||p.depleted||p.falling)return;
 const {x,y,w,h,step,flowX,flowY,mask}=m;
 const cx=b.x+b.w/2,cy=b.y+b.h/2,rx=b.w/2,ry=b.h/2;
 const reach=p.kind==='mausoleum'||p.kind==='keeper-cottage'?47:26;
 for(let j=Math.max(0,Math.floor((cy-ry-reach-y)/step));j<h&&y+j*step<cy+ry+reach;j++)
  for(let i=Math.max(0,Math.floor((cx-rx-reach-x)/step));i<w&&x+i*step<cx+rx+reach;i++){
   const dx=x+i*step-cx,dy=y+j*step-cy,k=j*w+i;
   const a=Math.abs(dx)-rx,b=Math.abs(dy)-ry;
   const dist=Math.hypot(Math.max(0,a),Math.max(0,b))+Math.min(0,Math.max(a,b));
   if(dist>=reach)continue;
   const weight=smooth(1-dist/reach);
   mask[k]*=smooth((dist+4)/13)*(1+.42*weight);
   flowX[k]+=weight*dx/(rx+10)*14;
   flowY[k]+=weight*dy/(ry+8)*19;
  }
}
// A short camera-local history keeps wakes out of saves. Reject teleports
// and leave resting, airborne and mounted actors out of the flow.
function disturb(m,party,time){
 const wakes=m.wakes??=new Map();
 for(const [id,trail] of wakes)if(time<trail.at||time-trail.at>1.35)wakes.delete(id);
 for(const p of party){
  if(p.trainRide||p.pirateRide||p.broomMount||p.swimming||p.jumpHeight>3||p.hp<=0)continue;
  let trail=wakes.get(p.id);
  if(!trail){trail={at:time,x:p.x,y:p.y,drops:[]};wakes.set(p.id,trail);}
  const dx=p.x-trail.x,dy=p.y-trail.y,d=Math.hypot(dx,dy);
  if(d>70)trail.drops.length=0;
  else if(d>=4&&p.moving){
   trail.drops.push({x:trail.x,y:trail.y,at:time,nx:-dy/d,ny:dx/d});
   if(trail.drops.length>24)trail.drops.shift();
  }
  if(d>=4){trail.x=p.x;trail.y=p.y;}
  trail.at=time;
 }
 for(const trail of wakes.values())for(const drop of trail.drops){
  const age=time-drop.at;
  if(age>=1.3||age<0)continue;
  const r=12+age*14,fade=1-age/1.3;
  for(let j=Math.max(0,Math.floor((drop.y-r-m.y)/m.step));j<m.h&&m.y+j*m.step<drop.y+r;j++)
   for(let i=Math.max(0,Math.floor((drop.x-r-m.x)/m.step));i<m.w&&m.x+i*m.step<drop.x+r;i++){
    const dx=m.x+i*m.step-drop.x,dy=m.y+j*m.step-drop.y,k=j*m.w+i;
    const dist=Math.hypot(dx,dy)/r;
    if(dist>=1)continue;
    const push=(dx*drop.nx+dy*drop.ny)*fade*(1-dist);
    m.flowX[k]+=drop.nx*push;m.flowY[k]+=drop.ny*push;
    m.mask[k]*=1+fade*(.07*Math.sin(dist*Math.PI)-.32*smooth(1-dist));
   }
 }
}
// Feather only the mist. Dust still uses the actual cemetery boundary.
const weights=[1,4,6,4,1];
export function cemeteryMistWeight(zone,i,j){
 let total=0;
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)
  total+=weights[dx+2]*weights[dy+2]*zone(i+dx,j+dy);
 const coverage=total/256;
 // Let wisps reach across the fence without dimming the inner bank.
 return coverage*(1.85-.85*coverage);
}
function update(m,bounds,time,forest,inside,party,frequency=20){
 const {w,h,step,image,flowX,flowY,mask}=m;
 const frame=Math.floor(time*frequency);
 if(m.frame===frame&&bounds.left>=m.x&&bounds.top>=m.y&&bounds.right<m.x+w*step&&bounds.bottom<m.y+h*step)return;
 m.frame=frame;m.x=(Math.floor(bounds.left/step)-7)*step;m.y=(Math.floor(bounds.top/step)-7)*step;
 flowX.fill(0);flowY.fill(0);mask.fill(1);
 for(const o of forest)if(o.graveyard)divert(m,o);
 for(const o of m.trainObstacles||[])divertCemeteryTrainMist(m,o);
 disturb(m,party,time);
 if(m.region.size>1800){m.region.clear();m.fringe.clear();}
 function ground(i,j){
  const key=i*4096+j;
  if(!m.region.has(key)){const coverage=inside(i*64,j*64);m.region.set(key,typeof coverage==='number'?coverage:coverage?1:0);}
  return m.region.get(key);
 }
 function zone(i,j){
  const key=i*4096+j;
  let value=m.fringe.get(key);
  if(value===undefined){
   value=cemeteryMistWeight(ground,i,j);
   m.fringe.set(key,value);
  }
  return value;
 }
 // Reuse each pair of interpolated columns until the next lattice cell.
 let column,left,right;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=j*w+i,x=m.x+i*step,y=m.y+j*step;
  const a=Math.floor(x/64);
  if(i===0||column!==a){
   const b=Math.floor(y/64),v=smooth(y/64-b);
   left=i&&a===column+1?right:mix(zone(a,b),zone(a,b+1),v);
   right=mix(zone(a+1,b),zone(a+1,b+1),v);
   column=a;
  }
  const edge=mix(left,right,smooth(x/64-a));
  const out=k*4;
  if(!edge||!mask[k]){image.data[out+3]=0;continue;}
  const t=frame/frequency,px=x-flowX[k],py=y-flowY[k];
  const curl=noise((px+t*5)/92,(py-t*3)/57)-.5;
  const broad=noise((px-t*12)/119,(py+curl*48)/49);
  const thread=noise((px-t*21+curl*42)/61,(py+t*3+broad*23)/15);
  const bank=smooth((broad*.61+thread*.26+curl*.13-.19)/.53);
  image.data[out]=83+bank*50;image.data[out+1]=138+bank*54;image.data[out+2]=169+thread*44;
  image.data[out+3]=Math.min(163,edge*mask[k]*(9+139*bank));
 }
 m.pen.putImageData(image,0,0);
}
export function mistOpacity(m,p){
 if(!m||p.trainRide||p.swimming||p.broomMount)return 0;
 const u=(p.x-m.x)/m.step,v=(p.y-m.y)/m.step,i=Math.floor(u),j=Math.floor(v);
 if(i<0||i>=m.w-1||j<0||j>=m.h-1)return 0;
 const sample=(x,y)=>m.image.data[(y*m.w+x)*4+3]/255;
 return mix(mix(sample(i,j),sample(i+1,j),u-i),mix(sample(i,j+1),sample(i+1,j+1),u-i),v-j)*m.alpha*clamp(1-(p.jumpHeight||0)/32);
}
export function prepareCemeteryNight(view,bounds,time,dark,forest,subjects,inside,party=[],markers=forest,trainCars=[]){
 if(dark<=0||bounds.left>6500||bounds.right<1200||bounds.bottom<4300||bounds.top>9000)return null;
 const m=material(view,bounds);
 m.trainObstacles=cemeteryTrainObstacles(trainCars,bounds);
 update(m,bounds,time,forest,inside,party);m.alpha=smooth(dark);
 m.lights=[];
 for(const route of flights(view,markers)){
  const head=wispAt(route,time);
  if(head.x<bounds.left-140||head.x>bounds.right+140||head.y<bounds.top-140||head.y>bounds.bottom+140)continue;
  const previous=wispAt(route,time-.12);
  m.lights.push({owner:route.id,x:head.x,y:head.ground,height:head.ground-head.y,
   dustY:head.y,velocityX:(head.x-previous.x)/.12,velocityY:(head.y-previous.y)/.12,
   radius:108,intensity:.83*m.alpha,color:route.phase>4.5?'#bc9bff':'#60ffe1'});
  subjects.push({depth:head.ground,wisp:{route,t:time,alpha:m.alpha}});
 }
 return m;
}
export function drawCemeteryMist(c,m){
 if(!m)return;
 c.save();c.globalAlpha*=m.alpha;c.imageSmoothingEnabled=true;
 c.drawImage(m.canvas,m.x-m.step/2,m.y-m.step/2,m.w*m.step,m.h*m.step);
 c.globalCompositeOperation='lighter';
 for(const source of m.lights){
  const density=mistOpacity(m,source);
  glow(c,source.x,source.y,52,source.color==='#bc9bff'?'183,149,255':'61,221,202',.08+density*.24);
 }
 c.restore();
}
// World-space density stays fixed as the camera moves. Nearby lights part the
// dust smoothly, with a small sideways drift in the direction of their travel.
const dustCells=new Map();
export function cemeteryDustCell(i,j){
 const key=i*4096+j, cached=dustCells.get(key);
 if(cached)return cached;
 const patch=noise(i*34/155,j*34/112)*.7+noise(i*34/59+31,j*34/67-17)*.3;
 const density=.22+1.65*patch;
 const count=Math.floor(density)+(hash(i+81,j-37)<density%1?1:0);
 const points=[];
 for(let k=0;k<count;k++){
  const seedX=hash(i+193*k+17,j-47*k),seedY=hash(j+79*k-29,i+131*k);
  points.push({x:(i+seedX)*34,y:(j+seedY)*34,phase:hash(i+143*k+143,j-71*k)*tau});
 }
 if(dustCells.size>=8192)dustCells.clear();
 dustCells.set(key,points);
 return points;
}
export function deflectCemeteryDust(x,y,lights){
 let px=0,py=0;
 for(const light of lights||[]){
  const dx=x-light.x,dy=y-(light.dustY??light.y),distance=Math.hypot(dx,dy);
  if(distance>=72)continue;
  const force=27*smooth(1-distance/72),denom=Math.max(12,distance);
  const speed=Math.hypot(light.velocityX||0,light.velocityY||0)||1;
  px+=force*(dx/denom-(light.velocityY||0)/speed*.22);
  py+=force*(dy/denom+(light.velocityX||0)/speed*.22);
 }
 const length=Math.hypot(px,py),limit=length>36?36/length:1;
 return {x:x+px*limit,y:y+py*limit};
}
export function drawCemeteryDust(c,m,bounds,time){
 if(!m)return;
 c.save();c.globalCompositeOperation='lighter';
 for(let j=Math.floor((bounds.top-56)/34);j<=Math.floor((bounds.bottom+56)/34);j++)
  for(let i=Math.floor((bounds.left-56)/34);i<=Math.floor((bounds.right+56)/34);i++)
   for(const mote of (m.lowDensity&&(i+j)%3?[]:cemeteryDustCell(i,j))){
   const {phase}=mote,t=time*(.46+phase/tau*.54)+phase;
   const pos=deflectCemeteryDust(mote.x+Math.sin(t)*11,mote.y+Math.cos(t*1.2)*9,m.lights);
   const parted=m.trainObstacles?.length?deflectCemeteryTrainDust(pos.x,pos.y,m.trainObstacles):pos;if(parted.hidden)continue;
   const x=Math.round(parted.x),y=Math.round(parted.y);
   if(!m.region.get(Math.round(x/64)*4096+Math.round(y/64)))continue;
   c.globalAlpha=m.alpha*(.06+.58*smooth(.5+.5*Math.sin(t*2.1)));
   const warm=phase>4.7,r=phase<.55?2:1;
   c.drawImage(warm?m.warm:r===2?m.bright:m.cool,x-7,y-7);
   c.fillStyle=warm?'#ffdf94':'#b5fff4';c.fillRect(x,y,r,r);
   }
 c.restore();
}

// The rose walk sheds a few windblown petals. A nearby step lifts them
// briefly off the paving, then they settle back into the prevailing drift.
export function rosePetals(bush,time,party,subjects){
 const wind=time*.85+bush.variant*.8;
 for(let i=0;i<4;i++){
  const seed=hash(bush.x,i),age=(time*(.115+seed*.07)+seed*41)%1;
  const x=bush.x+Math.round(8*Math.sin(wind+i)+age*18-9);
  const y=bush.y+age*(25+seed*41);
  const player=party.find(p=>p.moving&&!p.trainRide&&!p.broomMount&&!p.swimming&&!p.jumpHeight&&Math.hypot(x-p.x,y-p.y)<35);
  const push=player?smooth(1-Math.hypot(x-player.x,y-player.y)/35):0;
  const lift=22*(1-smooth(age*1.9))+push*13;
  const u=x+(player?push*(x-player.x)*.9:0);
  subjects.push({depth:y,petal:{x:Math.round(u),y:Math.round(y-lift),alpha:smooth(age*12)*smooth((1-age)*7),flip:Math.sin(wind*5+i)>0}});
 }
}
export function drawRosePetal(c,p){
 c.save();c.globalAlpha*=p.alpha;
 c.fillStyle='#832d44';c.fillRect(p.x,p.y,3,2);
 c.fillStyle=p.flip?'#f58883':'#cc4758';c.fillRect(p.x+1,p.y-1,p.flip?2:1,2);
 c.restore();
}

// Separate cache per view keeps ordinary cemetery and forest masks isolated.
// The forest is misty in daylight and denser at night, with reduced sample
// resolution/refresh on handheld. Never allocate a full forest-sized texture.
const forestMistViews=new WeakMap();
export function prepareForbiddenForestMist(view,bounds,time,dark,forest,subjects,inside,party,markers,handheld=false){
 let owner=forestMistViews.get(view);if(!owner){owner={};forestMistViews.set(view,owner);}
 const m=material(owner,bounds,handheld?12:7);m.trainObstacles=[];
 update(m,bounds,time,forest,inside,party,handheld?6:12);m.alpha=.68+.27*smooth(dark);m.lights=[];m.lowDensity=handheld;
 for(const route of flights(owner,markers)){
  const head=wispAt(route,time);if(head.x<bounds.left-120||head.x>bounds.right+120||head.y<bounds.top-120||head.y>bounds.bottom+120)continue;
  const alpha=.38+.62*smooth(dark),prior=wispAt(route,time-.12);
  m.lights.push({owner:route.id,x:head.x,y:head.ground,height:head.ground-head.y,dustY:head.y,velocityX:(head.x-prior.x)/.12,velocityY:(head.y-prior.y)/.12,radius:89,intensity:.54*alpha,color:route.phase>4.5?'#bc9bff':'#60ffe1'});
  subjects.push({depth:head.ground,wisp:{route,t:time,alpha}});
 }
 return m;
}

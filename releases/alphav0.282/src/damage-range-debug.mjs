// Developer-only visualization of the predicates actually evaluated by combat.
// No trace state is created or rendered unless at least one toggle is enabled.
export const damageDebug={player:false,enemy:false};
const traces=new WeakMap();
const CAP=96;
export function setDamageDebug(side,on){
 if(side!=='player'&&side!=='enemy')return;
 damageDebug[side]=!!on;
 // Invalidate retained samples when disabling; they must never reappear after toggling.
 epochs[side]++;
}
const epochs={player:0,enemy:0};
const ttlFor=kind=>kind==='sample'?.12:kind==='contact'?.52:.44;
function append(g,side,shape,x,y,a,b,c,d,label,source,kind){
 if(!damageDebug[side]||!g||!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(g.time))return;
 let state=traces.get(g);
 if(!state){state={player:null,enemy:null};traces.set(g,state);}
 let ring=state[side];
 if(!ring||ring.epoch!==epochs[side]){ring={entries:[],next:0,epoch:epochs[side]};state[side]=ring;}
 const prev=ring.entries[(ring.next+CAP-1)%CAP];
 // Repeated contact tests of the same stationary shape update its timestamp only.
 if(prev&&prev.shape===shape&&prev.x===x&&prev.y===y&&prev.a===a&&prev.b===b&&prev.c===c&&prev.d===d&&prev.label===label&&prev.room===(source?.room||null)&&prev.world===g.trainTest&&prev.seed===g.seed){prev.at=g.time;return;}
 const r=ring.entries[ring.next]||{};
 r.shape=shape;r.x=x;r.y=y;r.a=a;r.b=b;r.c=c;r.d=d;r.label=label;r.at=g.time;r.ttl=ttlFor(kind);r.kind=kind;
 r.room=source?.room||null;r.floor=source?.pirateRide?.level||null;r.ship=source?.pirateRide?.shipId||null;
 r.world=g.trainTest;r.seed=g.seed;r.environment=g.generatedEnvironment;
 ring.entries[ring.next]=r;ring.next=(ring.next+1)%CAP;
}
// Shapes are in world coordinates, not sprite coordinates. Most projectile tests
// are discrete center probes; retaining each probe honestly shows the tested trail.
export const traceCircle=(g,side,x,y,r,label,source,kind='area')=>append(g,side,'circle',x,y,r,0,0,0,label,source,kind);
export const traceRect=(g,side,x,y,w,h,label,source)=>append(g,side,'rect',x,y,w,h,0,0,label,source,'area');
export const traceSector=(g,side,x,y,r,fx,fy,arc,label,source)=>append(g,side,'sector',x,y,r,Math.atan2(fy||0,fx||0),arc*Math.PI/360,0,label,source,'area');
export function traceCone(g,side,x,y,r,fx,fy,dot,label,source){
 // A normalized dot-product bound is a circular sector; compensate for actual
 // direction magnitude (usually exactly one).
 const n=Math.hypot(fx,fy);
 if(n<=0){if(dot<=0)traceCircle(g,side,x,y,r,label,source);return;}
 const cos=dot/n;if(cos>1)return;
 traceSector(g,side,x,y,r,fx,fy,Math.acos(Math.max(-1,cos))*360/Math.PI,label,source);
}
export const traceLane=(g,side,x,y,angle,lo,hi,halfWidth,label,source)=>hi>=lo&&append(g,side,'lane',x,y,angle,lo,hi,halfWidth,label,source,'area');
export const traceCapsule=(g,side,x,y,x2,y2,r,label,source)=>append(g,side,'capsule',x,y,x2,y2,r,0,label,source,'sample');
export const traceHalfDisk=(g,side,x,y,r,fx,fy,offset,label,source)=>append(g,side,'halfDisk',x,y,r,Math.atan2(fy,fx),offset/(Math.hypot(fx,fy)||1),0,label,source,'area');
export const traceDiskIntersection=(g,side,x,y,r,x2,y2,r2,label,source)=>append(g,side,'intersection',x,y,r,x2,y2,r2,label,source,'area');
export const traceRing=(g,side,x,y,outer,inner,label,source)=>append(g,side,'ring',x,y,outer,inner,0,0,label,source,'area');
export const traceCross=(g,side,x,y,r,width,angle,label,source)=>append(g,side,'cross',x,y,r,width,angle,0,label,source,'area');
export const traceContact=(g,side,target,label='Resolved hit (contact only)')=>target&&append(g,side,'point',target.room?target.roomX??target.x:target.x,target.room?target.roomY??target.y:target.y,0,0,0,0,label,target,'contact');
export function traceSwordDash(g,p){
 const s=p.swordDash;if(!s)return;
 const from=s.sweepFrom||p,to=s.sweepTo||p;
 const a=(from.x-s.originX)*s.x+(from.y-s.originY)*s.y,b=(to.x-s.originX)*s.x+(to.y-s.originY)*s.y;
 traceLane(g,'player',s.originX,s.originY,Math.atan2(s.y,s.x),Math.max(0,Math.min(a,b)),Math.min(s.length,Math.max(a,b)),s.width/2,'Sword dash • body contact',p);
}
export function snapshotDamageDebug(g,side){
 const ring=traces.get(g)?.[side];
 return damageDebug[side]&&ring?.epoch===epochs[side]?ring.entries.filter(r=>r&&r.at<=g.time&&g.time-r.at<=r.ttl).map(r=>({...r,world:undefined})):[];
}
function inScene(r,g,room){return r.at<=g.time&&g.time-r.at<=r.ttl&&r.world===g.trainTest&&r.seed===g.seed&&r.environment===g.generatedEnvironment&&r.room===(room||null);}
function pathShape(ctx,r){
 const {x,y,a,b,c,d}=r;
 ctx.beginPath();
 if(r.shape==='circle')ctx.arc(x,y,a,0,Math.PI*2);
 else if(r.shape==='rect')ctx.rect(x,y,a,b);
 else if(r.shape==='halfDisk'){
  const half=a>0?Math.acos(Math.max(-1,Math.min(1,c/a))):0;ctx.arc(x,y,a,b-half,b+half);ctx.closePath();
 }else if(r.shape==='ring'){
  ctx.arc(x,y,a,0,Math.PI*2);if(b>0){ctx.moveTo(x+b,y);ctx.arc(x,y,b,0,Math.PI*2,true);}
 }else if(r.shape==='intersection'){
  // Boundary of the two-disk intersection, not their union.
  const distance=Math.hypot(b-x,c-y),angle=Math.atan2(c-y,b-x);
  if(distance+a<=d)ctx.arc(x,y,a,0,Math.PI*2);
  else if(distance+d<=a)ctx.arc(b,c,d,0,Math.PI*2);
  else if(distance<a+d&&distance>0){
   const u=Math.acos(Math.max(-1,Math.min(1,(a*a+distance*distance-d*d)/(2*a*distance))));
   const v=Math.acos(Math.max(-1,Math.min(1,(d*d+distance*distance-a*a)/(2*d*distance))));
   ctx.arc(x,y,a,angle-u,angle+u);ctx.arc(b,c,d,angle+Math.PI-v,angle+Math.PI+v);ctx.closePath();
  }
 }else if(r.shape==='cross'){
  const co=Math.cos(c),si=Math.sin(c);ctx.moveTo(x+co*(-b)-si*(-a),y+si*(-b)+co*(-a));
  for(const [u,v] of [[b,-a],[b,-b],[a,-b],[a,b],[b,b],[b,a],[-b,a],[-b,b],[-a,b],[-a,-b],[-b,-b]])ctx.lineTo(x+co*u-si*v,y+si*u+co*v);
  ctx.closePath();
 }else if(r.shape==='sector'){
  if(c>=Math.PI-1e-8)ctx.arc(x,y,a,0,Math.PI*2);
  else{ctx.moveTo(x,y);ctx.arc(x,y,a,b-c,b+c);ctx.closePath();}
 }else if(r.shape==='lane'){
  const co=Math.cos(a),si=Math.sin(a);
  ctx.moveTo(x+co*b+si*d,y+si*b-co*d);ctx.lineTo(x+co*c+si*d,y+si*c-co*d);
  ctx.lineTo(x+co*c-si*d,y+si*c+co*d);ctx.lineTo(x+co*b-si*d,y+si*b+co*d);ctx.closePath();
 }else if(r.shape==='capsule'){
  const angle=Math.atan2(b-y,a-x);
  ctx.arc(x,y,c,angle+Math.PI/2,angle+Math.PI*1.5);ctx.arc(a,b,c,angle-Math.PI/2,angle+Math.PI/2);ctx.closePath();
 } else {
  // Marker only, not a fabricated radius/hitbox. This locates actual HP contact.
  ctx.moveTo(x-4,y);ctx.lineTo(x+4,y);ctx.moveTo(x,y-4);ctx.lineTo(x,y+4);
 }
}
const colors={player:'#53f6ea',enemy:'#ff756e'};
export function drawDamageDebug(renderer,g,roomView=null){
 if(!damageDebug.player&&!damageDebug.enemy)return;
 const state=traces.get(g);if(!state)return;
 const ctx=renderer.ctx,{w,h}=roomView||renderer.viewport,cam=roomView||renderer.camera,zoom=cam.zoom||1;
 const halfW=w/zoom/2,halfH=h/zoom/2,camX=cam.x,camY=cam.y;
 ctx.save();ctx.globalCompositeOperation='source-over';ctx.lineWidth=1.4/zoom;ctx.lineJoin='round';
 const labels=[];
 for(const side of ['player','enemy']){
  if(!damageDebug[side])continue;
  const ring=state[side];if(!ring||ring.epoch!==epochs[side])continue;
  const color=colors[side];ctx.strokeStyle=color;ctx.fillStyle=color;
  let drawn=0,samples=0,lastShape=null,lastContact=null,lastScenery=null;
  // Newest first; cap the number drawn even during projectile/zombie swarms.
  for(let i=0;i<ring.entries.length&&drawn<48;i++){
   const r=ring.entries[(ring.next+CAP-1-i)%CAP];if(!r||!inScene(r,g,roomView?.room))continue;
   if(r.kind==='sample'&&samples>=20)continue;
   const radius=r.shape==='capsule'?Math.hypot(r.a-r.x,r.b-r.y)+r.c:r.shape==='lane'?Math.max(Math.abs(r.b),Math.abs(r.c))+r.d:r.shape==='point'?8:r.shape==='rect'?Math.max(r.a,r.b):r.a;
   if(Math.abs(camX-r.x)>halfW+radius||Math.abs(camY-r.y)>halfH+radius)continue;
   // A floor-specific ship attack belongs only to explorers on that ship/floor.
   if(r.floor&&renderer.cameraOwnerIds?.length&&!g.players.some(p=>renderer.cameraOwnerIds.includes(p.id)&&p.pirateRide?.shipId===r.ship&&p.pirateRide?.level===r.floor))continue;
   const opacity=Math.max(.22,1-(g.time-r.at)/r.ttl);
   const scenery=r.label.startsWith('Harvest')||r.label.startsWith('Structure')||r.label.startsWith('Selected structural');
   ctx.setLineDash(scenery?[4/zoom,3/zoom]:[]);
   pathShape(ctx,r);
   if(r.shape==='point'){ctx.globalAlpha=opacity;ctx.stroke();lastContact??=r;}
   else{
    // Very short-lived discrete projectile probes have only an outline; denser
    // fills would hide sprites and make the collision trail look continuous.
    if(r.kind!=='sample'){ctx.globalAlpha=.09*opacity;ctx.fill();}
    ctx.globalAlpha=r.kind==='sample'?.4*opacity+.08:scenery?.44*opacity+.08:.65*opacity+.22;ctx.stroke();
    if(r.kind==='sample')samples++;
    if(scenery)lastScenery??=r;else lastShape??=r;
   }drawn++;
  }
  if(lastShape||lastContact||lastScenery)labels.push({r:lastShape||lastContact||lastScenery,color,side});
 }
 // One label per side, never one text call per projectile sample.
 ctx.setLineDash([]);ctx.globalAlpha=1;ctx.font='bold '+(11/zoom)+'px monospace';ctx.textAlign='left';ctx.textBaseline='bottom';
 for(const {r,color,side} of labels){
  const x=r.x+7/zoom,y=r.y-(side==='enemy'?21:8)/zoom;
  ctx.lineWidth=3/zoom;ctx.strokeStyle='#151926';ctx.fillStyle=color;
  ctx.strokeText(r.label,x,y);ctx.fillText(r.label,x,y);
 }
 ctx.restore();
}


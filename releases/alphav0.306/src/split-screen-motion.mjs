import {cameraFit,cameraRects} from './multiplayer-camera.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const center=players=>({x:players.reduce((n,p)=>n+p.x,0)/players.length,y:players.reduce((n,p)=>n+p.y,0)/players.length});
// Only two individual local panes receive the wider play framing. Keep group,
// merged, and three/four-player scales unchanged.
export function splitViewZoomFactor(views){
 return views.length===2&&views.every(v=>v.players.length===1)?.75:1;
}
const cameraFocus=(players,actors,ahead=28)=>{const c=center(players);let x=0,y=0,count=0;for(const p of players){const a=actors.get(p.id);if(!a||!Number.isFinite(a.lookX+a.lookY))continue;x+=a.lookX;y+=a.lookY;count++;}return count?{x:c.x+x/count*ahead,y:c.y+y/count*ahead}:c;};
export function spring(state,key,target,dt,frequency=13){const velocity=key+'Velocity';for(let left=Math.min(.1,Math.max(0,dt));left>0;){const h=Math.min(left,1/120),v=state[velocity]||0;state[velocity]=v+(frequency*frequency*(target-state[key])-2*.92*frequency*v)*h;state[key]+=state[velocity]*h;left-=h;}return state[key];}
function clip(poly,nx,ny,c){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=a.x*nx+a.y*ny-c,db=b.x*nx+b.y*ny-c;if(da<=.0001)out.push(a);if((da<0)!==(db<0)){const t=da/(da-db);out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});}}return out;}
export function polygonCenter(poly){let area=0,x=0,y=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],d=a.x*b.y-b.x*a.y;area+=d;x+=(a.x+b.x)*d;y+=(a.y+b.y)*d;}return Math.abs(area)>.001?{x:x/(3*area),y:y/(3*area)}:{x:poly.reduce((n,p)=>n+p.x,0)/poly.length,y:poly.reduce((n,p)=>n+p.y,0)/poly.length};}
export function pointInCell(x,y,poly){let sign=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],d=(b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x);if(Math.abs(d)<.001)continue;const s=Math.sign(d);if(sign&&sign!==s)return false;sign=s;}return true;}
export function partitionCells(seeds,w,h){return seeds.map((seed,i)=>{let poly=[{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}];for(let j=0;j<seeds.length;j++)if(i!==j){const b=seeds[j];poly=clip(poly,b.x-seed.x,b.y-seed.y,(b.x*b.x+b.y*b.y-seed.x*seed.x-seed.y*seed.y)/2);}const centroid=polygonCenter(poly),x=Math.min(...poly.map(p=>p.x)),y=Math.min(...poly.map(p=>p.y)),right=Math.max(...poly.map(p=>p.x)),bottom=Math.max(...poly.map(p=>p.y));let radius=Infinity;for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length];radius=Math.min(radius,Math.abs((b.x-a.x)*(a.y-centroid.y)-(a.x-centroid.x)*(b.y-a.y))/Math.max(.001,Math.hypot(b.x-a.x,b.y-a.y)));}return {poly,centroid,x,y,w:right-x,h:bottom-y,safe:Math.max(24,radius*1.4)};});}
// Disconnected scenes cannot use world-coordinate ordering. Keep the previous
// screen-space ownership, expressed in normalized coordinates so a resize is safe.
function disconnectedRects(views,w,h,s,previous){
 const positions=views.map(v=>{
  const old=v.players.map(p=>previous.get(p.id)).filter(Boolean);
  return old.length?center(old):null;
 });
 let layout=s;
 if(views.length===2&&s.twoLayout==='auto'&&positions.every(Boolean)){
  const [a,b]=positions;
  const dx=Math.abs(a.x-b.x)*w,dy=Math.abs(a.y-b.y)*h;
  if(Math.max(dx,dy)>1)layout={...s,twoLayout:dx>=dy?'vertical':'horizontal'};
 }
 const rects=cameraRects(views.length,w,h,{...layout,divider:0});
 // Existing owners get first choice of the closest physical slot; new owners
 // fill remaining slots in roster order. At most the local party size is used.
 const choices=[];
 positions.forEach((p,i)=>{if(p)rects.forEach((r,j)=>choices.push({i,j,cost:((r.x+r.w/2)/w-p.x)**2+((r.y+r.h/2)/h-p.y)**2}));});
 choices.sort((a,b)=>a.cost-b.cost||a.i-b.i||a.j-b.j);
 const assigned=new Map(),used=new Set();
 for(const {i,j} of choices)if(!assigned.has(i)&&!used.has(j)){assigned.set(i,j);used.add(j);}
 for(let i=0;i<views.length;i++)if(!assigned.has(i)){const j=rects.findIndex((_,n)=>!used.has(n));assigned.set(i,j);used.add(j);}
 return views.map((_,i)=>rects[assigned.get(i)]);
}
export class SplitScreenMotion{
 constructor(){this.anchors=new Map();this.pairs=new Map();this.actors=new Map();this.time=0;this.cuts=new Set();this.holdUntil=0;this.panePositions=new Map();}
 clearPanePositions(){this.panePositions.clear();}
 tick(players,dt,reducedMotion=false){const elapsed=Math.min(.1,Math.max(0,dt));this.time+=elapsed;this.cuts.clear();const alive=new Set();for(const p of players){alive.add(p.id);const old=this.actors.get(p.id),cut=!!old&&(old.room!==(p.room||null)||Math.hypot(p.x-old.x,p.y-old.y)>320);if(cut){this.cuts.add(p.id);this.holdUntil=this.time+.2;}let tx=p.faceX,ty=p.faceY,length=Math.hypot(tx,ty);if(!Number.isFinite(length)||length<.15){tx=old?p.x-old.x:0;ty=old?p.y-old.y:0;length=Math.hypot(tx,ty);}let lookAngle=old?.lookAngle;if(length>.15){const target=Math.atan2(ty,tx);if(!Number.isFinite(lookAngle)||cut||reducedMotion)lookAngle=target;else lookAngle+=Math.atan2(Math.sin(target-lookAngle),Math.cos(target-lookAngle))*(1-Math.exp(-elapsed*3.4));}const lookX=Number.isFinite(lookAngle)?Math.cos(lookAngle):0,lookY=Number.isFinite(lookAngle)?Math.sin(lookAngle):0;this.actors.set(p.id,{x:p.x,y:p.y,room:p.room||null,lookAngle,lookX,lookY});}for(const id of this.actors.keys())if(!alive.has(id))this.actors.delete(id);}
 layout(views,w,h,dt,s){
  const centers=views.map(v=>center(v.players)),mid=center(centers),spanX=Math.max(...centers.map(p=>p.x))-Math.min(...centers.map(p=>p.x)),spanY=Math.max(...centers.map(p=>p.y))-Math.min(...centers.map(p=>p.y)),scale=Math.min(w/(spanX+240),h/(spanY+240))*.72;
  if(this.w&&this.h&&(w!==this.w||h!==this.h))for(const a of this.anchors.values()){a.x*=w/this.w;a.y*=h/this.h;}this.w=w;this.h=h;
  const rects=!s.dynamicSplit?(s.disconnectedMaps?disconnectedRects(views,w,h,s,this.panePositions):cameraRects(views.length,w,h,{...s,divider:0})):null;
  const seeds=centers.map((p,i)=>{const v=views[i],raw={x:clamp(w/2+(p.x-mid.x)*scale,w*.12,w*.88),y:clamp(h/2+(p.y-mid.y)*scale,h*.12,h*.88)};let a=this.anchors.get(v.key);if(!a){a={...raw};this.anchors.set(v.key,a);}if(!s.dynamicSplit){const r=rects[i];a.x=r.x+r.w/2;a.y=r.y+r.h/2;a.xVelocity=0;a.yVelocity=0;}else if(this.time>=this.holdUntil){spring(a,'x',raw.x,dt,s.seamResponse);spring(a,'y',raw.y,dt,s.seamResponse);}return a;});
  // Coincident groups only occur just before a merge; keep their last spatial ownership.
  for(let i=0;i<seeds.length;i++)for(let j=0;j<i;j++)if(Math.hypot(seeds[i].x-seeds[j].x,seeds[i].y-seeds[j].y)<2){const a=i*Math.PI*2/seeds.length;seeds[i]={x:w/2+Math.cos(a)*w*.2,y:h/2+Math.sin(a)*h*.2};}
  const geometry=s.dynamicSplit?partitionCells(seeds,w,h):rects.map(v=>({x:v.x,y:v.y,w:v.w,h:v.h,centroid:{x:v.x+v.w/2,y:v.y+v.h/2},poly:[{x:v.x,y:v.y},{x:v.x+v.w,y:v.y},{x:v.x+v.w,y:v.y+v.h},{x:v.x,y:v.y+v.h}],safe:Math.min(v.w,v.h)}));
  const cells=views.map((v,i)=>{const g=geometry[i],fit=cameraFit(v.players,s.dynamicSplit?g.safe:g.w,s.dynamicSplit?g.safe:g.h,s),zoom=(s.gameplayScale?fit.zoom:Math.max(s.minZoom,fit.zoom*.92))*splitViewZoomFactor(views),ahead=Math.min(28,Math.min(g.w,g.h)*.06/zoom),focus=cameraFocus(v.players,this.actors,ahead);return {...v,...g,focus:centers[i],cameraFocus:focus,camera:{x:fit.x+focus.x-centers[i].x+(g.x+g.w/2-g.centroid.x)/zoom,y:fit.y+focus.y-centers[i].y+(g.y+g.h/2-g.centroid.y)/zoom,zoom},needed:fit.needed};});
  this.panePositions.clear();for(const cell of cells)for(const p of cell.players)this.panePositions.set(p.id,{x:cell.centroid.x/w,y:cell.centroid.y/h});
  const seams=[];for(let i=0;i<cells.length;i++)for(let j=i+1;j<cells.length;j++){const a=cells[i],b=cells[j],nx=seeds[j].x-seeds[i].x,ny=seeds[j].y-seeds[i].y,c=(seeds[j].x**2+seeds[j].y**2-seeds[i].x**2-seeds[i].y**2)/2;let ends=null;
   for(let k=0;k<a.poly.length;k++){const p=a.poly[k],q=a.poly[(k+1)%a.poly.length];if(s.dynamicSplit?Math.abs(p.x*nx+p.y*ny-c)<.1&&Math.abs(q.x*nx+q.y*ny-c)<.1:pointInCell((p.x+q.x)/2,(p.y+q.y)/2,b.poly)&&Math.hypot(p.x-q.x,p.y-q.y)>1){ends=[p,q];break;}}
   if(!s.dynamicSplit){ends=null;for(let k=0;k<a.poly.length;k++)for(let l=0;l<b.poly.length;l++){const p=a.poly[k],q=a.poly[(k+1)%a.poly.length],r=b.poly[l],t=b.poly[(l+1)%b.poly.length];if(Math.abs(p.x-q.x)<.001&&Math.abs(r.x-t.x)<.001&&Math.abs(p.x-r.x)<.001){const lo=Math.max(Math.min(p.y,q.y),Math.min(r.y,t.y)),hi=Math.min(Math.max(p.y,q.y),Math.max(r.y,t.y));if(hi>lo)ends=[{x:p.x,y:lo},{x:p.x,y:hi}];}else if(Math.abs(p.y-q.y)<.001&&Math.abs(r.y-t.y)<.001&&Math.abs(p.y-r.y)<.001){const lo=Math.max(Math.min(p.x,q.x),Math.min(r.x,t.x)),hi=Math.min(Math.max(p.x,q.x),Math.max(r.x,t.x));if(hi>lo)ends=[{x:lo,y:p.y},{x:hi,y:p.y}];}}}
   if(!ends||Math.hypot(ends[0].x-ends[1].x,ends[0].y-ends[1].y)<2)continue;const key=[a.key,b.key].sort().join('|'),distance=Math.hypot(a.focus.x-b.focus.x,a.focus.y-b.focus.y),cut=[...a.players,...b.players].some(p=>this.cuts.has(p.id));let motion=this.pairs.get(key);if(!motion){motion={distance,speed:0,born:this.time};this.pairs.set(key,motion);}const speed=cut||!dt?0:clamp((distance-motion.distance)/dt,-400,400);motion.distance=distance;if(cut){motion.speed=0;motion.speedVelocity=0;}else spring(motion,'speed',speed,dt,9);seams.push({a:ends[0],b:ends[1],key,distance,speed:motion.speed,age:this.time-motion.born,colors:[a.players[0].color||'#a6d6cd',b.players[0].color||'#b3bacb']});
  }
  const alive=new Set(views.map(v=>v.key));for(const key of this.anchors.keys())if(!alive.has(key))this.anchors.delete(key);const pairs=new Set(seams.map(v=>v.key));for(const key of this.pairs.keys())if(!pairs.has(key))this.pairs.delete(key);return {cells,seams};
 }
}
export function drawSplitSeams(c,seams,time,alpha,s,offset=0){if(alpha<.002)return;c.save();c.lineCap='round';c.lineJoin='round';for(const line of seams){const dx=line.b.x-line.a.x,dy=line.b.y-line.a.y,length=Math.hypot(dx,dy),nx=-dy/length,ny=dx/length,activity=clamp(Math.abs(line.speed)/260),separation=clamp(Math.log1p(line.distance/250)/Math.log1p(12000/250)),birth=s.reducedMotion?1:1+.12*Math.exp(-line.age*10)*Math.sin(line.age*25),width=(.6+s.divider*.3)*(1+separation*.45)*birth,phase=time*(.48+activity*.7)*Math.PI*2,points=[];const amount=s.reducedMotion?0:s.seamPulse;
 for(let i=0;i<=18;i++){const u=i/18,taper=.66+.34*Math.sin(u*Math.PI),wave=Math.sin(phase-u*Math.PI*(line.speed<0?-1:1)*1.4),radius=width*taper*(1+amount*(.035+activity*.1)*wave);points.push({x:offset+line.a.x+dx*u,y:line.a.y+dy*u,radius});}
 c.globalAlpha=alpha*(.72-.16*clamp(-line.speed/260));c.beginPath();for(let i=0;i<points.length;i++){const p=points[i];i?c.lineTo(p.x+nx*p.radius,p.y+ny*p.radius):c.moveTo(p.x+nx*p.radius,p.y+ny*p.radius);}for(let i=points.length-1;i>=0;i--){const p=points[i];c.lineTo(p.x-nx*p.radius,p.y-ny*p.radius);}c.closePath();c.fillStyle='#102724';c.fill();
 const gradient=c.createLinearGradient(offset+line.a.x,line.a.y,offset+line.b.x,line.b.y);gradient.addColorStop(0,line.colors[0]);gradient.addColorStop(.5,'#d2e4db');gradient.addColorStop(1,line.colors[1]);c.strokeStyle=gradient;c.lineWidth=.55;c.globalAlpha=alpha*(.32+activity*.12);c.beginPath();c.moveTo(offset+line.a.x,line.a.y);c.lineTo(offset+line.b.x,line.b.y);c.stroke();
 }c.restore();}

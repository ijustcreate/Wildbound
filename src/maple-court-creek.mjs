import {drawMinnows} from './maple-wildlife.mjs';
import {drawMapleTracedRock} from './maple-creek-rock-art.mjs';
import {CREEK_TRACE_FLOW} from './maple-creek-trace-data.mjs';
import {paintMapleArchDeck,paintMapleArchRail} from './maple-creek-bridge-art.mjs';
import {creekSite} from './maple-creek-features.mjs';
import {X,Y,unit,bridge,creek,creekDistance,creekSurface as surface,mapleCreekRocks,mapleCreekBridge} from './maple-court.mjs';
import {waterRunsAt} from './wild-lands-art.mjs';
import {drawWildWater} from './wild-water-art.mjs';
import {drawForestAsset} from './forest-props.mjs';
import {forestHash} from './forest-landscape.mjs';
import {MAPLE_NORTH_RIVER,mapleRiverSurface} from './maple-north-river.mjs';

// Stable authored river dressing, sampled from the physical creek polyline.
// Flow follows the channel down through the bridge; art does not change depth,
// pathing or fish habitat. A few bank rocks extend partly into shallow water.
const flow=[],bankRocks=mapleCreekRocks;let tracedFlow=null;
const site=(a,b,t,side,offset)=>creekSite(X,Y,a,b,t,side,offset);
for(let i=1;i<creek.length;i++){
 const a=creek[i-1],b=creek[i],n=Math.max(1,Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/7));
 for(let k=0;k<n;k++){const r=site(a,b,(k+.47)/n,(i+k)%2?1:-1,1.4+((k*3+i)%5)*.39);r.seed=i*17+k;r.width=26+(r.seed%5)*7;flow.push(r);}
}
// North-eastern bend: exposed stones on alternating banks, and two visible
// midstream stones toward the Lin garden. Roots never enter the path or bridge.
export {mapleCreekRocks};
function drawCurrent(c,bounds,g,wet){
 const visible=r=>r.x>bounds.left-90&&r.x<bounds.right+90&&r.y>bounds.top-90&&r.y<bounds.bottom+90;
 c.save();c.clip(wet);c.lineCap='round';
 const time=g.time||0;
 for(const r of flow){if(!visible(r)||r.x>=8540&&r.x<=9245&&r.y>=9655&&r.y<=10460||bankRocks.some(s=>Math.hypot(r.x-s.x,r.y-s.footY)<s.rx+20))continue;const phase=Math.floor((time*.8+r.seed*.11)*6)/6,drift=7*Math.sin(phase),len=r.width;
  const x=r.x+r.ux*drift,y=r.y+r.uy*drift;c.strokeStyle='#c9e8d947';c.lineWidth=2.5;
  c.beginPath();c.moveTo(x-r.ux*len*.5,y-r.uy*len*.5);c.quadraticCurveTo(x-r.uy*4,y+r.ux*4,x+r.ux*len*.5,y+r.uy*len*.5);c.stroke();
  c.strokeStyle='#e6f7e831';c.lineWidth=1.5;c.beginPath();c.moveTo(x+r.uy*6+r.ux*len*.12,y-r.ux*6+r.uy*len*.12);c.lineTo(x+r.uy*5+r.ux*len*.53,y-r.ux*5+r.uy*len*.53);c.stroke();
 }
 function wake(r,size){if(!visible(r))return;const {x,ux,uy}=r,y=r.footY??r.y,wiggle=2*Math.sin(time*1.7+x*.03);
  const xy=(u,v)=>[x+ux*u-uy*v,y+uy*u+ux*v];
  // Diverging upstream streamlines and narrower downstream tails. Different
  // widths/opacity keep them readable as moving water, not painted halos.
  for(const s of [-1,1]){
   const v=s*(size*.43+wiggle),tip=s*size*.23;
   c.strokeStyle='#b6ded56b';c.lineWidth=3;c.beginPath();c.moveTo(...xy(-size*.72,tip));c.bezierCurveTo(...xy(-size*.48,v),...xy(size*.07,v),...xy(size*.43,v));c.quadraticCurveTo(...xy(size*.88,v*.77),...xy(size*1.22,tip*.5));c.stroke();
   c.strokeStyle='#f3fff19e';c.lineWidth=1.8;c.beginPath();c.moveTo(...xy(-size*.49,tip));c.quadraticCurveTo(...xy(-size*.24,v*.87),...xy(size*.04,v));c.stroke();
   const k=((time*.48+(x%71)/71+s*.19)%1+1)%1;c.fillStyle='#eaf9ed99';for(let i=0;i<3;i++){const u=-size*.18+((k+i*.14)%1)*size*.8,[px,py]=xy(u,v*(.85+.1*Math.sin(u)));c.fillRect(Math.round(px),Math.round(py),2+i%2,2);}
  }
 }
 // The submitted white strokes are the actual flow trajectories in the
 // marked section. Clip to water so no foam is painted over dry ground.
 if(!tracedFlow)tracedFlow=CREEK_TRACE_FLOW.map(q=>{const path=new Path2D();q.points.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));return {path,id:q.id,left:Math.min(...q.points.map(p=>p[0])),right:Math.max(...q.points.map(p=>p[0])),top:Math.min(...q.points.map(p=>p[1])),bottom:Math.max(...q.points.map(p=>p[1]))};});
 for(const q of tracedFlow){if(q.right<bounds.left-4||q.left>bounds.right+4||q.bottom<bounds.top-4||q.top>bounds.bottom+4)continue;
  c.setLineDash([]);c.strokeStyle='#c9eee1a0';c.lineWidth=3.2;c.stroke(q.path);
  c.strokeStyle='#f2fff0dd';c.lineWidth=1.8;c.setLineDash([18+q.id%7,7+q.id%4]);c.lineDashOffset=-Math.floor(time*14+q.id*7);c.stroke(q.path);
 }
 c.setLineDash([]);c.lineDashOffset=0;
 for(const r of bankRocks)if(r.legacy)wake(r,r.size*.64);
 for(const side of [-1,1])wake({x:X(bridge[0]+side*3.3),y:Y(bridge[1]+3.8),ux:0,uy:1},49);
 c.restore();
}
const tiles=new Map();
function tileAt(x,y){
 const id=x+','+y;
 if(tiles.has(id))return tiles.get(id);
 let tile=null;
 const d=creekDistance(x+16,y+16);
 if(d<7*unit+24){
  const runs=d<5*unit-24?{wet:[[x,y,32,32]],shallow:[],shore:[]}:waterRunsAt(x,y,surface);
  const wet=new Path2D(),shallow=new Path2D();
  for(const r of runs.wet)wet.rect(...r);
  for(const r of runs.shallow)shallow.rect(...r);
  tile={wet,shallow,shore:runs.shore};
 }
 tiles.set(id,tile);
 return tile;
}
export function drawCourtCreek(c,bounds,g,mini,objects){
 const left=Math.max(X(129),bounds.left-48),right=Math.min(X(320),bounds.right+48);
 const top=Math.max(Y(110),bounds.top-48),bottom=Math.min(Y(400),bounds.bottom+48);
 if(right<=left||bottom<=top)return;
 const wet=new Path2D(),freshShallows=new Path2D(),freshBanks=[],props=[];
 for(let y=Math.floor(top/32)*32;y<bottom;y+=32)for(let x=Math.floor(left/32)*32;x<right;x+=32){
  const tile=tileAt(x,y);if(!tile)continue;
  wet.addPath(tile.wet);freshShallows.addPath(tile.shallow);
  if(!tile.shore.length)continue;
  freshBanks.push(tile.shore);
  const n=forestHash(x,y);
  if(n>.21&&Math.abs(y-Y(bridge[1]))>105){
   const [px,py]=tile.shore[Math.floor(tile.shore.length/2)];
   props.push({x:px,y:py,rootY:py,size:36+n*24,kind:n>.59?'forest_cattail_tuft':'forest_moss_rock_scatter'});
  }
 }
 c.save();
 const clip=new Path2D();
 clip.rect(left,top,right-left,bottom-top);
 const [x,y,w,h]=bridge;
 c.clip(clip);

 if(mini){c.fillStyle='#577f78';c.fill(wet);}
 else{
  drawWildWater(c,g,{left,top,width:right-left,height:bottom-top},{wet,inland:wet,freshShallows,freshBanks,coastalBanks:[]})?.();
  c.save();c.clip(wet);
  drawMinnows(c,bounds,g.time||0);
  c.restore();
  drawCurrent(c,bounds,g,wet);
  for(const r of bankRocks)if(r.x>bounds.left-220&&r.x<bounds.right+220&&r.y>bounds.top-220&&r.y<bounds.bottom+220){
   if(r.members){for(const m of r.members){const draw=pen=>drawMapleTracedRock(pen,m);if(objects)objects.push({depth:m.footY,courtPaint:draw});else draw(c);}continue;}
   const paint=pen=>{drawForestAsset(pen,r,g.time,g);
    // Broken, dark wet waterline on the lowest rock face. Never a flat white ring.
    pen.save();pen.clip(wet);pen.fillStyle='#386b6553';for(let i=-Math.floor(r.rx);i<r.rx;i+=4){const q=i/r.rx,y=r.y-Math.round((1-q*q)*6);pen.fillRect(Math.round(r.x+i),Math.round(y),4,3+(i%3===0?2:0));}pen.restore();};
   // The larger stones now occlude a swimmer/walker on the far side, but not
   // one standing in front; match the physical foot-plane, not sprite top.
   if(objects)objects.push({depth:r.footY,courtPaint:paint});else paint(c);
  }
  for(const p of props)drawForestAsset(c,p,g.time,g);
 }
 const b=mapleCreekBridge;
 const visible=b.x+b.w/2>bounds.left-40&&b.x-b.w/2<bounds.right+40&&b.y+b.h/2>bounds.top-90&&b.y-b.h/2<bounds.bottom+100;
 if(visible){paintMapleArchDeck(c,b);if(mini||!objects)paintMapleArchRail(c,b);else objects.push({depth:b.y+b.h/2,courtPaint:pen=>paintMapleArchRail(pen,b)});}
 c.restore();
}
const northTiles=new Map();
function northWaterTile(x,y){
 const id=x+','+y;
 if(northTiles.has(id))return northTiles.get(id);
 // The tight pond bounds cap the bank cache; shape comes from its own native water mask.
 const runs=waterRunsAt(x,y,mapleRiverSurface),wet=new Path2D(),shallow=new Path2D();
 if(!runs.wet.length){northTiles.set(id,null);return null;}
 for(const r of runs.wet)wet.rect(...r);
 for(const r of runs.shallow)shallow.rect(...r);
 const tile={wet,shallow,shore:runs.shore};northTiles.set(id,tile);return tile;
}
export function drawNorthRiver(c,bounds,g,mini){
 const b=MAPLE_NORTH_RIVER,left=Math.max(b.left,bounds.left-32),top=Math.max(b.top,bounds.top-32),right=Math.min(b.right,bounds.right+32),bottom=Math.min(b.bottom,bounds.bottom+32);
 if(right<=left||bottom<=top)return;
 const wet=new Path2D(),freshShallows=new Path2D(),freshBanks=[],props=[];let hasWater=false;
 for(let y=Math.floor(top/32)*32;y<bottom;y+=32)for(let x=Math.floor(left/32)*32;x<right;x+=32){
  const tile=northWaterTile(x,y);if(!tile)continue;hasWater=true;wet.addPath(tile.wet);freshShallows.addPath(tile.shallow);
  if(tile.shore.length){freshBanks.push(tile.shore);const n=forestHash(x,y);
   const [px,py]=tile.shore[Math.floor(tile.shore.length/2)];
   if(n>.78)props.push({x:px,y:py,rootY:py,size:25+n*20,kind:'forest_cattail_tuft'});
  }
 }
 c.save();if(mini){c.fillStyle='#577f78';c.fill(wet);}else if(hasWater){
  drawWildWater(c,g,{left,top,width:right-left,height:bottom-top},{wet,inland:wet,freshShallows,freshBanks,coastalBanks:[]})?.();
  for(const p of props)drawForestAsset(c,p,g.time,g);
 }
 c.restore();
}

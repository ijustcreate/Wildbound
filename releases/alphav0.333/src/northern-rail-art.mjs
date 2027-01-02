import {drawSupportWake} from './static-support-wake.mjs';
import {drawInteractionPrompts} from './interaction-prompts.mjs';
import {NORTHERN_RAIL_SUSPENSION,NORTH_RAIL_GATE,NORTH_RAIL_ROUTE,PEARLWATER_PORTAL,WEST_RAIL_PORTAL} from './northern-rail-layout.mjs';
import {nearestTrainTrack,sampleTrainRoute,trainWorld,railwayWater} from './train-track.mjs';
import {trainActorDepth} from './train-visibility.mjs';
import {drawTrainCar} from './train-art.mjs';
import {drawBreath} from './swim-render.mjs';
import {expeditionPartyRenderSize} from './expedition-render-size.mjs';
import {controllerButtonNames} from './controls.mjs';
import {onCurrentRailService} from './railway-dual-service.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import {CAMPUS_BRICK,drawCampusBrickCourses} from './hogwarts-campus-masonry.mjs';
import {drawNorthernReefFloor,drawNorthernReefSubject,northernReefSubjects} from './northern-reef-art.mjs';
import {northernReefBounds} from './northern-reef-assets.mjs';
import {drawNorthernSquid,northernSquidPose} from './northern-squid-art.mjs';
import {northernAquariumTube,NORTHERN_TUBE_HALF_WIDTH} from './northern-squid-water.mjs';
import {drawReefLife,drawReefWaterMotes} from './northern-reef-life.mjs';
import {drawTwilightWorld} from './twilight-reality-art.mjs';
import {drawNorthernRailPortal,northernPortalClipEdge} from './northern-rail-portal-art.mjs';


const smooth=(c,points,fill)=>{c.fillStyle=fill;c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fill();};
const poly=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const rect=(c,x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(Math.round(x),Math.round(y),w,h);};
const visible=(bounds,x,y,r=0)=>x+r>bounds.left&&x-r<bounds.right&&y+r>bounds.top&&y-r<bounds.bottom;
const within=(bounds,region)=>bounds.left<region.right&&bounds.right>region.left&&bounds.top<region.bottom&&bounds.bottom>region.top;
const point=(q,lateral=0,up=0)=>[Math.round(q.x-Math.sin(q.a)*lateral),Math.round(q.y+Math.cos(q.a)*lateral-q.z-up)];
const path=(c,points,color,width)=>{
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();
};
const nativeRoute=t=>t.route?.id===NORTH_RAIL_ROUTE?t.route:t.otherRoutes?.find(r=>r.id===NORTH_RAIL_ROUTE);
const towerOffset=design=>design.gauge/2+43;
const compiled=new WeakMap();

function geometry(t){
 const route=nativeRoute(t);if(!route)return null;
 if(compiled.has(route))return compiled.get(route);
 const towers=NORTHERN_RAIL_SUSPENSION.anchors.map(([x,y])=>nearestTrainTrack(route,x,y)).sort((a,b)=>a.s-b.s);
 const tube=northernAquariumTube(route);
 const gate=nearestTrainTrack(route,NORTH_RAIL_GATE.x,NORTH_RAIL_GATE.y);
 const shore=nearestTrainTrack(route,PEARLWATER_PORTAL.x,PEARLWATER_PORTAL.y);
 const west=nearestTrainTrack(route,WEST_RAIL_PORTAL.x,WEST_RAIL_PORTAL.y);
 const result={towers,tube,gate,route,shore,west};compiled.set(route,result);return result;
}

// Both cable saddles and masonry use the same tower-height profile.
export const suspensionTowerHeight=(index,count)=>index===0||index===count-1?110:182;
const STONE={dark:'#51443a',shade:'#746b58',face:'#a09578',light:'#c7b697',edge:'#d6c5a3'};
const cableColor=front=>front?'#b68a64':'#93765d';
const frontSide=(q,side)=>Math.cos(q.a)*side>0;
const towerBakes=new Map();
function masonryTower(c,x,deck,height,foreground){
 const top=deck-height,width=height<150?17:22,outline=CAMPUS_BRICK.shade;
 const silhouette=[[x-width,deck+3],[x-width+1,deck-36],[x-width+6,top+16],[x-width+10,top],[x+width-9,top],[x+width-4,top+15],[x+width-1,deck-36],[x+width,deck+3]];
 poly(c,silhouette,outline);
 c.save();c.beginPath();silhouette.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py));c.closePath();c.clip();
 drawCampusBrickCourses(c,x-width+2,top+2,x+width-2,deck+3,height+Number(foreground)*17);
 const shadeRight=[[x+5,top],[x+width,top],[x+width,deck+5],[x+8,deck+5]];poly(c,shadeRight,'rgba(51,36,34,.34)');
 poly(c,[[x-width+4,deck],[x-width+8,top+15],[x-width+11,top+2],[x-width+14,top+2],[x-width+11,deck]],'rgba(238,173,122,.18)');
 if(!foreground){rect(c,x-width,top,2*width,height+4,'rgba(39,55,49,.13)');}c.restore();
 // Limestone string courses project from brick facade, with a shaded side.
 for(const up of [8,38,Math.round(height*.56),height-18]){const w=up>height-25?width*2-8:width*2+2;const left=x-w/2,y=deck-up;
  rect(c,left-1,y-2,w+2,8,STONE.dark);rect(c,left,y-2,w,5,STONE.face);rect(c,left,y-2,w,2,STONE.light);rect(c,x+5,y,w/2-5,4,STONE.shade);rect(c,left+1,y+4,w-2,2,STONE.shade);
 }
 // Large base boot: bricks terminate into the stone water pier, not a floating post.
 rect(c,x-width-2,deck-3,2*width+4,9,STONE.dark);rect(c,x-width-1,deck-4,2*width+2,5,STONE.face);rect(c,x-width-1,deck-5,2*width+2,2,STONE.light);
 rect(c,x+6,deck-2,width-5,5,STONE.shade);
 // Saddle cap on the precise cable attachment coordinate.
 rect(c,x-13,top-7,26,9,STONE.dark);rect(c,x-12,top-7,24,5,STONE.face);rect(c,x-12,top-8,24,2,STONE.edge);rect(c,x+5,top-5,7,3,STONE.shade);
}
function towerUpper(c,x,y,height,front){
 const key=height+':'+front;
 let bake=towerBakes.get(key);if(!bake){
  const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(72,height+28):typeof document!=='undefined'?document.createElement('canvas'):null;
  if(canvas){canvas.width=72;canvas.height=height+28;const pen=canvas.getContext('2d');if(pen){masonryTower(pen,36,height+12,height,front);bake=canvas;towerBakes.set(key,bake);}}
 }
 if(bake)c.drawImage(bake,x-36,y-height-12);else masonryTower(c,x,y,height,front);
}
function pierFoundation(c,tower,offset,side,height,front,time,design,bounds){
 const [x,deck]=point(tower,side*offset),foot=point(tower,side*offset,-tower.z-8),waterY=Math.max(deck+8,foot[1]),w=height<150?16:22;
 const wet=railwayWater(design,x,waterY),stone=front?STONE.face:'#8d8773',shadow='#5e5c50';
 // Short underwater masonry and a soft, stepped broken waterline reflection, no floating base.
 if(wet){c.save();c.globalAlpha=.28;rect(c,x-w-2,waterY,w*2+4,11,'#374f4b');rect(c,x-w+1,waterY+11,w*2-2,8,'#476b63');rect(c,x-w+5,waterY+19,w*2-10,6,'#567e73');c.restore();}else{rect(c,x-w-5,waterY-1,w*2+10,4,'#4c543e66');}
 const footWidth=w+5;
 if(wet)drawSupportWake(c,{x,y:waterY,halfWidth:footWidth,halfDepth:7},time,(a,b)=>railwayWater(design,a,b),{bounds,wet});
 poly(c,[[x-w,deck],[x+w,deck],[x+w+2,waterY-10],[x+footWidth,waterY-4],[x+footWidth,waterY+1],[x-footWidth,waterY+1],[x-footWidth,waterY-4],[x-w-2,waterY-10]],STONE.dark);
 rect(c,x-w+2,deck,w*2-4,Math.max(2,waterY-deck-9),stone);
 rect(c,x+6,deck,w-8,Math.max(2,waterY-deck-9),shadow);
 rect(c,x-w+2,deck,w>18?4:3,Math.max(2,waterY-deck-9),STONE.light);
 for(let y=deck+13,row=0;y<waterY-10;y+=9,row++){rect(c,x-w+3,y,w*2-6,1,STONE.shade);const joint=x+(row%2?5:-6);rect(c,joint,y-7,1,7,STONE.shade);}
 rect(c,x-footWidth+1,waterY-7,footWidth*2-2,5,STONE.face);rect(c,x-footWidth+1,waterY-7,footWidth*2-2,2,STONE.light);
 rect(c,x-footWidth+1,waterY-1,footWidth*2-2,3,wet?'#526d63':STONE.shade);
}
function cableLine(c,a,b,front,width=5){
 pixelLine(c,{x:a[0],y:a[1]},{x:b[0],y:b[1]},'#4b3934',width);
 pixelLine(c,{x:a[0],y:a[1]},{x:b[0],y:b[1]},cableColor(front),Math.max(1,width-3));
}
function saddle(c,p,front){
 const [x,y]=p;rect(c,x-12,y-6,24,12,'#493b33');rect(c,x-11,y-5,22,8,front?'#ad8056':'#927454');rect(c,x-11,y-5,22,2,'#c7a579');
 for(const dx of [-8,5])rect(c,x+dx,y-1,3,3,'#e3c490');
}
function bearing(c,q,side,offset,edge){
 const seat=point(q,side*offset,-4),foot=point(q,side*edge,-4);
 cableLine(c,foot,seat,frontSide(q,side),14);cableLine(c,point(q,side*edge,-8),point(q,side*offset,-8),frontSide(q,side),5);
 for(const [x,y] of [seat,foot]){rect(c,x-5,y-4,10,8,STONE.dark);rect(c,x-4,y-4,8,3,STONE.light);}
}
function suspensionSpans(mesh,design){
 const cached=mesh.suspension;if(cached?.gauge===design.gauge)return cached;
 const offset=towerOffset(design),edge=design.gauge/2+16,count=mesh.towers.length,towers=mesh.towers.flatMap((q,i)=>[-1,1].map(side=>{
  const height=suspensionTowerHeight(i,count),deck=point(q,side*offset),top=point(q,side*offset,height);const foot=point(q,side*offset,-q.z-8);return {q,i,side,front:frontSide(q,side),height,deck,top,foot,wet:railwayWater(design,foot[0],foot[1])};
 }));
 const segments=[];
 for(let i=0;i<count-1;i++)for(const side of [-1,1]){
  const l=mesh.towers[i],r=mesh.towers[i+1],h1=suspensionTowerHeight(i,count),h2=suspensionTowerHeight(i+1,count),length=r.s-l.s,n=Math.max(24,Math.ceil(length/16));let prev;
  for(let j=0;j<=n;j++){
   const u=j/n,q=j===0?l:j===n?r:sampleTrainRoute(mesh.route,l.s+length*u);
   const sag=Math.min(h1,h2)*.58,up=h1+(h2-h1)*u-Math.sin(u*Math.PI)*sag,wire=point(q,side*offset,up),deck=point(q,side*edge,2);
   const now={q,wire,deck,side,front:frontSide(q,side)};
   if(prev)segments.push({...now,prev,hang:j<n&&j%2===0,depthY:Math.max(prev.q.y+Math.cos(prev.q.a)*edge*side,q.y+Math.cos(q.a)*edge*side)});
   prev=now;
  }
 }
 return mesh.suspension={gauge:design.gauge,offset,edge,towers,segments};
}
function bridgeScene(g,bounds){const t=g.trainTest;
 if(!t?.design.wildLands||t.design.activeRoom||t.wildLandsOverview||!within(bounds,NORTHERN_RAIL_SUSPENSION.bounds))return null;
 const mesh=geometry(t);return mesh?suspensionSpans(mesh,t.design):null;
}
function segmentVisible(bounds,s){const a=s.prev.wire,b=s.wire,d=s.deck;return Math.max(a[0],b[0],d[0])+6>bounds.left&&Math.min(a[0],b[0],d[0])-6<bounds.right&&Math.max(a[1],b[1],d[1])+12>bounds.top&&Math.min(a[1],b[1],d[1])-8<bounds.bottom;}
function paintSegment(c,s){
 if(s.hang){cableLine(c,s.wire,s.deck,s.front,3);rect(c,s.deck[0]-3,s.deck[1]-2,6,4,'#705643');rect(c,s.deck[0]-2,s.deck[1]-2,4,1,'#c3a27a');}
 cableLine(c,s.prev.wire,s.wire,s.front,5);
}
// Rear pillars and rear cables are painted on the ground pass. Foreground
// tower and each cable/hanger section are real depth subjects at their deck
// footprint, so players and train cars on the deck are correctly occluded.
export function northernBridgeSubjects(g,bounds,cars=[]){
 const scene=bridgeScene(g,bounds);if(!scene)return [];const out=[];
 for(const t of scene.towers)if(t.front&&visible(bounds,...t.deck,240)){
  const depth=trainActorDepth({x:t.foot[0],y:t.foot[1]},cars);
  out.push({depth,bridgePart:'front-tower',tower:t.i,northernRailPaint:c=>{pierFoundation(c,t.q,scene.offset,t.side,t.height,true,g.trainTest.time,g.trainTest.design,bounds);towerUpper(c,...t.deck,t.height,true);saddle(c,t.top,true);}});
 }
 for(const s of scene.segments)if(s.front&&segmentVisible(bounds,s)){
  const depth=trainActorDepth({x:s.deck[0],y:s.depthY},cars)+.05;
  out.push({depth,bridgePart:'front-cable',northernRailPaint:c=>paintSegment(c,s)});
 }
 return out;
}
export function drawNorthernBridgeFoundations(c,g,bounds){
 const scene=bridgeScene(g,bounds);if(!scene)return;
 for(const t of scene.towers)if(visible(bounds,...t.deck,240)){bearing(c,t.q,t.side,scene.offset,scene.edge);if(!t.front)pierFoundation(c,t.q,scene.offset,t.side,t.height,false,g.trainTest.time,g.trainTest.design,bounds);}
}
export function drawNorthernBridgeCables(c,g,bounds){
 const scene=bridgeScene(g,bounds);if(!scene)return;
 for(const t of scene.towers)if(visible(bounds,...t.deck,240)){
  if(!t.front)towerUpper(c,...t.deck,t.height,false);
 }
 for(const s of scene.segments)if(!s.front&&segmentVisible(bounds,s))paintSegment(c,s);
 for(const t of scene.towers)if(!t.front&&visible(bounds,...t.deck,240))saddle(c,t.top,false);
}
export function inspectNorthernSuspension(g,bounds){
 const scene=bridgeScene(g,bounds);if(!scene)return null;
 return {towers:scene.towers.map(t=>({index:t.i,front:t.front,height:t.height,deck:t.deck,top:t.top,foot:t.foot,q:t.q})),segments:scene.segments.map(s=>({side:s.side,front:s.front,wire:s.wire,prev:s.prev.wire,deck:s.deck,depthY:s.depthY}))};
}
function veil(c,q,time){
 const left=point(q,-70),right=point(q,70),depth=136;
 const [a,b]=[left,right];
 for(const [x,y] of left[0]<right[0]?[left,right]:[right,left]){
  rect(c,x-17,y+2,34,7,'#363843');rect(c,x-13,y-4,26,8,'#574e56');
  poly(c,[[x-11,y],[x-9,y-depth+14],[x-4,y-depth+4],[x+4,y-depth+4],[x+9,y-depth+15],[x+11,y]],'#5e5967');
  rect(c,x-8,y-depth+17,4,depth-20,'#ad9b9b');rect(c,x+3,y-depth+20,4,depth-24,'#786b73');
  rect(c,x-6,y-depth+6,12,6,'#748992');rect(c,x-3,y-depth+4,6,9,'#bdb998');
 }
 c.save();
 const colors=['#b9dcd3','#bfacd8','#acbfe0'];
 for(let i=0;i<28;i++){
  const t=i/27,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
  const pulse=(Math.sin(t*15-time*2)+1)/2;
  const limit=Math.sin(t*Math.PI)*36,top=y-depth+18-limit;
  c.globalAlpha=.1+pulse*.07;
  path(c,[[x,top],[x+Math.sin(t*9+time*2.1)*4,y-17],[x,y-4]],colors[i%3],6);
  c.globalAlpha=.38+pulse*.19;
  const spark=(time*23+i*57)%Math.max(1,y-top-24);
  rect(c,x-1,top+spark,3,2,colors[(i+1)%3]);
 }
 c.restore();
}

// Remove the submerged span as one continuous silhouette. Screen shadows,
// headlights, smoke, riders and cars all cross exactly the same masonry.
export function clipPearlwaterTrain(c,t,bounds,actor){
 if(!visible(bounds,6950,-4440,1240)||!t.design.wildLands||t.design.activeRoom)return;
 const mesh=geometry(t);if(!mesh)return;
 const {west,shore}=mesh;
 if(shore.distance>=40||west.distance>=65)return;
 if(actor&&!actor.trainRide){
  if(actor.swimming)return;
  const q=Math.abs(actor.x-west.x)<150?west:shore;
  if(Math.abs(actor.x-q.x)>150||Math.abs(actor.y-q.y-(actor.x-q.x)*Math.tan(q.a))>59)return;
 }
 const top=-5630,bottom=-3520;
 const edge=(q,sign)=>northernPortalClipEdge(q,sign,top,bottom);
 const hidden=[...edge(west,-1),...edge(shore,1).reverse()];
 c.beginPath();c.rect(bounds.left-512,bounds.top-512,bounds.right-bounds.left+1024,bounds.bottom-bounds.top+1024);
 c.moveTo(...hidden[0]);for(const p of hidden.slice(1))c.lineTo(...p);
 c.closePath();c.clip('evenodd');
}

export function northernRailLandmarks(g,bounds){
 const t=g.trainTest;
 if(!t?.design.wildLands||t.design.activeRoom||t.wildLandsOverview)return [];
 const gate=NORTH_RAIL_GATE;
 const gateVisible=visible(bounds,gate.x,gate.y,170),mouthVisible=visible(bounds,WEST_RAIL_PORTAL.x,WEST_RAIL_PORTAL.y,260);
 const shoreVisible=visible(bounds,PEARLWATER_PORTAL.x,PEARLWATER_PORTAL.y,260);
 if(!gateVisible&&!mouthVisible&&!shoreVisible)return [];
 const mesh=geometry(t);if(!mesh)return [];
 const out=[];
 if(shoreVisible&&mesh.shore.distance<40){
  const q=mesh.shore;
  out.push({depth:q.y-80,northernRailPaint:c=>drawNorthernRailPortal(c,q,1,t.design.gauge)});
 }
 if(gateVisible)out.push({depth:mesh.gate.y+8,northernRailPaint:c=>veil(c,mesh.gate,t.time)});
 if(mouthVisible){const q=mesh.west;out.push({depth:q.y-80,northernRailPaint:c=>drawNorthernRailPortal(c,q,-1,t.design.gauge)});}
 return out;
}

// An irregular low foundation fringe lets the manufactured glass meet the
// seabed, rather than ending as a hard rectangular ribbon. Pure art: the
// path, train rails and collision still use the original surveyed tube.
function tubeFoundation(c,tube,bounds,time){
 for(const [end,sign] of [[0,1],[tube.length-1,-1]]){
  const q=tube[end];if(!q||!visible(bounds,q.x,q.y,260))continue;
  const inward=(along,side,up=0)=>{
   const at=trainWorld(q,along*sign,side);return [Math.round(at.x),Math.round(at.y-q.z-up)];
  };
  const shape=[[-63,-24],[-42,-62],[-17,-108],[19,-115],[44,-107],[75,-91],[75,91],[44,108],[11,118],[-27,93],[-54,46]];
  smooth(c,shape.map(([d,n])=>inward(d,n,-23)),'#29484c');
  for(const side of [-1,1])for(let j=0;j<8;j++){
   const along=-27+j*14, spread=96+(j*13%19),[x,y]=inward(along,side*spread,-23);
   const r=5+(j*7%9),h=3+(j*3%5);
   poly(c,[[x-r,y],[x-r+2,y-h],[x+2,y-h-2],[x+r,y-1],[x+r-4,y+3]],j%2?'#4d6c68':'#365c5b');
   path(c,[[x-r+2,y-h],[x+2,y-h-2],[x+r,y-1]],'#78918383',1);
   if(j%3===0){const fronds=side*(j%2?1:-1);for(let k=0;k<3;k++){
    const sx=x+k*3-3,tip=(k-1)*3+fronds;
    path(c,[[sx,y],[sx+tip,y-5-k*2],[sx+tip+fronds,y-11-k*2]],k%2?'#72947a':'#48786e',2);
   }}
  }
 }
}
function tubeFloor(c,tube,bounds){
 for(let i=1;i<tube.length;i++){
  const a=tube[i-1],b=tube[i];if(!visible(bounds,a.x,a.y,205))continue;
  smooth(c,[point(a,-102,-20),point(a,101,-20),point(b,101,-20),point(b,-102,-20)],'#16333e');
  smooth(c,[point(a,72,-7),point(a,80,-14),point(b,80,-14),point(b,72,-7)],'#28515b');
  smooth(c,[point(a,-74),point(a,74),point(b,74),point(b,-74)],'#41605f');
  smooth(c,[point(a,-58,1),point(a,58,1),point(b,58,1),point(b,-58,1)],'#354a51');
  for(const side of [-1,1]){
   path(c,[point(a,side*69,3),point(b,side*69,3)],'#75978d',3);
   path(c,[point(a,side*25,1),point(b,side*25,1)],'#8c9384',2);
  }
  path(c,[point(a,-34),point(a,34)],'#263c43',5);
  if(i%4===0)for(const side of [-1,1]){
   const [x,y]=point(a,side*64,3);
   rect(c,x-6,y-2,12,4,'#254651');rect(c,x-3,y-2,6,2,'#84a598');
  }
 }
}

function tubeMouth(c,q,exit,time,foreground=false){
 const rim=[[-76,7],[-70,52],[-45,94],[-16,116],[19,116],[50,92],[72,51],[76,7]].map(([side,height])=>point(q,side,height));
 const near=Math.cos(q.a)>=0?1:-1;
 const section=foreground?(near>0?rim.slice(5):rim.slice(0,3)):(near>0?rim.slice(0,6):rim.slice(2));
 path(c,section,'#132e3c',15);path(c,section,'#789d98',7);path(c,section,'#c1dfc3',2);
 const pulse=.62+.28*Math.sin(time*3.2+(exit?1.2:0));
 for(const side of [-1,1]){
  if((side===near)!==foreground)continue;
  const [x,y]=point(q,side*79,40);rect(c,x-5,y-9,10,19,'#1f3f4a');rect(c,x-3,y-7,6,11,`rgba(116,244,126,${pulse})`);
  rect(c,x-2,y-4,4,4,'#d7ffac');
 }
 if(foreground)return;
 const [sx,sy]=point(q,0,127);rect(c,sx-40,sy-4,80,12,'#24414a');rect(c,sx-34,sy-2,68,3,exit?'#91d5c8':'#a0f17b');
 rect(c,sx-29,sy+2,58,2,'#577b78');
}

const tubeShape=[[-73,6],[-67,49],[-43,92],[-15,109],[20,112],[49,88],[70,45],[73,6]];
const tubeTints=['#2768791d','#72bac514','#96cfc61c','#83ccc721','#a3d4c41b','#69acb615','#235f6d15'];

function tubeFrames(c,tube,bounds,time,foreground=false,travellers=[]){
 const ribs=tube.map(q=>tubeShape.map(([side,height])=>point(q,side,height)));
 const first=tube.findIndex(q=>visible(bounds,q.x,q.y,205));
 if(first<0)return;
 let last=first;
 for(let i=first+1;i<tube.length;i++)if(visible(bounds,tube[i].x,tube[i].y,205))last=i;
 for(let i=Math.max(0,first-1);i<=Math.min(tube.length-1,last+1);i++){
  if(i%4!==0)continue;
  const back=ribs[i],q=tube[i];
  const near=Math.cos(q.a)>=0?1:-1;
  const section=foreground?(near>0?back.slice(5):back.slice(0,3)):(near>0?back.slice(0,6):back.slice(2));
  c.save();
  if(foreground&&travellers.some(actor=>section.some((v,j)=>{
   if(!j)return false;const u=section[j-1],x=actor.x,y=actor.y-(actor.northernTunnelZ||0)-17;
   const dx=v[0]-u[0],dy=v[1]-u[1],d=dx*dx+dy*dy;
   const t=Math.max(0,Math.min(1,((x-u[0])*dx+(y-u[1])*dy)/(d||1)));
   return Math.hypot(x-u[0]-dx*t,y-u[1]-dy*t)<13;
  })))c.globalAlpha*=.36;
  path(c,section,'#1c3846e6',7);path(c,section,'#79aeb5',2.4);
  if(!foreground)path(c,[back[2],back[3],back[4]],'#c3dad0a3',1.5);
  for(const p of [back[(near>0)===foreground?7:0]]){
   rect(c,p[0]-5,p[1]-2,10,5,'#263d4d');rect(c,p[0]-3,p[1]-3,6,2,'#719890');
  }
  c.restore();
  if(foreground)continue;
  const [x,y]=back[4];
  rect(c,x-5,y-3,10,5,'#8a775b');rect(c,x-4,y-2,8,2,'#e0c48a');
  const glint=(Math.sin(time*.8+i*.71)+1)*.5;
  if(glint>.6)rect(c,x-2,y-2,4,1,'#f4d9a7');
 }
}

function tubeGlass(c,tube,bounds,time,breach){
 const ribs=tube.map(q=>tubeShape.map(([side,height])=>point(q,side,height)));
 const first=tube.findIndex(q=>visible(bounds,q.x,q.y,205));
 if(first<0)return;
 let last=first;
 for(let i=first+1;i<tube.length;i++)if(visible(bounds,tube[i].x,tube[i].y,205))last=i;
 const start=Math.max(0,first-1),end=last+2,panes=ribs.slice(start,end),gap=breach?.segment;
 const brokenFace=breach?.side<0?0:6;
 for(let face=0;face<tubeTints.length;face++){
  const sections=breach&&face===brokenFace&&gap>start&&gap<end?[ribs.slice(start,gap),ribs.slice(gap,end)]:[panes];
  for(const section of sections){if(section.length<2)continue;const lower=section.map(rib=>rib[face]),upper=section.map(rib=>rib[face+1]);smooth(c,[...lower,...upper.reverse()],tubeTints[face]);}
 }
 // At the struck pane, show a dark open gap edged with pale glass and a
 // short deterministic shard spray. The rest of the tube is untouched.
 if(breach&&visible(bounds,breach.x,breach.y,100)){
  const age=Math.max(0,time-breach.at),x=breach.x,y=breach.y-breach.z-19,spread=Math.min(20,age*36);
  c.save();c.globalAlpha=Math.max(0,1-age/1.35);
  poly(c,[[x-8,y-11],[x+5,y-15],[x+12,y-3],[x+4,y+10],[x-11,y+5]],'#204d63d0');
  path(c,[[x-8,y-11],[x+5,y-15],[x+12,y-3],[x+4,y+10],[x-11,y+5],[x-8,y-11]],'#bfe9e1',1.7);
  for(let i=0;i<7;i++){const dx=Math.cos(i*2.4)*spread,dy=Math.sin(i*2.4)*spread;path(c,[[x+dx,y+dy],[x+dx+3,y+dy-4],[x+dx+5,y+dy+2]],'#c3f9f0',1.4);}c.restore();
 }
 for(let i=1;i<tube.length;i++){
  const a=tube[i-1],b=tube[i];if(!visible(bounds,a.x,a.y,205))continue;
  const back=ribs[i-1],front=ribs[i];
  path(c,[back[2],front[2]],'#b5ded251',1.8);
  path(c,[back[5],front[5]],'#88bab53a',1.2);
  const glint=(Math.sin(time*.8+i*.71)+1)*.5;
  if(glint>.42){
   const [x,y]=back[3],[u,v]=front[2];
   path(c,[[x+4,y-2],[(x+u)*.5+4,(y+v)*.5-4],[u-4,v-4]],'#b0e0c33b',1.3);
  }
  if(i%4!==0)continue;
 }
}

function paintAquariumCoachLights(c,car){
 if(car.kind!=='seats'&&car.kind!=='compartments'&&car.kind!=='caboose')return;
 const side=Math.cos(car.a)>0?-1:1;
 for(const span of [-.32,-.12,.12,.32]){
  const local=trainWorld(car,car.length*span,side*(car.width*.5-7)),x=Math.round(local.x),y=Math.round(local.y-car.z-49);
  poly(c,[[x-10,y-1],[x-4,y-7],[x+5,y-8],[x+11,y-2],[x+8,y+8],[x-7,y+9]],'#f6ce831e');
  rect(c,x-3,y-5,6,2,'#8a633d');rect(c,x-2,y-3,4,8,'#d7a968');
  rect(c,x-1,y-2,2,6,'#ffe3a7');rect(c,x-3,y+5,6,1,'#af7345');
 }
}

// Interpolate the projected footprint at the object's root. Tall foreground
// plants are ordered by their roots, so their fronds can cross the near glass.
function nearTube(tube,object,reef=false){
 if(object.underTube||!tube.length)return false;
 const index=tube.findIndex(q=>q.x>=object.x);
 const end=index<0?tube.length-1:index;
 const a=tube[Math.max(0,end-1)],b=tube[end],t=Math.max(0,Math.min(1,(object.x-a.x)/(b.x-a.x||1)));
 const axisY=a.y+(b.y-a.y)*t;
 const height=a.z+(b.z-a.z)*t;
 const nearEdge=axisY+(reef?-height+NORTHERN_TUBE_HALF_WIDTH*.63:0);
 if(reef&&['shelf','boulder','kelp','seagrass','fan','anemone'].includes(object.kind)&&object.x>=tube[0].x-100&&object.x<=tube.at(-1).x+100){
  // The rock root may be close to the near glass, yet its bulky silhouette
  // is below the raised near wall. Don't paste that silhouette over the
  // central walking lane. Rocks sufficiently forward retain foreground depth.
  const silhouette=northernReefBounds(object);
  const nearLip=nearEdge+NORTHERN_TUBE_HALF_WIDTH*.28;
  if(silhouette&&silhouette.top<nearLip-18&&object.y<nearLip+52)return false;
 }
 return object.y>=nearEdge;
}

function aquariumBubbles(c,actor,time){
 for(let i=0;i<7;i++){
  const age=((time*(24+i)-i*17)%54+54)%54;
  rect(c,actor.x+Math.sin(i*2.1+age*.08)*16+(i%4)*5,actor.y-age-18,i%3?1:3,2,'#bbddd4a0');
 }
}

function paintAquariumSwimmer(c,renderer,g,actor,time){
 const lift=actor.northernSquidLift?.height??0;
 c.save();c.globalAlpha*=.9;
 renderer.animator.draw(c,{...actor,y:actor.y+7-lift,animationAction:'swim',
  equipment:{...actor.equipment,hand1:null,hand2:null,cape:null}},g.time,expeditionPartyRenderSize(actor));
 c.restore();drawBreath(c,actor);aquariumBubbles(c,{x:actor.x,y:actor.y-lift},time);
}

function paintReefLayer(c,asset,swimmers,time,near){
 const fronds=asset.kind==='kelp'||asset.kind==='seagrass';
 if(!near||!fronds){drawNorthernReefSubject(c,asset,time);return;}
 const bounds=northernReefBounds(asset);
 const hidesSwimmer=swimmers.some(actor=>actor.y<=asset.y&&actor.x+9>bounds.left&&actor.x-9<bounds.right&&
  actor.y-24<bounds.bottom&&actor.y-13>bounds.top);
 c.save();if(hidesSwimmer)c.globalAlpha*=.4;
 drawNorthernReefSubject(c,asset,time);c.restore();
}

export function drawAquariumRailway(renderer,g,w,h,bounds,party,cars,prompt){
 const t=g.trainTest,c=renderer.ctx,time=t.time,tube=geometry(t)?.tube??[];
 const participants=party.filter(actor=>actor.northernAquarium||actor.northernTunnel||actor.trainRide&&onCurrentRailService(t,actor.trainRide)&&cars[actor.trainRide.car]?.z<-18);
 const swimmers=participants.filter(actor=>actor.northernAquarium&&actor.swimming&&!actor.trainRide);
 const reefViewers=[...swimmers,...participants.filter(actor=>actor.northernTunnel).map(actor=>({...actor,y:actor.y-(actor.northernTunnelZ||0)}))];
 const squidActor=g.enemies.find(actor=>actor.northernSquid);
 const gripTarget=squidActor&&swimmers.find(actor=>actor.id===(squidActor.lift?.id??squidActor.victim));
 const gripPose=gripTarget&&{x:gripTarget.x,y:gripTarget.y-(gripTarget.northernSquidLift?.height??0)};
 const pose=squidActor&&northernSquidPose(squidActor,time,gripPose);
 const layers=[[],[],[]];
 const add=(layer,depth,draw)=>layers[layer].push({depth,draw});
 for(const asset of northernReefSubjects(bounds)){
  const near=nearTube(tube,asset,true);
  add(near?2:0,asset.y,()=>paintReefLayer(c,asset,reefViewers,time,near));
 }
 for(const actor of swimmers){
  add(nearTube(tube,actor)?2:0,actor.y,()=>paintAquariumSwimmer(c,renderer,g,actor,time));
 }
 for(const actor of participants.filter(p=>p.northernTunnel)){
  add(1,actor.y,()=>renderer.animator.draw(c,{...actor,y:actor.y-(actor.northernTunnelZ||0),swimming:false},g.time,expeditionPartyRenderSize(actor)));
 }
 if(pose&&visible(bounds,pose.x,pose.y,186)){
  const layer=nearTube(tube,squidActor)?2:0;
  add(layer,gripTarget?Math.min(squidActor.y,gripTarget.y-1):squidActor.y,()=>{
   c.save();c.globalAlpha*=1-(squidActor.submergence??0)*.55;
   drawNorthernSquid(c,pose);c.restore();
  });
  if(gripTarget&&!squidActor.underTube){
   add(nearTube(tube,gripTarget)?2:0,gripTarget.y+.2,()=>drawNorthernSquid(c,pose,'grip'));
  }else{
   add(layer,squidActor.y+.2,()=>drawNorthernSquid(c,pose,'grip'));
  }
 }
 for(const car of cars){
  if(!visible(bounds,car.x,car.y,car.length+70))continue;
  const riders=participants.filter(p=>p.trainRide?.car===car.index).sort((a,b)=>a.y-b.y);
  add(1,car.y,()=>{
   drawTrainCar(c,t.design,car,{time,distance:t.distance,speed:t.speed,engine:t.engine,doors:t.doors,roofAlpha:riders.length?.05:.82});
   if(riders.length)paintAquariumCoachLights(c,car);
   for(const rider of riders)renderer.animator.draw(c,{...rider,y:rider.y-20-car.z,
    animationAction:rider.trainRide.seat?'train_sit':rider.animationAction},g.time,expeditionPartyRenderSize(rider));
  });
 }
 const paintLayer=layer=>{layer.sort((a,b)=>a.depth-b.depth);for(const entry of layer)entry.draw();};
 drawNorthernReefFloor(c,bounds,time);
 tubeFoundation(c,tube,bounds,time);
 if(tube.length>1){if(visible(bounds,tube[0].x,tube[0].y,150))tubeMouth(c,tube[0],false,time);const end=tube[tube.length-1];if(visible(bounds,end.x,end.y,150))tubeMouth(c,end,true,time);}
 drawReefLife(c,bounds,time,t);
 paintLayer(layers[0]);
 tubeFloor(c,tube,bounds);
 // Distant columns and roof are behind travellers; only the nearer lower
 // jamb and rib descend in front. Floor and back walls never cover a walker.
 tubeFrames(c,tube,bounds,time);
 paintLayer(layers[1]);
 const breach=t.aquariumGlassBreach,activeBreach=breach&&time>=breach.at&&time-breach.at<1.35?breach:null;
 tubeGlass(c,tube,bounds,time,activeBreach);
 tubeFrames(c,tube,bounds,time,true,participants.filter(p=>p.northernTunnel));
 if(tube.length>1){if(visible(bounds,tube[0].x,tube[0].y,150))tubeMouth(c,tube[0],false,time,true);const end=tube.at(-1);if(visible(bounds,end.x,end.y,150))tubeMouth(c,end,true,time,true);}
 paintLayer(layers[2]);
 drawReefWaterMotes(c,bounds,time);
 renderer.drawCombatProjectiles(g,w,h);
 renderer.drawCombatEffects(g);
 c.restore();
 drawTwilightWorld(renderer,g,w,h);
 rect(c,12,10,216,27,'#183346dc');c.fillStyle='#cae7df';c.font='bold 13px system-ui';c.textAlign='left';c.fillText('Pearlwater Aquarium Line',22,28);
 const localSwimmer=swimmers.find(p=>!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id));
 if(localSwimmer){
  const key=localSwimmer.device==='keyboard'?'J':controllerButtonNames(localSwimmer.controllerFamily||'generic')[0];
  rect(c,12,40,146,19,'#183346dc');c.textAlign='left';c.fillStyle='#cae7df';c.font='10px system-ui';c.fillText(key+' - Swim to surface',22,53);
 }
 drawInteractionPrompts(c,renderer,w,h,participants.map(player=>({player,prompt:prompt(g,player)})).filter(entry=>!entry.prompt?.includes('Swim to surface')));
}

export function drawNorthernVeilFlash(c,g,w,h,owners){
 const t=g.trainTest;
 if(!t?.design.wildLands||t.design.activeRoom)return;
 const times=g.players.filter(p=>!owners?.length||owners.includes(p.id)).map(p=>p.northernVeilAt||-1000);
 const age=t.time-Math.max(-1000,...times);
 if(age<0||age>.55)return;
 const strength=(1-age/.55)**2;
 c.save();c.globalAlpha=strength*.2;
 rect(c,0,0,w,h,'#c0d7d8');
 c.globalAlpha=strength*.4;
 for(let i=0;i<20;i++)rect(c,w*(i/19)+Math.sin(age*13+i)*14,0,i%4?3:7,h,i%2?'#a8b9dc':'#e4cfdb');
 c.restore();
}

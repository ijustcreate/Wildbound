import {drawInteractionPrompts} from './interaction-prompts.mjs';
import {NORTHERN_RAIL_SUSPENSION,NORTH_RAIL_GATE,NORTH_RAIL_ROUTE,PEARLWATER_PORTAL} from './northern-rail-layout.mjs';
import {nearestTrainTrack,sampleTrainRoute,trainWorld} from './train-track.mjs';
import {trainActorDepth} from './train-visibility.mjs';
import {drawTrainCar} from './train-art.mjs';
import {drawBreath} from './swim-render.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import {drawNorthernReefFloor,drawNorthernReefSubject,northernReefSubjects} from './northern-reef-art.mjs';
import {northernReefBounds} from './northern-reef-assets.mjs';
import {drawNorthernSquid,northernSquidPose} from './northern-squid-art.mjs';
import {northernAquariumTube,NORTHERN_TUBE_HALF_WIDTH} from './northern-squid-water.mjs';
import {drawReefLife,drawReefWaterMotes} from './northern-reef-life.mjs';
import {drawTwilightWorld} from './twilight-reality-art.mjs';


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
 const west=nearestTrainTrack(route,6120,-4740);
 const result={towers,tube,gate,route,shore,west};compiled.set(route,result);return result;
}

function bridgeTower(c,x,y,sideCount,foreground){
 const height=sideCount===0||sideCount===4?104:182;
 const deck=Math.round(y),top=deck-height;
 const width=sideCount===0||sideCount===4?15:20;
 rect(c,x-width,deck-4,2*width,9,'#614142');
 poly(c,[[x-width+3,deck],[x-width+6,top+12],[x-width+10,top],[x+width-9,top],[x+width-4,top+13],[x+width-2,deck]],'#633641');
 poly(c,[[x-width+5,deck-5],[x-width+8,top+13],[x-width+10,top+2],[x+2,top+2],[x+2,deck-4]],foreground?'#b26358':'#9f5652');
 rect(c,x-width+8,top+17,3,height-24,'#d68e68');
 for(const up of [33,70,height-32])rect(c,x-width+3,deck-up,width*2-5,5,up===height-32?'#615664':'#8f4d4c');
 rect(c,x-4,top+4,9,8,'#567b73');rect(c,x-2,top+5,5,4,'#d6bd8e');
 for(const cut of [20,39,58])rect(c,x+3,top+cut,4,3,'#713f47');
 rect(c,x-width+4,deck-1,width*2-6,6,'#384a50');
}

export function northernBridgeSubjects(g,bounds,cars=[]){
 const t=g.trainTest;
 if(!t?.design.wildLands||t.design.activeRoom||t.wildLandsOverview||!within(bounds,NORTHERN_RAIL_SUSPENSION.bounds))return [];
 const mesh=geometry(t);if(!mesh)return [];
 const offset=towerOffset(t.design);
 return mesh.towers.flatMap((q,i)=>[-1,1].flatMap(side=>{
  const [x,y]=point(q,side*offset);
  if(!visible(bounds,x,y,240))return [];
  return [{depth:trainActorDepth({x,y:y+q.z},cars),northernRailPaint:c=>bridgeTower(c,x,y,i,Math.cos(q.a)*side>0)}];
 }));
}

export function drawNorthernBridgeCables(c,g,bounds){
 const t=g.trainTest;
 if(!t?.design.wildLands||t.design.activeRoom||t.wildLandsOverview||!within(bounds,NORTHERN_RAIL_SUSPENSION.bounds))return;
 const mesh=geometry(t);if(!mesh)return;
 const offset=towerOffset(t.design),edge=t.design.gauge/2+16;
 for(const tower of mesh.towers){
  if(!visible(bounds,tower.x,tower.y-tower.z,125))continue;
  for(const side of [-1,1]){
   // Seat each tower on a cantilever with a full-width bearing at the deck.
   const seat=point(tower,side*offset,-3),foot=point(tower,side*(edge-6),-3);
   for(const [width,color] of [[34,'#392e39'],[28,'#87524a'],[17,'#aa6954'],[9,'#714248']])
    path(c,[foot,seat],color,width);
   for(const [x,y] of [seat,foot])rect(c,x-3,y-3,6,6,'#ce9969');
  }
 }
 for(let i=0;i<mesh.towers.length-1;i++){
  const left=mesh.towers[i],right=mesh.towers[i+1];
  if(Math.min(left.x,right.x)-90>bounds.right||Math.max(left.x,right.x)+90<bounds.left)continue;
  if(Math.min(left.y,right.y)-220>bounds.bottom||Math.max(left.y,right.y)+220<bounds.top)continue;
  for(const side of [-1,1]){
   const wire=[];
   for(let index=0;index<=24;index++){
    const t=index/24,center=sampleTrainRoute(mesh.route,left.s+(right.s-left.s)*t),
     endLeft=i===0?103:181,endRight=i===mesh.towers.length-2?103:181;
    const sag=Math.sin(t*Math.PI),elevation=endLeft+(endRight-endLeft)*t-sag*108;
    const anchor=point(center,side*offset,elevation);
    wire.push(anchor);
    if(index%2===0&&index>0&&index<24)path(c,[anchor,point(center,side*edge,14)],side>0?'#b97c63':'#926050',1.5);
   }
   for(const [color,width] of [['#5a3942',5],[side>0?'#db9369':'#bb745d',2]]){
    for(let j=1;j<wire.length;j++){
     const [x,y]=wire[j-1],[u,v]=wire[j];
     pixelLine(c,{x,y},{x:u,y:v},color,width);
    }
   }
   for(const [x,y] of [wire[0],wire.at(-1)]){
    rect(c,x-8,y-6,16,13,'#49333a');rect(c,x-7,y-5,14,9,'#96554a');
    rect(c,x-7,y-5,14,2,'#edac77');
    for(const dx of [-5,3])rect(c,x+dx,y-1,3,3,'#ffd390');
   }
  }
 }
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

// Coordinates are measured from rail level. Positive u always faces the
// approach, including at the west end where the whole face is mirrored.
const jamb=57,skew=.86,spring=-79;
const archPoint=(i,r=jamb)=>{
 const a=i*Math.PI/16,u=-Math.cos(a)*r;
 return [Math.round(u),Math.round(spring+u*skew-Math.sin(a)*r*1.16)];
};
function portalArch(c,t,q,sign){
 const [x,y]=point(q);
 c.save();c.translate(x,y);c.scale(sign,1);
 const hash=i=>Math.abs(Math.sin(i*53.43+sign*47)*1839)%1;
 const face=(u,h)=>[u,Math.round(h+u*skew)];
 const block=(u,h,w,d,shade,top)=>{
  const p=[face(u,h+2),face(u+2,h),face(u+w-1,h),face(u+w,h+d-2),face(u+w-2,h+d),face(u,h+d)];
  poly(c,p,shade);path(c,[p[1],p[2]],top,2);
  path(c,[p[3],p[4],p[5]],'#332e31',2);
 };
 // Bedrock, worn strata, and broken moss patches around the tunnel lining.
 const spur=sign===1?122:184;
 poly(c,[[-spur,31],[-spur+9,-32],[-105,-92],[-90,-142],[-49,-181],[-9,-183],[63,-89],[74,57],[55,68],[-56,52]],'#263339');
 function rock(a,b,r,k){
  const pt=(u,v)=>[Math.round(a+r*u),Math.round(b+v*r)];
  const g=hash(k),cap=sign===1?'#84918b':'#848474';
  const edge=[pt(-1,0),pt(-.84,-.64),pt(-.4,-.97),pt(.38,-.88),pt(.88,-.45),pt(.98,.08),pt(.38,.28),pt(-.49,.22)];
  poly(c,edge,'#263139');
  poly(c,[edge[0],edge[1],edge[2],edge[3],pt(.45,-.37),pt(.08,.12),pt(-.57,.13)],g>.5?'#505b5b':'#465257');
  poly(c,[edge[1],edge[2],edge[3],pt(.66,-.61),pt(.08,-.5)],'#66736d');
  path(c,[edge[1],edge[2],edge[3]],cap,2);
  for(let j=0;j<r*.6;j++){
   const [u,v]=pt(hash(k+j)*1.23-.7,hash(j*5+k)*.72-.66);
   rect(c,u,v,2+Math.floor(hash(j)*5),2,j%3?'#20293544':'#a0ae943f');
  }
  if(k%4===1||k%7===0)for(let j=0;j<9;j++){
   const [u,v]=pt(-.48+hash(j+k)*.72,-.84+hash(j*3)*.26);
   rect(c,u,v,8,5,j%2?'#495c40':'#506547');rect(c,u+2,v,4,2,'#81905b');
  }
 }
 for(let j=0;j<14;j++){
  const f=j/13;
  rock(-spur+22+f*(spur-54),30-f*151+Math.sin(f*6)*20,22+hash(j)*23,j);
 }
 for(let j=0;j<12;j++)rock(-spur+23+hash(j)*90,44-hash(j+9)*79,24+hash(j+17)*18,j+30);
 for(let k=0;k<4;k++)for(let j=0;j<10;j++){
  const u=-spur+21+j*(spur+26)/10+hash(k*12+j)*14-7;
  rock(u,Math.max(-30,Math.min(u*skew-8,5))+k*20+hash(j+4+21*k)*16,11+hash(j+k*15)*26,j+5+k*13);
 }
 for(let j=0;j<17;j++)rock(-spur+16+j*(spur+44)/17,56+hash(j*11)*28,9+hash(j+9)*16,j+18);
 rock(-43,-137,46,17);rock(0,-118,51,24);rock(37,-77,41,11);
 // Recessed throat, with the sleepers following the actual route tangent.
 const inner=Array.from({length:17},(_,i)=>archPoint(i));
 poly(c,[face(-jamb,1),...inner,face(jamb,1)],'#0d1821');
 for(let i=0;i<16;i++){
  const [a,b]=inner[i],[d,e]=inner[i+1];
  poly(c,[[a,b],[d,e],[d-16,e+8],[a-16,b+8]],i%2?'#283238':'#202a32');
 }
 const slope=Math.tan(q.a)*sign,half=t.design.gauge/2*Math.hypot(1,slope);
 const bed=(u,v)=>[u,Math.round(u*slope+v)];
 const end=v=>v/(skew-slope);
 c.save();c.beginPath();c.moveTo(...face(-jamb,0));
 for(const p of inner)c.lineTo(...p);
 c.lineTo(160,20);c.lineTo(160,140);c.lineTo(...face(jamb,0));c.closePath();c.clip();
 for(let u=-62;u<=105;u+=3){
  c.globalAlpha=Math.min(1,(108-u)/38)*Math.min(1,(u+64)/92);
  path(c,[bed(u,-half-12),bed(u,half+12)],(u+62)%15===0?'#79593c':'#393536',4);
 }
 c.restore();
 for(const v of [-half,half]){
  const u=end(v)-1;
  path(c,[bed(u,v),bed(102,v)],'#20292c',5);
  path(c,[bed(u,v),bed(102,v)],'#827e6c',2);
  path(c,[bed(u+32,v-1),bed(102,v-1)],'#c6bc98',1);
 }
 for(let k=0;k<4;k++){
  const h=8+15*k;
  poly(c,[face(-57,-h),face(57,-h),face(57,0),face(-57,0)],'#08182625');
 }
 const stone=['#776e61','#958773','#817768','#a1927a','#706a61'];
 for(const side of [-1,1]){
  const u=side<0?-80:57;
  poly(c,[face(u,-83),face(u+23,-83),face(u+23,8),face(u,8)],'#322f31');
  for(let j=0;j<7;j++)block(u+1,-79+j*12,21,11,stone[(j*3+side+2)%5],'#b8ad94');
  block(u-3,-84,29,9,'#ad9e81','#dac6a1');block(u-3,-4,29,11,'#67655a','#aea287');
 }
 // Broken highlights and inset iron ties on the spring blocks.
 for(const side of [-1,1]){
  const [u,v]=face(side*68,-79);
  rect(c,u-5,v-4,10,8,'#302e2b');rect(c,u-3,v-3,6,5,'#716351');
  rect(c,u-2,v-3,3,2,'#c2a376');
 }
 // Separate wedge stones follow the same arch used by the train mask.
 for(let i=0;i<16;i++){
  const r=i===7||i===8?85:79;
  const a=archPoint(i),b=archPoint(i+1),d=archPoint(i+1,r),e=archPoint(i,r);
  poly(c,[a,b,d,e],stone[(i*3)%5]);
  path(c,[e,d],'#cabb9b',3);path(c,[e,a,b],'#3c3738',2);
  const [u,v]=archPoint(i,71);
  rect(c,u+2,v-1,3,2,'#d9ceb450');rect(c,u+4,v+3,2,2,'#3a342c80');
  path(c,[archPoint(i,61),archPoint(i+1,61)],'#b5a586',2);
 }
 for(const side of [-1,1]){
  const [u,v]=face(68*side,-50);
  const glow=c.createRadialGradient(u,v,1,u,v,29);
  glow.addColorStop(0,'#ffb44899');glow.addColorStop(1,'#ffae4800');
  rect(c,u-30,v-30,60,60,glow);
  rect(c,u-6,v-12,12,22,'#25282c');rect(c,u-8,v-10,16,3,'#4a392e');
  rect(c,u-4,v-6,8,12,'#e1973e');rect(c,u-2,v-5,4,9,'#fff1a9');
  rect(c,u-5,v+1,10,1,'#975529');rect(c,u-4,v+8,8,2,'#ae8650');
 }
 for(let j=0;j<9;j++)rock(42+j*6,67+hash(j)*16,9+hash(j+3)*15,j+17);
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
 const edge=(q,sign)=>{
  const [x,y]=point(q);
  const points=[[42,top-y]];
  for(let i=8;i>=0;i--)points.push(archPoint(i));
  points.push([-jamb,-Math.round(jamb*skew)],[jamb,Math.round(jamb*skew)],[80,72],[80,bottom-y]);
  return points.map(([u,v])=>[x+sign*u,y+v]);
 };
 const hidden=[...edge(west,-1),...edge(shore,1).reverse()];
 c.beginPath();c.rect(bounds.left-512,bounds.top-512,bounds.right-bounds.left+1024,bounds.bottom-bounds.top+1024);
 c.moveTo(...hidden[0]);for(const p of hidden.slice(1))c.lineTo(...p);
 c.closePath();c.clip('evenodd');
}

export function northernRailLandmarks(g,bounds){
 const t=g.trainTest;
 if(!t?.design.wildLands||t.design.activeRoom||t.wildLandsOverview)return [];
 const gate=NORTH_RAIL_GATE;
 const gateVisible=visible(bounds,gate.x,gate.y,170),mouthVisible=visible(bounds,6120,-4740,195);
 const shoreVisible=visible(bounds,PEARLWATER_PORTAL.x,PEARLWATER_PORTAL.y,260);
 if(!gateVisible&&!mouthVisible&&!shoreVisible)return [];
 const mesh=geometry(t);if(!mesh)return [];
 const out=[];
 if(shoreVisible&&mesh.shore.distance<40){
  const q=mesh.shore;
  out.push({depth:q.y-80,northernRailPaint:c=>portalArch(c,t,q,1)});
 }
 if(gateVisible)out.push({depth:mesh.gate.y+8,northernRailPaint:c=>veil(c,mesh.gate,t.time)});
 if(mouthVisible){const q=mesh.west;out.push({depth:q.y-80,northernRailPaint:c=>portalArch(c,t,q,-1)});}
 return out;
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

function tubeMouth(c,q,exit,time){
 const rim=[[-76,7],[-70,52],[-45,94],[-16,116],[19,116],[50,92],[72,51],[76,7]].map(([side,height])=>point(q,side,height));
 path(c,[...rim,rim[0]],'#132e3c',15);path(c,[...rim,rim[0]],'#789d98',7);path(c,[...rim,rim[0]],'#c1dfc3',2);
 const pulse=.62+.28*Math.sin(time*3.2+(exit?1.2:0));
 for(const side of [-1,1]){
  const [x,y]=point(q,side*79,40);rect(c,x-5,y-9,10,19,'#1f3f4a');rect(c,x-3,y-7,6,11,`rgba(116,244,126,${pulse})`);
  rect(c,x-2,y-4,4,4,'#d7ffac');
 }
 const [sx,sy]=point(q,0,127);rect(c,sx-40,sy-4,80,12,'#24414a');rect(c,sx-34,sy-2,68,3,exit?'#91d5c8':'#a0f17b');
 rect(c,sx-29,sy+2,58,2,'#577b78');
}

const tubeShape=[[-73,6],[-67,49],[-43,92],[-15,109],[20,112],[49,88],[70,45],[73,6]];
const tubeTints=['#2768791d','#72bac514','#96cfc61c','#83ccc721','#a3d4c41b','#69acb615','#235f6d15'];

function tubeFrames(c,tube,bounds,time){
 const ribs=tube.map(q=>tubeShape.map(([side,height])=>point(q,side,height)));
 const first=tube.findIndex(q=>visible(bounds,q.x,q.y,205));
 if(first<0)return;
 let last=first;
 for(let i=first+1;i<tube.length;i++)if(visible(bounds,tube[i].x,tube[i].y,205))last=i;
 for(let i=Math.max(0,first-1);i<=Math.min(tube.length-1,last+1);i++){
  if(i%4!==0)continue;
  const back=ribs[i],q=tube[i];
  path(c,back,'#1c3846e6',7);path(c,back.slice(1,-1),'#79aeb5',2.4);
  path(c,[back[2],back[3],back[4]],'#c3dad0a3',1.5);
  for(const p of [back[0],back[7]]){
   rect(c,p[0]-5,p[1]-2,10,5,'#263d4d');rect(c,p[0]-3,p[1]-3,6,2,'#719890');
  }
  const [x,y]=back[4];
  rect(c,x-5,y-3,10,5,'#8a775b');rect(c,x-4,y-2,8,2,'#e0c48a');
  const glint=(Math.sin(time*.8+i*.71)+1)*.5;
  if(glint>.6)rect(c,x-2,y-2,4,1,'#f4d9a7');
 }
}

function tubeGlass(c,tube,bounds,time){
 const ribs=tube.map(q=>tubeShape.map(([side,height])=>point(q,side,height)));
 const first=tube.findIndex(q=>visible(bounds,q.x,q.y,205));
 if(first<0)return;
 let last=first;
 for(let i=first+1;i<tube.length;i++)if(visible(bounds,tube[i].x,tube[i].y,205))last=i;
 const panes=ribs.slice(Math.max(0,first-1),last+2);
 for(let face=0;face<tubeTints.length;face++){
  const lower=panes.map(rib=>rib[face]),upper=panes.map(rib=>rib[face+1]);
  smooth(c,[...lower,...upper.reverse()],tubeTints[face]);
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
  equipment:{...actor.equipment,hand1:null,hand2:null,cape:null}},g.time,71);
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
 const participants=party.filter(actor=>actor.swimming||actor.trainRide);
 const swimmers=participants.filter(actor=>actor.swimming&&!actor.trainRide);
 const squidActor=g.enemies.find(actor=>actor.northernSquid);
 const gripTarget=squidActor&&swimmers.find(actor=>actor.id===(squidActor.lift?.id??squidActor.victim));
 const gripPose=gripTarget&&{x:gripTarget.x,y:gripTarget.y-(gripTarget.northernSquidLift?.height??0)};
 const pose=squidActor&&northernSquidPose(squidActor,time,gripPose);
 const layers=[[],[],[]];
 const add=(layer,depth,draw)=>layers[layer].push({depth,draw});
 for(const asset of northernReefSubjects(bounds)){
  const near=nearTube(tube,asset,true);
  add(near?2:0,asset.y,()=>paintReefLayer(c,asset,swimmers,time,near));
 }
 for(const actor of swimmers){
  add(nearTube(tube,actor)?2:0,actor.y,()=>paintAquariumSwimmer(c,renderer,g,actor,time));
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
    animationAction:rider.trainRide.seat?'train_sit':rider.animationAction},g.time,71);
  });
 }
 const paintLayer=layer=>{layer.sort((a,b)=>a.depth-b.depth);for(const entry of layer)entry.draw();};
 drawNorthernReefFloor(c,bounds,time);
 if(tube.length>1){if(visible(bounds,tube[0].x,tube[0].y,150))tubeMouth(c,tube[0],false,time);const end=tube[tube.length-1];if(visible(bounds,end.x,end.y,150))tubeMouth(c,end,true,time);}
 drawReefLife(c,bounds,time,t);
 paintLayer(layers[0]);
 tubeFloor(c,tube,bounds);
 // The rigid tunnel ribs are structural scenery behind the carriage. Keep
 // only the translucent pane tint and glints in the foreground glass pass.
 tubeFrames(c,tube,bounds,time);
 paintLayer(layers[1]);
 tubeGlass(c,tube,bounds,time);
 paintLayer(layers[2]);
 drawReefWaterMotes(c,bounds,time);
 renderer.drawCombatProjectiles(g,w,h);
 renderer.drawCombatEffects(g);
 c.restore();
 drawTwilightWorld(renderer,g,w,h);
 rect(c,12,10,216,27,'#183346dc');c.fillStyle='#cae7df';c.font='bold 13px system-ui';c.textAlign='left';c.fillText('Pearlwater Aquarium Line',22,28);
 drawInteractionPrompts(c,renderer,w,h,participants.map(player=>({player,prompt:prompt(g,player)})));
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

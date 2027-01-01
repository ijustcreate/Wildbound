import {drawAncientSpiderRemains} from './forest-spider-remains.mjs';
import {FOREST_BOUNDS,MAIN_FOREST_BOUNDS,FOREST_ANNOTATED_POCKETS,FOREST_BOUNDARY,forestMainMargin,forestExtensionAccessClear,FOREST_TRAILS,FOREST_PLACES,FOREST_GRAVE_POINTS,forestAt,forestMargin,forestTrailDistance,forestIntersects,forestHash,forestAuthoredProps} from './hogwarts-forest-layout.mjs';
import {northernCoastMargin,northernRoad,hogwartsExteriorClearsScenery} from './wild-north-geography.mjs';
import {nothingLakeClearsProp} from './wildbound-nothing-layout.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {drawTreeWeb,treeWebBranchMotion} from './spider-tree-web-art.mjs';
import {forestTreeForm,treeStructure,treeBase} from './forest-tree-art.mjs';
import {webSilkColor} from './spider-silk-palette.mjs';
const [waystone,graves,silk,hollow,howling,bell,grandSilk,roost,moonWolf]=FOREST_PLACES,clamp=x=>Math.max(0,Math.min(1,x));
const box=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const poly=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const stroke=(c,a,b,color,width=1)=>pixelLine(c,{x:a[0],y:a[1]},{x:b[0],y:b[1]},color,width);
const seen=(b,p,r=160)=>p.x+r>b.left&&p.x-r<b.right&&p.y+r>b.top&&p.y-r<b.bottom;
const groundChunks=new Map(),CHUNK=256;
// Fine recolored leaf duff retains the original grass texture beneath it.
// Cache world-aligned small transparent tiles, not a giant scene raster.
const extensionGround=(x,y,size=0,kind)=>northernCoastMargin(x,y)>(kind==='tree'?84:65)&&!northernRoad(x,y,kind==='tree'?48:14)&&!hogwartsExteriorClearsScenery(x,y,kind==='tree'?46:12)&&!nothingLakeClearsProp(x,y)&&!forestExtensionAccessClear(x,y,kind==='tree'?24:8);
function groundChunk(cx,cy){
 const key=cx+':'+cy;if(groundChunks.has(key))return groundChunks.get(key);
 const left=cx*CHUNK,top=cy*CHUNK,canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(128,128):document.createElement('canvas');canvas.width=128;canvas.height=128;const c=canvas.getContext('2d');
 for(let y=0;y<CHUNK;y+=8)for(let x=0;x<CHUNK;x+=8){
  const wx=left+x+4,wy=top+y+4,m=forestMargin(wx,wy),path=forestTrailDistance(wx,wy),a=forestHash(wx,wy),b=forestHash(wy,wx);
  if(m<-30&&path>12)continue;
  if(forestMainMargin(wx,wy)<-30&&path>12&&!extensionGround(wx,wy))continue;
  const edge=clamp((m+30)/62),within=path<1+Math.sin(wx*.2)*3;
  if(within){
   box(c,x/2,y/2,4,4,['#736a50bb','#847653bb','#6d644abb','#8b7d5c99'][Math.floor(a*4)]);
   if(b>.61)box(c,x/2+1,y/2+1,1+Math.floor(a*2),1,'#b3a08066');
  }else if(m>-30){
   c.globalAlpha=edge;box(c,x/2,y/2,4,4,path<18?'#2c392dba':['#183a31b5','#244632ae','#294c35ad','#1e382cb2'][Math.floor(a*4)]);
   if(b>.58)box(c,x/2+Math.floor(a*3),y/2+1,1+Math.floor(b*2),1,b>.84?'#73904d96':'#65513c92');
   if(a>.84)box(c,x/2+1,y/2+2,1,1,'#ad946775');c.globalAlpha=1;
  }
 }
 if(groundChunks.size>=40)groundChunks.delete(groundChunks.keys().next().value);
 groundChunks.set(key,canvas);return canvas;
}
function roughEllipse(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function stone(c,x,y,w,h,seed=0){box(c,x-w/2,y-h,w,h,'#2a3638');poly(c,[[x-w/2+2,y-h+1],[x+w/2-4,y-h-2],[x+w/2,y-h+2],[x+w/2-2,y-2],[x-w/2+1,y-1]],'#667875');box(c,x-w/2+2,y-h+2,3,h-4,'#929d8c');box(c,x-w/2+4,y-h+3,w-8,2,'#a5ad95');box(c,x+w/2-5,y-h+4,4,h-6,'#435856');for(let j=5;j<h-3;j+=7){box(c,x-w/2+4,y-j,w-9,1,'#4d6560');const u=x-w*.24+Math.round(forestHash(seed,j)*w*.38);box(c,u,y-j-5,1,5,'#49605b');}box(c,x-w/2,y-3,w,3,'#334a40');}
function stoneCircle(c,p,rx,ry,ice=false){
 roughEllipse(c,p.x,p.y,rx+10,ry+6,'#24342da8');roughEllipse(c,p.x,p.y,rx-3,ry-5,ice?'#59777495':'#5e604e8f');
 for(let i=0;i<24;i++){const a=i*Math.PI/12,x=p.x+Math.cos(a)*rx,y=p.y+Math.sin(a)*ry;if(i===5||i===6||i===18)continue;const w=10+Math.round(forestHash(i,p.x)*8);box(c,x-w/2,y-3,w,7,'#36433e');box(c,x-w/2+1,y-4,w-2,4,ice?'#869d9a':'#8c8d72');box(c,x-w/2+2,y-4,w-4,1,'#bec2aa');}
 for(let i=0;i<8;i++){const a=i*Math.PI/4;stroke(c,[p.x+Math.cos(a)*16,p.y+Math.sin(a)*9],[p.x+Math.cos(a)*(rx-10),p.y+Math.sin(a)*(ry-9)],ice?'#a8bac3a5':'#aaa28180');}
}
function gravePlot(c,p,i){
 roughEllipse(c,p.x,p.y+16,20,32,'#152c2799');poly(c,[[p.x-13,p.y-4],[p.x+13,p.y-4],[p.x+17,p.y+38],[p.x-14,p.y+40]],'#544d3c');
 for(let n=0;n<12;n++){const x=p.x-12+Math.round(forestHash(i+n,8)*22),y=p.y+4+n*3;box(c,x,y,3+Math.round(forestHash(n,i)*6),2,n%3?'#786b4b':'#302f25');}
 box(c,p.x-12,p.y+35,23,3,'#28362d');box(c,p.x-14,p.y+38,26,3,'#445140');
}
export function drawForbiddenForestGround(c,g,bounds){
 if(!forestIntersects(bounds,550))return;
 // Only forest and the arterial trail visible in camera; no campus blanket tint.
 const l=Math.max(bounds.left,Math.min(3760,FOREST_BOUNDS.left-50)),r=Math.min(bounds.right,FOREST_BOUNDS.right+50),t=Math.max(bounds.top,Math.min(-6640,FOREST_BOUNDS.top-50)),b=Math.min(bounds.bottom,FOREST_BOUNDS.bottom+50);if(l>=r||t>=b)return;
 for(let cy=Math.floor(t/CHUNK);cy<=Math.floor(b/CHUNK);cy++)for(let cx=Math.floor(l/CHUNK);cx<=Math.floor(r/CHUNK);cx++){
  const area={left:cx*CHUNK,top:cy*CHUNK,right:(cx+1)*CHUNK,bottom:(cy+1)*CHUNK};
  if(!forestIntersects(area,60)&&!(area.right>3760&&area.left<MAIN_FOREST_BOUNDS.right+50&&area.bottom>-6640&&area.top<MAIN_FOREST_BOUNDS.bottom+50))continue;
  const chunk=groundChunk(cx,cy);c.drawImage(chunk,cx*CHUNK,cy*CHUNK,CHUNK,CHUNK);
 }
 if(seen(bounds,waystone,115)){stoneCircle(c,waystone,70,42);for(let i=0;i<6;i++){const a=i*Math.PI/3,x=waystone.x+Math.cos(a)*45,y=waystone.y+Math.sin(a)*28;box(c,x-8,y-2,15,5,'#aaa28b83');}}
 if(seen(bounds,graves,180)){roughEllipse(c,graves.x,graves.y,100,76,'#473c32b0');for(const [i,p] of FOREST_GRAVE_POINTS.entries())gravePlot(c,p,i);}
 if(seen(bounds,silk,170)){roughEllipse(c,silk.x,silk.y,110,78,'#3c343995');for(let i=0;i<28;i++){const a=i*2.4,r=40+forestHash(i,9)*55,x=silk.x+Math.cos(a)*r,y=silk.y+Math.sin(a)*r*.65;box(c,x,y,4+i%5,1,'#a9a2a68b');}}
 for(const p of [howling,bell,roost,moonWolf])if(seen(bounds,p,180)){roughEllipse(c,p.x,p.y,p.r*.80,p.r*.55,'#25302d9c');stoneCircle(c,p,p.r*.61,p.r*.39,p===bell);for(let i=0;i<18;i++){const a=i*2.39996,r=25+forestHash(i,p.x)*p.r*.49;box(c,p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.65,3+i%5,2,'#71665380');}}
 if(seen(bounds,grandSilk,230)){roughEllipse(c,grandSilk.x,grandSilk.y,138,96,'#3b343caa');for(let i=0;i<44;i++){const a=i*2.4,r=50+forestHash(i,11)*80;box(c,grandSilk.x+Math.cos(a)*r,grandSilk.y+Math.sin(a)*r*.65,4+i%6,1,'#b4aab18b');}}
 if(seen(bounds,hollow,150)){stoneCircle(c,hollow,88,57,true);for(let i=0;i<26;i++){const a=i*2.4,r=37+forestHash(i,4)*46,x=hollow.x+Math.cos(a)*r,y=hollow.y+Math.sin(a)*r*.61;box(c,x,y,3+i%7,1,'#b6d2cd91');}}
}
export function drawForestFixture(c,p,time,dark=0){
 const {x,y}=p,k=p.forestFixture;
 if(k==='old-skeleton'){drawAncientSpiderRemains(c,p);return;}
 if(k==='waystone'){
  roughEllipse(c,x,y,33,10,'#1a302c85');stone(c,x,y+1,36,13,p.seed);stone(c,x,y-9,26,48,p.seed);poly(c,[[x-13,y-57],[x-8,y-65],[x+7,y-66],[x+13,y-57]],'#83958a');box(c,x-10,y-57,20,3,'#b0b6a2');box(c,x-6,y-45,12,17,'#233c42');stroke(c,[x,y-45],[x-4,y-36],'#89b7a4',2);stroke(c,[x-4,y-36],[x+4,y-36],'#89b7a4',2);stroke(c,[x+4,y-36],[x,y-28],'#89b7a4',2);box(c,x-2,y-36,4,4,dark>.15?'#c8f0d4':'#88a69e');for(let i=0;i<5;i++)box(c,x-17+i*8,y-3-i%2*3,4,3,'#668652');
 }else if(k==='lantern'){
  roughEllipse(c,x,y,10,4,'#29362a90');box(c,x-3,y-37,6,38,'#34433d');box(c,x-2,y-37,2,36,'#7f8470');box(c,x-8,y-42,16,4,'#263b39');box(c,x-6,y-39,12,17,'#172c31');box(c,x-4,y-37,8,13,dark>.08?'#e1c083':'#9b8f65');box(c,x-1,y-36,3,9,dark>.08?'#ffedb7':'#cab78c');box(c,x-7,y-22,14,4,'#3a4540');box(c,x-8,y-43,16,2,'#819084');
 }else if(k==='grave'){
  roughEllipse(c,x,y+1,18,6,'#25352c');stone(c,x,y+2,29,9,p.seed);
  if(p.variant===1){stone(c,x,y-4,9,37,p.seed);stone(c,x,y-22,27,7,p.seed);}
  else{stone(c,x,y-4,23,28,p.seed);poly(c,[[x-12,y-31],[x-8,y-40],[x+7,y-39],[x+12,y-31]],'#7c8a7f');box(c,x-7,y-31,14,2,'#b6bdab');}
  for(let j=0;j<3;j++)box(c,x-6,y-26+j*5,12-j*3,1,'#334d45');box(c,x-13,y-6,8,3,'#6d8553');
 }else if(k==='broken-gate'){
  stone(c,x,y,25,9,p.seed);stone(c,x,y-8,15,36,p.seed);poly(c,[[x-8,y-43],[x+7,y-46],[x+11,y-38],[x-11,y-38]],'#9c9d87');
  for(let i=0;i<3;i++){const d=12+i*6;stroke(c,[x+d,y-14],[x+d-4,y-23-i*5],'#3f4c44',3);}
 }else if(k==='black-bell'){
  // An actual iron tolling bell, hung beneath a chipped stone lintel.
  roughEllipse(c,x,y,37,13,'#1a222d99');stone(c,x,y+2,43,13,p.seed);
  stone(c,x-16,y-8,11,52,p.seed);stone(c,x+16,y-8,11,52,p.seed+5);
  poly(c,[[x-24,y-56],[x-19,y-66],[x+17,y-66],[x+24,y-56],[x+20,y-51],[x-20,y-51]],'#506060');
  box(c,x-16,y-65,31,3,'#83958a');box(c,x-13,y-52,26,4,'#222b38');
  box(c,x-3,y-48,6,9,'#333640');poly(c,[[x-7,y-42],[x+7,y-42],[x+11,y-33],[x+13,y-19],[x-13,y-19],[x-11,y-33]],'#271e2a');
  poly(c,[[x-6,y-40],[x+4,y-40],[x+8,y-32],[x+10,y-22],[x-10,y-22],[x-8,y-32]],'#57434f');
  box(c,x-6,y-38,2,14,'#836464');box(c,x-10,y-19,20,3,'#1b1722');box(c,x-1,y-16,3,4,'#6a4b55');
  for(const a of [-16,16]){box(c,x+a-2,y-37,3,8,dark>.1?'#a64c57':'#67414b');box(c,x+a-1,y-35,1,4,'#e07871');}
 }else if(k==='cold-shrine'){
  roughEllipse(c,x,y,32,10,'#244a4d8d');stone(c,x,y,40,12,p.seed);stone(c,x,y-10,29,43,p.seed);
  poly(c,[[x-16,y-51],[x-8,y-64],[x+8,y-64],[x+17,y-51]],'#a5beb8');box(c,x-9,y-49,18,28,'#224b57');box(c,x-5,y-43,10,18,'#739ea4');
  box(c,x-2,y-39,4,10,dark>.1?'#b6e8f0':'#86afb2');for(let i=0;i<6;i++)box(c,x-18+i*7,y-2,4,2,'#b3c9c1');
 }else if(k==='cocoon'){
  roughEllipse(c,x,y,23,10,'#1c272e66');stroke(c,[x,y-45],[x-6,y-26],'#cbc4bf',1);poly(c,[[x-7,y-28],[x+4,y-29],[x+13,y-17],[x+9,y-4],[x-6,y],[x-15,y-11],[x-13,y-22]],'#615c68');
  poly(c,[[x-10,y-24],[x+3,y-27],[x+11,y-17],[x+5,y-2],[x-5,y-2],[x-12,y-12]],'#c9c2c1');for(let i=0;i<5;i++)stroke(c,[x-11,y-22+i*4],[x+9-i,y-18+i*4],'#99939e');
 }
}
export function forbiddenForestLights(bounds,dark,props){
 if(dark<=.05||!forestIntersects(bounds,350))return [];
 return props.filter(p=>p.forestFixture&&['lantern','waystone','cold-shrine','black-bell'].includes(p.forestFixture)&&seen(bounds,p,170)).map(p=>({x:p.x,y:p.y,height:p.forestFixture==='lantern'?29:35,radius:p.forestFixture==='lantern'?156:180,intensity:p.forestFixture==='lantern'?1.3:p.forestFixture==='black-bell'?.7:.94,color:p.forestFixture==='lantern'?'#ffc986':p.forestFixture==='waystone'?'#7ad8bd':p.forestFixture==='black-bell'?'#ba5363':'#84cfe9',owner:p.id}));
}
// Woven branch fans follow the same trunk/branch presentation as the ordinary
// spider nest renderer. Dense canopy cocoons and a few very small silhouettes
// scuttle and pause overhead; ground spiders remain actual native enemies.
const silkRasters=new WeakMap();
// Prepare a different suspended fan for each living branch. The root spokes
// never share a horizontal baseline. Outer suspension threads meet actual
// articulated tree wood, fade into leaves, and sag between unequal anchors.
export function forestSilkFanGeometry(p,side,motion={x:0,y:0}){
 const size=p.size,seed=(p.seed??p.x*31+p.y)+side*127;
 const roll=i=>forestHash(seed,i),cx=p.x+side*size*(.20+roll(1)*.07)+motion.x;
 const cy=p.y-size*(.43+roll(2)*.046)+motion.y,rx=size*(.21+roll(3)*.048),ry=size*(.19+roll(4)*.055);
 const hub=[cx,cy],angles=[3.52,2.76,2.09,1.5,.9,.29,-.45];
 const edges=angles.map((angle,i)=>{
  const a=angle+(roll(i+11)-.5)*.17,re=rx*(.89+roll(i+23)*.21),ve=ry*(.83+roll(i+31)*.26);
  return [cx+Math.cos(a)*re,cy+Math.sin(a)*ve];
 });
 const shape=treeStructure(p),base=treeBase(p),scale=size/64,form=forestTreeForm(p,shape);
 const world=(x,y)=>[base.x+scale*(x*shape.width+y*shape.lean)+motion.x,base.y+scale*y*shape.height+motion.y];
 const anchors=[];
 for(const branch of form.branches){
  // Branches high in a second crown remain outside this local hanging fan.
  if(branch.crown>=4&&p.treeVariant==='two-tier')continue;
  anchors.push(world(branch.x,branch.y),world(branch.elbowX,branch.elbowY),world(branch.tipX,branch.tipY));
 }
 const suspension=[edges[0],edges[edges.length-1]].map((edge,i)=>{
  let best=null,score=Infinity;
  for(const a of anchors){const dx=a[0]-edge[0],dy=a[1]-edge[1];if(dy>size*.065||Math.hypot(dx,dy)>size*.43)continue;
   const d=Math.hypot(dx,dy)*(.88+roll(i+67)*.24);if(d<score){best=a;score=d;}}
  // Where a limb is hidden above the leaves, leave only a fading filament
  // rather than drawing an artificial hard support beam at crown height.
  return {edge,anchor:best||[edge[0]+(i?1:-1)*size*.06,edge[1]-size*(.10+.035*roll(i+72))],latent:!best};
 });
 const point=(edge,i,u)=>[hub[0]+(edge[0]-hub[0])*u,hub[1]+(edge[1]-hub[1])*u+Math.sin(Math.PI*u)*size*(.012+.014*roll(i+42))];
 return {hub,edges,suspension,point,seed};
}
function paintSuspendedFan(c,p,side,motion,twilight){
 const {hub,edges,suspension,point,seed}=forestSilkFanGeometry(p,side,motion),size=p.size;
 const color=v=>webSilkColor(v,twilight),roll=i=>forestHash(seed,i);
 // The anchor nearest wood disappears into the leaf mass. Small changes in
 // alpha make it feel thin at its outer end, not clipped to a straight line.
 for(const [i,{edge,anchor,latent}] of suspension.entries()){
  const at=u=>[anchor[0]+(edge[0]-anchor[0])*u,anchor[1]+(edge[1]-anchor[1])*u+Math.sin(Math.PI*u)*size*.021];
  stroke(c,at(latent?.34:.12),at(.47),color('#c7c5cd48'));
  stroke(c,at(.47),at(.76),color('#d5d0dc72'));
  stroke(c,at(.76),edge,color('#dfdbe99a'));
 }
 for(let i=0;i<edges.length;i++){
  const col=color(i%3===0?'#e0dbe7a4':'#c9c5d08d'),mid=point(edges[i],i,.51);
  stroke(c,hub,mid,col);stroke(c,mid,edges[i],col);
 }
 for(let ring=1;ring<=3;ring++){
  const u=(ring+.06*(roll(ring+75)-.5))/4;
  for(let i=1;i<edges.length;i++){
   const a=point(edges[i-1],i-1,u),b=point(edges[i],i,u);
   const mid=[(a[0]+b[0])*.5,(a[1]+b[1])*.5+size*(.007+.010*roll(ring*9+i))];
   const col=color(ring===3?'#d5d0dd92':'#d0cadd78');
   stroke(c,a,mid,col);stroke(c,mid,b,col);
  }
 }
 // A stray frayed silk end follows one uneven outer node, not every edge.
 if(roll(91)>.33){const e=edges[2+(Math.floor(roll(92)*3))];stroke(c,e,[e[0]+side*size*.025,e[1]+size*.044],color('#dad5df64'));}
}

function makeSilkRaster(p,g,low){
 const size=p.size,left=Math.floor(p.x-size*.72),top=Math.floor(p.y-size*.9),w=Math.ceil(size*1.44),h=Math.ceil(size*1.37);
 const scale=low?.5:1,pw=Math.ceil(w*scale),ph=Math.ceil(h*scale),cv=typeof OffscreenCanvas==='function'?new OffscreenCanvas(pw,ph):document.createElement('canvas');cv.width=pw;cv.height=ph;
 const c=cv.getContext('2d');c.scale(scale,scale);c.translate(-left,-top);
 drawTreeWeb(c,{...p,webbed:true},0,g);
 const motion=treeWebBranchMotion(p,0,1,g),twilight=g.trainTest?.activeTwilightReality===true;
 for(const side of [-1,1])paintSuspendedFan(c,p,side,motion,twilight);
 return {cv,left,top,w,h,motion,scale};
}
export function drawForbiddenSilkCanopy(c,p,time,g,bounds){
 if(!p.forestSilk||p.fallen||p.falling)return;
 const size=p.size,low=Boolean(globalThis.wildboundHandheld?.enabled);
 // Large crowns may enter the view before central trunk silk does.
 if(bounds&&(p.x+size*.73<bounds.left||p.x-size*.73>bounds.right||p.y+size*.48<bounds.top||p.y-size*.91>bounds.bottom))return;
 const variant=(g.trainTest?.activeTwilightReality?'void':'normal')+(low?':compact':'');let slots=silkRasters.get(p);
 if(!slots){slots=new Map();silkRasters.set(p,slots);}
 let image=slots.get(variant);if(!image){image=makeSilkRaster(p,g,low);slots.set(variant,image);}
 // The web's fixed trunk anchors stay put. A subtle one-pixel differential
 // sway moves the upper half of the cached native fan with its live branch.
 const motion=treeWebBranchMotion(p,time,1,g),dx=Math.max(-2,Math.min(2,motion.x-image.motion.x)),dy=Math.max(-2,Math.min(2,motion.y-image.motion.y)),half=Math.floor(image.h*.52);
 c.imageSmoothingEnabled=false;
 if(low)c.drawImage(image.cv,image.left,image.top,image.w,image.h);
 else{
  c.drawImage(image.cv,0,0,image.w,half,image.left+dx,image.top+dy,image.w,half);
  c.drawImage(image.cv,0,half,image.w,image.h-half,image.left,image.top+half,image.w,image.h-half);
 }
 const seed=p.seed||0;
 if(seed%3===0){
  const cx=p.x+size*.23+motion.x,y=p.y-size*.46+motion.y,rx=size*.24,ry=size*.22,t=(time*.32+Math.abs(seed)*.013)%1,sx=cx+Math.cos(t*Math.PI*2)*rx*.64,sy=y+Math.sin(t*Math.PI*2)*ry*.47;
  box(c,sx-2,sy-2,5,5,'#292530');box(c,sx-1,sy-2,2,2,'#64525e');
  for(const s of [-1,1])for(let row=0;row<3;row++)stroke(c,[sx,sy+row-1],[sx+s*(4+row%2),sy+row-2],'#25242a');
 }
}
let mapTreeCache;const mapTrees=()=>mapTreeCache??=(forestAuthoredProps(()=>true,false,extensionGround).filter(p=>p.kind==='tree'));
export function paintForbiddenForestMap(c,overview=false,twilight=false){
 c.save();c.beginPath();FOREST_BOUNDARY.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=twilight?'#302b49':'#213e35';c.fill();
 for(const pocket of FOREST_ANNOTATED_POCKETS){c.beginPath();pocket.points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
 for(const p of mapTrees()){
  const x=p.x,y=p.rootY,r=p.size*.22;roughEllipse(c,x+4,y+8,r+3,r*.57,twilight?'#242039':'#162f2a');roughEllipse(c,x,y-9,r,r*.77,p.forestSilk?'#5a5a60':twilight?'#4c4166':'#355746');roughEllipse(c,x-4,y-13,r*.57,r*.43,p.forestSilk?'#77737b':twilight?'#63517a':'#46664b');
 }
 c.lineCap='round';c.lineJoin='round';
 for(const {width,points,main} of FOREST_TRAILS){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=twilight?(main?'#96859f':'#746982'):(main?'#a18f70':'#786e59');c.lineWidth=width*.84;c.stroke();}
 for(const p of FOREST_PLACES){box(c,p.x-24,p.y-24,48,48,'#2b3d35');box(c,p.x-17,p.y-17,34,34,p===silk?'#c6bbc8':p===hollow?'#97bac3':'#b5a688');}
 if(overview){c.textAlign='center';c.font='bold 100px serif';c.lineWidth=25;c.strokeStyle='#1c322c';c.strokeText('Forbidden Forest',5520,-5540);c.fillStyle='#eee0bc';c.fillText('Forbidden Forest',5520,-5540);}
 c.restore();
}

export function drawForestLampCores(c,bounds,dark,props){
 if(dark<=.05)return;
 c.save();c.globalAlpha*=Math.min(1,dark*1.2);
 for(const p of props){if(!p.forestFixture||!seen(bounds,p,75))continue;
  if(p.forestFixture==='lantern'){box(c,p.x-3,p.y-36,6,10,'#e6bd82');box(c,p.x-1,p.y-35,2,8,'#fff0bc');}
  else if(p.forestFixture==='waystone'){box(c,p.x-2,p.y-36,4,4,'#b7e4cf');}
  else if(p.forestFixture==='cold-shrine'){box(c,p.x-2,p.y-39,4,10,'#a3d5dc');}
  else if(p.forestFixture==='black-bell')for(const a of [-16,16])box(c,p.x+a-1,p.y-35,1,4,'#e07871');
 }
 c.restore();
}

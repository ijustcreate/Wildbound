import {cypressFans,cypressLimbs,cypressVariation} from './coastal-cypress-form.mjs';
import {forestTreeForm,leafHabit,treeBase,treeSeason,treeStructure,treeType} from './forest-tree-art.mjs';
import {palmStructure,palmTrunkPoint} from './forest-palm-art.mjs';
import {addPixelShadowPolygon} from './pixel-shadow.mjs';

const casts=new WeakMap();
export function hasTreeCaster(p){
 return !p.lightGeometry&&p.lightBlocker!==false&&(p.procedural||p.coastal)&&
  ['tree','palm','leafless_tree','snow_tree'].includes(p.kind)&&!p.graveyard&&!p.realm&&!p.forestAsset;
}

// Coordinates are horizontal spread, ground depth, and height. In the game's
// camera a point appears at (x, depth-height). Choose depth per branch, then
// recover height from the artwork so the visible fork and its shadow agree.
function cypressModel(form,limb,face){
 const depths=[-7,11,4,-12,2];
 const point=(x,y,d)=>[form.flip*x*form.width+y*form.lean,d,d-y*form.height];
 for(const [x,y,u,v,w] of cypressLimbs){
  const depth=(px,py)=>py>=-42?0:px*.17;
  const a=depth(x,y),b=depth(u,v);
  limb(point(x,y,a),point(u,v,b),(w+1)*form.width,w*.66*form.width);
 }
 for(const [i,fan] of cypressFans.entries()){
  const d=depths[i];
  face(fan.shape.map(([x,y])=>{
   const screenY=y*form.fans[i].height,groundY=d+screenY*.93;
   return point(fan.x+x*form.fans[i].width,fan.y+screenY,groundY);
  }));
 }
}
function palmModel(form,limb,face){
 let last=[0,0,0];
 for(let i=1;i<=5;i++){
  const t=i/5,p=palmTrunkPoint(form,t),end=[p.x,0,-p.y];
  limb(last,end,form.trunkWidth+(form.tipWidth-form.trunkWidth)*(i-1)/5,form.trunkWidth+(form.tipWidth-form.trunkWidth)*t);
  last=end;
 }
 for(const frond of form.fronds){
  const base=frond.attachment;
  let from=[base.x,0,-base.y],rib=from;
  for(const [i,s] of frond.samples.entries()){
   const t=(i+1)/frond.samples.length,depth=Math.sin(frond.angle)*frond.length*t*.72;
   const point=(x,y,across)=>[base.x+x,depth+across,depth+across-base.y-y];
   const mid=point(s.x,s.y,0);
   limb(from,mid,2.4,1.7);from=mid;
   if(i%2===0||i===frond.samples.length-1)continue;
   const spread=Math.cos(frond.angle)*Math.sin(t*Math.PI)*6;
   // Paired leaf blades share a short section of midrib. Their tips separate,
   // admitting small shafts of light without leaving a bare fishbone.
   for(const tip of [point(s.leftX,s.leftY,spread),point(s.rightX,s.rightY,-spread)]){
    face([rib,mid,tip]);
    limb(mid,tip,2.3,1);
   }
   rib=mid;
  }
 }
}
function woodlandModel(p,shape,leaves,limb,face){
 const {trunk,branches,crowns}=forestTreeForm(p,shape);
 const point=(x,y,d)=>[x*shape.width+y*shape.lean,d,d-y*shape.height];
 for(let i=1;i<trunk.length;i++){
  const [x,y,w]=trunk[i-1],[u,v,r]=trunk[i];
  limb(point(x,y,0),point(u,v,0),w,r);
 }
 for(const b of branches){
  const depth=b.tipX*.17;
  limb(point(b.x,b.y,0),point(b.elbowX,b.elbowY,depth*.5),b.thickness+1,b.thickness);
  limb(point(b.elbowX,b.elbowY,depth*.5),point(b.tipX,b.tipY,depth),b.thickness,1.4);
 }
 if(!leaves)return;
 for(const [i,[x,y,rx,ry]] of crowns.entries()){
  const d=Math.sin(i*2.4+shape.seed)*ry*.65;
  const rim=[];
  for(let j=0;j<18;j++){
   const a=j*Math.PI/9,r=j%3===0?.81:1,depth=d+Math.sin(a)*ry*r;
   rim.push(point(x+Math.cos(a)*rx*r,y+(depth-d)*.54,depth));
  }
  face(rim);
 }
}

function shadowSpans(p,shape,leaves,dx,dy,step){
 const rows=new Map(),scale=p.size/(p.coastal&&p.kind==='tree'?96:64);
 const raster={rect(x,y,w){let row=rows.get(y);if(!row)rows.set(y,row=[]);row.push([x,x+w]);}};
 const project=([x,depth,height])=>[(x+height*dx)*scale,(depth+height*dy)*scale];
 const face=points=>addPixelShadowPolygon(raster,points.map(project),step);
 function limb(start,end,w0,w1){
  const a=project(start),b=project(end),vx=b[0]-a[0],vy=b[1]-a[1],len=Math.hypot(vx,vy);
  if(len<.001)return;
  const nx=-vy/len,ny=vx/len,ra=Math.max(.7,w0*scale/2),rb=Math.max(.6,w1*scale/2);
  addPixelShadowPolygon(raster,[[a[0]-nx*ra,a[1]-ny*ra],[a[0]+nx*ra,a[1]+ny*ra],
   [b[0]+nx*rb,b[1]+ny*rb],[b[0]-nx*rb,b[1]-ny*rb]],step);
 }
 if(p.kind==='palm')palmModel(shape,limb,face);
 else if(p.coastal)cypressModel(shape,limb,face);
 else woodlandModel(p,shape,leaves,limb,face);
 const spans=[];
 for(const [y,row] of rows){
  row.sort((a,b)=>a[0]-b[0]);
  let [left,right]=row[0];
  for(let i=1;i<row.length;i++){
   if(row[i][0]>right){spans.push(left,y,right);left=row[i][0];}
   right=Math.max(right,row[i][1]);
  }
  spans.push(left,y,right);
 }
 return Int32Array.from(spans);
}
export function drawTreeCaster(raster,p,game,dx,dy,step,bounds){
 if(!hasTreeCaster(p)||p.fallen||p.falling||p.depleted||p.destroyed)return false;
 const shape=p.kind==='palm'?palmStructure(p):p.coastal?cypressVariation(p):treeStructure(p);
 const leaves=p.kind!=='leafless_tree'&&(treeSeason(p,game)!=='winter'||leafHabit(p)!=='deciduous');
 // Stagger subpixel changes across the grove so all crowns do not rebuild
 // in the same frame as the sun moves. The root remains on the world grid.
 const phase=((Math.floor(p.seed??p.x*3+p.y)%31)+31)%31/31;
 const sx=(Math.round(dx*64+phase)-phase)/64,sy=(Math.round(dy*64+phase)-phase)/64;
 let tiers=casts.get(p);
 if(!tiers){tiers=new Map();casts.set(p,tiers);}
 let cached=tiers.get(step);
 const type=p.kind==='tree'&&!p.coastal?treeType(p):p.kind;
 if(!cached||cached.shape!==shape||cached.type!==type||cached.variant!==p.treeVariant||cached.size!==p.size||
    cached.leaves!==leaves||cached.dx!==sx||cached.dy!==sy||cached.step!==step){
  cached={shape,type,variant:p.treeVariant,size:p.size,leaves,dx:sx,dy:sy,step,spans:shadowSpans(p,shape,leaves,sx,sy,step)};
  tiers.set(step,cached);
 }
 const root=p.rootY??(p.kind==='palm'?p.y+p.size*.19:treeBase(p).y);
 const ox=Math.round(p.x/step)*step,oy=Math.round(root/step)*step;
 const left=Math.floor((bounds?.left??-Infinity)/step)*step,right=Math.ceil((bounds?.right??Infinity)/step)*step;
 const top=Math.floor((bounds?.top??-Infinity)/step)*step,bottom=Math.ceil((bounds?.bottom??Infinity)/step)*step;
 const spans=cached.spans;
 for(let i=0;i<spans.length;i+=3){
  const y=oy+spans[i+1];if(y<top||y>=bottom)continue;
  const a=Math.max(left,ox+spans[i]),b=Math.min(right,ox+spans[i+2]);
  if(b>a)raster.rect(a,y,b-a,step);
 }
 return true;
}
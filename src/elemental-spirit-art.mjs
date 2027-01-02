/** Wildbound native elemental spirits, original eight-facing pixel art.
 * Silhouette first: lucid face, broad elemental shoulders, articulated arms,
 * tapering spectral waist and a single weightless flowing plume. No legs.
 * Small palette clusters and at most four drifting particles; no blur/mask. */
import {projectPoint} from './player-motion.mjs';
import {pixelPolygon} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';
import {elementalVariant,ELEMENTAL_SPIRIT_PALETTES} from './elemental-spirit-motion.mjs';
const point=(x,y)=>({x,y});
const onWater=(p,x,y)=>({x:p.x+x,y:p.y+y});
function poly(c,pts,color){pixelPolygon(c,pts.map(([x,y])=>point(x,y)),color)}
function box(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))}
const mix=(a,b,t)=>point(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
function segment(c,a,b,ra,rb,color){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
 poly(c,[[a.x+nx*ra,a.y+ny*ra],[b.x+nx*rb,b.y+ny*rb],[b.x-nx*rb,b.y-ny*rb],[a.x-nx*ra,a.y-ny*ra]],color);
}
function jewel(c,p,rx,ry,color){poly(c,[[p.x,p.y-ry],[p.x+rx,p.y],[p.x,p.y+ry],[p.x-rx,p.y]],color)}
function glowPoint(c,x,y,color){box(c,x-1,y,3,1,color);box(c,x,y-1,1,3,color)}
// A single shared native-pixel light texture: two broad warm lobes blend
// behind the actual fire sprite, rather than filtering or tinting its face.
let flameBloomRaster;
function flameBloom(c,phase,charging){
 if(!flameBloomRaster&&globalThis.document){
  const tile=document.createElement('canvas');tile.width=72;tile.height=72;
  const k=tile.getContext('2d');
  for(let y=0;y<72;y++)for(let x=0;x<72;x++){
   const xx=x-36,yy=y-54;
   const ground=Math.max(0,1-Math.hypot(xx/26,yy/11));
   const body=Math.max(0,1-Math.hypot(xx/24,(yy+24)/30));
   const alpha=Math.max(ground*ground*.37,body*body*.23);
   if(alpha<.008)continue;
   k.fillStyle=ground>body?'rgba(246,76,36,'+alpha+')':'rgba(237,55,42,'+alpha+')';k.fillRect(x,y,1,1);
  }flameBloomRaster=tile;
 }
 if(flameBloomRaster){c.save();c.globalAlpha*=.84+.09*Math.sin(phase*.65)+(charging?.12:0);c.imageSmoothingEnabled=false;c.drawImage(flameBloomRaster,-36,-54);c.restore();}
}
function fist(c,p,pal,variant,live){
 const x=p.x,y=p.y;
 poly(c,[[x-3,y-3],[x+2,y-3],[x+4,y-1],[x+3,y+2],[x+1,y+4],[x-3,y+2],[x-4,y]],pal.outline);
 poly(c,[[x-2,y-2],[x+2,y-2],[x+3,y],[x+1,y+3],[x-2,y+1]],pal.body);
 box(c,x-1,y-2,2,2,pal.light);box(c,x+1,y,2,1,pal.shade);
 if(live){
  jewel(c,{x:x+1,y:y-3},3,4,pal.shade);
  jewel(c,{x:x+1,y:y-3},2,3,pal.light);box(c,x,y-4,2,2,pal.detail);
 }else if(variant==='ice')jewel(c,{x:x+1,y:y-1},2,2,pal.face);
}
function torso(c,p,model,d,pal,variant){
 const x=p.chest.x,y=p.chest.y,waist=p.pelvis,front=d<=1||d===7,side=d===2||d===6;
 const w=(model.shape?.bodyWidth||9.6)*(side?.68:front?1:.85),top=y-5;
 // Chest and shoulder silhouette: distinct arms emerge from a solid torso;
 // the waist pinches into the curved tail instead of a walking pelvis.
 poly(c,[[x-w-1,y-1],[x-w+1,top],[x-w*.44,top-3],[x+w*.4,top-3],[x+w-1,top],[x+w+1,y-1],[x+w*.81,y+5],[waist.x+5,waist.y-1],[waist.x+4,waist.y+4],[waist.x-4,waist.y+4],[waist.x-5,waist.y-1],[x-w*.82,y+5]],pal.outline);
 poly(c,[[x-w,y-1],[x-w+2,top],[x-w*.4,top-2],[x+w*.37,top-2],[x+w-2,top],[x+w,y-1],[x+w*.71,y+3],[waist.x+4,waist.y],[waist.x+3,waist.y+3],[waist.x-3,waist.y+3],[waist.x-4,waist.y],[x-w*.71,y+3]],pal.shade);
 // Upper light and one broad luminous plane, not every edge traced.
 const drift=d===2?-2:d===6?2:0;
 poly(c,[[x-w*.68,top+1],[x-w*.23,top-1],[x+w*.48,top],[x+w*.63,y+1],[waist.x+2,waist.y-1],[waist.x-3,waist.y-2],[x-w*.62,y+2]],pal.body);
 poly(c,[[x-w*.66,top+1],[x-w*.23,top-1],[x+w*.17,top],[x+w*.12,y+1],[x+drift-2,y+2],[x-w*.5,y+1]],pal.light);
 const core={x:x+drift,y:y+1.5};
 if(variant==='ice'){
  // Clean crystalline wedges and frosted shoulders.
  poly(c,[[x-w+2,y-3],[x-w*.48,top-5],[x-w*.28,top+2],[x-w*.62,y+2]],pal.light);
  poly(c,[[x+w-2,y-3],[x+w*.56,top-4],[x+w*.33,top+2],[x+w*.63,y+2]],pal.face);
  jewel(c,core,3.4,5,pal.shade);jewel(c,core,2.5,4,pal.face);box(c,core.x-1,core.y-3,1,3,pal.detail);
 }else if(variant==='water_elemental'){
  // Rolling ribbons of water across the chest and crest-like whorls.
  poly(c,[[x-w*.61,y-1],[x-2,y-2],[x+2,y],[x+w*.5,y-2],[x+w*.36,y+1],[x+1,y+3],[x-3,y+1],[x-w*.6,y+2]],pal.face);
  poly(c,[[waist.x-3,waist.y-3],[waist.x+1,waist.y-4],[waist.x+3,waist.y-2],[waist.x,waist.y+1],[waist.x-2,waist.y]],pal.light);
 }else{
  // A bright molten seam reads through the darker ember shell.
  poly(c,[[x-4,top+1],[x-1,top+2],[x-2,y+1],[x+1,y+1],[x+2,y+4],[waist.x+1,waist.y-1],[waist.x-1,waist.y+1],[x-1,y+3],[x-3,y+2]],pal.light);
  jewel(c,{x:x+1,y:y+1},2.2,3.4,pal.detail);
 }
}
function head(c,p,model,d,pal,variant,phase){
 const x=p.head.x,y=p.head.y,side=d===2||d===6,front=d<3||d>5,r=(model.shape?.headRadius||5.4)*(side?.89:1);
 const lean=variant==='water_elemental'?(d===2?-2:d===6?2:Math.round(Math.sin(phase))):0;
 // Visible neck connects the face and shoulders rather than a separate orb.
 segment(c,{x:p.chest.x,y:p.chest.y-3},{x,y:y+r*.4},3,3,pal.shade);
 segment(c,{x:p.chest.x-1,y:p.chest.y-4},{x:x-1,y:y+r*.4},1.3,1.5,pal.body);
 poly(c,[[x-r,y-3],[x-r+1,y-r],[x-2,y-r-1],[x+3,y-r-1],[x+r,y-3],[x+r,y+2],[x+3,y+r],[x-2,y+r],[x-r,y+2]],pal.outline);
 poly(c,[[x-r+1,y-2],[x-r+2,y-r+1],[x-1,y-r],[x+3,y-r+1],[x+r-1,y-2],[x+r-1,y+1],[x+2,y+r-1],[x-2,y+r-1],[x-r+1,y+1]],pal.shade);
 poly(c,[[x-r+2,y-3],[x-2,y-r],[x+2,y-r+1],[x+r-2,y-1],[x+2,y+r-2],[x-2,y+r-2],[x-r+2,y+1]],front?pal.face:pal.body);
 if(front){
  // Dark eye sockets carved into the elemental face; the single visible eye
  // on side/rear diagonals respects the authored direction visibility table.
  for(const side of ['L','R'])if(p['eye'+side]&&model.visibility?.['eye'+side]?.[d]!==false){
   const e=p['eye'+side];box(c,e.x-1,e.y-1,3,2,pal.outline);box(c,e.x,e.y-1,1,1,pal.eye);
  }
  if(!side){box(c,x-1,y+3,2,1,pal.shade);box(c,x,y+2,1,1,pal.light);}
 }else{box(c,x-2,y-r+1,3,1,pal.light);box(c,x+2,y-2,1,3,pal.light)}
 const crest=p.flameCrown||p.crest||{x,y:y-12},top=Math.min(y-8,crest.y);
 if(variant==='ice'){
  // Three angular glacial shards, fused at the brow; no flame tint on frost.
  poly(c,[[x-r,y-3],[x-r-1,y-9],[x-3,y-8],[x-2,top-1],[x+1,y-9],[x+4,top+2],[x+r+1,y-7],[x+r-1,y-3]],pal.outline);
  poly(c,[[x-r+1,y-4],[x-r,y-8],[x-3,y-6],[x-2,top+1],[x+1,y-7],[x+4,top+4],[x+r,y-7],[x+r-2,y-4]],pal.light);
  poly(c,[[x-2,top+1],[x-1,y-6],[x-3,y-6]],pal.detail);
 }else if(variant==='water_elemental'){
  // Swept liquid crest: overlapping wave with a pale curled tip.
  poly(c,[[x-r,y-4],[x-r+1,y-8],[x-2+lean,top+2],[x+2+lean,top-1],[x+5+lean,top+1],[x+5+lean,top+4],[x+2+lean,top+6],[x+r,y-3]],pal.shade);
  poly(c,[[x-r+1,y-4],[x-r+2,y-7],[x-2+lean,top+3],[x+2+lean,top+1],[x+4+lean,top+2],[x+2+lean,top+5],[x+r-1,y-3]],pal.light);
  box(c,x+2+lean,top+1,2,1,pal.detail);
 }else{
  const sway=Math.round(Math.sin(phase)*1.4);
  poly(c,[[x-r-1,y-3],[x-r,y-9],[x-4,y-8],[x-3+sway,top-1],[x,y-8],[x+4+sway,top+2],[x+4,y-7],[x+r+1,y-9],[x+r,y-3]],pal.outline);
  poly(c,[[x-r,y-4],[x-r+1,y-8],[x-3,y-6],[x-3+sway,top+1],[x,y-7],[x+4+sway,top+4],[x+4,y-6],[x+r,y-7],[x+r-1,y-4]],pal.body);
  poly(c,[[x-3,y-4],[x-2+sway,top+3],[x,y-6],[x+2+sway,top+5],[x+3,y-4]],pal.light);
  // The flame is the head itself: irregular hot tongues overlap into the
  // forehead and cheeks, rather than a horizontal dark cap seam.
  poly(c,[[x-r+1,y-5],[x-3,y-4],[x-2,y-1],[x,y-3],[x+1,y-1],[x+3,y-4],[x+r-1,y-5],[x+r-2,y-7],[x-2+sway,top+4]],pal.light);
  poly(c,[[x-r+1,y-3],[x-r+2,y+1],[x-r+3,y-1],[x-r+3,y-5]],pal.body);
  poly(c,[[x+r-1,y-3],[x+r-2,y+1],[x+r-3,y-1],[x+r-3,y-5]],pal.body);
  box(c,x-1,y-6,2,2,pal.detail);
  if(front)for(const k of ['L','R'])if(p['eye'+k]&&model.visibility?.['eye'+k]?.[d]!==false){const e=p['eye'+k];box(c,e.x-1,e.y-1,3,2,pal.outline);box(c,e.x,e.y-1,1,1,pal.eye);}

 }
}
export function drawElementalSpirit(c,actor,time,model,pose,d){
 const kind=model.type,variant=elementalVariant(actor,kind),pal={...ELEMENTAL_SPIRIT_PALETTES[kind],...model.palette,...(variant==='ice'?ELEMENTAL_SPIRIT_PALETTES.ice:{})};
 const p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)])),q=[];
 const phase=time*5+(Number(actor.id)||0)*.27;
 const enlargement=kind==='blaise'?1:1.3;c.save();c.scale(enlargement,enlargement);
 const alive=!(actor.hp<=0||actor.dead),charging=alive&&(actor.fireballsAttack>0||['cast','attack','special','windup'].includes(actor.animationAction)||actor.constructAI?.phase==='windup'||['windup','active'].includes(actor.speciesCombat?.phase));
 // Soft ground-bound ember light, bounded by the existing sprite footprint.
 if(alive&&(variant==='blaise'||variant==='fire_elemental')){
  flameBloom(c,phase,charging);c.save();const alpha=.15+.025*Math.sin(phase*.65);
  for(let i=4;i>=1;i--){c.globalAlpha=alpha*(5-i)*.27; c.fillStyle=i>2?'#9d2532':'#ed5034';c.beginPath();c.ellipse(0,1,6+i*3.1,2+i*1.25,0,0,Math.PI*2);c.fill();}
  c.restore();
 }
 const add=(id,bone,bones,fn,depth=p[bone]?.depth||0,attachmentOrder)=>{if(model.visibility?.[bone]?.[d]!==false)q.push({id,bone,bones,depth,fn,attachmentOrder})};
 const base=variant==='water_elemental'?mix(p.pelvis,p.trailBase||p.pelvis,.3):(p.trailBase||p.pelvis),mid=p.trailMid||{x:base.x+Math.sin(phase)*2,y:base.y+9},tip=p.trailTip||{x:base.x+Math.sin(phase-.7)*4,y:base.y+16};
 add('Elemental spirit floating trail','trailBase',['pelvis','trailBase','trailMid','trailTip'],()=>{
  // One continuous tapered ribbon, rooted at the waist. Different materials
  // create distinct edges while the same authored trail joints do the motion.
  const r=model.shape?.tailWidth||5.5;
  segment(c,base,mid,r+1,r*.48+1,pal.outline);segment(c,mid,tip,r*.48+1,.7,pal.outline);
  segment(c,base,mid,r,r*.48,pal.shade);segment(c,mid,tip,r*.48,.35,pal.body);
  segment(c,{x:base.x-.8,y:base.y}, {x:mid.x-.4,y:mid.y},r*.55,r*.27,pal.body);
  segment(c,{x:mid.x-.4,y:mid.y},tip,r*.27,.15,pal.light);
  segment(c,{x:base.x-1,y:base.y},{x:mid.x-.8,y:mid.y-1},r*.23,.65,pal.light);
  if(variant==='ice'){
   jewel(c,{x:mid.x-2,y:mid.y+1},2.3,4,pal.light);
   jewel(c,{x:mid.x+2,y:mid.y-1},1.6,3,pal.face);
  }else if(variant==='water_elemental'){
   poly(c,[[base.x-4,base.y+2],[base.x-1,base.y+3],[mid.x-1,mid.y-1],[mid.x+1,mid.y+1],[base.x+2,base.y+5],[base.x-2,base.y+5]],pal.face);
   box(c,tip.x,tip.y+2,2,1,pal.light);
  }else{
   jewel(c,{x:mid.x-1,y:mid.y},1.4,3,pal.light);box(c,tip.x+1,tip.y-1,1,1,pal.face);
  }
  // Three tiny dying particles, no separate lamps or full-frame effects.
  if(alive)for(let i=0;i<3;i++){
   const u=((phase*.43+i*.34)%1+1)%1,xx=tip.x+Math.sin(phase+i*2)*3,yy=tip.y+u*5+1;
   box(c,xx,yy,i===0?2:1,1,i===0?pal.light:pal.body);
  }
 },p.pelvis.depth-.15);
 for(const side of ['L','R']){
  const a=p['shoulder'+side],b=p['elbow'+side],h=p['hand'+side];if(!a||!b||!h)continue;
  const r=model.shape?.limbWidth||3.8,fiery=variant==='blaise'||variant==='fire_elemental',root=variant==='water_elemental'||fiery?mix(a,p.chest,.45):a;
  add('Elemental spirit articulated arm '+side,'hand'+side,['shoulder'+side,'elbow'+side,'hand'+side],()=>{
   segment(c,root,b,r+.7,r*.57+.8,pal.outline);segment(c,b,h,r*.57+.8,r*.62+.8,pal.outline);
   segment(c,root,b,r,r*.55,pal.shade);segment(c,b,h,r*.52,r*.59,pal.body);
   segment(c,{x:root.x-.9,y:root.y-.6},{x:b.x-.7,y:b.y-.4},r*.55,r*.22,pal.body);
   segment(c,{x:b.x-.6,y:b.y-.5},{x:h.x-.6,y:h.y-.6},r*.25,r*.26,pal.light);
   if(variant==='water_elemental'){
    // Joined shoulder-to-wrist flowing ribbons; hair/crest art is deliberately untouched.
    segment(c,root,b,r*.75,r*.46,pal.body);segment(c,b,h,r*.46,r*.37,pal.body);
    const u=((phase*.28+(side==='L'?0:.4))%1+1)%1;
    const start=mix(a,b,Math.min(1,u)),end=mix(b,h,u);
    segment(c,start,b,1.5,1,pal.face);segment(c,b,end,1,1.2,pal.light);
   }
   fist(c,h,pal,variant,charging&&(side==='R'||actor.animationAction==='special'));
   if(alive&&kind!=='blaise')for(let i=0;i<3;i++){
    const u=((phase*.19+i*.33+(side==='L'?.3:0))%1+1)%1,pt=u<.5?mix(a,b,u*2):mix(b,h,(u-.5)*2),dx=Math.sin(phase+i*2)*2;
    const dy=variant==='water_elemental'?u*5:-u*4;
    box(c,pt.x+dx,pt.y+dy,i===0?2:1,variant==='water_elemental'?2:1,i===0?pal.face:pal.light);
   }
  },(a.depth+b.depth+h.depth)/3);
  if(fiery&&(!(d===2||d===6)||a.depth>=p['shoulder'+(side==='L'?'R':'L')].depth)){
   add('Molten shoulder mantle '+side,'shoulder'+side,['chest','shoulder'+side,'elbow'+side],()=>{
    const start=mix(a,p.chest,.67),end=mix(a,b,.50),flick=Math.sin(phase+(side==='L'?2:0))*1.5;
    segment(c,start,a,r*.7,r*.82,pal.shade);segment(c,a,end,r*.82,r*.46,pal.shade);
    segment(c,start,a,r*.48,r*.71,pal.body);segment(c,a,end,r*.71,r*.33,pal.body);
    poly(c,[[start.x,start.y],[a.x-2,a.y-3],[a.x+flick,a.y-8],[a.x+3,a.y-3],[end.x+1,end.y],[a.x-1,a.y+2]],pal.body);
    segment(c,{x:start.x,y:start.y-1},{x:a.x,y:a.y-2},r*.28,r*.36,pal.light);
    poly(c,[[a.x-2,a.y-2],[a.x+flick,a.y-6],[a.x+1,a.y+1],[end.x,end.y-1],[a.x-1,a.y+2]],pal.light);
    box(c,a.x,a.y-3,1,2,pal.face);
   },a.depth,{anchors:['Elemental spirit torso','Elemental spirit articulated arm '+side],behind:false});
  }
  // Liquid shoulder merges into the torso rather than ending in a dark
  // transverse sleeve seam. The short bridge follows the posed shoulder,
  // above both art layers but underneath the face/crown.
  if(variant==='water_elemental'&&(!(d===2||d===6)||a.depth>=p['shoulder'+(side==='L'?'R':'L')].depth)){
   add('Water shoulder current '+side,'shoulder'+side,['chest','shoulder'+side,'elbow'+side],()=>{
    const start=mix(a,p.chest,.65),end=mix(a,b,.38);
    segment(c,start,a,r*.56,r*.72,pal.body);segment(c,a,end,r*.72,r*.46,pal.body);
    jewel(c,a,r*.58,r*.55,pal.body);
    c.save();c.globalAlpha*=.82;
    const off={x:-.7,y:-.75};
    segment(c,{x:start.x+off.x,y:start.y+off.y},{x:a.x+off.x,y:a.y+off.y},r*.24,r*.36,pal.light);
    segment(c,{x:a.x+off.x,y:a.y+off.y},{x:end.x+off.x,y:end.y+off.y},r*.36,r*.13,pal.face);
    c.restore();
   },a.depth,{anchors:['Elemental spirit torso','Elemental spirit articulated arm '+side],behind:false});
  }
 }
 add('Elemental spirit torso','chest',['chest','pelvis','shoulderL','shoulderR','core'],()=>torso(c,p,model,d,pal,variant),p.chest.depth);
 if(variant==='water_elemental')add('Water waist current','pelvis',['pelvis','trailBase','trailMid'],()=>{
  // Overlapping water ribbons connect torso into its carried plume; the
  // waist no longer has a horizontal black cap facing the camera.
  const a=mix(p.chest,p.pelvis,.80),b=mix(base,mid,.32);
  segment(c,a,base,3.4,4.0,pal.body);segment(c,base,b,4.0,2.1,pal.body);
  segment(c,onWater(a,-1.3,-.3),onWater(b,-.8,0),1.25,.65,pal.light);
 },p.pelvis.depth+.09,{anchors:['Elemental spirit torso','Elemental spirit floating trail'],behind:false});
 add('Elemental spirit face and crown','head',['head','eyeL','eyeR','flameCrown','crest'],()=>head(c,p,model,d,pal,variant,phase),p.head.depth+1);
 paintLayers(q,model,d,c,p);
 if(alive&&variant!=='water_elemental'){
  const crown=p.flameCrown||p.crest||p.head;
  const a=(phase*.2)%1;
  if(variant==='ice')glowPoint(c,crown.x+5,crown.y-2-a*4,pal.face);
  else{box(c,crown.x-4+Math.sin(phase)*2,crown.y-2-a*5,1,2,pal.light);box(c,crown.x+5,crown.y-1-a*3,1,1,pal.face)}
 }
 c.restore();
 return Object.fromEntries(Object.entries(p).map(([name,v])=>[name,{...v,x:v.x*enlargement,y:v.y*enlargement}]));
}

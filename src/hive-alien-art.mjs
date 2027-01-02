/* Original Wildbound pixel anatomy, rendered from named native joints. The
 * dark chitin, long eyeless dome, ribs, claws and segmented tail are designed
 * as separate reusable parts. No imported third-party mesh/texture/animation. */
import {facingIndex,projectPoint} from './actor-projection.mjs';
import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
import {isHiveAlienKind,hiveAlienRenderScale,hiveAlienPose,hiveAlienVisualPhase,hiveAlienProgress,hiveAlienCycle,hiveAlienFallVector} from './hive-alien-rig.mjs';
export {isHiveAlienKind};
const REV='hive-aliens-native-v10-gaits-leap',clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),lerp=(a,b,t)=>a+(b-a)*t;
const DRONE=Object.freeze({ink:'#121724',deep:'#1c2735',chitin:'#3d525c',light:'#607c84',shine:'#9ab7b0',rib:'#435764',ribLight:'#6b8287',mouth:'#161c27',teeth:'#b3c2b2',teethDark:'#617f80',joint:'#283d45',blade:'#6f9093'});
const QUEEN=Object.freeze({ink:'#17182b',deep:'#292a40',chitin:'#475365',light:'#778a93',shine:'#b3c6bc',rib:'#515665',ribLight:'#889296',mouth:'#1b1b2c',teeth:'#d2cbb8',teethDark:'#848d86',joint:'#2b3749',blade:'#8d9ea5'});
const shell=pal=>({outline:pal.ink,shade:pal.deep,body:pal.chitin,light:pal.light});
const soft=pal=>({outline:pal.ink,shade:pal.deep,body:pal.joint,light:pal.ribLight});
const point=(x,y,z)=>[x,y,z],mid=(a,b,t=.5)=>a.map((x,i)=>lerp(x,b[i],t));
export const HIVE_ALIEN_PARTS=Object.freeze(['tail','tailBlade','feet','legs','pelvis','ribcage','backSpines','shoulders','arms','hands','neck','skull','jaw','queenCrest']);
/** Draw local articulated parts with screen-depth ordering. Optional named joint
 * override can be supplied by a rig preview/editor without copying the sprite. */
export function drawHiveAlienPixels(c,pose,d,opts={}){
 const p=opts.joints||pose.joints,pal=pose.queen?QUEEN:DRONE,armor=shell(pal),flesh=soft(pal),P=q=>projectPoint(q,d),layers=[],queen=pose.queen;
 const hide=opts.hiddenParts instanceof Set?opts.hiddenParts:new Set(opts.hiddenParts||[]);
 const add=(id,q,fn,bias=0)=>{if(!hide.has(id))layers.push({id,depth:P(q).depth+bias,fn});};
 const at=(q,x,y,z)=>{const v=pose.fall?hiveAlienFallVector([x,y,z],pose.fall):[x,y,z];return q.map((n,i)=>n+v[i]);};
 const poly=(qs,color)=>pixelPolygon(c,qs.map(P),color),line=(a,b,color,w=1)=>pixelLine(c,P(a),P(b),color,w);
 const volume=(q,x,y,z,colors=armor)=>pixelVolume(c,q,x,y,z,d,colors);
 // Broad tapered joint shells. Outline the outside mass, then a shadow plane
 // and a single irregular top plane. Never trace every tiny internal primitive.
 function tube(a,b,wa,wb,colors=armor,highlight=true){
  const A=P(a),B=P(b),dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy)||1,ux=-dy/L,uy=dx/L;
  const side=(q,x,y,w,k)=>({x:q.x+x*w*k,y:q.y+y*w*k});
  const shape=(aa,bb)=>[side(A,ux,uy,aa,1),side(B,ux,uy,bb,1),side(B,ux,uy,bb,-1),side(A,ux,uy,aa,-1)];
  pixelPolygon(c,shape(wa*.5+.7,wb*.5+.7),colors.outline);
  pixelPolygon(c,shape(wa*.5,wb*.5),colors.shade);
  pixelPolygon(c,[side(A,ux,uy,wa*.5,-.85),side(B,ux,uy,wb*.5,-.85),side(B,ux,uy,wb*.5,.28),side(A,ux,uy,wa*.5,.45)],colors.body);
  if(highlight&&L>2.2)pixelLine(c,side(A,ux,uy,wa*.5,-.65),side(B,ux,uy,wb*.5,-.54),colors.light,1);
 }
 // Long articulated tail uses six separate segments, decreasing plate widths.
 // Every segment follows its own projected depth; the head/legs can obscure it.
 for(let i=0;i<6;i++){
  const a=p['tail'+i],b=p['tail'+(i+1)],w=lerp(4.2,1.7,i/5)*(queen?1.12:1),w2=w*.87;
  add('tail',mid(a,b),()=>{tube(a,b,w,w2,armor,i<5);if(i<4){const q=mid(a,b,.18);volume(q,w*.47,w*.42,w*.42,armor);}
   // ribs appear as broad underside cross plates, not noisy rings
   if(i%2===0&&i<5){const q=mid(a,b,.65);line(at(q,-w*.39,0,.45),at(q,w*.39,0,.45),pal.rib,1);}
  },-.04);
 }
 const tail=p.tail6,prev=p.tail5,dir=tail.map((n,i)=>n-prev[i]),l=Math.hypot(...dir)||1,tan=dir.map(x=>x/l),tip=tail.map((n,i)=>n+tan[i]*(queen?5.9:4.8));
 const nx=-tan[1],ny=tan[0];
 add('tailBlade',tip,()=>{poly([at(tail,nx*2,ny*2,.9),at(tip,0,0,0),at(tail,-nx*2.1,-ny*2.1,-.7),at(prev,0,0,.1)],pal.ink);poly([at(tail,nx*1.2,ny*1.2,.6),at(tip,0,0,0),at(tail,-nx*.8,-ny*.8,-.4)],pal.blade);line(mid(tail,tip,.16),tip,pal.ribLight,1);});
 for(const [side,s] of [['L',-1],['R',1]]){
  const a=p['hip'+side],b=p['knee'+side],h=p['hock'+side],f=p['foot'+side];
  add('legs',mid(a,b),()=>{tube(a,b,5,3.4,armor);volume(b,2,1.8,1.7,armor);line(at(mid(a,b,.47),s*1.4,0,.25),at(b,s*.65,0,.5),pal.ribLight);});
  add('legs',mid(b,h),()=>{tube(b,h,3.3,2.45,flesh);line(at(b,s*.52,.15,0),at(h,s*.52,0,.3),pal.light);});
  add('feet',f,()=>{tube(h,f,2.5,2.8,armor,false);volume(at(f,0,.5,.45),1.95,2.6,.86,armor);for(const dx of[-1.05,.85]){const start=at(f,dx,1.3,.2),end=at(f,dx*1.2,3.5,.05);line(start,end,pal.ink,1.8);line(mid(start,end,.45),end,pal.teethDark,1);}},.25);
 }
 add('pelvis',p.pelvis,()=>{volume(p.pelvis,queen?5:4.2,3.1,3.4,armor);tube(p.pelvis,p.chest,5.3,7,armor);const spine=mid(p.pelvis,p.chest,.45);line(at(spine,-1.4,-.1,0),at(spine,1.5,-.1,0),pal.ribLight,1);},-.08);
 for(const [side,s] of [['L',-1],['R',1]]){
  const r=p['spine'+side],base=at(p.chest,s*3.5,-2.0,.4),m=at(r,s*.9,-1.9,1.6),end=at(r,s*(queen?2.1:.6),-3.8,queen?4.1:2.1);
  add('backSpines',r,()=>{tube(base,m,3.1,2.2,armor);tube(m,end,2.35,1.35,armor);line(mid(m,end,.17),end,pal.ribLight,1);if(queen){const a=at(base,s*1.1,-.4,-1.3),b=at(r,s*3.1,-3.4,1.8);tube(a,b,2.7,1.5,armor);}},-.15);
 }
 add('ribcage',p.chest,()=>{
  volume(p.chest,queen?6.7:5.85,3.75,5.1,armor);
  // Wide chitin plates, dark central seam, three separated rib arches.
  for(const s of[-1,1]){
   for(let i=0;i<3;i++){
    const z=2.5-i*1.9,w=(queen?5.3:4.65)-i*.34;
    const a=at(p.chest,s*.7,3.2,z),b=at(p.chest,s*(w*.63),3.0,z+.85),e=at(p.chest,s*w,.3,z+.5),f=at(p.chest,s*(w-.4),-2.5,z-.3);
    if(d===4||d===3||d===5){line(e,f,pal.rib,1.6);if(i<2)line(e,mid(e,f,.67),pal.ribLight,1);}else{line(a,b,pal.rib,1.6);line(b,e,pal.rib,1.6);if(i<2)line(b,e,pal.ribLight,1);}
   }
  }
  if(d!==4)line(at(p.chest,0,3.6,2.7),at(p.chest,0,3.25,-3.8),pal.deep,1.5);
  else line(at(p.chest,0,-3.4,3),at(p.chest,0,-3.1,-3.3),pal.ribLight,1);
 },.12);
 for(const [side,s] of [['L',-1],['R',1]]){
  const a=p['shoulder'+side],b=p['elbow'+side],h=p['hand'+side];
  add('shoulders',a,()=>{volume(a,queen?2.75:2.35,2.4,2.4,armor);const outer=at(a,s*(queen?3.4:2.8),-.45,.65);poly([at(a,0,-1.7,2.2),outer,at(a,s*.8,.25,-1.4)],pal.ink);poly([at(a,0,-1.1,1.4),outer,at(a,s*.6,.15,-.65)],pal.light);});
  add('arms',mid(a,b),()=>{tube(a,b,3.8,2.5,armor);volume(b,1.6,1.6,1.65,armor);});
  add('arms',mid(b,h),()=>{tube(b,h,3.1,2.0,flesh);const q=mid(b,h,.23);if(queen)poly([at(q,s*.7,-.3,1),at(q,s*3,-1.5,2),at(q,s*1.1,.4,-.4)],pal.blade);});
  add('hands',h,()=>{volume(h,1.45,2.15,1.2,flesh);
   const motion=pose.strike||pose.wind||0,spread=.85+.37*motion;
   for(const [i,dx] of [-1.15,0,1.12].entries()){
    const q=at(h,dx*spread,.75,-.3),e=at(h,dx*spread*1.4,2.8+(i===1?.96:0)+motion*1.25,-1.35+motion*.66),f=at(e,dx*.21,.9,-.55);
    line(q,e,pal.ink,1.7);line(q,e,pal.ribLight,1);line(e,f,pal.teeth,1);
   }
  },.2);
 }
 add('neck',p.neck,()=>{tube(p.chest,p.neck,4.2,3.1,flesh);tube(p.neck,p.skull,3.3,4.1,armor);const q=mid(p.chest,p.neck,.6);line(at(q,-1.3,1.1,.3),at(q,1.1,1.1,.3),pal.ribLight,1);});
 // The jaw is independent and projects beneath the elongated dome.
 add('jaw',p.jaw,()=>{
  const base=at(p.skull,0,1.8,-2.7);tube(base,p.jaw,3.6,3.4,flesh,false);volume(p.jaw,1.9,3.2,1.07,armor);
  for(const s of[-1,1]){if((d===2&&s===1)||(d===6&&s===-1)||d===4)continue;
   line(at(p.jaw,s*1.25,-1.05,.8),at(p.jaw,s*1.45,2.1,.9),pal.mouth,1.8);
   for(let k=0;k<3;k++){const a=at(p.jaw,s*1.42,-.75+k*1.22,1.1),b=at(a,0,.21,.64);line(a,b,pal.teeth,1);}
  }
 },.22);
 if(queen){
  // Queen-only continuous swept carapace. A single flared shell grows from
  // the forehead into a wide rear shield, instead of three detached spikes.
  // Cross-sections describe the same anatomy in every compass projection.
  const q=p.skull;
  add('queenCrest',at(q,0,-7.7,3.1),()=>{
   // Keep the large shell's depth foreshortening slightly shallower than
   // a round skull so the same broad rear flange stays legible in all views.
   const anchorDepth=P(q).depth,CP=v=>{const p=P(v);return {...p,y:p.y-(p.depth-anchorDepth)*.10};};
   const crownPoly=(points,color)=>pixelPolygon(c,points.map(CP),color),crownLine=(a,b,color,w=1)=>pixelLine(c,CP(a),CP(b),color,w);
   // y forward, width, central ridge height, lip height. The forward lip
   // hugs the domed skull; the crown opens progressively behind the head.
   const sections=[
    [4.1,2.65,3.0,1.55], [1.2,4.1,4.4,2.1], [-3.6,6.7,5.35,2.65],
    [-8.0,9.4,6.1,3.4], [-12.7,10.9,7.25,3.65], [-16.6,11.2,7.9,4.8], [-19.6,10.5,8.05,6.3], [-21.6,8.6,7.55,7.05]
   ];
   const rings=sections.map(([y,w,rim,lip])=>[
    at(q,-w,y,lip),at(q,-w*.56,y,rim-.82),at(q,0,y,rim),at(q,w*.56,y,rim-.82),at(q,w,y,lip)
   ]);
   const rims=sections.map(([y,w,rim,lip])=>[at(q,-w*.94,y,lip-1.65),at(q,w*.94,y,lip-1.65)]);
   const pts=[...rings.flat(),...rims.flat()].map(CP);
   // Ink is one continuous projected silhouette. No interior outline grid.
   const turn=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
   const ordered=pts.slice().sort((a,b)=>a.x-b.x||a.y-b.y),lo=[],hi=[];
   for(const v of ordered){while(lo.length>1&&turn(lo.at(-2),lo.at(-1),v)<=0)lo.pop();lo.push(v);}
   for(const v of ordered.slice().reverse()){while(hi.length>1&&turn(hi.at(-2),hi.at(-1),v)<=0)hi.pop();hi.push(v);}
   const hull=[...lo.slice(0,-1),...hi.slice(0,-1)];pixelPolygon(c,hull,pal.ink);
   const faces=[];const face=(points,color)=>faces.push({points,color,depth:points.reduce((t,v)=>t+P(v).depth,0)/points.length});
   for(let i=0;i<rings.length-1;i++){
    for(let j=0;j<4;j++){
     // Large uninterrupted material planes; the front half is subtly lit.
     const bright=j===1?pal.light:j===0?pal.chitin:j===2?pal.chitin:pal.deep;
     face([rings[i][j],rings[i+1][j],rings[i+1][j+1],rings[i][j+1]],bright);
    }
    face([rims[i][0],rims[i+1][0],rings[i+1][0],rings[i][0]],pal.deep);
    face([rings[i][4],rings[i+1][4],rims[i+1][1],rims[i][1]],pal.ink);
   }
   const last=rings.at(-1),edge=rims.at(-1);
   face([edge[0],last[0],last[1],last[2],last[3],last[4],edge[1]],pal.deep);
   faces.sort((a,b)=>a.depth-b.depth);for(const f of faces)crownPoly(f.points,f.color);
   // A long paired ridge channel describes the continuous swept surface.
   // Choose the visible side in profile, both in front/rear-diagonal views.
   for(const j of [1,3]){
    if((d===2&&j===3)||(d===6&&j===1))continue;
    for(let i=1;i<rings.length-1;i++){
     const a=rings[i][j],b=rings[i+1][j];crownLine(at(a,0,0,.05),at(b,0,0,.05),pal.deep,1.65);
     if(i<4)crownLine(at(a,j===1?.45:-.45,0,.15),at(b,j===1?.45:-.45,0,.15),pal.ribLight,1);
    }
   }
   // Broad rounded central dome, one cool highlight, tapering onto forehead.
   const spine=rings.map(r=>r[2]);for(let i=0;i<spine.length-2;i++){
    const a=spine[i],b=spine[i+1];crownLine(at(a,-.45,0,.25),at(b,-.45,0,.25),pal.shine,1.1);
   }
   // Ink boundary restores a crisp silhouette without outlining each cross section.
   for(let i=0;i<hull.length;i++)pixelLine(c,hull[i],hull[(i+1)%hull.length],pal.ink,1.3);
   if(d===3||d===4||d===5){
    // The rear shell joins the actual rear skull/neck instead of reading as
    // a floating cap: one tapered central chitin plate, no face or eyes.
    const t=at(q,0,-6.4,3.9),m=at(q,0,-4.25,-1.35),b=at(q,0,-1.9,-4.75);
    crownPoly([at(t,-2.5,0,0),at(t,2.5,0,0),at(m,2.65,0,0),at(b,1.4,0,0),at(b,-1.4,0,0),at(m,-2.65,0,0)],pal.ink);
    crownPoly([at(t,-1.7,.1,-.25),at(t,1.65,.1,-.25),at(m,1.8,0,.05),at(b,.8,0,.2),at(b,-.8,0,.2),at(m,-1.8,0,.05)],pal.chitin);
    crownLine(at(t,-.6,0,-.25),at(m,-.65,0,.05),pal.light,1);
   }
  },.08);
 }
 add('skull',mid(p.skull,p.domeRear,.44),()=>{
  const center=mid(p.skull,p.domeRear,.34);
  volume(center,queen?4.8:5.05,queen?9.8:9.55,queen?3.45:3.65,armor);
  // Smooth eyeless dome with a single broad cool highlight, and a deliberate
  // dark face plate. Its rear is rounded and rear-facing views have no eyes.
  const a=at(center,-1.8,-5.6,2.25),b=at(center,-2.25,-1.25,3.5),e=at(center,-1.8,3.9,2.95);
  poly([a,b,e,at(e,1.0,-.5,-.28),at(b,.85,.1,-.3)],pal.light);line(mid(a,b,.25),mid(b,e,.56),pal.shine,1);
  if(d===0||d===1||d===7||d===2||d===6){
   const face=at(p.snout,0,-.55,-1.35);volume(face,queen?3.0:3.05,1.75,1.65,flesh);
   line(at(face,-1.4,.55,-.3),at(face,1.4,.55,-.3),pal.mouth,1.5);
   for(const s of[-1,1])if(!((d===2&&s===1)||(d===6&&s===-1)))line(at(face,s*1.35,.8,-.3),at(face,s*1.35,.85,-1.3),pal.teethDark,1);
  }
 },.64);
 layers.sort((a,b)=>a.depth-b.depth);for(const layer of layers)layer.fn();
 return p;
}
// Compact shared quantized cache: six actors reuse frames across direction and
// phase. A hard upper bound avoids unbounded canvas allocations on H700.
export const HIVE_ALIEN_CACHE_LIMIT=72;const frames=new Map();let hits=0,misses=0;
const W=100,H=96,OX=50,OY=69;
export function hiveAlienCacheStats(){return {frames:frames.size,hits,misses,limit:HIVE_ALIEN_CACHE_LIMIT,maxPixelBytes:W*H*4*HIVE_ALIEN_CACHE_LIMIT,revision:REV};}
export function clearHiveAlienCache(){frames.clear();hits=misses=0;}
function sourceFrame(actor,time,d){
 const phase=hiveAlienVisualPhase(actor),loop=['idle','stalk','run'].includes(phase),count=loop?(phase==='idle'?8:12):10;
 const cycle=hiveAlienCycle(actor,time,phase),u=hiveAlienProgress(actor,phase),frame=loop?Math.floor(cycle*count):Math.min(count-1,Math.round(u*(count-1))),key=[REV,actor.kind,d,phase,frame,loop?'':actor.xenoAttack||'claw',!loop?actor.xenoAttackSide||1:0].join('/');
 let cached=frames.get(key);if(cached){frames.delete(key);frames.set(key,cached);hits++;return cached;}
 if(typeof document==='undefined'||!document.createElement)return null;
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');if(!c)return null;
 c.imageSmoothingEnabled=false;c.translate(OX,OY);
 const pose=hiveAlienPose(actor,time,{phase,progress:loop?0:frame/(count-1),cycle:loop?frame/count:0});drawHiveAlienPixels(c,pose,d);
 if(frames.size>=HIVE_ALIEN_CACHE_LIMIT)frames.delete(frames.keys().next().value);frames.set(key,canvas);misses++;return canvas;
}
/** Fits native Animator.drawActor world coordinates. No world mutation. The
 * queen is 40% larger; both use consistent shading at every compass facing. */
export function drawHiveAlien(ctx,actor,time=0,size=48,opts={}){
 if(!isHiveAlienKind(actor.kind))return false;
 const d=Number.isFinite(opts.direction)?((Math.round(opts.direction)%8)+8)%8:facingIndex(actor.faceX,actor.faceY),s=size/48*hiveAlienRenderScale(actor.kind);
 const x=opts.x??actor.x??0,y=opts.y??actor.y??0;
 ctx.save();ctx.imageSmoothingEnabled=false;
 if(opts.pose||opts.joints||opts.hiddenParts||opts.noCache){ctx.translate(x,y);ctx.scale(s,s);drawHiveAlienPixels(ctx,opts.pose||hiveAlienPose(actor,time,opts),d,opts);}
 else {const image=sourceFrame(actor,time,d);if(image)ctx.drawImage(image,Math.round(x-OX*s),Math.round(y-OY*s),W*s,H*s);else{ctx.translate(x,y);ctx.scale(s,s);drawHiveAlienPixels(ctx,hiveAlienPose(actor,time),d);}}
 ctx.restore();return true;
}

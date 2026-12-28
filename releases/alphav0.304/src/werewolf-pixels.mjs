import {projectPoint} from './player-motion.mjs';
import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';
const jaguarCoats={
 sunspot:{outline:'#342b31',shade:'#926239',body:'#d29a48',light:'#ebbb67',face:'#ecdaad',detail:'#8ad0a3'},
 nightglass:{outline:'#15182a',shade:'#282e46',body:'#49506b',light:'#717b94',face:'#a8aebe',detail:'#9fe3ae'}
};
function coatSpots(coat,skin){
 return {key:'rainwheel-'+skin,material(x,y,z){
  const a=Math.atan2(y,x),u=a*2.3+z*.8,v=z*2.25+Math.sin(a*4)*.2;
  const dx=u-Math.round(u),dy=v-Math.round(v),r=dx*dx+dy*dy;
  return r>.022&&r<.115&&!(dx>.1&&dy<-.08)?{body:coat.outline,shade:coat.outline,light:coat.shade}:null;
 }};
}
// Native integer masks are built from the exact same strokes used below.
// Weld only dark cap pixels surrounded by existing opaque fur at an actual
// joint overlap. This preserves exterior silhouette, occlusion, custom poses
// and the darker separating contours elsewhere; no blurry post-process.
const pixelKey=(x,y)=>x*1024+y;
function strokeMask(paint){const mask=new Map(),pen={fillStyle:'',fillRect(x,y,w,h){for(let j=0;j<h;j++)for(let i=0;i<w;i++)mask.set(pixelKey(x+i,y+j),[x+i,y+j,this.fillStyle]);}};paint(pen);return mask;}
function enclosed(x,y,a,b){for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const k=pixelKey(x+u,y+v);if(!a.has(k)&&!b.has(k))return false;}return true;}
function proximal(x,y,a,b,width){const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,t=((x-a.x)*dx+(y-a.y)*dy)/len;return t>=-width*.6&&t<=Math.min(5.2,len*.43);}
function upperStroke(c,a,b,wide,narrow,pal){pixelLine(c,a,b,pal.outline,wide);pixelLine(c,a,b,pal.body,narrow);}
function torsoFur(c,p,pose,d,pal,fur,spots){pixelLine(c,p.pelvis,p.chest,pal.outline,13);pixelLine(c,p.pelvis,p.chest,pal.body,11);pixelVolume(c,pose.chest,8,5,6,d,fur,spots);pixelLine(c,p.chest,p.neck,pal.body,8);}
function jointWeld(c,part,other,pal,root){if(!part||!other)return;for(const [k,[x,y,color]] of part){if(color!==pal.outline||!other.has(k)||!proximal(x,y,root.a,root.b,root.width)||!enclosed(x,y,part,other))continue;const target=other.get(k)[2];c.fillStyle=target===pal.light||target===pal.body?pal.body:pal.shade;c.fillRect(x,y,1,1);}}
export function drawWerewolfPixels(c,model,pose,d,skin){
 const coat=jaguarCoats[skin];
 if(coat){
  // Shorten the snout around the existing jaw and retain every animated joint.
  pose={...pose,muzzle:pose.muzzle.map((n,i)=>pose.head[i]+(n-pose.head[i])*.65)};
 }
 const p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)])),q=[],pal=coat||model.palette,fur={body:pal.body,shade:pal.shade,light:pal.light,outline:pal.outline};
 const joints=new Map(),torsoMask=coat||model.visibility.chest?.[d]===false?null:strokeMask(pen=>torsoFur(pen,p,pose,d,pal,fur));
 if(torsoMask)for(const side of ['L','R'])for(const [kind,a,b,wide,narrow,bone] of [['leg','hip','knee',7,5,'foot'],['arm','shoulder','elbow',8,6,'hand']]){
  if(model.visibility[bone+side]?.[d]===false)continue;
  const aa=p[a+side],bb=p[b+side];joints.set(kind+side,{a:aa,b:bb,width:wide,pixels:strokeMask(pen=>upperStroke(pen,aa,bb,wide,narrow,pal))});
 }
 const add=(id,bone,fn,depth=p[bone].depth)=>{if(model.visibility[bone]?.[d]!==false)q.push({id,bone,bones:[bone],depth,fn});};
 if(p.tailBase&&p.tailMid&&p.tailTip){
  add('Werewolf tail root','tailBase',()=>{
   pixelLine(c,p.pelvis,p.tailBase,pal.outline,6);pixelLine(c,p.pelvis,p.tailBase,pal.shade,4);
  },p.tailBase.depth-.2);
  add('Werewolf tail middle','tailMid',()=>{
   pixelLine(c,p.tailBase,p.tailMid,pal.outline,5);pixelLine(c,p.tailBase,p.tailMid,pal.body,3.5);
  },p.tailMid.depth-.1);
  add('Werewolf tail tip','tailTip',()=>{
   pixelLine(c,p.tailMid,p.tailTip,pal.outline,4);pixelLine(c,p.tailMid,p.tailTip,pal.shade,2.5);
   if(coat){const a=p.tailMid,b=p.tailTip;for(const t of [.25,.63])pixelLine(c,{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},{x:a.x+(b.x-a.x)*(t+.08),y:a.y+(b.y-a.y)*(t+.08)},pal.outline,3);}const tip=pose.tailTip;pixelVolume(c,tip,1.8,2.5,1.8,d,fur);
  },p.tailTip.depth);
 }
 for(const side of['L','R']){
  add('Werewolf leg '+side,'foot'+side,()=>{upperStroke(c,p['hip'+side],p['knee'+side],7,5,pal);const join=joints.get('leg'+side);if(join)jointWeld(c,join.pixels,torsoMask,pal,join);pixelLine(c,p['knee'+side],p['foot'+side],pal.shade,4);pixelVolume(c,pose['foot'+side],3,4,2,d,fur);const foot=p['foot'+side];for(let i=-1;i<=1;i++){c.fillStyle=pal.face;c.fillRect(Math.round(foot.x+i*2),Math.round(foot.y)+1,1,2);}});
  add('Werewolf arm '+side,'hand'+side,()=>{upperStroke(c,p['shoulder'+side],p['elbow'+side],8,6,pal);const join=joints.get('arm'+side);if(join)jointWeld(c,join.pixels,torsoMask,pal,join);pixelLine(c,p['elbow'+side],p['hand'+side],pal.shade,5);pixelVolume(c,pose['hand'+side],3.3,3,3.5,d,fur);const h=pose['hand'+side];for(let i=-1;i<=1;i++){const end=projectPoint([h[0]+i*2,h[1]+3,h[2]-5],d);pixelLine(c,p['hand'+side],end,pal.outline,2);pixelLine(c,{x:end.x,y:end.y-1},end,pal.face,1);}});
 }
 add('Werewolf torso','chest',()=>{torsoFur(c,p,pose,d,pal,fur,coat?coatSpots(coat,skin):undefined);if(torsoMask)for(const join of joints.values())jointWeld(c,torsoMask,join.pixels,pal,join);const h=p.pelvis;pixelPolygon(c,[{x:h.x-6,y:h.y-2},{x:h.x+6,y:h.y-2},{x:h.x+3,y:h.y+8},{x:h.x-2,y:h.y+6}], '#886846');pixelLine(c,{x:h.x-6,y:h.y-2},{x:h.x+6,y:h.y-2},'#b7995f',2);});
 add('Werewolf head','head',()=>{pixelLine(c,p.neck,p.head,pal.body,7);pixelVolume(c,pose.head,5,5,5,d,fur);});
 for(const side of['L','R'])add('Werewolf ear '+side,'ear'+side,()=>{const e=pose['ear'+side],v=v=>projectPoint(v,d);if(coat){pixelVolume(c,e,2.7,2,2.5,d,fur);return;}pixelPolygon(c,[[e[0]-3,e[1],e[2]-4],[e[0],e[1]-1,e[2]+3],[e[0]+2,e[1],e[2]-4]].map(v),pal.outline);pixelPolygon(c,[[e[0]-2,e[1],e[2]-3],[e[0],e[1],e[2]+1],[e[0]+1,e[1],e[2]-3]].map(v),pal.light);});
 if(![3,4,5].includes(d))add('Werewolf muzzle and fangs','jaw',()=>{pixelLine(c,p.head,p.muzzle,pal.shade,5);pixelVolume(c,pose.muzzle,coat?4.6:3.5,3,2,d,{...fur,body:pal.face,light:'#d7c6a1'});pixelLine(c,p.head,p.jaw,pal.outline,2);const j=p.jaw;c.fillStyle='#efe0bb';c.fillRect(Math.round(j.x)-2,Math.round(j.y),1,3);c.fillRect(Math.round(j.x)+2,Math.round(j.y),1,3);const m=p.muzzle;c.fillStyle=pal.outline;c.fillRect(Math.round(m.x)-1,Math.round(m.y)-1,3,1);},p.head.depth+.2);
 for(const side of['L','R'])if(model.visibility['eye'+side]?.[d]!==false)add('Werewolf eye '+side,'eye'+side,()=>{const e=p['eye'+side];c.fillStyle=pal.outline;c.fillRect(Math.round(e.x)-1,Math.round(e.y)-1,3,2);c.fillStyle=pal.detail;c.fillRect(Math.round(e.x),Math.round(e.y),1,1);},p.head.depth+.8);
 paintLayers(q,model,d,c,p);return p;
}

// Original cloth effigy; one directional head painter and a supported knee
// gait. No change to the actor's combat role, collision or authored timing.
import {projectPoint} from './actor-projection.mjs';
import {solveTwoBone} from './ik.mjs';
import {pixelPolygon,pixelLine,pixelVolume} from './pixel-shapes.mjs';
const R=Math.round,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const add=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z];
export function voodooDollPose(raw,model,action,frame){
 const p=Object.fromEntries(Object.entries(raw).map(([n,v])=>[n,v.slice()])),clip=model.clips[action==='meleeRecover'?'recover':action]||model.clips.idle,f=clip.loop?((frame%clip.length+clip.length)%clip.length)/clip.length:clamp(frame/Math.max(1,clip.length-1),0,1);
 const walk=action==='walk'||action==='run'||action==='move',dead=action==='death',pel=p.pelvis,shift=walk?(action==='run'?5.3:3.6):0;
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1,t=(f+(side==='R'?.5:0))%1,stance=t<.62,u=stance?0:(t-.62)/.38;
  const stride=walk?shift*(stance?1-2*t/.62:-1+2*(u*u*(3-2*u))):0;
  const lift=walk&&!stance?Math.sin(Math.PI*u)*(action==='run'?3.6:2.5):0;
  const foot=[pel[0]+sign*4.1,pel[1]+stride+(dead?3:0),lift+.35];
  const hip=add(pel,sign*3.4,0,-1);
  const knee=[(hip[0]+foot[0])*.5+sign*.35,(hip[1]+foot[1])*.5+3.2+lift*.25,Math.max(foot[2]+2,(hip[2]+foot[2])*.50)];
  p['hip'+side]=hip;p['knee'+side]=knee;p['foot'+side]=foot;
 }
 // Readable single-arm windup/held anticipation, broad cross-body swipe
 // at native melee contact, then short follow-through and return.
 if(['windup','attack','meleeRecover'].includes(action)){
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);},mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  const sh=p.shoulderR,el=p.elbowR,h=p.handR,restHand=model.joints.handR.position,restEl=model.joints.elbowR.position,restSh=model.joints.shoulderR.position,L=[dist(restSh,restEl),dist(restEl,restHand)];
  const prep=[sh[0]+8,sh[1]-6,sh[2]+6],contact=[sh[0]-8,sh[1]+16,sh[2]-2];
  let q=action==='meleeRecover'?mix(contact,restHand,smooth((f-.13)/.42)):action==='attack'?mix(prep,contact,smooth(f)):f<.38?mix(restHand,prep,smooth(f/.38)):f<.72?prep:mix(prep,contact,smooth((f-.72)/.28));
  const pole=[sh[0]+7,sh[1]+2,sh[2]+3],sol=solveTwoBone(sh,pole,h,q,L);p.elbowR=sol.mid;p.handR=sol.end;
 }
 return p;
}
export function drawVoodooDollNative(c,model,raw,d,action,frame){
 const pose=voodooDollPose(raw,model,action,frame),P=v=>projectPoint(v,d),p=Object.fromEntries(Object.entries(pose).map(([k,v])=>[k,P(v)])),pal=model.palette;
 const near=d>0&&d<4?'R':d>4?'L':null,frontness=Math.cos(d*Math.PI/4),face=d<=2||d>=6,profile=d===2||d===6,back=d>=3&&d<=5,frontShift=d===0?0:d<4?-2:2;
 const sh=(q,pts,col)=>pixelPolygon(c,pts.map(([x,y])=>({x:q.x+x,y:q.y+y})),col);
 const line=(a,b,w,color)=>pixelLine(c,a,b,color,w);
 const limb=(a,b,w)=>{line(a,b,w+1.7,pal.outline);line(a,b,w,pal.shade);line({x:a.x-.55,y:a.y-.5},{x:b.x-.55,y:b.y-.5},Math.max(1,w-1.5),pal.body);};
 const leg=side=>{const h=p['hip'+side],k=p['knee'+side],f=p['foot'+side];limb(h,k,3.4);limb(k,f,2.8);pixelVolume(c,pose['knee'+side],2.1,2,1.8,d,{...pal,body:pal.body});pixelVolume(c,add(pose['foot'+side],0,1.1,.6),2.5,3,1.5,d,{...pal,body:pal.shade,light:pal.light});};
 const arm=side=>{const shoulder=p['shoulder'+side],el=p['elbow'+side],hand=p['hand'+side];limb(shoulder,el,4.3);limb(el,hand,3.4);pixelVolume(c,pose['hand'+side],2.4,2.3,2,d,{...pal,body:pal.body,light:pal.face});};
 for(const side of ['L','R'])if(near&&side!==near||!near&&back){leg(side);arm(side);}
 for(const side of ['L','R'])if(!near&&!back||side===near)leg(side);
 const chest=p.chest,pel=p.pelvis,hem=pel.y+3,top=chest.y-6,wide=profile?6:8;
 // Short cloth body; skirt silhouette follows actual pelvis rather than
 // stamping a second torso over the head. One pin, one patch.
 const body=[[-wide,top-chest.y+4],[-wide*.65,top-chest.y],[wide*.65,top-chest.y],[wide,top-chest.y+4],[wide,hem-chest.y-2],[wide*.64,hem-chest.y+2],[-wide*.64,hem-chest.y+2],[-wide,hem-chest.y-1]];
 sh(chest,body,pal.outline);
 sh(chest,body.map(([x,y])=>[x*.79,y+.65]),pal.body);
 sh(chest,[[-wide+.8,5],[wide-.8,4],[wide-.8,hem-chest.y-2],[wide*.55,hem-chest.y+1],[-wide*.55,hem-chest.y+1],[-wide+.8,hem-chest.y-1]],'#684b80');
 line({x:chest.x-2,y:chest.y+5},{x:pel.x-2,y:hem-1},1,pal.shade);line({x:chest.x+2,y:chest.y+6},{x:pel.x+3,y:hem-1},1,'#946fa0');
 if(!back){const q={x:chest.x+frontShift,y:chest.y+1};sh(q,[[-4,-2],[-1,-4],[2,-2],[0,2],[-3,1]],'#b99159');line({x:q.x-2,y:q.y+2},{x:q.x+3,y:q.y-3},2,pal.outline);line({x:q.x-1,y:q.y+1},{x:q.x+2,y:q.y-2},1,pal.detail);}
 else{line({x:chest.x,y:top+2},{x:pel.x,y:hem-1},1,pal.shade);}
 for(const side of ['L','R'])if(!near&&!back||side===near)arm(side);
 // Neck and a single head group: explicit painter order means the face,
 // repair patch and hat never fight the torso's animated depth centroid.
 line({x:p.chest.x+(p.head.x-p.chest.x)*.64,y:p.chest.y+(p.head.y-p.chest.y)*.64},p.head,4,pal.shade);
 const h=p.head,w=profile?7:8,x=R(h.x),y=R(h.y),q={x,y};
 sh(q,[[-w,0],[-w,-4],[-w*.55,-7],[-2,-9],[3,-8],[w*.7,-5],[w,0],[w-1,4],[3,7],[-3,7],[-w+1,4]],pal.outline);
 sh(q,[[-w+1,0],[-w+1,-3],[-w*.5,-6],[-2,-8],[3,-7],[w*.65,-4],[w-1,0],[w-2,3],[2,6],[-3,6],[-w+2,3]],back?pal.shade:pal.body);
 sh(q,[[-w+1,2],[-3,3],[1,2],[w-1,0],[w-2,4],[2,6],[-3,6],[-w+2,4]],'#684b80');
 sh(q,[[-5,-6],[-6,-9],[-3,-8],[-1,-12],[1,-9],[4,-10],[5,-7],[3,-6]],pal.outline);
 sh(q,[[-4,-7],[-4,-9],[-2,-8],[-1,-10],[1,-8],[3,-9],[4,-7]],'#b7834c');
 if(face){
  // The two unequal features turn with the head; the further one
  // disappears at profile, instead of sliding past the silhouette.
  const cx=x+frontShift,patchVisible=d===0||d===1||d===2||d===7,buttonVisible=d===0||d===1||d===7||d===6;
  if(patchVisible){const a={x:cx-(profile?0:2),y:y-1};sh(a,[[-3,-2],[-2,-4],[1,-4],[3,-2],[2,2],[-1,3],[-3,1]],pal.outline);sh(a,[[-2,-2],[-1,-3],[1,-3],[2,-1],[1,1],[-1,2],[-2,0]],'#a27649');line({x:a.x-1,y:a.y-2},{x:a.x+1,y:a.y+1},1,pal.light);line({x:a.x+1,y:a.y-2},{x:a.x-1,y:a.y+1},1,pal.light);}
  if(buttonVisible){const bx=profile?cx:cx+3;c.fillStyle=pal.outline;c.fillRect(bx-1,y-2,3,3);c.fillStyle=pal.face;c.fillRect(bx,y-2,1,1);c.fillStyle=pal.eye;c.fillRect(bx,y-1,1,1);}
  line({x:cx-2,y:y+3},{x:cx+2,y:y+3},1,pal.outline);for(const dx of [-1,1])line({x:cx+dx,y:y+2},{x:cx+dx,y:y+4},1,pal.light);
 }else{line({x:x-3,y:y-4},{x:x+2,y:y-3},1,pal.light);line({x:x-2,y:y-2},{x:x+3,y:y-1},1,pal.shade);line({x:x,y:y},{x:x+1,y:y+4},1,pal.light);}
 return p;
}

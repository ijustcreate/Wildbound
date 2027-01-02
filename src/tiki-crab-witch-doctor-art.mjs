/* Native Wildbound Tiki Crab Witch Doctor. Authored model units match the
 * wildlife crab rig, with feet at z=0 and the native 8-direction projection.
 * No generated image at runtime, no gameplay side effects and no imports
 * from the world graph. Left claw is large in model space in every view. */
import { facingIndex, projectPoint } from './actor-projection.mjs';
import { pixelLine, pixelPolygon, pixelVolume } from './pixel-shapes.mjs';

const TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
const PAL=Object.freeze({
 ink:'#29253f',deep:'#57324a',shell:'#c44b64',shellShade:'#943e59',shellLight:'#ee7a67',shellGlint:'#ffac80',
 limb:'#c95965',limbShade:'#914258',limbLight:'#ed8274',
 cobalt:'#204f87',cobaltLight:'#347caa',cobaltDeep:'#1c345e',teal:'#277b86',tealLight:'#4aaba5',tealDeep:'#1a4e63',
 bone:'#e6cc98',boneLight:'#fff1be',boneShade:'#a98865',
 rope:'#b68b48',ropeLight:'#efd18c',ropeShade:'#72583a',
 horn:'#6baf88',hornShade:'#397a74',hornLight:'#c2d49a',
 kelp:'#667d44',kelpLight:'#9eae57',kelpShade:'#425b42',
 eye:'#fff1a9',cast:'#b8f2d4'
});
const shellPal={body:PAL.shell,shade:PAL.shellShade,light:PAL.shellLight,outline:PAL.ink};
const limbPal={body:PAL.limb,shade:PAL.limbShade,light:PAL.limbLight,outline:PAL.ink};
const bonePal={body:PAL.bone,shade:PAL.boneShade,light:PAL.boneLight,outline:PAL.deep};

export const TIKI_CRAB_WITCH_DOCTOR_ART_PHASES=Object.freeze(['idle','scuttle','cast-start','channel','cast-finish','hit','death']);
function choosePhase(actor,phase){
 const a=phase??actor.tikiPhase??actor.tikiCrabPhase??actor.tikiState??actor.animationAction??actor.state;
 if(actor.hp<=0||['death','dead','die'].includes(a))return 'death';
 if(actor.flash>0||actor.hit>0||['hit','hurt','flinch','stagger'].includes(a))return 'hit';
 if(['cast-start','windup','cast-windup','prepare','chant-start','summon-windup'].includes(a))return 'cast-start';
 if(['channel','channel-loop','casting','chant','summon','cast-channel'].includes(a))return 'channel';
 if(['cast-end','cast-finish','cast-release','release','recover','recovery','chant-end'].includes(a))return 'cast-finish';
 if(['scuttle','walk','run','hunt','moving'].includes(a)||actor.moving===true)return 'scuttle';
 return 'idle';
}
/** Pure deterministic motion curves, exposed for frame-by-frame QA. */
export function tikiCrabWitchPose({actor={},phase,progress,t=0,time=t}={}){
 phase=choosePhase(actor,phase);
 const u=clamp(progress??actor.tikiProgress??actor.tikiPhaseProgress??actor.animationProgress??actor.poseTime??0);
 const loop=Number.isFinite(time)?time:0,cycle=actor.moving&&Number.isFinite(actor.step)?actor.step/.13*TAU/22:loop*TAU*1.55;
 let bob=Math.sin(loop*TAU*.72)*.32,raise=0,clawOpen=.6,brace=0,lean=0,collapse=0;
 switch(phase){
  case 'scuttle':bob=(1-Math.cos(cycle*2))*.19;clawOpen=.58+Math.sin(cycle*.5-.65)*.065;break;
  case 'cast-start':raise=1-(1-u)**3;brace=raise;clawOpen=.62+.38*raise;lean=-raise*.65;bob=-.65*raise;break;
  case 'channel':raise=.96+Math.sin(loop*TAU*.6)*.045;brace=1;clawOpen=.78+Math.sin(loop*TAU*.73-.48)*.08;lean=Math.sin(loop*TAU*.46)*.28;bob=Math.sin(loop*TAU*.6)*.2;break;
  case 'cast-finish':raise=(1-u)**2;brace=1-u;clawOpen=mix(.92,.45,u);lean=Math.sin(u*Math.PI)*1.5;bob=-Math.sin(u*Math.PI)*.55;break;
  case 'hit':lean=Math.sin(u*Math.PI)*-2.4;bob=Math.sin(u*Math.PI)*-.9;clawOpen=.35+u*.2;break;
  case 'death':collapse=1-(1-u)**2;bob=-collapse*5.4;raise=-collapse;brace=collapse;lean=collapse*2.1;clawOpen=.22+collapse*.5;break;
 }
 return {phase,u,time:loop,cycle,bob,raise,clawOpen:clamp(clawOpen),brace,lean,collapse};
}
const v=(x,y,z)=>[x,y,z];
const screen=p=>({x:p.x,y:p.y});
/** Draw directly inside the wildlife rig renderer at its current local origin.
 * opts also allows translation and uniform scale for a simple gallery fixture.
 * Actor-facing convention: 0 S, 1 SW, 2 W, 3 NW, 4 N, 5 NE, 6 E, 7 SE. */
function paintTikiCrabWitchDoctor(c,{actor={},time=0,t=time,direction,phase,progress,x=0,y=0,scale=1}={}){
 const d=Number.isFinite(direction)?((Math.round(direction)%8)+8)%8:facingIndex(actor.faceX,actor.faceY);
 const pose=tikiCrabWitchPose({actor,phase,progress,time:t});
 const {bob,raise,clawOpen,brace,lean,collapse,cycle}=pose;
 const angle=d*Math.PI/4,front=Math.cos(angle),sideView=Math.sin(angle);
 const P=point=>projectPoint(point,d),layers=[];
 function poly(points,colour){pixelPolygon(c,points.map(P),colour);}
 function line(a,b,colour,w){pixelLine(c,P(a),P(b),colour,w);}
 function volume(center,rx,ry,rz,pal){pixelVolume(c,center,rx,ry,rz,d,pal);}
 function layer(center,fn,bias=0){layers.push({depth:P(center).depth+bias,fn});}
 function limb(a,b,width,pal=limbPal){
  line(a,b,pal.outline,width+.85);line(a,b,pal.shade,width);
  const aa=P(a),bb=P(b);
  pixelLine(c,{x:aa.x-.3,y:aa.y-.7},{x:bb.x-.3,y:bb.y-.7},pal.body,Math.max(1,width-1.15));
  if(width>=2.7)pixelLine(c,{x:aa.x-.8,y:aa.y-1.05},{x:bb.x-.8,y:bb.y-1.05},pal.light,1);
 }
 function bone(a,b,width=1.4){
  line(a,b,PAL.deep,width+1);line(a,b,PAL.boneShade,width+.5);line(a,b,PAL.boneLight,width);
  volume(a,width*.86,width*.7,width*.82,bonePal);volume(b,width*.86,width*.7,width*.82,bonePal);
 }
 const zBody=8.2+bob,body=v(lean*.25,0,zBody),maskCenter=v(lean*.55,9.2,zBody+4);
 // Four independently phased legs per side; the diagonal pair lifts as a
 // scuttle gait, not a rotating body. The planted feet remain at ground z=0.
 for(const s of [-1,1])for(let i=0;i<4;i++){
  const phase=((cycle/TAU+(i%2)*.5+(s===1?.5:0))%1+1)%1,stance=.66,u=phase<stance?0:(phase-stance)/(1-stance),scuttling=pose.phase==='scuttle';
  // A 22-world-pixel stride at native scale 78/48: foot retracts during
  // planted stance and lifts smoothly for the return instead of twitching.
  const swing=scuttling?(phase<stance?1-2*phase/stance:-1+2*u*u*(3-2*u)):0;
  const lift=scuttling&&phase>=stance?Math.sin(u*Math.PI)*1.7:0;
  const spread=1+brace*.12-collapse*.25;
  const root=v(s*(6.0- Math.abs(i-1.4)*.5),4.3-i*3.4,zBody-4.2);
  const knee=v(s*(12+i*1.05)*spread,6.8-i*4.9+swing*.9,7.2+lift+bob*.2);
  const foot=v(s*(13.7+i*2.8)*spread,13.4-i*7.9+swing*4.45,Math.max(0,lift*.8));
  layer(v((root[0]+foot[0])/2,(root[1]+foot[1])/2,2),()=>{
   limb(root,knee,2.8-i*.13);
   volume(knee,1.6,1.5,1.4,limbPal);
   const taper=v(mix(knee[0],foot[0],.76),mix(knee[1],foot[1],.76),mix(knee[2],foot[2],.76));limb(knee,taper,1.65);line(taper,foot,PAL.limbShade,1);const tip=P(foot);c.fillStyle=PAL.ink;c.fillRect(Math.round(tip.x),Math.round(tip.y),1,1);
  });
 }
 // Massive faceted coral carapace; shoulder serrations are actual 3D masses.
 layer(body,()=>{
  volume(body,13.1,10.4,6.9,shellPal);
  volume(v(lean*.25,-.4,zBody+2.1),10.5,8.5,4.8,{...shellPal,body:'#d15e6c',light:'#f28c72'});
  for(const s of [-1,1]){
   for(let i=0;i<3;i++){
    const q=v(s*(10.25-i*.95),5-i*5.5,zBody+2-i*.25);
    volume(q,3.0,2.45,2.35,shellPal);
    const l=P(v(q[0]-.4,q[1]-.5,q[2]+2.0));c.fillStyle=PAL.shellGlint;c.fillRect(Math.round(l.x),Math.round(l.y),2,1);
   }
  }
  // Shell plates and coral chip highlights connect onto the back at rotation.
  for(const s of [-1,1]){
   line(v(s*2,-7,zBody+4.7),v(s*6.1,-4.4,zBody+5),PAL.shellShade,1);
   line(v(s*6.1,-4.4,zBody+5),v(s*9,-1.4,zBody+3.7),PAL.shellShade,1);
   line(v(s*2.6,-6.9,zBody+5.2),v(s*5.2,-5.4,zBody+5.4),PAL.shellLight,1);
  }
 });
 // Claws articulate in world coordinates: oversized LEFT is not mirrored.
 for(const s of [-1,1]){
  const big=s===-1,armLift=big?raise*7.0:raise*2.2,scuttle=pose.phase==='scuttle'?Math.sin(cycle*.5+s*Math.PI*.5-.4)*.46:0;
  const root=v(s*9.5,4.3,zBody+.1),elbow=v(s*(14.3+(big?1:0)),6.4+scuttle*.9,zBody+(big?2.3:.4)+armLift*.42);
  const wrist=v(s*(big?18.4:17.7),8.1+(big?7.5:1.1)+scuttle*2.0,zBody+(big?7.2:-.5)+armLift-collapse*1.1+scuttle*.85);
  const w=big?5.2:3.2;
  layer(v(s*15,6.9,zBody),()=>{
   limb(root,elbow,big?4.8:3.4);volume(elbow,big?3.0:2.3,2.4,2.35,limbPal);limb(elbow,wrist,w);
   volume(wrist,big?3.5:2.5,big?2.7:2.1,big?3.0:2.3,shellPal);
   // Wrapped claw cuff and a tiny identifiable cross-bone charm.
   const wp=P(wrist),ep=P(elbow),dx=wp.x-ep.x,dy=wp.y-ep.y,len=Math.hypot(dx,dy)||1,ux=-dy/len,uy=dx/len;
   for(let i=0;i<(big?2:1);i++){
    const at={x:mix(ep.x,wp.x,.56+i*.25),y:mix(ep.y,wp.y,.56+i*.25)};
    pixelLine(c,{x:at.x-ux*w*.56,y:at.y-uy*w*.56},{x:at.x+ux*w*.56,y:at.y+uy*w*.56},PAL.ropeShade,2.8);
    pixelLine(c,{x:at.x-ux*w*.56,y:at.y-uy*w*.56},{x:at.x+ux*w*.56,y:at.y+uy*w*.56},PAL.ropeLight,1.2);
   }
   bone(v(wrist[0]-s*1.05,wrist[1]-1.5,wrist[2]-2),v(wrist[0]+s*2.6,wrist[1]+1.1,wrist[2]-.9),big?1.25:.9);
   const tassel=v(wrist[0]+s*.4,wrist[1]+1,wrist[2]-3.1);
   line(tassel,v(tassel[0]+s*1.0,tassel[1]+.4,tassel[2]-3),PAL.kelpShade,1.6);
   line(tassel,v(tassel[0]+s*.35,tassel[1]+.5,tassel[2]-2.1),PAL.kelpLight,.9);
  },.1);
  // The crescent prongs possess visible black negative space and separate
  // hinged tips. Foreshortening narrows the claw without collapsing it.
  layer(wrist,()=>{
   const p0=P(wrist),f=Math.max(.48,Math.abs(front)),sign=(front>=-.0001?s:-s);
   const width=(big?1.33:.72)*f,height=big?1:.65,tilt=(big?-sign*.15:sign*.65)+(collapse*.8*sign);
   const trans=(u,vv)=>({x:p0.x+(u*width*Math.cos(tilt)-vv*height*Math.sin(tilt)),y:p0.y+(u*width*Math.sin(tilt)+vv*height*Math.cos(tilt))});
   const shape=(points,colour)=>pixelPolygon(c,points.map(([u,vv])=>trans(u,vv)),colour);
   // Claw palm and concave cutting jaws are individually outlined.
   const gap=clawOpen*2.5;
   shape([[-5,-1],[-7,-5],[-8,-10],[-6,-15],[-2,-18],[0,-18],[-1,-14],[-2,-10],[-1,-6],[0,-4],[2,-7],[3,-12],[4+gap,-15],[5+gap,-14],[5+gap,-9],[5,-5],[4,-1],[1,2],[-3,2]],PAL.ink);
   shape([[-4,-1],[-6,-5],[-7,-9],[-5,-14],[-2,-16],[-2,-13],[-3,-10],[-2,-6],[-1,-3],[1,0],[-1,1]],PAL.shell);
   shape([[0,-2],[1,-5],[3,-8],[4,-12],[4+gap,-14],[4+gap,-10],[4,-6],[3,-2],[1,1]],PAL.shellShade);
   shape([[-6,-9],[-5,-13],[-2.5,-15.5],[-3.1,-12],[-4,-9],[-4.1,-5],[-5.2,-6]],PAL.shellLight);
   shape([[-4,-3],[-2,-4],[-1,-2],[-2,0],[-4,-1]],PAL.shellLight);
   shape([[3,-7],[4,-10],[4+gap,-12],[4.2+gap,-10],[3.6,-6]],PAL.shellLight);
   const glint=trans(-3.8,-12.4);c.fillStyle=PAL.shellGlint;c.fillRect(Math.round(glint.x),Math.round(glint.y),1,1);
  },.5);
 }
 // Upright mask crown, rounded lower point, carved plank seam and twin coral
 // glyphs. The faces are actual planes at y=9–11; back has attachment straps,
 // never a reversed or duplicated face.
 const mask=(u,z,depth=0)=>v(u+lean*.55,9.2+1.1*(1-Math.min(1,Math.abs(u)/6))+depth+collapse*2.7,z*(1-.32*collapse)+zBody-8.2+3.8*collapse);
 // A real carved wooden mask backing supports the tall horns in rear/profile
 // views and remains in place behind the painted face; no floating crown.
 const maskBack=mask(0,11.65,-1.3);
 layer(maskBack,()=>{
  volume(maskBack,6.25,1.75,9.65*(1-.32*collapse),{body:'#584c52',shade:'#393949',light:'#997765',outline:PAL.ink});
  if(front<.25){
   for(const s of [-1,1]){
    line(mask(s*2.45,4,-1.85),mask(s*2.5,20,-1.85),PAL.deep,1.25);
    line(mask(s*4.3,8,-1.9),mask(s*4.4,18,-1.9),'#9d7962',.8);
   }
   line(mask(-5.2,16,-1.8),mask(5.2,16,-1.8),PAL.ropeShade,2);
   line(mask(-5.2,16.3,-1.9),mask(5.2,16.3,-1.9),PAL.ropeLight,1);
   bone(mask(-1.5,19,-2.1),mask(1.6,19,-2.1),.85);
  }
 },.1);
 if(front>-.18)layer(maskCenter,()=>{
  const whole=[[-5.8,20.2],[-6.8,15.3],[-6.4,6.4],[-3.8,2.2],[0,1],[3.8,2.2],[6.4,6.4],[6.8,15.3],[5.8,20.2],[2,22],[-2,22]];
  const pts=whole.map(([u,z])=>mask(u,z));
  // dark back plate and inset colored panels are separated by the central seam.
  for(let i=0;i<1;i++)poly(pts.map(q=>[q[0]+i*.1,q[1]-1.4+i*.5,q[2]-.1]),PAL.ink);
  poly(pts,PAL.ink);
  poly([[-5.0,19.8],[-5.75,15],[-5.5,6.5],[-3.2,3.0],[-.6,2.3],[-.6,21],[-2,21]].map(([u,z])=>mask(u,z,.3)),PAL.teal);
  poly([[.6,2.3],[3.2,3],[5.5,6.5],[5.75,15],[5,19.8],[2,21],[.6,21]].map(([u,z])=>mask(u,z,.3)),PAL.cobalt);
  for(const s of [-1,1]){
   const pal=s===-1?[PAL.tealLight,PAL.tealDeep]:[PAL.cobaltLight,PAL.cobaltDeep];
   line(mask(s*4.72,18,.5),mask(s*5.0,8,.6),pal[0],.75);
   line(mask(s*3.75,4.2,.5),mask(s*3.75,6.8,.5),pal[1],.75);
   line(mask(s*1.7,8,.6),mask(s*1.7,13,.6),pal[1],.8);
   // Diagonal eye socket and glyph with separate carved lower teeth.
   poly([[s*1.25,15.25],[s*2.05,17.35],[s*4.5,18.05],[s*4.1,15.85],[s*2.1,14.7]].map(([u,z])=>mask(u,z,.82)),PAL.ink);
   poly([[s*1.55,15.65],[s*2.2,16.75],[s*4.0,17.5],[s*3.7,16.0],[s*2.05,15.35]].map(([u,z])=>mask(u,z,1)),pose.phase==='channel'?PAL.cast:PAL.eye);
   poly([[s*2.7,13.7],[s*3.1,9.8],[s*4.2,12.2],[s*3.75,7.5],[s*2.4,5.4],[s*2.0,8.8]].map(([u,z])=>mask(u,z,.86)),PAL.shellLight);
   line(mask(s*3.4,4.75,.82),mask(s*2.2,3.7,.82),PAL.boneLight,1);
  }
  line(mask(0,2.4,1.05),mask(0,21.2,1.05),PAL.deep,1.4);
  line(mask(0,3,1.15),mask(0,21,1.15),PAL.shellLight,1);
  for(const z of [6.1,11.7,17.9])line(mask(-.3,z,1.2),mask(.4,z,1.2),PAL.shellShade,1);
 },.65);
 // Rear lash and neck knot — deliberately not drawn as a second face.
 if(front<.42)layer(v(0,-8,zBody+2),()=>{
  for(const s of [-1,1]){line(v(s*2,-8,zBody+5.7),v(s*6,-8,zBody+2.8),PAL.ropeShade,2.7);line(v(s*2,-8,zBody+5.9),v(s*6,-8,zBody+3.05),PAL.ropeLight,1.1);}
  bone(v(-2,-10,zBody+2.5),v(2.4,-10,zBody+.6),1.05);
  volume(v(0,-8,zBody+4.2),1.9,1.5,1.25,{body:PAL.rope,shade:PAL.ropeShade,light:PAL.ropeLight,outline:PAL.deep});
 },1.5);
 // Crown's physical horns rise above the mask; folded sea-green curve and
 // bone spikes keep genuine left/right silhouette through all projections.
 for(const s of [-1,1]){
  const sw=pose.phase==='channel'?Math.sin(pose.time*TAU*1.3+s)*.35:0;
  const horn=[mask(s*4.1,20.4,-.6),mask(s*6.2,23.1,-1),mask(s*8.3,25.5,-1.8),mask(s*9.6+sw,28,-2.7),mask(s*9.8+sw,30.2,-3.4),mask(s*8.7+sw,32,-3.9)];
  layer(horn[0],()=>{
   for(let i=0;i<horn.length-1;i++){
    const w=mix(3.2,.65,i/(horn.length-2));
    line(horn[i],horn[i+1],PAL.ink,w+1.15);
    line(horn[i],horn[i+1],PAL.hornShade,w);
    const a=P(horn[i]),b=P(horn[i+1]);
    pixelLine(c,{x:a.x-.35,y:a.y-.5},{x:b.x-.35,y:b.y-.5},PAL.horn,Math.max(1,w-1));
    if(i>=2)pixelLine(c,{x:a.x-.75,y:a.y-.65},{x:b.x-.75,y:b.y-.65},PAL.hornLight,.7);
   }
   line(horn[1],mask(s*7.0,27.7,-2),PAL.hornShade,1.55);
   line(horn[1],mask(s*6.9,27.6,-2),PAL.hornLight,.7);
   const top=mask(s*1.25,29.35,-1.05);
   bone(mask(s*1.05,21.05,-.6),top,1.25);
   // Kelp fringe moves subtly with the body. Top rope is not a horizontal UI bar.
   const a=mask(s*4.3,20.7,0),b=mask(s*5.9,19.1,.4),c0=mask(s*6.1,15.7,.1);
   line(a,b,PAL.kelpShade,2.8);line(b,c0,PAL.kelpShade,2.1);
   line(a,b,PAL.kelpLight,1);line(b,mask(s*5.7,16.8+sw,.2),PAL.kelp,1.3);
   line(mask(s*2.0,21.7,.65),mask(s*5.3,20.7,.72),PAL.ropeShade,2.7);
   line(mask(s*2.0,22,.8),mask(s*5.3,21,.8),PAL.ropeLight,1.1);
  },front>.1?.7:-.1);
 }
 // Shell necklaces remain tied to actual front/side plates, with 3D beads
 // rather than loose screen-space marks.
 for(const s of [-1,1]){
  const bead=v(s*8,6.9,zBody-1.05);
  layer(bead,()=>{
   line(v(s*9,6.1,zBody+2.3),bead,PAL.ropeShade,1.32);
   for(let i=0;i<3;i++){
    const q=v(s*(8+i*.7),6.7+i*.42,zBody+.6-i*1.55);
    volume(q,1.2,1.1,1.2,bonePal);
    const p=P(q);c.fillStyle=PAL.boneShade;c.fillRect(Math.round(p.x),Math.round(p.y),1,1);
   }
  },.2);
 }
 c.save();
 try{
  c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);c.imageSmoothingEnabled=false;
  const detail=c.__humanoidDetail;c.__humanoidDetail=false;try{
  layers.sort((a,b)=>a.depth-b.depth);
  for(const e of layers)e.fn();
  }finally{c.__humanoidDetail=detail;}
 }finally{c.restore();}
 return pose;
}

// The complete character is rasterized at its authored native grid, then scaled by nearest neighbor.
// A single reusable scratch surface avoids fractional-edge antialiasing and per-draw allocation.
let tikiNativeSurface;
export function drawTikiCrabWitchDoctor(c,opts={}){
 const {x=0,y=0,scale=1}=opts;if(scale===1)return paintTikiCrabWitchDoctor(c,opts);
 const size=112,ox=56,oy=72;
 if(!tikiNativeSurface){tikiNativeSurface=typeof OffscreenCanvas==='function'?new OffscreenCanvas(size,size):document.createElement('canvas');tikiNativeSurface.width=tikiNativeSurface.height=size;}
 const pen=tikiNativeSurface.getContext('2d');pen.clearRect(0,0,size,size);const pose=paintTikiCrabWitchDoctor(pen,{...opts,x:ox,y:oy,scale:1});
 c.save();c.imageSmoothingEnabled=false;c.drawImage(tikiNativeSurface,Math.round(x-ox*scale),Math.round(y-oy*scale),Math.round(size*scale),Math.round(size*scale));c.restore();return pose;
}

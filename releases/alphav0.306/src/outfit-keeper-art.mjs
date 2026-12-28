import {drawPlayer,playerMotionRevision} from './player-motion.mjs';
import {BLANK_EXPLORER_LOOK} from './blank-explorer.mjs';
import {SLOTS} from './items.mjs';

// Fixed tailoring station, built at the same small pixel scale as the storage furniture.
import {OUTFIT_BENCH,nearOutfitKeeper} from './outfit-keeper-station.mjs';
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const ink='#25362e';
const ART_X=247,ART_Y=207,ART_LEFT=180,ART_TOP=120,ART_W=134,ART_H=100;
const placements=n=>n===1?[247]:n===2?[230,264]:[215,247,279];
function outfitViews(owner){
 const records=Array.isArray(owner?.outfits)?owner.outfits:[null];
 const active=Math.max(0,Math.min(2,owner?.activeOutfit||0));
 return [0,1,2].filter(i=>i===0||records[i]?.unlocked).map(index=>{
  const record=index===active?(owner?.controlMainLoadout||owner):records[index];
  return {index,equipment:record?.equipment||{},equipmentSockets:record?.equipmentSockets||{},equipmentRolls:record?.equipmentRolls||{}};
 });
}
function signature(view){return playerMotionRevision+'|'+SLOTS.map(k=>view.equipment[k]||'').join('|')+'|'+JSON.stringify([view.equipmentSockets,view.equipmentRolls]);}
const cached=new WeakMap();
// One bounded local choreography, independent of frame rate or player movement.
const VISIT_TIME=6.6;

const clamp01=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{v=clamp01(v);return v*v*(3-2*v);};
const lerp=(a,b,t)=>a+(b-a)*t;
export function hemmingVisitPose(xs,target,visit,elapsed,from){
 const side=visit%2===0?1:-1,root=ART_Y;
 const t=Math.max(0,elapsed);
 // Float from the side/back seam around to the front, pausing to stitch each side.
 // The virtual depth tracks the orbit independently of the fairy's flying height.
 const turn=smooth((t-2.15)/1.15),finish=smooth((t-5.25)/1.15);
 const angle=lerp(-.88,.84,turn)+finish*.36;
 const x=xs[target]+side*Math.cos(angle)*17;
 const depth=Math.sin(angle);
 const y=root-25+depth*10;
 const travel=smooth(t/.96);
 const transitArc=Math.sin(travel*Math.PI)*11;
 const moving=t<.96||(t>=2.15&&t<3.3)||(t>=5.25&&t<6.4);
 const fx=t<.96?lerp(from.x,x,travel):x;
 const fy=(t<.96?lerp(from.y,y,travel)-transitArc:y)+Math.sin(t*4.4)*1.2;
 const working=t>=1&&t<5.25&&!moving;
 // Every other visit: turn the one dress form in eight native directions and
 // finish facing forward. Wide pauses between turns keep the outfits legible.
 const inspection=visit%2===1&&t>=2.2&&t<3.25;
 const direction=inspection?Math.min(7,Math.floor((t-2.2)/1.05*8)):0;
 const sceneDepth=t<.96?lerp(from.depth??-.8,depth,travel):depth;
 return {x:fx,y:fy,depth:sceneDepth,view:hemmingView(sceneDepth),face:fx<xs[target]?1:-1,working,moving,direction,turning:inspection,elapsed:t};
}
// Near-side tailor looks into the display, away from the viewer. The orbit,
// rather than time or viewer motion, decides which surface of the fairy is seen.
export const hemmingView=depth=>depth>.22?"rear":depth<-.22?"front":"side";
function beginVisit(state,target,time){
 state.from={x:state.x,y:state.y,depth:state.depth};state.target=target;state.visit++;state.start=time;
}
function advanceFlight(state,xs,time,priority){
 if(time<state.when||time-state.when>8){state.from={x:xs[state.target]??xs[0],y:ART_Y-40,depth:-1};state.start=time;state.trail.length=0;state.nextParticle=time;state.when=time;}
 state.target=Math.min(xs.length-1,state.target);
 if(priority>=0&&priority<xs.length){if(priority!==state.target||time-state.start>1.8)beginVisit(state,priority,time);}
 else if(time-state.start>=VISIT_TIME)beginVisit(state,(state.target+1)%xs.length,time);
 const oldX=state.x,oldY=state.y;
 const p=hemmingVisitPose(xs,state.target,state.visit,time-state.start,state.from);
 Object.assign(state,{x:p.x,y:p.y,depth:p.depth,when:time});
 // Emit by elapsed time, not frames. A single viewer or multiple viewers get
 // the same trail; no catch-up emitters after a paused/stalled renderer.
 if(p.moving&&time>=state.nextParticle){
  const i=state.spark++;state.nextParticle=time+.075;
  const dx=p.x-oldX,dy=p.y-oldY,length=Math.hypot(dx,dy)||1;state.trail.push({x:oldX-dx/length*7+Math.sin(i*2.4)*4,y:oldY-10-dy/length*4+Math.cos(i*1.8)*3,depth:p.depth,born:time,variant:i%4});
  if(state.trail.length>18)state.trail.shift();
 }
 while(state.trail.length&&time-state.trail[0].born>1.05)state.trail.shift();
 return p;
}
function pixieTrail(c,trail,time,behind){
 c.save();for(const p of trail){
  if((p.depth<0)!==behind)continue;
  const age=time-p.born;if(age<0||age>1.05)continue;
  c.globalAlpha=Math.max(0,1-age/1.05)*.84;
  const x=Math.round(p.x+Math.sin(p.variant+age*5)*age*5),y=Math.round(p.y+age*7);
  if((p.variant===0||p.variant===2)&&age<.45){rect(c,x-1,y,4,2,'#d2a5fb');rect(c,x,y-1,2,4,'#d2a5fb');rect(c,x,y,2,2,'#fff2cf');}
  else rect(c,x,y,age<.32?2:1,age<.32?2:1,['#bda5ef','#cde8d5','#e9b7f6','#f7d897'][p.variant]);
 }c.restore();
}
function pixelLine(c,x0,y0,x1,y1,color){
 x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
 const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;
 let err=dx+dy;for(let i=0;i<96;i++){rect(c,x0,y0,1,1,color);if(x0===x1&&y0===y1)break;const e=2*err;if(e>=dy){err+=dy;x0+=sx;}if(e<=dx){err+=dx;y0+=sy;}}
}
function stitchHand(time,working){
 const phase=(time*2.05)%1;
 // Reach / pierce / pull back / tension the thread. Two pauses read like sewing.
 const reach=phase<.26?smooth(phase/.26):phase<.4?1:phase<.76?1-smooth((phase-.4)/.36):0;
 return {x:working?7+reach*4:6,y:working?-8-reach*3:-7,extension:reach,phase};
}
function magicThread(c,x,y,face,time,tx,ty){
 const hand=stitchHand(time,true),nx=x+face*(hand.x+4),ny=y+hand.y-3;
 const slack=(1-hand.extension)*7+2,midX=(nx+tx)/2+face*Math.sin(time*5)*1.5,midY=(ny+ty)/2+slack;
 let prevX=nx,prevY=ny;
 for(let k=1;k<=8;k++){
  const t=k/8,q=1-t,px=q*q*nx+2*q*t*midX+t*t*tx,py=q*q*ny+2*q*t*midY+t*t*ty;
  c.save();c.globalAlpha=.62;pixelLine(c,prevX,prevY+1,px,py+1,'#ae64eb');c.restore();
  pixelLine(c,prevX,prevY,px,py,'#dda0ff');prevX=px;prevY=py;
 }
 rect(c,nx,ny,1,1,'#fff0ff');
 if(hand.phase>.27&&hand.phase<.47){rect(c,tx-1,ty,3,1,'#cb98f6');rect(c,tx,ty-1,1,3,'#dca9ff');rect(c,tx,ty,1,1,'#fff1fd');}
}

function blankBust(view,owner,direction=0){
 const image=document.createElement('canvas');image.width=90;image.height=80;
 const c=image.getContext('2d');c.imageSmoothingEnabled=false;
 c.save();c.translate(45,70);
 drawPlayer(c,{appearance:{...BLANK_EXPLORER_LOOK,heightLevel:owner?.appearance?.heightLevel||'3'},outfitMannequin:true,stockExplorerPreview:true,equipment:{...view.equipment},equipmentSockets:{...view.equipmentSockets},field:{cosmetics:{}},hp:100,faceX:-Math.sin(direction*Math.PI/4),faceY:Math.cos(direction*Math.PI/4),animationAction:'idle',moving:false,playerFrame:0},0);
 c.restore();
 // Tight, pixel-exact source rectangle, cached once per change, not per frame.
 const data=c.getImageData(0,0,image.width,image.height).data;
 let x1=image.width,y1=image.height,x2=0,y2=0;
 for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++)if(data[(y*image.width+x)*4+3]){x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y);}
 if(x2<x1||y2<y1)return null;
 return {image,x:x1,y:y1,w:x2-x1+1,h:y2-y1+1};
}
function mannequin(c,bust,front,x,y,index,active){
 // Brass mushroom stand on the bench, with a tiny numbered nameplate.
 rect(c,x-9,y,18,3,'#3a372c');rect(c,x-8,y,16,1,'#d4b480');rect(c,x-6,y+1,12,1,'#a78953');rect(c,x-2,y-6,4,6,'#b59a65');rect(c,x-1,y-6,1,6,'#e2c38a');
 if(bust){const base=front||bust,scale=Math.min(34/base.h,30/base.w);const w=Math.max(1,Math.round(bust.w*scale)),h=Math.max(1,Math.round(bust.h*scale));c.drawImage(bust.image,bust.x,bust.y,bust.w,bust.h,Math.round(x+(bust.x-45)*scale),Math.round(y-4+(bust.y-base.y-base.h)*scale),w,h);}
 rect(c,x-7,y+3,14,6,active?'#8e7043':'#464b39');rect(c,x-6,y+3,12,1,active?'#f3d08a':'#87866b');
}
// The wings are a 2-pose pixel cluster, not an alpha-heavy blur or particle emitter.
function wing(c,x,y,mirror,fold){
 c.save();c.translate(x,y);c.scale(mirror,1);
 // Dragonfly-like leaf silhouette, a second lower lobe and one continuous vein.
 const rows=fold?['.....aaa...','....abcba..','...abccba..','..abccba...','.abbcca....','abcbba.....','aabbba.....','.abbaa.....','..aaa......']:['.......aaaa.','.....aabbbba','...aabcccbba','..abccdcbba.','.abcccbbaa..','abbbbaaa....','abcba.......','abccba......','.abbaa......','..aaa.......'];
 const colors={a:'#456f68',b:'#86c5b4',c:'#c3e4c7',d:'#e8f4d6'};
 rows.forEach((row,j)=>[...row].forEach((v,i)=>{if(colors[v])rect(c,i-1,j-7,1,1,colors[v]);}));c.restore();
}
export function hemming(c,x,y,time=0,face=1,working=false,moving=false,view="front"){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(face,1);
 const fold=Math.sin(time*16)>0,blink=Math.floor(time*4)%31===30;
 if(view!=="rear"){wing(c,-5,-14,-1,fold);wing(c,5,-14,1,fold);}
 // Fitted deep-teal apron with two straps, brass scissors and a thread satchel.
 rect(c,-4,-11,8,9,ink);rect(c,-3,-10,6,8,'#55735b');
 if(view==='rear'){pixelLine(c,-3,-10,2,-4,'#bd9c67');pixelLine(c,2,-10,-3,-4,'#bd9c67');}else{rect(c,-3,-9,1,5,'#bd9c67');rect(c,2,-9,1,5,'#bd9c67');}
 rect(c,-3,-7,6,6,'#305f5c');rect(c,-2,-6,4,5,'#498d7d');rect(c,-2,-6,1,4,'#7ba798');if(view==='rear'){rect(c,-2,-8,4,2,'#55735b');rect(c,-1,-6,2,3,'#355f57');}
 rect(c,-3,-3,6,1,'#b59a6e');rect(c,0,-4,3,3,'#8c5840');rect(c,1,-3,2,1,'#d8bc81');
 rect(c,-4,-1,3,3,ink);rect(c,1,-1,3,3,ink);rect(c,-3,0,2,1,'#c09860');rect(c,2,0,2,1,'#c09860');
 // Rounded moss-green face, pointed side-ears, softly shaded cheeks.
 rect(c,-4,-22,8,1,ink);rect(c,-6,-21,12,8,ink);rect(c,-4,-13,8,2,ink);rect(c,-2,-11,4,1,ink);
 rect(c,-5,-20,10,7,'#73905b');rect(c,-4,-20,8,5,'#a9bc78');rect(c,-3,-19,5,2,'#c1ce8f');
 rect(c,-9,-20,4,3,ink);rect(c,-7,-18,2,4,ink);rect(c,-8,-19,3,1,'#89a673');rect(c,-7,-18,2,2,'#b6bd84');rect(c,-6,-17,1,1,'#936f63');
 rect(c,5,-20,4,3,ink);rect(c,5,-17,2,3,ink);rect(c,5,-19,3,1,'#b4c58c');rect(c,5,-18,2,2,'#97af78');
 rect(c,-4,-15,8,2,'#8da56c');rect(c,-3,-13,6,1,'#a9bc78');
 if(view==='rear'){
  // Moss-green nape under the existing felt cap, no eyes, nose or mouth.
  rect(c,-5,-20,10,4,'#73905b');rect(c,-4,-20,7,4,'#97ac72');rect(c,-3,-19,4,2,'#b4c589');
  rect(c,-4,-16,8,2,'#667e55');rect(c,-3,-14,6,2,'#88a269');rect(c,-2,-12,4,1,'#506e50');
 }else{
 rect(c,-3,-18,2,1,'#56694b');rect(c,2,-18,2,1,'#56694b');
 if(blink){rect(c,-3,-16,2,1,'#42533c');rect(c,2,-16,2,1,'#42533c');}
 else{rect(c,-3,-17,2,2,'#e2d7ac');rect(c,2,-17,2,2,'#e2d7ac');rect(c,-2,-17,1,2,'#2a4236');rect(c,3,-17,1,2,'#2a4236');}
 rect(c,0,-16,4,2,'#73905b');rect(c,0,-16,3,1,'#b9c889');rect(c,3,-15,1,1,'#596f4c');
 rect(c,-1,-13,3,1,'#3f624b');rect(c,-3,-14,1,1,'#c4a07a');rect(c,3,-14,1,1,'#c4a07a');
 if(view==='side'){rect(c,-4,-19,5,5,'#88a269');rect(c,-3,-19,3,2,'#a9bc78');rect(c,-4,-14,4,1,'#73905b');rect(c,-1,-13,3,1,'#3f624b');}
 }
 // Slightly crooked rust felt cap with brass pin and a diagonal seam.
 rect(c,-6,-23,12,2,ink);rect(c,-4,-25,8,3,ink);rect(c,-2,-27,5,3,ink);
 rect(c,-3,-25,7,2,'#9b6246');rect(c,-1,-26,3,1,'#c38963');rect(c,-5,-23,10,1,'#c38b60');rect(c,3,-24,1,2,'#ead18e');
 // Bent stabilizing arm and independently articulated needle hand. Both
 // stay attached to the shoulder while the needle makes its pull-through.
 const helperX=working?2:-5,helperY=working?-6:-8;
 pixelLine(c,-4,-10,helperX,helperY,ink);pixelLine(c,-3,-10,helperX+1,helperY,'#719369');
 rect(c,helperX,helperY,2,2,'#b6c98b');
 const hand=stitchHand(time,working),ax=Math.round(hand.x),ay=Math.round(hand.y);
 pixelLine(c,4,-10,5,-6,ink);pixelLine(c,5,-6,ax,ay,ink);pixelLine(c,5,-7,ax,ay-1,'#789667');
 rect(c,ax-1,ay-1,3,3,'#a9bc78');rect(c,ax-1,ay-1,1,1,'#d4dda4');
 // Needle is angled into the cloth; the bright tip stays attached to the
 // moving fingers. A tiny violet eye threads the luminous silk.
 pixelLine(c,ax+1,ay,ax+4,ay-3,'#b6c3c8');rect(c,ax+4,ay-3,1,1,'#eef5eb');rect(c,ax+1,ay,1,1,'#d79eff');
 if(moving){rect(c,-3,0,3,1,'#c09860');rect(c,1,-2,3,1,'#d6b783');}
 if(view==='rear'){wing(c,-3,-12,-1,fold);wing(c,3,-12,1,fold);rect(c,-2,-12,4,3,'#37665b');rect(c,-1,-12,2,2,'#86c5b4');}
 c.restore();
}
export function drawHemmingPortrait(canvas,time=0){
 if(!canvas)return;const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);c.imageSmoothingEnabled=false;
 c.fillStyle='#162e2b';c.fillRect(0,0,canvas.width,canvas.height);
 c.save();c.translate(Math.round(canvas.width/2),Math.round(canvas.height*.75));const scale=Math.max(1,Math.floor(Math.min(canvas.width/30,canvas.height/33)));c.scale(scale,scale);hemming(c,0,0,time,1,true);c.restore();
}
export function drawOutfitKeeper(room,owner,viewer,time=0,interactLabel='E / Y'){
 if(!owner)return;const views=outfitViews(owner),xs=placements(views.length);
 let state=cached.get(owner);
 if(!state){const target=Math.max(0,views.findIndex(v=>v.index===(owner.activeOutfit||0))),x=xs[target]+17,y=ART_Y-39;state={busts:new Map(),target,x,y,depth:-1,from:{x,y,depth:-1},when:time,start:time,visit:0,trail:[],spark:0,nextParticle:time,scan:-Infinity,visualRevision:owner.outfitVisualRevision||0,active:owner.activeOutfit||0};cached.set(owner,state);}
 let priority=-1;
 if(time<state.scan)state.scan=-Infinity;
 if(time-state.scan>=.15){
  const initial=!Number.isFinite(state.scan);state.scan=time;
  for(const v of views){const k=signature(v)+'|'+(owner.appearance?.heightLevel||'3'),old=state.busts.get(v.index);
   if(old?.signature!==k){state.busts.set(v.index,{signature:k,frames:new Map([[0,blankBust(v,owner)]])});if(!initial)priority=views.findIndex(x=>x.index===v.index);}
  }
  for(const k of state.busts.keys())if(!views.some(v=>v.index===k))state.busts.delete(k);
 }
 const revision=owner.outfitVisualRevision||0,active=owner.activeOutfit||0;
 if(revision!==state.visualRevision||active!==state.active){const changed=active!==state.active?active:(owner.outfitVisualIndex??active),i=views.findIndex(v=>v.index===changed);if(i>=0)priority=i;state.visualRevision=revision;state.active=active;}
 const pose=advanceFlight(state,xs,time,priority);
  const near=nearOutfitKeeper(viewer),x=ART_X,y=ART_Y;
 // Whole-station scaling uses a native raster and nearest-neighbour draw,
 // avoiding fractional rectangle antialiasing on the 320x240 room floor.
 if(!state.surface){state.surface=document.createElement('canvas');state.surface.width=ART_W;state.surface.height=ART_H;}
 const c=state.surface.getContext('2d');c.clearRect(0,0,ART_W,ART_H);c.save();c.translate(-ART_LEFT,-ART_TOP);
 c.save();c.imageSmoothingEnabled=false;
 // The same slim ledge, but keep its profile clean: no stray spool or label.
 rect(c,x-45,y+2,90,2,'#27392e');rect(c,x-44,y-5,88,7,'#4b352d');
 rect(c,x-43,y-5,86,4,'#a37b53');rect(c,x-43,y-5,86,1,'#dcc195');
 rect(c,x-36,y-4,72,3,'#4f7869');rect(c,x-36,y-4,72,1,'#7ea291');
 rect(c,x-43,y,86,2,'#755239');rect(c,x-42,y,84,1,'#b58b5e');
 rect(c,x+36,y-5,5,3,'#937193');rect(c,x+36,y-5,5,1,'#ccadbd');
 const drawFairy=()=>{
  // The needle threads toward the garment, not a disconnected screen effect.
  if(pose.working)magicThread(c,pose.x,pose.y,pose.face,time,xs[state.target]-pose.face*2,y-27);
  hemming(c,pose.x,pose.y,time,pose.face,pose.working||pose.turning,pose.moving,pose.view);
 };
 // The same scene-depth plane applies to wings, hands, needle, silk and dust.
 // Rear passes are under all adjacent dress forms; front passes are above.
 pixieTrail(c,state.trail,time,true);if(pose.depth<0)drawFairy();
 views.forEach((v,i)=>{
  const record=state.busts.get(v.index),direction=i===state.target?pose.direction:0;
  if(record&&!record.frames.has(direction))record.frames.set(direction,blankBust(v,owner,direction));
  mannequin(c,record?.frames.get(direction),record?.frames.get(0),xs[i],y-6,v.index,v.index===active);
 });
 pixieTrail(c,state.trail,time,false);if(pose.depth>=0)drawFairy();
 c.restore();c.restore();
 room.save();room.imageSmoothingEnabled=false;
 const scale=OUTFIT_BENCH.scale,dx=Math.round(OUTFIT_BENCH.x+(ART_LEFT-ART_X)*scale),dy=Math.round(OUTFIT_BENCH.y+(ART_TOP-ART_Y)*scale);
 room.drawImage(state.surface,dx,dy,Math.round(ART_W*scale),Math.round(ART_H*scale));
 // Native 3x5 digits at the destination scale remain readable after the
 // station reduction, unlike downsampled canvas-font glyphs.
 const digits=[['.#.','##.','.#.','.#.','###'],['###','..#','###','#..','###'],['###','..#','###','..#','###']];
 views.forEach((v,i)=>digits[v.index].forEach((row,j)=>[...row].forEach((v2,k)=>{if(v2==='#')rect(room,Math.round(OUTFIT_BENCH.x+(xs[i]-ART_X)*scale)-1+k,OUTFIT_BENCH.y-1+j,1,1,v.index===active?'#fff2be':'#c6c5a5');})));
 // Keep the interaction hint full-size and present only when close.
 if(near){const x=OUTFIT_BENCH.x,y=OUTFIT_BENCH.y;rect(room,x-24,y+4,48,8,'#e9cb86');room.fillStyle='#243d34';room.font='bold 6px monospace';room.textAlign='center';room.fillText(interactLabel+'  OUTFITS',x,y+10);}
 room.restore();
}
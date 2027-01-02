// Real Wildbound Gloamwhisker rat rig, with realm palette and mouth anchor.
// No simplified stand-in mesh or procedural silhouette; shared editable
// native clips, joints, articulated paws and tail remain authoritative.
import {gloamwhiskerMotion,drawGloamwhisker} from './gloamwhisker-motion.mjs';
import {poseAt} from './player-motion.mjs';
import {facingIndex,projectPoint} from './actor-projection.mjs';
import {drawItem} from './item-art.mjs';
import {lootScavengerHoles} from './loot-scavengers.mjs';
const VOID_PALETTE=Object.freeze({body:'#363047',shade:'#211c31',light:'#665475',outline:'#1a1427',ear:'#9471b6',tail:'#776291',eye:'#e3a0ff'});
const REVEALED_PALETTE=Object.freeze({body:'#755343',shade:'#47323a',light:'#b38968',outline:'#342936',ear:'#ac7791',tail:'#aa8190',eye:'#d89df3'});
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
function pixelDisc(c,x,y,rx,ry,color){for(let v=-ry;v<=ry;v++){const r=Math.floor(rx*Math.sqrt(Math.max(0,1-v*v/(ry*ry))));rect(c,x-r,y+v,r*2+1,1,color);}}
export function drawLootScavengerRat(c,rat,time){
 if(!(rat.alpha>0))return false;
 const palette=rat.voidRealm?VOID_PALETTE:REVEALED_PALETTE;
 const model={...gloamwhiskerMotion,palette:{...gloamwhiskerMotion.palette,...palette}};
 const clipName=rat.moving?'scurry':'idle',clip=model.clips[clipName]||model.clips.idle;
 const step=time*clip.fps+rat.seed,actor={...rat,animationAction:clipName,moving:rat.moving,startled:rat.scared,step};
 const pose=poseAt(model,clipName,step),direction=facingIndex(rat.faceX,rat.faceY),nose=projectPoint(pose.nose,direction);
 c.save();c.globalAlpha*=rat.alpha;c.translate(Math.round(rat.x),Math.round(rat.y));
 // Ordinary burrow emergence is a small grounded transition; the Void
 // animals run behind scenery instead of sinking into the earth.
 if(rat.burrowing){c.translate(0,(1-rat.alpha)*4);c.scale(1,.6+rat.alpha*.4);}
 pixelDisc(c,0,1,7,2,'#140d205e');
 for(const eye of direction===2?['eyeL']:direction===6?['eyeR']:direction<3||direction>5?['eyeL','eyeR']:[]){const e=projectPoint(pose[eye],direction);pixelDisc(c,e.x,e.y,2,1,'#b15ceb44');}
 const paintMouth=()=>{pixelDisc(c,nose.x,nose.y+2,4,2,'#b181e45c');if(rat.item.type==='gold'){rect(c,nose.x-2,nose.y+1,5,3,'#8e6538');rect(c,nose.x-1,nose.y,3,3,'#f4ca6c');rect(c,nose.x-1,nose.y,1,1,'#fff2ba');}else drawItem(c,rat.item.type,nose.x,nose.y+2,9);rect(c,nose.x,nose.y-3,1,1,'#eee1ff');};
 const showMouth=direction<3||direction>5;if(rat.item&&!showMouth)paintMouth();
 drawGloamwhisker(c,actor,time,model,pose);
 if(rat.item&&showMouth){
  // The nose is real rig-space. When facing away the existing head/shoulder
  // occlusion hides most of the carried item, rather than positioning it at
  // an unrelated screen-fixed offset.
  paintMouth();
 }
 c.restore();return true;
}
export function drawLootScavengerHoles(c,g,visible,viewIds){for(const hole of lootScavengerHoles(g,visible,viewIds)){
 const x=hole.x,y=hole.y,pulse=Math.sin((g.time||0)*4+hole.seed*12),active=hole.phase==='approach'||hole.phase==='carry'||hole.phase==='flee';
 pixelDisc(c,x,y+2,7,3,'#21182c6f');pixelDisc(c,x,y,6,3,'#655347');pixelDisc(c,x,y,5,2,'#271a32');pixelDisc(c,x,y,3,1,'#110e1c');
 rect(c,x-4,y-2,2,1,'#ac87b5');rect(c,x+3,y+1,2,1,'#936d9f');if(active&&pulse>.25)rect(c,x-1,y-2,1,1,'#e6bbff');
}}
export function drawScavengerLootTwinkle(c,x,y,time,id=0,alpha=1){
 c.save();c.globalAlpha*=alpha;const base=Number(id)||0;
 for(let i=0;i<4;i++){const phase=time*1.1+i*1.57+(base%19)*.19,a=phase*1.7,r=6+Math.sin(phase)*3,qx=x+Math.cos(a)*r,qy=y-6+Math.sin(a)*r*.68;
  if(Math.sin(phase*3)>.04){rect(c,qx,qy,1,1,'#c98bf6');if(Math.sin(phase*3)>.75){rect(c,qx-1,qy,3,1,'#b47fe2');rect(c,qx,qy-1,1,3,'#b47fe2');rect(c,qx,qy,1,1,'#f4d8ff');}}
 }
 c.restore();
}

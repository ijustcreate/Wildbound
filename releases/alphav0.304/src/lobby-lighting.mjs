import {paintAmbientContact} from './ambient-occlusion.mjs';
import {playerPose,projectPoint,facingIndex} from './player-motion.mjs';
import {LOBBY_FLOOR} from './lobby-geometry.mjs';

export function lobbyFootContacts(actor,time,size=86){
  if((actor.jumpHeight||0)>.5||actor.wingHover)return [];
  const pose=playerPose(actor,time),d=facingIndex(actor.faceX,actor.faceY),scale=size/48;
  const low=Math.min(pose.footL[2],pose.footR[2]);
  return ['footL','footR'].filter(id=>pose[id][2]<=low+1).map(id=>{
    const foot=projectPoint(pose[id],d);
    return {x:actor.x+foot.x*scale,y:actor.y-(actor.groundHeight||0)+(foot.y+1)*scale};
  });
}
export function drawLobbyActorShadow(c,actor,animator,time,size,surfaceHeight=0){
  const separation=Math.max(0,(actor.jumpHeight||0)+(actor.groundHeight||0)-surfaceHeight);
  const contact={y:actor.y-surfaceHeight+1,separation};
  if(!surfaceHeight){
    contact.projectShadow=projectLobbyShadow;
    contact.nearSide=actor.x+size*1.6+separation>=LOBBY_FLOOR.right;
  }
  animator.drawPlayerShadow(c,{...actor,kind:'player'},time,size,contact);
}

// The lobby light casts toward the lower right. Fold the portion beyond
// the east seam onto the narrow visible stone face, using the same pose mask.
function projectLobbyShadow(c,paint){
  const {left,right,top,bottom}=LOBBY_FLOOR;
  c.save();
  c.beginPath();c.rect(left,top,right-left,bottom-top);c.clip();
  paint();
  c.restore();
  if(!this.nearSide)return;
  const faceWidth=12; // 14px cutaway minus the outer stone border.
  const run=.73*Math.cos(35*Math.PI/180);
  const rise=(1+.73*Math.sin(35*Math.PI/180))/run;
  c.save();
  c.beginPath();c.rect(right,top,faceWidth,bottom-top);c.clip();
  c.translate(right,0);
  c.transform(faceWidth/(36*run),-rise,0,1,0,0);
  c.translate(-right,0);
  paint();
  c.restore();
}

/** A cool, steady wash from ceiling-mounted fluorescent fixtures. */
export function drawLobbyCeilingWash(c,{left=0,top=70,right=1024,bottom=590}={}){
  c.save();
  for(const x of [176,400,624,848]){
    const width=Math.min(190,(right-left)*.22),light=c.createLinearGradient(x-width/2,0,x+width/2,0);
    light.addColorStop(0,'rgba(191,220,222,0)');
    light.addColorStop(.5,'rgba(191,220,222,.075)');
    light.addColorStop(1,'rgba(191,220,222,0)');
    c.fillStyle=light;c.fillRect(Math.max(left,x-width/2),top,Math.min(width,right-left),bottom-top);
  }
  const ambient=c.createRadialGradient((left+right)/2,(top+bottom)/2,30,(left+right)/2,(top+bottom)/2,(right-left)*.58);
  ambient.addColorStop(0,'rgba(194,219,218,.065)');ambient.addColorStop(1,'rgba(194,219,218,0)');
  c.fillStyle=ambient;c.fillRect(left,top,right-left,bottom-top);c.restore();
}

/** Compact, slightly skewed cast shadow under an object in the top-lit room. */
export function drawLobbyCastShadow(c,x,y,width,depth=14){
  paintAmbientContact(c,{x,y,rx:width*.5+8,ry:depth*.7+5,material:'stone',box:true,opacity:.8});
  const half=width/2;
  c.save();c.translate(x+2,y+3);
  const falloff=c.createLinearGradient(0,0,0,depth+5);
  falloff.addColorStop(0,'rgba(12,20,22,.25)');falloff.addColorStop(.68,'rgba(12,20,22,.15)');falloff.addColorStop(1,'rgba(12,20,22,0)');
  c.fillStyle=falloff;c.beginPath();
  c.moveTo(-half*.8,0);c.lineTo(-half*.57,depth*.54);c.lineTo(-half*.25,depth);c.lineTo(half*.68,depth*.83);
  c.lineTo(half,depth*.18);c.lineTo(half*.79,0);c.closePath();c.fill();
  c.fillStyle='rgba(9,16,18,.18)';c.beginPath();
  c.moveTo(-half*.5,0);c.lineTo(-half*.37,depth*.24);c.lineTo(half*.44,depth*.23);c.lineTo(half*.55,0);c.closePath();c.fill();
  c.restore();
}

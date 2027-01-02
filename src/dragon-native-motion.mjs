import {poseAt} from './player-motion.mjs';
import {DRAGON_ATTACKS,dragonBreathMove} from './dragon-attack-profiles.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function dragonMotionAction(a,model){
 if(a.hp<=0||a.dead||a.state==='death')return 'death';
 if(a.animationAction&&(Number.isFinite(a.playerFrame)||Number.isFinite(a.poseTime)||a.rigOverride||a.layerPreview))return a.animationAction==='attack'?'breath':a.animationAction;
 if(a.state==='snared')return 'snared';const n=a.dragonAttack;
 if(n){if(n.move==='tail')return 'tailSwipe';if(dragonBreathMove(n.move))return 'breath';return 'attack';}
 if(a.flash>0||a.hit>0)return 'hurt';
 if(a.fireAction&&a.state==='breath')return 'breath';if(a.fireAction&&a.state==='tailSwipe')return 'tailSwipe';
 if((a.jumpHeight||0)>2||['takeoff','flight','descend'].includes(a.dragonFlight?.phase))return 'fly';
 if(a.dragonFlight?.phase==='land')return 'idle';
 if(a.animationAction&&model.clips[a.animationAction])return a.animationAction==='attack'?'breath':a.animationAction;
 return a.moving?(a.movementGait==='walk'||a.walking?'walk':'run'):'idle';
}
export function dragonMotionFrame(a,time,model,action){
 const clip=model.clips[action]||model.clips.idle,n=a.dragonAttack,quant=f=>Math.round(f*(clip.fps<10?2:1))/(clip.fps<10?2:1);
 if(n){const p=DRAGON_ATTACKS[n.move],t=clamp(1-n.timer/Math.max(.001,n.duration));if(n.phase==='windup')return quant(t*(clip.length-1)*.43);if(n.phase==='active')return quant((.43+t*.36)*(clip.length-1));return quant((.79+t*.21)*(clip.length-1));}
 if(action==='fly')return quant(time*clip.fps+(a.id||0)*.31);
 if(['walk','run'].includes(action)&&Number.isFinite(a.step))return quant(a.step/.13*(clip.length/(action==='walk'?48:72)));
 if(action==='idle'&&a.dragonFlight?.phase==='land')return 0;
 if(action==='idle'||action==='snared')return quant(time*clip.fps+(a.id||0)*.73);
 return null;
}
// Runtime secondary joints extend the immutable donor skeleton rather than
// changing saved rig keys. Ground paws stay on their original animation track;
// forward knees and rear hocks give true digitigrade anatomy in all variants.
function articulateDragon(pose,actor,time){
 const p={...pose},air=clamp((actor.jumpHeight||0)/54),fly=actor.animationAction==='fly'||actor.dragonFlight?.phase==='flight',tuck=Math.max(air,fly?1:0);
 for(const side of ['L','R']){
  const hip=p['hip'+side],knee=p['knee'+side],rear=p['rearPaw'+side],shoulder=p['shoulder'+side],elbow=p['elbow'+side],front=p['frontPaw'+side];
  const frontTucked=[front[0],Math.max(front[1],shoulder[1]-2.0),Math.max(front[2],shoulder[2]-11.2)];
  p['frontPaw'+side]=mix(front,frontTucked,tuck);
  p['elbow'+side]=mix(elbow,[elbow[0],Math.max(elbow[1],shoulder[1]-3.6),Math.max(elbow[2],shoulder[2]-5.4)],tuck);
  const hind=[rear[0],Math.max(rear[1],hip[1]-2.2),Math.max(rear[2],hip[2]-10.6)];p['rearPaw'+side]=mix(rear,hind,tuck);
  const newKnee=[knee[0],hip[1]+3.7+(knee[1]-hip[1]+4.2)*.60,knee[2]+.6];p['knee'+side]=mix(newKnee,[newKnee[0],hip[1]+3.4,Math.max(newKnee[2],hip[2]-5.9)],tuck);
  const foot=p['rearPaw'+side],h=mix(p['knee'+side],foot,.60);h[1]-=2.8;h[2]+=.6;p['rearHock'+side]=h;
 }
 // One full extra tapering tail section, moving on the last segment's
 // tangent, with a separate two-joint sagittal fin. Gentle lag follows
 // wing/stride/attack motion; dead poses have no ongoing animation.
 const tip=p.tailTip,prev=p.tailMid,v=tip.map((x,i)=>x-prev[i]),len=Math.hypot(...v)||1,live=actor.hp>0&&!actor.dead&&!['death','dead'].includes(actor.state),phase=v[0]*.41+v[1]*.19+v[2]*.33,lag=live?Math.sin(phase)*.8:0,lagZ=live?Math.cos(phase*.85)*.55:0;
 p.tailEnd=tip.map((x,i)=>x+v[i]/len*10+(i===0?lag:i===2?lagZ:0));
 p.tailFinRoot=mix(tip,p.tailEnd,.10);
 p.tailFinJoint=mix(tip,p.tailEnd,.60);p.tailFinJoint[0]+=lag*.8;p.tailFinJoint[2]+=3.8;
 p.tailFinTip=mix(tip,p.tailEnd,.88);p.tailFinTip[0]+=lag*1.25;p.tailFinTip[2]+=6.1+lagZ*.4;
 return p;
}
export function dragonRenderPose(model,base,actor,time){
 const n=actor.dragonAttack,f=actor.dragonFlight,air=Math.round(clamp((actor.jumpHeight||0)/54)*8)/8;
 if(actor.hp<=0||actor.dead)return articulateDragon(base,actor,time);
 let pose=base;
 if(n&&['swipe','bite'].includes(n.move)){
  // Reuse the original resting rig anatomically; only the attacking chain
  // and neck receive authored pose deltas. Planted hind paws never slide.
  pose=poseAt(model,'idle',0);const t=Math.round(clamp(1-n.timer/Math.max(.001,n.duration))*7)/7;
  const prep=n.phase==='windup'?ease(t):n.phase==='active'?1-ease(t/.27):0,hit=n.phase==='active'?ease(t/.28)*(1-ease((t-.74)/.26)):0;
  const add=(names,x,y,z)=>{for(const name of names)if(pose[name]){pose[name][0]+=x;pose[name][1]+=y;pose[name][2]+=z;}};
  if(n.move==='swipe'){
   const side=(actor.dragonControlCombo||actor.dragonCombo||1)%2?'R':'L',sign=side==='R'?1:-1;
   add(['shoulder'+side],sign*prep*.5,hit*2,hit*1.5);add(['elbow'+side],sign*(prep*3-hit*3),hit*8,prep*4+hit*3);add(['frontPaw'+side],sign*(prep*7-hit*13),hit*17,prep*12+hit*5);
   add(['neck','head','snout','jaw','eyeL','eyeR','hornL','hornR','hornTipL','hornTipR'],-sign*hit*1.6,hit*3,-prep*.5);
  }else{
   add(['neck'],0,hit*4,prep*1.6-hit*1.2);add(['head','snout','jaw','eyeL','eyeR','hornL','hornR','hornTipL','hornTipR'],0,hit*12,prep*3-hit*4);add(['jaw'],0,prep*1.5,-prep*7-hit*1.5);
  }
 }
 if(air>0&&n&&dragonBreathMove(n.move)){
  // The original flying donor still owns legs and wing flap; move the
  // breathing neck/head chain with the animated thorax to avoid disjoint art.
  const fly=poseAt(model,'fly',Math.round(time*model.clips.fly.fps+(actor.id||0)*.31)),chest=pose.chest,shift=fly.chest.map((v,i)=>(v-chest[i])*ease(air));
  const headParts=new Set(['neck','head','snout','jaw','eyeL','eyeR','hornL','hornR','hornTipL','hornTipR']);
  pose=Object.fromEntries(Object.entries(pose).map(([k,v])=>[k,headParts.has(k)?v.map((q,i)=>q+shift[i]):fly[k]?mix(v,fly[k],ease(air)):v]));
 }else if(!n&&f&&['takeoff','descend'].includes(f.phase)){
  const ground=poseAt(model,'idle',0);pose=Object.fromEntries(Object.entries(pose).map(([k,v])=>[k,ground[k]?mix(ground[k],v,ease(air)):v]));
 }else if(!n&&f?.phase==='land'){
  const compression=Math.sin(Math.PI*clamp(1-(f.landTime||0)/.26));pose=Object.fromEntries(Object.entries(pose).map(([k,v])=>[k,[v[0],v[1],v[2]-(k.includes('Paw')?0:compression*2.6)]]));
 }
 return articulateDragon(pose,actor,time);
}

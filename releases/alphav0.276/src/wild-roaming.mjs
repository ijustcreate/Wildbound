import {tickWildDrink,cancelWildDrink} from './wild-drinking.mjs';
import {avoidRivals} from './monster-factions.mjs';
// Distances are world units, pace is a fraction of the actor's normal speed.
// Only decide on new bearings at the end of a rest, never on every tick.
export const wildRoutines={
 patrol:['skeleton skeleton_deckhand skeleton_unarmed',72,.42,2.6],
 sentry:['skeleton_wizard frost_skeleton_mage',32,.28,4.1],
 shamble:['zombie',46,.28,2.1],
 pack:['wolf',85,.49,2.3],
 stalk:['tiger white_lion',67,.31,3.6],
 forage:['boar monkey cave_monster',49,.43,2],
 scuttle:['beetle spider baby_spider tarantula crab imp scorpion',35,.65,2.4],
 glide:['ghost water_elemental arcane_eye bat enchanted_book watcher evil_hand',56,.38,.85],
 slither:['snake anaconda crocodile',54,.32,3.1],
 ooze:['slime spore',25,.35,2],
 lumber:['forest_golem crystal_golem golem',36,.31,4.2],
 lookout:['spider_egg vine carnivorous_flower eye_tentacle',0,0,3.2],
 shore:['shore_goblin bullywug',42,.34,2.6],
};
export const routineByKind=Object.fromEntries(Object.entries(wildRoutines).flatMap(([id,[names]])=>names.split(' ').map(k=>[k,id])));
const states=new WeakMap();
function seedFor(value){
 let h=2166136261;
 for(const ch of String(value))h=Math.imul(h^ch.charCodeAt(0),16777619);
 return h>>>0;
}
function roll(s){
 s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;
 return s.seed/4294967296;
}
export function stopWildRoam(e){
 cancelWildDrink(e);
 if(!states.delete(e))return;
 e.moving=false;delete e.animationAction;delete e.poseTime;
 e.state='hunt';
}
function pause(e,s){
 s.walk=false;s.wait=s.rest*(.68+roll(s)*.72);
 e.moving=false;
 if(['shore_goblin','bullywug'].includes(e.kind))e.animationAction='idle';
}
export function tickWildRoam(g,e,dt,def,unsafe,surfaceAt){
 if(tickWildDrink(g,e,dt,{unsafe,surfaceAt}))return;
 let s=states.get(e);
 if(!s){
  s={seed:seedFor(e.wildSpawnKey||e.id),walk:false};
  s.wait=.15+roll(s)*2.2;states.set(e,s);
  e.moving=false;e.state='idle';
  delete e.animationAction;delete e.playerFrame;delete e.poseTime;
 }
 if(e.rooted>0||def?.behaviors?.roam===false){e.moving=false;s.walk=false;return;}
 if(!s.walk){
  s.wait-=dt;if(s.wait>0)return;
  const cfg=def?.wildRoam;
  const type=Object.hasOwn(wildRoutines,cfg?.routine)?cfg.routine:routineByKind[e.kind]||'patrol';
  const [,radius,pace,rest]=wildRoutines[type];
  const range=radius*Math.min(1.6,Math.max(.2,Number(cfg?.range)||1));
  s.rest=rest*Math.min(4,Math.max(.3,Number(cfg?.rest)||1));
  s.speed=e.speed*pace*Math.min(2,Math.max(.25,Number(cfg?.pace)||1));
  let angle=roll(s)*Math.PI*2;
  if(!range||!(s.speed>0)){
   e.faceX=Math.cos(angle);e.faceY=Math.sin(angle);pause(e,s);return;
  }
  if(type==='pack'&&e.wildWolfPackSize){
   // Pack mates translate their own den offsets along a shared bearing.
   s.packSeed??=seedFor(e.group);
   angle=s.packSeed*.001+Math.floor(g.trainTest.time/7)*2.4+roll(s)*.32;
  }else if(type==='glide')angle=s.angle=(s.angle??angle)+1.1;
  else if(e.kind==='crab')angle=(roll(s)<.5?0:Math.PI)+.38*(roll(s)-.5);
  const stride=range*(.52+.48*roll(s));
  s.x=e.homeX+Math.cos(angle)*stride;s.y=e.homeY+Math.sin(angle)*stride;
  if(unsafe?.(g.trainTest,s.x,s.y,e.wildSpawnKey)){pause(e,s);return;}
  // Nearby legs advance at up to 24 Hz and distant ones at 10 Hz.
  // Keep steps within one collision subdivision and stagger each start.
  const nearby=g.players?.some(p=>p.hp>0&&(p.x-e.x)**2+(p.y-e.y)**2<360**2);
  s.interval=Math.min(nearby?1/24:.1,2.8/s.speed);
  s.clock=roll(s)*s.interval;s.type=type;
  s.walk=true;s.age=0;s.stuck=0;s.remaining=Math.min(9,2*range/s.speed+1);
 }
 s.clock+=dt;
 if(s.clock<s.interval)return;
 dt=Math.min(s.clock,.12);s.clock=0;
 const dx=s.x-e.x,dy=s.y-e.y,d=Math.hypot(dx,dy);
 if(d<2||(s.remaining-=dt)<=0){pause(e,s);return;}
 s.age+=dt;
 const rhythm=s.type==='shamble'?.77+.23*Math.sin(s.age*5):
  s.type==='ooze'?.68+.32*Math.cos(s.age*6):1;
 const step=Math.min(d,s.speed*dt*rhythm*Math.min(1,.4+s.age*4,.4+d/9));
 const weave=s.type==='slither'?Math.sin(s.age*4)*.28*Math.min(1,d/14):0;
 const motion=avoidRivals(g,e,(dx-dy*weave)/d*step,(dy+dx*weave)/d*step);
 const moved=g.moveActor(e,motion.x,motion.y);
 // A blocked leg ends in a pause. No route searches or per-frame retries.
 if(moved<step*.12){
  s.stuck+=dt;if(s.stuck>.09)pause(e,s);
  return;
 }
 s.stuck=0;e.faceX=motion.x/step;e.faceY=motion.y/step;e.moving=true;
 if(['shore_goblin','bullywug'].includes(e.kind))e.animationAction='walk';
}

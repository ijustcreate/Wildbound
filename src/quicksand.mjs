import {waterAt} from './environment.mjs';
import {isAstralSteed} from './broom-mount.mjs';
import {WILD_DESERT_QUICKSAND,wildQuicksandRadius} from './wild-desert-quicksand.mjs';
import {TWILIGHT_PYRAMID_RING} from './twilight-pyramid-layout.mjs';
import {buildQuicksandTopology} from './quicksand-surface.mjs';
const sandTopologies=new WeakMap();
export function pullCenter(g,x,y){
 if(g.trainTest?.activeTwilightReality){
  const r=TWILIGHT_PYRAMID_RING,angle=Math.atan2((y-r.y)/((r.outerY+r.innerY)/2),(x-r.x)/((r.outerX+r.innerX)/2));
  return {x:r.x+Math.cos(angle)*(r.outerX+r.innerX)/2,y:r.y+Math.sin(angle)*(r.outerY+r.innerY)/2};
 }
 if(g.trainTest)return WILD_DESERT_QUICKSAND.find(r=>wildQuicksandRadius(r,x,y)<1);
 const terrain=g.terrain;if(!terrain)return null;
 const tx=Math.floor(x/32),ty=Math.floor(y/32);if(tx<0||ty<0||tx>=50||ty>=50)return null;
 let sampled=sandTopologies.get(g);
 if(!sampled||sampled.terrain!==terrain||sampled.seed!==g.seed||sampled.rev!==g.quicksandVisualRevision||sampled.topology.labels[ty*50+tx]<0){
  sampled={terrain,seed:g.seed,rev:g.quicksandVisualRevision,topology:buildQuicksandTopology(terrain)};sandTopologies.set(g,sampled);
 }
 return sampled.topology.patches[sampled.topology.labels[ty*50+tx]];
}
/** Pull is gentle near the rim and sharply stronger inside the basin.
 * Existing movement collision still controls the actual displacement. */
export function quicksandPullRate(depth,normalizedRadius,struggling=false){
 const inner=Math.max(0,Math.min(1,1-normalizedRadius));
 const ramp=inner*inner;
 return (12+Math.max(0,depth)*.9)*(1+3.1*ramp)*(struggling?.22+.48*ramp:1);
}
function tugInward(g,p,depth,struggling,dt){
 if(depth<=0||p.trainRide||p.trainDeck||p.pirateRide||p.vehicleId||p.broomMount||p.wingHover||p.swimming||!g.players?.includes(p)||!g.moveActor)return;
 const center=pullCenter(g,p.x,p.y);if(!center)return;
 const dx=center.x-p.x,dy=center.y-p.y,d=Math.hypot(dx,dy);if(d<=2)return;
 // Gradually stronger inward drift, reduced by actively struggling. moveActor applies the existing 0.32 sand speed and solid collision.
 const radial=center.rx&&center.ry?wildQuicksandRadius(center,p.x,p.y):d/(center.radius||64);
 const step=Math.min(d,dt*quicksandPullRate(depth,radial,struggling));
 const vx=dx/d*step,vy=dy/d*step;
 if(waterAt(g,p.x+vx,p.y+vy)!=='quicksand')return;
 const moving=p.moving,walk=p.walking,stride=p.step;
 g.moveActor(p,vx,vy);p.moving=moving;p.walking=walk;p.step=stride;
}

export const SAND_HEAD_DEPTH=38,MAX_SAND_DEPTH=48;
export const QUICKSAND_LOOT_HIDE_DEPTH=24,QUICKSAND_LOOT_GRACE=1;
/** Loot sinks below the sand surface, but remains interactable for one second. */
export function tickQuicksandLoot(g,dt,eligible=null){
 if(!g.loot?.length||!(dt>0))return false;
 let changed=false;
 for(const loot of [...g.loot]){
  if(loot.quicksandHidden){
   loot.quicksandGrace=Math.max(0,(loot.quicksandGrace??QUICKSAND_LOOT_GRACE)-dt);
   if(loot.quicksandGrace<=0){g.loot=g.loot.filter(item=>item!==loot);changed=true;}
   continue;
  }
  if(eligible&&!eligible(loot.x,loot.y)||waterAt(g,loot.x,loot.y)!=='quicksand')continue;
  loot.quicksandSink=Math.min(QUICKSAND_LOOT_HIDE_DEPTH,(loot.quicksandSink||0)+26*dt);
  if(loot.quicksandSink>=QUICKSAND_LOOT_HIDE_DEPTH){loot.quicksandHidden=true;loot.quicksandGrace=QUICKSAND_LOOT_GRACE;changed=true;}
 }
 return changed;
}
export function tickQuicksand(g,p,input,dt){
 const airborne=p.broomMount&&!isAstralSteed(p)||p.wingHover||(p.jumpHeight||0)>0||(p.groundHeight||0)>0;
 const sand=!p.room&&!airborne&&waterAt(g,p.x,p.y)==='quicksand';
 let depth=p.sink||0;
 if(p.hp<=0||!sand)depth=Math.max(0,depth-60*dt);
 else if(p.jumpHeight>0)depth=Math.max(0,depth-65*dt);
 else if(input.jump&&!p.jumpHeld&&!p.ui&&!p.consumeInput&&!(p.stun>0)&&!(p.rooted>0))depth=Math.max(0,depth-22);
 else{
  const struggling=!p.ui&&!p.consumeInput&&p.moving&&Math.hypot(input.x||0,input.y||0)>.15;
  depth=Math.max(0,Math.min(MAX_SAND_DEPTH,depth+(struggling?-8:5)*dt));
  tugInward(g,p,depth,struggling,dt);
 }
 p.sink=depth;p.quicksandUnder=sand&&depth>=SAND_HEAD_DEPTH&&!(p.jumpHeight>0)&&p.hp>0;
}
export function drawSinking(c,a,draw){
 c.save();c.beginPath();c.rect(a.x-100,a.y-180,200,181);c.clip();
 if(a.sink<MAX_SAND_DEPTH)draw({...a,y:a.y+a.sink});
 c.restore();
 c.save();c.strokeStyle='#78613b88';c.lineWidth=1;c.beginPath();c.ellipse(a.x,a.y,Math.max(4,13-a.sink*.15),3,0,0,Math.PI*2);c.stroke();c.restore();
}

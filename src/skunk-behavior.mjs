import {crowdGrid} from './crowd-grid.mjs';

const PREDATORS=new Set(['fox','forest_fox','fox_kit','arctic_fox','wolf','murk_wolf','werewolf','spider','baby_spider','jumping_spider','tarantula','den_spider']);
const PLAYER_RADIUS=95, PREDATOR_RADIUS=128, HYSTERESIS=24;
const QUERY_RADIUS=PREDATOR_RADIUS+HYSTERESIS;
const active=a=>a&&a.hp>0&&!a.room&&!a.dead&&!a.disconnected&&!a.lobbyDisconnected&&!a.unavailable&&!a.spectator;
const sameGround=(a,b)=>(a.redwoodTier||0)===(b.redwoodTier||0)&&
 (!a.wildSpawnRoom||!b.wildSpawnRoom||a.wildSpawnRoom===b.wildSpawnRoom)&&
 Math.abs((a.groundHeight||0)-(b.groundHeight||0))<12;
const playerOnGround=p=>active(p)&&!p.trainRide&&!p.pirateRide&&!p.brinebellBoat&&!p.broomMount&&!p.wingHover&&!p.swimming;
const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;

function nearestThreat(game,actor,players){
  let best=null,score=Infinity;
  const extra=actor.state==='flee'?HYSTERESIS:0;
  const consider=(other,radius)=>{
    if(!active(other)||actor===other||!sameGround(actor,other))return;
    const d2=dist2(actor,other);
    if(d2>=(radius+extra)**2)return;
    const urgency=d2/(radius*radius);
    if(urgency<score){score=urgency;best=other;}
  };
  for(const p of game.players||players||[])if(playerOnGround(p))consider(p,PLAYER_RADIUS);
  const local=crowdGrid(game)?.near(actor,QUERY_RADIUS,false)||game.enemies||[];
  for(const other of local)if(PREDATORS.has(other.kind)||other.denSpider)consider(other,PREDATOR_RADIUS);
  return best;
}

function moveAway(game,actor,dx,dy,step){
  // Let normal world collisions decide; try two angled alternatives to avoid
  // getting pinned on a tree, rock or wall. Neither aims towards the threat.
  const side=(Number(actor.id)||0)%2?1:-1;
  for(const offset of [0,side*Math.PI/4,-side*Math.PI/4,side*Math.PI*.47,-side*Math.PI*.47]){
    const cos=Math.cos(offset),sin=Math.sin(offset),x=dx*cos-dy*sin,y=dy*cos+dx*sin;
    const beforeX=actor.x,beforeY=actor.y;
    game.moveActor?.(actor,x*step,y*step);
    if(Math.hypot(actor.x-beforeX,actor.y-beforeY)>.01){actor.faceX=x;actor.faceY=y;return true;}
  }
  actor.faceX=dx;actor.faceY=dy;return false;
}

export function tickSkunkActor(game,actor,dt,livingTargets=[]){
  if(actor?.kind!=='skunk'||actor.hp<=0||actor.faction==='ally'||actor.allyOwner!=null||actor.controlledBy!=null)return false;
  // Old saved skunks may carry previously offensive state. Clear that state
  // rather than restoring it or creating damage when a passive skunk wakes.
  actor.faction='neutral';actor.attack=0;actor.damage=0;actor.aggro=false;
  delete actor.skunkSprayPhase;delete actor.skunkSprayTime;delete actor.wildRetaliation;
  delete actor.poseTime;delete actor.returningToWildSpawn;
  const previous=actor.skunkStartleTime||0;
  actor.skunkStartleTime=actor.skunkAttacked?1.1:Math.max(0,previous-dt);
  actor.skunkAttacked=false;
  const target=nearestThreat(game,actor,livingTargets)||
    (actor.skunkStartleTime>0&&Number.isFinite(actor.skunkThreatX)&&Number.isFinite(actor.skunkThreatY)?
      {x:actor.skunkThreatX,y:actor.skunkThreatY}:null);
  if(target){
    let dx=actor.x-target.x,dy=actor.y-target.y,d=Math.hypot(dx,dy);
    if(d<.01){const angle=(Number(actor.id)||0)*2.399963;dx=Math.cos(angle);dy=Math.sin(angle);d=1;}
    const step=Math.max(0,actor.speed||54)*1.25*dt;
    actor.moving=step>0&&moveAway(game,actor,dx/d,dy/d,step);
    actor.walking=false;actor.animationAction=actor.moving?'scurry':'freeze';actor.state='flee';
    return true;
  }
  // After escaping, return slowly toward the original persistent home, not
  // toward another actor. Locomotion is still the cat-derived walk clip.
  if(Number.isFinite(actor.homeX)&&Number.isFinite(actor.homeY)){
    const dx=actor.homeX-actor.x,dy=actor.homeY-actor.y,d=Math.hypot(dx,dy);
    if(d>64){
      actor.moving=moveAway(game,actor,dx/d,dy/d,Math.min(d,Math.max(0,actor.speed||54)*.48*dt));
      actor.walking=actor.moving;actor.animationAction=actor.moving?'amble':'freeze';actor.state='idle';
      return true;
    }
  }
  actor.moving=false;actor.walking=false;actor.animationAction='freeze';actor.state='idle';return true;
}

// Compatibility for saves containing the retired offensive spray. No new
// poison is emitted and any old visual effect disappears without damage.
export function tickSkunkClouds(game){
  for(const actor of game.enemies||[])if(actor.kind==='skunk'&&actor.skunkCloud)actor.skunkCloud=null;
  if(game.effects?.some(fx=>fx.skunkCloud))game.effects=game.effects.filter(fx=>!fx.skunkCloud);
}

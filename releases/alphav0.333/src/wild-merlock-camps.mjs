import {tickBullywugCampSocial,cancelBullywugCampSocial,bullywugBedPoint} from './bullywug-camp-social.mjs';
import {wildNight} from './night-wildlife.mjs';
import {interruptShoreGoblin} from './shore-goblin-state.mjs';
import {avoidRivals} from './monster-factions.mjs';
import {wildLandsGround,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {wildLandsPathAt} from './wild-lands-geography.mjs';

const ring=[[-49,-29],[49,-25],[-45,36],[45,37],[0,-55]];
const scenery=[[-73,0],[73,0],[-26,65],[28,61]];
const roles=['melee','spear','healer','melee','spear'];
const relocatedCamps={
 'north-flotsam':{x:6998,y:674},
 'east-flotsam':{x:15082,y:4980},
 // Move complete authored frogfolk camps clear of both Northwind bridge approaches.
 'bullywug-south':{x:13988,y:-3066},
 'bullywug-west':{x:11974,y:-5440},
};

// Hand-picked stretches of dry beach with open ground between the camp and the shore.
export const MERLOCK_CAMPS=[
 ['north-flotsam',6984,608,2],
 ['west-foam',764,2846,2],
 ['stranded-kelp',1156,5094,3],
 ['silt-spit',1384,7264,4],
 ['emberbank',3998,8534,5],
 ['river-shell',7048,8652,3],
 ['sunfish-bank',10328,8734,4],
 ['last-drift',12198,8610,3],
 ['ray-shore',14298,7484,5],
 ['east-flotsam',15330,4120,2],
 ['bullywug-northwest',12384,-7686,3],
 ['bullywug-north',13904,-7718,3],
 ['bullywug-northeast',15186,-7336,3],
 ['bullywug-east',17154,-4976,3],
 ['bullywug-south',13652,-3206,3],
 ['bullywug-west',12282,-5396,3]
].map(([id,x,y,count],i)=>{
 const key='merlock-camp:'+id;
 const members=ring.slice(0,count).map(([dx,dy],index)=>{
  const post={key:key+':'+index,kind:id.startsWith('bullywug-')?'bullywug':'shore_goblin',role:roles[index],index,x:x+dx,y:y+dy};
  // Older hibernated guards use the relocated default posts when they wake.
  if(relocatedCamps[id])post.layout=`${post.x},${post.y}`;
  return post;
 });
 return {key,biome:'beach',x,y,members,seed:43+i*79,variant:i%3};
});
const byCamp=new Map(MERLOCK_CAMPS.map(camp=>[camp.key,camp]));
const formerCampCenters=new Map(Object.entries(relocatedCamps).map(([id,center])=>['merlock-camp:'+id,center]));
export const merlockCampOf=enemy=>enemy.merlockCampCenter??byCamp.get(enemy.merlockCamp);
export const MERLOCK_CAMP_WAKE=760;
export const MERLOCK_CAMP_AGGRO=204;

export function restoreRelocatedMerlockCamps(g){
 const t=g.trainTest;
 for(const layer of new Set([g,t.alleyActors,t.hollowSurfaceActors,t.wildBiomeRoomActors?.surface,
  t.expeditionRoomActors?.surface,t.expeditionRoomActors?.['twilight:surface']])){
  for(const enemy of layer?.enemies??[]){
   const former=formerCampCenters.get(enemy.merlockCamp);
   if(!former||enemy.faction!=='enemy'||enemy.hp<=0||enemy.controlledBy||enemy.wildSpawnLayout!=null)continue;
   const camp=byCamp.get(enemy.merlockCamp);
   const post=camp.members[enemy.merlockPost];
   if(!post||enemy.wildSpawnKey!==post.key)continue;
   const [dx,dy]=ring[post.index],center=enemy.merlockCampCenter;
   if(enemy.homeX!==former.x+dx||enemy.homeY!==former.y+dy||
      center&&(center.x!==former.x||center.y!==former.y))continue;
   Object.assign(enemy,{x:post.x,y:post.y,homeX:post.x,homeY:post.y,
    merlockCampCenter:{x:camp.x,y:camp.y},wildSpawnLayout:post.layout});
  }
 }
}

export function merlockCampGround(design,camp){
 return [[0,0],...ring,...scenery].every(([dx,dy])=>{
  const x=camp.x+dx,y=camp.y+dy;
  return wildLandsGround(design,x,y)==='beach'&&wildLandsSurfaceAt(design,x,y)==='grass'&&!wildLandsPathAt(x,y);
 });
}

export function strollMerlockCamp(g,enemy,dt){
 // Pick one destination per leg. Never chase a moving point or turn at rest.
 const time=g.trainTest.time+(enemy.merlockPost||0)*2.13,leg=Math.floor(time/5);
 const away=leg%2===0;
 const dx=enemy.homeX+(away?12:0)-enemy.x,dy=enemy.homeY-(away?8:0)-enemy.y;
 const distance=Math.hypot(dx,dy);
 enemy.moving=false;enemy.animationAction='idle';enemy.poseTime=null;
 if(time%5>1.8||distance<1.5||enemy.restLeg===leg)return;
 const step=Math.min(distance,enemy.speed*.26*dt)/distance;
 const motion=avoidRivals(g,enemy,dx*step,dy*step);
 const moved=g.moveActor(enemy,motion.x,motion.y);
 if(!moved){enemy.restLeg=leg;return;}
 enemy.faceX=motion.x/(distance*step);enemy.faceY=motion.y/(distance*step);
 enemy.moving=true;enemy.animationAction='walk';
}

// Cache the camp's live members once per simulation tick, not once per actor.
const watchFrames=new WeakMap();
function nightWatches(g){
 let f=watchFrames.get(g);if(f?.time===g.time&&f.enemies===g.enemies)return f.camps;
 const camps=new Map();
 for(const e of g.enemies||[]){
  if(!e.merlockCamp||e.hp<=0||e.faction!=='enemy'||e.controlledBy)continue;
  const camp=merlockCampOf(e);
  if(!camp)continue;
  let state=camps.get(e.merlockCamp);
  if(!state){state={watcher:e,alert:false};camps.set(e.merlockCamp,state);}
  if((e.merlockPost??99)<(state.watcher.merlockPost??99))state.watcher=e;
  if(e.flash>0||e.wildRetaliation?.until>g.time||e.shoreAction||e.attack>0||e.wildAwareOf?.length)state.alert=true;
  if(!state.alert&&g.players.some(p=>p.hp>0&&!p.room&&!p.trainRide&&!p.disconnected&&!p.spectator&&!(p.diveDepth>.12)&&Math.hypot(p.x-camp.x,p.y-camp.y)<116))state.alert=true;
 }
 watchFrames.set(g,{time:g.time,enemies:g.enemies,camps});return camps;
}
function wakeMerlock(e){
 if(e.merlockSleeping||e.merlockLookout){delete e.merlockSleeping;delete e.merlockLookout;e.animationAction='idle';delete e.poseTime;}
}
export function tickMerlockNightRest(g,e,dt,targets){
 const camp=merlockCampOf(e);
 if(!camp||targets.length){cancelBullywugCampSocial(g,e);wakeMerlock(e);return false;}
 const night=wildNight(g);
 if(e.kind==='bullywug'){
  if(e.shoreRecovery>0&&!e.shoreAction)e.shoreRecovery=Math.max(0,e.shoreRecovery-dt);
  if(!night)wakeMerlock(e);
  if(tickBullywugCampSocial(g,e,camp,dt,{night,dryAt:(x,y)=>wildLandsSurfaceAt(g.trainTest.design,x,y)==='grass'})){delete e.merlockSleeping;delete e.merlockLookout;return true;}
 }
 if(!night){wakeMerlock(e);return false;}
 const state=nightWatches(g).get(e.merlockCamp);
 if(!state||state.alert){wakeMerlock(e);return false;}
 if(e.shoreAction)interruptShoreGoblin(e);
 const lookout=state.watcher===e,dx=e.homeX-camp.x,dy=e.homeY-camp.y,d=Math.hypot(dx,dy)||1;
 const radius=lookout?Math.min(75,d+7):30;
 const bed=!lookout&&e.kind==='bullywug'?bullywugBedPoint(camp,e.merlockPost):null;const destX=bed?.x??camp.x+dx/d*radius,destY=bed?.y??camp.y+dy/d*radius;
 const vx=destX-e.x,vy=destY-e.y,dist=Math.hypot(vx,vy);
 e.merlockLookout=lookout;e.merlockSleeping=false;e.moving=false;e.state='idle';
 delete e.returningToWildSpawn;delete e.poseTime;
 if(dist>4){
  const step=Math.min(dist,e.speed*.42*dt),mx=vx/dist,my=vy/dist;
  e.faceX=mx;e.faceY=my;e.moving=g.moveActor(e,mx*step,my*step)>0;e.animationAction=e.moving?'walk':'idle';
  return true;
 }
 if(lookout){
  const angle=Math.atan2(dx,dy)+Math.sin((g.time+(e.merlockPost||0))*1.2)*.48;
  e.faceX=Math.sin(angle);e.faceY=Math.cos(angle);e.animationAction='guard';
 }else{
  e.faceX=e.kind==='bullywug'?Math.sign(destX-camp.x)||1:-dx/d;e.faceY=e.kind==='bullywug'?0:-dy/d;e.merlockSleeping=true;e.animationAction='cower';e.poseTime=.6;
 }
 return true;
}

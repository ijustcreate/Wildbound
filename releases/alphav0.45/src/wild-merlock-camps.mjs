import {avoidRivals} from './monster-factions.mjs';
import {wildLandsGround,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {wildLandsPathAt} from './wild-lands-geography.mjs';

const ring=[[-49,-29],[49,-25],[-45,36],[45,37],[0,-55]];
const scenery=[[-73,0],[73,0],[-26,65],[28,61]];
const roles=['melee','spear','healer','melee','spear'];
const relocatedCamps={
 'north-flotsam':{x:6998,y:674},
 'east-flotsam':{x:15082,y:4980},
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
 ['east-flotsam',15330,4120,2]
].map(([id,x,y,count],i)=>{
 const key='merlock-camp:'+id;
 const members=ring.slice(0,count).map(([dx,dy],index)=>{
  const post={key:key+':'+index,kind:'shore_goblin',role:roles[index],index,x:x+dx,y:y+dy};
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
 for(const layer of [g,t.alleyActors,t.hollowSurfaceActors,t.wildBiomeRoomActors?.surface]){
  for(const enemy of layer?.enemies??[]){
   const former=formerCampCenters.get(enemy.merlockCamp);
   if(!former||enemy.faction!=='enemy'||enemy.hp<=0||enemy.wildSpawnLayout!=null)continue;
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

// Bounded ecology is room-owned expedition progress, not enemy population.
// Identity, combat, damage, loot and authored resident actors remain native.
import {HIVE_FIXTURES,hiveRoom,hiveSurface,hiveFloorMargin,olthoiHiveBlocked} from './olthoi-hive-layout.mjs';
import {clearShot,navigateEnemy} from './navigation.mjs';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clutches=HIVE_FIXTURES.filter(q=>q.kind==='eggs');
const cap=30,royalCap=3,queenSites=[{x:944,y:146,eggX:944,eggY:169},{x:908,y:149,eggX:908,eggY:172},{x:978,y:149,eggX:978,eggY:172}];
const nurseryWorkers={'nursery-a':'nursery-eggs-a','nursery-b':'nursery-eggs-b','brood-worker-a':'brood-eggs-a','brood-worker-b':'brood-eggs-b','hub-worker':'royal-eggs-r'};
const dry=(x,y,r=4)=>!olthoiHiveBlocked(x,y,r)&&hiveSurface(x,y)==='grass';
function eggSite(q,i){
 for(let k=0;k<16;k++){const a=(i*2.399+k*.393+.4),x=Math.round(q.x+Math.cos(a)*(q.rx+9)),y=Math.round(q.y+Math.sin(a)*(q.ry+9));if(dry(x,y))return{x,y};}
 return null;
}
function newBrood(q,i){const a=eggSite(q,i),x=q.x+[-12,0,12][i],y=q.y+[-5,2,-3][i];return a?{id:q.id+':'+i,nest:q.id,x,y,eggX:x,eggY:y,homeX:a.x,homeY:a.y,stage:'egg',age:i===0?35:i===1?12:0,face:i%8,step:0}:null;}
export function hiveEcologyState(g){
 const t=g.trainTest;if(!hiveRoom(t?.design?.activeRoom))return null;
 if(t.olthoiEcology?.version===1)return t.olthoiEcology;
 const brood=clutches.flatMap(q=>[newBrood(q,0),newBrood(q,1),newBrood(q,2)]).filter(Boolean);
 return t.olthoiEcology={version:1,brood,time:0,next:0,queen:{phase:'idle',age:0,site:0,laid:0},duties:{}};
}
function actionable(a){return a.hp>0&&!a.hiveAlert&&!(a.stun>0||a.frozen>0||a.sleeping>0||a.state==='snared'||a.flash>0)&&!['windup','active','recover'].includes(a.speciesCombat?.phase);}
const face=(a,b)=>{const d=dist(a,b);if(d>.01){a.faceX=(b.x-a.x)/d;a.faceY=(b.y-a.y)/d;}};
// The only royal attendant uses the actual dry side of the tide-cut,
 // then the winding royal neck. Each waypoint is collision-checked by the
 // existing navigator; no alternate movement or teleport path.
 const royalWaypoints=[[560,416],[736,416],[784,416],[784,400],[816,400],[816,368],[832,368],[832,352],[896,352],[896,256],[960,256],[960,240],[976,240],[976,160]].map(([x,y])=>({x,y}));
 function royalRoute(g,a,goal,dt,d){
  if(d.route===undefined||d.route===null)d.route=royalWaypoints.reduce((best,q,i)=>dist(a,q)<dist(a,royalWaypoints[best])?i:best,0);
  const target=royalWaypoints[d.route]||goal;
  if(walk(g,a,target,dt,.56)&&d.route<royalWaypoints.length)d.route++;
 }
function walk(g,a,goal,dt,speed=.42){
 if(dist(a,goal)<7){a.moving=false;return true;}
 const hold=a.speed;a.speed*=speed;try{navigateEnemy(g,a,goal,dt);}finally{a.speed=hold;}return false;
}
const clear=(a)=>{delete a.hiveCarePose;delete a.hiveCareFrame;};
const pose=(a,action,age)=>{a.moving=false;a.hiveCarePose=action;a.hiveCareFrame=age*10;};
function tickBrood(s,list){
 for(const b of s.brood){
  const near=list.some(a=>a.hiveRole==='worker'&&a.hp>0&&!a.hiveAlert&&dist(a,b)<50);
  const threatened=list.some(a=>a.hiveAlert&&dist(a,b)<86);
  if(threatened)continue;
  if(b.stage==='egg'){b.age+=near?.62:.22;if(b.age>=45){b.stage='hatching';b.age=0;}continue;}
  if(b.stage==='buried'){b.age+=.22;if(b.age>=8){b.stage='egg';b.age=30;}continue;}
  if(b.stage==='hatching'){b.age+=.22;if(b.age>=1.4){b.stage=Number.isFinite(b.eggX)?'emerge':'larva';b.age=0;}continue;}
  if(b.stage==='emerge'){
   const dx=b.homeX-b.x,dy=b.homeY-b.y,len=Math.hypot(dx,dy);
   if(len<2){b.stage='larva';b.age=0;continue;}
   const speed=Math.min(1.8,len),nx=b.x+dx/len*speed,ny=b.y+dy/len*speed;
   // The grub crawls out OF its own shallow resin cradle. No crossing
   // solid cave walls, other fixtures or water; landing was dry-validated.
   if(hiveFloorMargin(nx,ny)>4&&hiveSurface(nx,ny)==='grass'&&!HIVE_FIXTURES.some(q=>q.id!==b.nest&&Math.hypot((nx-q.x)/(q.rx+2),(ny-q.y)/(q.ry+2))<1)){
    b.x=nx;b.y=ny;b.face=((Math.round(Math.atan2(dx,dy)/(Math.PI/4))%8)+8)%8;b.step=(b.step+1)%8;
   }
   continue;
  }
  if(b.stage==='larva'){
   b.age+=.22;
   if(Math.floor(b.age*2)%4===3)continue;
   const angle=b.face*Math.PI/4,vx=Math.sin(angle),vy=Math.cos(angle),nx=b.x+vx*1.3,ny=b.y+vy*1.3;
   if(Math.hypot(nx-b.homeX,ny-b.homeY)>18||!dry(nx,ny,3)||s.brood.some(a=>a!==b&&dist({x:nx,y:ny},a)<5)){b.face=(b.face+3)%8;continue;}
   b.x=nx;b.y=ny;b.step=(b.step+1)%8;
  }
 }
}
// Royal alarm conveys ONLY local targets with clear terrain sight; no
// reinforcements or attacks through rock, and every actor still native.
export function hiveRoyalThreat(g,list,party){
 const q=list.find(a=>a.hiveRole==='queen');if(!q)return null;
 const targets=party.filter(p=>dist(p,q)<175&&hiveSurface(p.x,p.y)!=='water'&&clearShot(g,q,p,2));
 return targets.length?{q,targets}:null;
}
export function royalDefenceAllowed(g,e,p,signal){
 if(!signal||e===signal.q||dist(e,signal.q)>210||dist(e,p)>185||!signal.targets.includes(p)||!clearShot(g,e,p,2))return false;
 return e.hiveRole!=='scout'||dist(e,p)<165;
}
export function tickHiveEcology(g,dt,list){
 const s=hiveEcologyState(g);if(!s)return;
 s.time+=dt;
 if(s.time>=s.next){s.next=s.time+.22;tickBrood(s,list);}
 const q=list.find(a=>a.hiveRole==='queen'),job=s.queen;
 if(q){
  if(!actionable(q)){clear(q);job.phase='idle';job.age=0;}
  else if(job.laid<royalCap&&s.brood.length<cap){
   const site=queenSites[job.site%queenSites.length],egg={x:site.eggX,y:site.eggY};
   if(job.phase==='idle'){const watched=g.players.some(p=>p.hp>0&&!p.room&&!p.hidden&&dist(p,q)>175&&dist(p,q)<390&&clearShot(g,q,p,2));if(watched)job.age+=dt;else job.age=0;if(job.age>=3){job.phase='approach';job.age=0;}}
   else if(job.phase==='approach'){if(!dry(site.x,site.y,19)||!dry(egg.x,egg.y)){job.site++;job.phase='idle';job.age=0;}
    else if(walk(g,q,site,dt)){face(q,egg);job.phase=s.brood.some(b=>b.id==='royal-laid:'+job.laid&&b.stage==='fresh')?'bury':'dig';job.age=0;}}
   else if(job.phase==='dig'||job.phase==='bury'){
    face(q,egg);pose(q,'hiveDig',job.age);job.age+=dt;
    if(job.age>=1.8){
     if(job.phase==='dig'){job.phase='lay';job.age=0;}
     else{const b=s.brood.find(b=>b.id==='royal-laid:'+job.laid);if(b)b.stage='buried';job.laid++;job.site++;job.phase='idle';job.age=0;clear(q);}
    }
   }else if(job.phase==='lay'){
    face(q,egg);pose(q,'hiveTend',job.age);job.age+=dt;
    if(job.age>=1.1){
     const id='royal-laid:'+job.laid;
     if(!s.brood.some(b=>b.id===id)&&s.brood.length<cap)s.brood.push({id,nest:'royal',...egg,homeX:egg.x,homeY:egg.y,stage:'fresh',age:0,face:0,step:0});
     job.phase='bury';job.age=0;
    }
   }
   returnQueenDuty(s,q);
  }else{clear(q);delete s.duties[q.hiveKey];}
 }
 // Interrupted deposit remains committed. Resume burial instead of cloning
 // or restarting the egg when the queen returns from combat.
 if(!q)for(const b of s.brood)if(b.stage==='fresh'){b.stage='egg';b.age=0;}
 for(const a of list){
  if(a===q)continue;
  const nest=nurseryWorkers[a.hiveKey];
  if(!nest||!actionable(a)){clear(a);delete s.duties[a.hiveKey];continue;}
  const d=s.duties[a.hiveKey]??={age:0,phase:'visit',route:null};d.age+=dt;
  const royal=nest==='royal-eggs-r'&&q;
  const target=royal?q:s.brood.find(b=>b.nest===nest&&b.stage!=='fresh');
  if(!target){clear(a);delete s.duties[a.hiveKey];continue;}
  let goal=royal?{x:q.x+33,y:q.y+8}:{x:target.homeX,y:target.homeY};
  if(!dry(goal.x,goal.y,9)){
   const fixture=clutches.find(q=>q.id===nest);
   const choices=Array.from({length:8},(_,i)=>{const z=i*Math.PI/4;return {x:Math.round((fixture?.x??target.x)+Math.cos(z)*((fixture?.rx??15)+14)),y:Math.round((fixture?.y??target.y)+Math.sin(z)*((fixture?.ry??15)+14))};}).filter(v=>dry(v.x,v.y,9)).sort((a,b)=>dist(a,target)-dist(b,target));
   goal=choices[0];if(!goal){clear(a);delete s.duties[a.hiveKey];continue;}
  }
  if(dist(a,goal)<(royal?20:11)){face(a,target);pose(a,'hiveTend',d.age);d.phase='care';}
  else{clear(a);if(royal)royalRoute(g,a,goal,dt,d);else walk(g,a,goal,dt,.55);d.phase='visit';}
 }
}
function returnQueenDuty(s,q){s.duties[q.hiveKey]={phase:s.queen.phase};}
export function hiveDutyOwns(g,a){const s=g.trainTest?.olthoiEcology;return Boolean(s?.duties?.[a.hiveKey]&&actionable(a));}
export function hiveCareRenderPose(a){return a.hiveCarePose&&actionable(a)?{...a,animationAction:a.hiveCarePose,playerFrame:a.hiveCareFrame||0}:a;}

// Versioned room-only relocation while preserving IDs, HP, inventory and
// committed encounter/brood progress. Never reseed defeated creatures.
import {HIVE_LAYOUT_VERSION,OLTHOI_HIVE_ROOM,OLTHOI_HIVE_ENTRANCES,HIVE_SPAWNS,HIVE_FIXTURES,HIVE_QUEEN_SITES,hiveSafePoint} from './olthoi-hive-layout.mjs';
const oldHomes={"scout-west":{"x":278,"y":202},"worker-west":{"x":348,"y":405},"soldier-west":{"x":328,"y":365},"guard-west":{"x":395,"y":393},"nursery-a":{"x":289,"y":629},"nursery-b":{"x":361,"y":602},"nursery-soldier":{"x":474,"y":586},"scout-vent":{"x":584,"y":186},"hub-worker":{"x":551,"y":410},"hub-soldier":{"x":661,"y":385},"guard-east":{"x":852,"y":383},"east-soldier":{"x":971,"y":394},"east-scout":{"x":1005,"y":420},"brood-worker-a":{"x":852,"y":602},"brood-worker-b":{"x":933,"y":586},"brood-guard":{"x":887,"y":537},"royal-guard-a":{"x":874,"y":241},"royal-guard-b":{"x":1009,"y":244},"royal-soldier":{"x":752,"y":171},"queen":{"x":944,"y":146}},oldFixtures={"scout-root":{"x":238,"y":119},"scout-shell":{"x":345,"y":178},"sentry-spire":{"x":303,"y":322},"sentry-cache":{"x":260,"y":441},"nursery-eggs-a":{"x":251,"y":591},"nursery-eggs-b":{"x":390,"y":653},"nursery-eggs-c":{"x":319,"y":689},"hub-pillar":{"x":590,"y":333},"hub-shell":{"x":630,"y":447},"vent-spire":{"x":587,"y":98},"east-shell":{"x":942,"y":451},"royal-spire-left":{"x":805,"y":117},"royal-spire-right":{"x":1064,"y":119},"royal-eggs-l":{"x":803,"y":212},"royal-eggs-r":{"x":1074,"y":218},"brood-eggs-a":{"x":798,"y":620},"brood-eggs-b":{"x":968,"y":647},"brood-eggs-c":{"x":885,"y":693}},oldGates={"watch":{"x":132,"y":393},"hive":{"x":1149,"y":395},"scythe":{"x":1137,"y":635}};
const pairs=[
 ...HIVE_SPAWNS.filter(a=>oldHomes[a.key]).map(a=>[oldHomes[a.key],a]),
 ...HIVE_FIXTURES.filter(a=>oldFixtures[a.id]).map(a=>[oldFixtures[a.id],a]),
 ...OLTHOI_HIVE_ENTRANCES.filter(a=>oldGates[a.id]).map(a=>[oldGates[a.id],a.landing])
];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function moved(a,from,to,r,dry){
 if(!a||!Number.isFinite(a.x+a.y))return null;
 const dx=a.x-from.x,dy=a.y-from.y,f=Math.min(1,100/(Math.hypot(dx,dy)||1));
 return hiveSafePoint(to.x+dx*f,to.y+dy*f,r,dry)||hiveSafePoint(to.x,to.y,r,dry);
}
function relocate(a,r=10,dry=true){
 if(!a||!Number.isFinite(a.x+a.y))return;
 const [from,to]=pairs.reduce((best,q)=>distance(a,q[0])<distance(a,best[0])?q:best);
 const pos=moved(a,from,to,r,dry);if(pos)Object.assign(a,pos);
}
const radius={scout:8,worker:9,soldier:11,guard:14,queen:19};
export function migrateMappedUnderhive(g){
 const t=g.trainTest;if(!t||t.olthoiHiveLayoutVersion>=HIVE_LAYOUT_VERSION||!t.olthoiHiveSeeded)return;
 const layers=new Set();
 if(t.design?.activeRoom===OLTHOI_HIVE_ROOM)layers.add(g);
 for(const a of [t.expeditionRoomActors?.[OLTHOI_HIVE_ROOM],t.wildBiomeRoomActors?.[OLTHOI_HIVE_ROOM]])if(a)layers.add(a);
 for(const p of g.players||[]){
  const room=p.wildLandsRoom===undefined?t.design?.activeRoom:p.wildLandsRoom;
  if(room!==OLTHOI_HIVE_ROOM)continue;
  relocate(p,10,true);Object.assign(p,{moving:false,swimming:false,jumpHeight:0,jumpVelocity:0,groundHeight:0,attack:0});delete p.swordDash;
 }
 for(const door of g.portals||[])if(door.railwayScene===OLTHOI_HIVE_ROOM)relocate(door,12,true);
 for(const layer of layers){
  for(const a of layer.enemies||[]){
   const home=HIVE_SPAWNS.find(q=>q.key===a.hiveKey),old=oldHomes[a.hiveKey],r=radius[a.hiveRole]||10;
   if(home&&old){const pos=moved(a,old,home,r,a.hiveRole!=='scout');if(pos)Object.assign(a,pos);Object.assign(a,{homeX:home.x,homeY:home.y});}
   else relocate(a,r,true);
   // Location-dependent active attack/route is no longer legal after relocation.
   // Any strike already committed remains committed; never replay it.
   delete a.path;delete a.speciesCombat;delete a.hiveCarePose;delete a.hiveCareFrame;
   a.attack=0;a.cooldown=Math.max(.8,a.cooldown||0);a.moving=false;a.state='hunt';
  }
  for(const key of ['loot','pickups','baits','traps','xpOrbs','barricades','villageFollowers','ghosts'])for(const a of layer[key]||[])relocate(a,5,true);
  // Old transient projectiles/effects must not resume at unrelated geometry.
  for(const key of ['arrows','spells','effects','bananas','boomerangs','rifleShots','poisonShots','fireballs','firePatches','arrowIcePatches','succubusKisses','impBombs','impFireCircles'])if(Array.isArray(layer[key]))layer[key].length=0;
 }
 const ecology=t.olthoiEcology;
 if(ecology?.version===1){
  for(const b of ecology.brood||[]){
   const home=HIVE_FIXTURES.find(q=>q.id===b.nest),old=oldFixtures[b.nest];
   if(home&&old){
    const dx=home.x-old.x,dy=home.y-old.y;
    for(const prefix of ['', 'egg','home']){
     const X=prefix?prefix+'X':'x',Y=prefix?prefix+'Y':'y';
     if(Number.isFinite(b[X]+b[Y])){b[X]+=dx;b[Y]+=dy;}
    }
    const safe=hiveSafePoint(b.homeX,b.homeY,4,true);if(safe){b.homeX=safe.x;b.homeY=safe.y;if(b.stage==='larva'){b.x=safe.x;b.y=safe.y;}}
   }else if(b.nest==='royal'){
    const site=HIVE_QUEEN_SITES[Math.max(0,Number(b.id?.split(':').pop())||0)%HIVE_QUEEN_SITES.length];
    Object.assign(b,{x:site.eggX,y:site.eggY,homeX:site.eggX,homeY:site.eggY,eggX:site.eggX,eggY:site.eggY});
   }else relocate(b,4,true);
  }
  ecology.duties={};
  if(ecology.queen){ecology.queen.phase='idle';ecology.queen.age=0;}
 }
 t.olthoiHiveLayoutVersion=HIVE_LAYOUT_VERSION;
}

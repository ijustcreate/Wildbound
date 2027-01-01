import {tickMoonblossomHiveExpansion} from './moonblossom-hive-expansion.mjs';
import {creatures} from './definitions.mjs';
import {seedHiveAliens} from './moonblossom-hive-ai.mjs';
import {seedHiveBrood} from './moonblossom-hive-brood.mjs';
// Seed only once per expedition and room. Active and suspended actors are
// persisted by the standard expedition snapshot, including damage and loot.
export function seedFlooZone(g,zone){
 const t=g.trainTest,flag=t.gardenFlooSeeded??={};
 // Remove only the authored hostile ghost from Moonblossom, including old
 // active or restored dormant room actors. Never touch summoned companions.
 const alienRoom=zone.room==='moonblossom-sanctum';
 if(alienRoom){
  const obsolete=e=>e.kind==='ghost'&&e.faction!=='ally'&&e.allyOwner==null&&e.controlledBy==null&&(e.gardenZone===zone.room||e.group===zone.room+'-0');
  for(let i=g.enemies.length-1;i>=0;i--)if(obsolete(g.enemies[i]))g.enemies.splice(i,1);
 }
 if(flag[zone.room]){seedHiveAliens(g,zone);seedHiveBrood(g,zone);tickMoonblossomHiveExpansion(g,zone);return;}
 for(const [i,spot] of zone.spawns.entries()){
  if(alienRoom&&spot.kind==='ghost')continue; // preserve indexes of the two other existing spawn IDs
  const stats=creatures[spot.kind]?.stats;
  if(!stats||zone.blocked(spot.x,spot.y,9))continue;
  const enemy={id:g.nextId++,kind:spot.kind,skin:spot.kind,group:zone.room+'-'+i,x:spot.x,y:spot.y,homeX:spot.x,homeY:spot.y,
   hp:stats.hp,maxHp:stats.hp,damage:stats.damage,speed:stats.speed,state:'hunt',faceX:0,faceY:1,step:0,attack:0,cooldown:1.05,flash:0,dx:0,dy:0,timer:1,tacticTime:1.6,orbit:i%2?1:-1,temperament:'patient',gardenZone:zone.room};
  g.configureCreature(enemy,false);
  g.enemies.push(enemy);
 }
 flag[zone.room]=true;
 seedHiveAliens(g,zone);seedHiveBrood(g,zone);tickMoonblossomHiveExpansion(g,zone);
}

import {expeditionSceneFor,expeditionLayersActive,expeditionPlayers} from './expedition-player-layers.mjs';

// Transient attack provenance uses the actual simulation partition, not a
// screen tint, lighting volume, target palette, or persistent enemy stat.
const friendly=a=>!a||a.faction==='ally'||a.faction==='neutral'||a.friendly===true||a.neutral===true||
 a.hostile===false||a.playerOwned===true||a.allyOwner!=null||a.controlledBy!=null||a.pet||a.hunterPet||a.ownerKey!=null||a.practiceTarget||a.playerLit;
const actors=g=>[...(g.enemies||[]),...(g.ghosts||[]),...(g.trainTest?.spiderDen?.climber?[g.trainTest.spiderDen.climber]:[])];
const activeScene=g=>expeditionSceneFor(g);
const ownerOf=a=>a?.ownerId??a?.owner??a?.controllerOwner;
const belongs=(arr,source)=>Array.isArray(arr)&&arr.includes(source);
export function hostileDamageScene(g,source){
 if(!g?.trainTest?.design?.wildLands||!source||friendly(source))return undefined;
 const players=expeditionPlayers(g)||[];
 if(players.includes(source)||source.id!=null&&players.some(p=>p.id===source.id))return undefined;
 const owner=ownerOf(source);
 if(owner!=null&&players.some(p=>p.id===owner||p===owner))return undefined;
 const hostile=actors(g).find(e=>e===source||source.id!=null&&e.id===source.id&&e.kind===source.kind);
 if(hostile)return !friendly(hostile)?activeScene(g):undefined;
 const caster=owner==null?null:actors(g).find(e=>e.id===owner||e===owner);
 if(caster&&friendly(caster))return undefined;
 // Explicit producer tags survive owner death. Only tags from this same
 // active scene qualify direct impacts; status tags are evaluated separately.
 if(Object.hasOwn(source,'enemyDamageScene'))return typeof source.enemyDamageScene==='string'?source.enemyDamageScene:undefined;
 const hostileProjectile=(source.hostile===true&&(belongs(g.arrows,source)||belongs(g.spells,source)))||
  belongs(g.fireballs,source)||belongs(g.poisonShots,source)||belongs(g.bananas,source)||
  belongs(g.impBombs,source)||belongs(g.impFireCircles,source)||belongs(g.rifleShots,source)||
  (caster&&(belongs(g.nightEnemies?.shots,source)||belongs(g.nightEnemies?.traps,source)));
 if(hostileProjectile)return activeScene(g);
 return undefined;
}
export function twilightEnemyDamageFactor(g,target,source,statusScene){
 if(g?.trainTest?.design?.wildLands!==true||g.trainTest.activeTwilightReality!==true)return 1;
 const scene=activeScene(g);
 const players=expeditionPlayers(g)||[];
 if(expeditionLayersActive(g)&&players.includes(target)&&expeditionSceneFor(g,target)!==scene)return 1;
 // A status remains on its own victim across rooms, but never turns into
 // Twilight damage merely because an ordinary-world victim entered Twilight.
 if(typeof statusScene==='string')return statusScene.startsWith('twilight:')?2:1;
 return hostileDamageScene(g,source)===scene?2:1;
}

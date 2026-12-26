import test from 'node:test';
import assert from 'node:assert/strict';
import {expeditionActorsFor} from '../src/expedition-player-layers.mjs';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {WILD_LANDS_GATES,wildLandsInteract} from '../src/wild-lands-world.mjs';
import {HOLLOWDEEP_POPULATIONS,hollowdeepHabitatAt,legacyCavernSpawn} from '../src/hollowdeep-populations.mjs';
import {tickWildBiomeSpawns,wildBiomeSafe} from '../src/wild-biome-spawns.mjs';
import {nativeWildTile} from '../src/wild-native-biomes.mjs';
import {HOLLOWDEEP_CHAMBERS} from '../src/hollowdeep-gallery.mjs';

test('cavern habitats bound population, species and safe landing points',()=>{
 const all=HOLLOWDEEP_POPULATIONS.flatMap(p=>p.members);
 assert.equal(all.length,9);assert.equal(new Set(all.map(m=>m.key)).size,all.length);
 assert.ok(!all.some(m=>m.cavernChamber==='slime-basin'));
 const ground=()=> 'cave_floor';
 for(const m of all){
   assert.ok(m.positions.length>0);
   for(const point of m.positions)assert.ok(hollowdeepHabitatAt({},m,point,ground));
   assert.equal(hollowdeepHabitatAt({},m,m.positions[0],()=> 'water'),false);
 }
});
test('legacy incidental actors retire, never controlled allies or authored enemies',()=>{
 const old={kind:'cave_monster',hp:20,faction:'enemy',wildSpawnRoom:'caverns',wildSpawnKey:'caverns:12:9:0'};
 assert.equal(legacyCavernSpawn(old),true);assert.equal(legacyCavernSpawn({...old,controlledBy:1}),false);
 assert.equal(legacyCavernSpawn({...old,faction:'ally'}),false);assert.equal(legacyCavernSpawn({...old,wildSpawnKey:'caverns:habitat:echo-west:0'}),false);
});
test('actual cavern entry and resident wake stay on dry, clear habitat floor',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard','Cavern test');g.start();g.openingBoard=false;g.persist=()=>{};
 assert.ok(enterWildLands(g,{persistent:true}).ok);const t=g.trainTest;t.preparing=false;t.streamDisabled=true;
 const gate=WILD_LANDS_GATES.find(x=>x.id==='caverns');Object.assign(p,{x:gate.x,y:gate.y});assert.ok(wildLandsInteract(g,p));assert.equal(t.design.activeRoom,'caverns');
 const seen=new Map();
 for(const c of HOLLOWDEEP_CHAMBERS){Object.assign(p,{x:c.x,y:c.y,ui:null,swimming:false});for(let i=0;i<20;i++){t.time+=.36;tickWildBiomeSpawns(g);}
   for(const e of g.enemies.filter(e=>e.hp>0&&e.wildSpawnKey?.startsWith('caverns:'))){seen.set(e.wildSpawnKey,e.kind);assert.ok(e.wildSpawnKey.startsWith('caverns:habitat:'));assert.equal(nativeWildTile(t,e.homeX,e.homeY),'cave_floor');assert.ok(!wildBiomeSafe(t,e.homeX,e.homeY));assert.ok(!g.blocked(e.homeX,e.homeY,8));}
 }
 assert.ok(seen.size>=5,JSON.stringify([...seen]));assert.ok(seen.size<=9);
});

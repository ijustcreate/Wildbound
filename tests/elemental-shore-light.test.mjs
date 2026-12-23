import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {elementalLightSources,ELEMENTAL_LIGHT_LIMIT} from '../src/elemental-lights.mjs';
import {lightSources,lanternGlowStops} from '../src/night-cycle.mjs';
import {characterLightingFrame,characterLightingAt} from '../src/character-lighting.mjs';
import {localLightStrength} from '../src/world-lighting.mjs';
import {FROSTMERE_ELEMENTAL_PLANS,recordWildBiomeDefeat,tickWildBiomeSpawns,wildBiomeSafe} from '../src/wild-biome-spawns.mjs';
import {frostmereFrozenLakeDepthAt} from '../src/frostmere-lake-layout.mjs';
import {nativeWildTile} from '../src/wild-native-biomes.mjs';
import {nearestTrainTrack} from '../src/train-track.mjs';
import {wildLandsPathAt} from '../src/wild-lands-geography.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
const enemy=(id,kind,x,y,extra={})=>({id,kind,x,y,hp:60,faction:'enemy',...extra});
test('elemental lights use actual actor position and color, nearest budget, and no dead/charmed/generic/offscreen sources',()=>{
 const players=[{id:1,x:0,y:0,hp:100}];
 const g={players,enemies:[enemy(2,'fire_elemental',40,0),enemy(3,'water_elemental',80,0),enemy(4,'wolf',20,0),enemy(5,'fire_elemental',30,0,{hp:0}),enemy(6,'water_elemental',50,0,{faction:'ally'}),enemy(7,'fire_elemental',31,0,{controlledBy:1}),enemy(8,'water_elemental',2000,0),enemy(9,'water_elemental',140,0),enemy(10,'fire_elemental',160,0),enemy(11,'fire_elemental',200,0),enemy(12,'water_elemental',1,1,{room:'room-a',roomX:15,roomY:20})],time:1,sky:{elapsed:330}};
 const list=elementalLightSources(g);
 assert.equal(list.length,ELEMENTAL_LIGHT_LIMIT);
 assert.deepEqual(list.map(s=>s.owner),['actor:2','actor:3','actor:9','actor:10']);
 assert.equal(list[0].x,40);assert.equal(list[0].color,'#ffae63');assert.equal(list[1].color,'#78dcff');
 assert.ok(list[0].radius>140&&list[0].intensity>.8);
 assert.equal(elementalLightSources(g,'room-a').length,0);
 players.push({id:20,hp:100,x:1,y:1,room:'room-a',roomX:10,roomY:10});
 assert.deepEqual(elementalLightSources(g,'room-a').map(s=>[s.x,s.y]),[[15,20]]);
 const frame=characterLightingFrame(g,null,{occluded:false});
 assert.ok(characterLightingAt(frame,players[0]).lights.some(s=>s.elementalAura));
 assert.ok(localLightStrength(null,list[0],{x:10,y:0,z:0})>.3);
 assert.ok(lanternGlowStops(list[0]).length>3);
 const sources=lightSources(g);assert.equal(lightSources(g),sources,'same frame shares sources');
 g.enemies[0].hp=0;assert.ok(!lightSources(g).some(s=>s.owner==='actor:2'),'death in same tick clears cache');
});
function fixture(){
 const g=new Game(()=>.5),p=g.addPlayer('keyboard','QA');g.start();g.openingBoard=false;g.persist=()=>{};
 assert.ok(enterWildLands(g,{persistent:true}).ok);g.trainTest.preparing=false;g.trainTest.streamDisabled=true;
 return {g,p,t:g.trainTest};
}
function wake(q,x,y,n=32){Object.assign(q.p,{x,y,ui:null,swimming:false}); for(let i=0;i<n;i++){q.t.time+=.36;tickWildBiomeSpawns(q.g);}}
const bank=g=>g.enemies.filter(e=>e.hp>0&&e.wildSpawnKey?.startsWith('frostmere-bank-elemental:'));
test('actual Frostmere perimeter spawns on snowy banks, capped and persistent with existing defeat cooldown',()=>{
 const q=fixture(),{g,t}=q;wake(q,8790,2570,40);
 assert.equal(bank(g).length,FROSTMERE_ELEMENTAL_PLANS.length);
 assert.equal(new Set(bank(g).map(e=>e.wildSpawnKey)).size,bank(g).length);
 for(const e of bank(g)){
  assert.equal(e.kind,'water_elemental');assert.equal(e.name,'Ice Elemental');assert.ok(e.faction==='enemy');
  const depth=frostmereFrozenLakeDepthAt(e.homeX,e.homeY);
  assert.ok(depth<=-24&&depth>=-128);assert.equal(nativeWildTile(t,e.homeX,e.homeY),'snow');
  assert.ok(!wildBiomeSafe(t,e.homeX,e.homeY));assert.ok(!wildLandsPathAt(e.homeX,e.homeY));
  assert.ok([t.route,...(t.otherRoutes||[])].filter(Boolean).every(r=>nearestTrainTrack(r,e.homeX,e.homeY).distance>=105));
 }
 assert.ok(g.enemies.filter(e=>e.wildSpawnKey&&e.hp>0).length<=24);
 const alive=bank(g)[0];alive.hp-=9;const home=[alive.homeX,alive.homeY],hp=alive.hp,key=alive.wildSpawnKey;
 wake(q,6000,4800);assert.equal(bank(g).length,0);assert.equal(t.wildBiomeSpawns[key].hp,hp);
 const saved=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));saved.trainTest.preparing=false;saved.trainTest.streamDisabled=true;
 const resumed={g:saved,p:saved.players[0],t:saved.trainTest};wake(resumed,8790,2570,40);
 const back=bank(saved).find(e=>e.wildSpawnKey===key);assert.deepEqual([back.homeX,back.homeY],home);assert.equal(back.hp,hp);
 back.hp=0;recordWildBiomeDefeat(saved,back);wake(resumed,8790,2570,12);assert.ok(!bank(saved).some(e=>e.wildSpawnKey===key));
 wake(resumed,6000,4800);resumed.t.time+=481;wake(resumed,8790,2570,40);
 assert.equal(bank(saved).filter(e=>e.wildSpawnKey===key).length,1,'normal repopulation after cooldown');
 assert.equal(new Set(bank(saved).map(e=>e.wildSpawnKey)).size,bank(saved).length);
});


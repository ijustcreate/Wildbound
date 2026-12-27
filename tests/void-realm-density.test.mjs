import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enableExpeditionLayers,focusExpeditionLayer,switchPartitionedExpeditionLayer} from '../src/expedition-player-layers.mjs';
import {wildBiomePopulationLimits,tickWildBiomeSpawns,recordWildBiomeDefeat,wildBiomeSafe} from '../src/wild-biome-spawns.mjs';
import {wildLandsSurfaceAt,wildLandsGround} from '../src/wild-lands-world.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {MOONWALKER_SHOES} from '../src/wildbound-desktop-items.mjs';

function fixture(twilight=false,room=null){
  const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Void QA');
  g.persist=()=>{};
  assert.ok(enterWildLands(g,{persistent:true}).ok);
  const t=g.trainTest;t.preparing=false;t.streamDisabled=true;
  enableExpeditionLayers(g);
  p.twilightReality=twilight;
  focusExpeditionLayer(g);
  if(room)assert.equal(switchPartitionedExpeditionLayer(g,room),true);
  return {g,p,t};
}
const active=g=>g.enemies.filter(e=>e.wildSpawnKey&&e.hp>0&&e.faction==='enemy');
const extra=e=>e.wildSpawnKey.includes(':void-');
const snapshot=g=>active(g).map(e=>[e.wildSpawnKey,e.kind,e.homeX,e.homeY]).sort((a,b)=>a[0].localeCompare(b[0]));
function wake({g,p,t},x,y,n=90){
  Object.assign(p,{x,y,ui:null});
  for(let i=0;i<n;i++){t.time+=.36;tickWildBiomeSpawns(g);}
  return active(g);
}
test('default Void-only density is exactly fourfold in candidate slots and bounded actor budgets',()=>{
  const normal=wildBiomePopulationLimits({design:{wildLands:true},activeTwilightReality:false});
  const voided=wildBiomePopulationLimits({design:{wildLands:true},activeTwilightReality:true});
  assert.deepEqual(normal,{multiplier:1,maxLive:24,maxLocal:12,cavernLocal:7});
  assert.deepEqual(voided,{multiplier:4,maxLive:96,maxLocal:48,cavernLocal:28});
  assert.equal(wildBiomePopulationLimits({design:{wildLands:false},activeTwilightReality:true}),normal);
  assert.equal(wildBiomePopulationLimits({design:{wildLands:true},activeTwilightReality:1}),normal);
});
test('ordinary routes keep original population budgets; six seeded Void biomes wake substantially more enemies on valid homes',()=>{
  for(const [name,x,y] of [['forest',6000,4800],['jungle',4100,2600],['graveyard',4550,6600],['swamp',12800,2600],['beach',11200,8890],['ice',9050,5380]]){
    const normal=fixture(),ordinary=wake(normal,x,y);
    const voided=fixture(true),monsters=wake(voided,x,y);
    assert.ok(ordinary.length>0&&ordinary.length<=24,name+' ordinary cap');
    assert.ok(ordinary.every(e=>!extra(e)),name+' ordinary keys unchanged');
    // Four map candidate sets and four population budgets are exact;
    // realized counts must still obey solid props, geometry and safety.
    assert.ok(monsters.length>=ordinary.length*1.75,name+' substantially denser '+ordinary.length+'→'+monsters.length);
    assert.ok(monsters.length<=96,name+' Void cap');
    const additions=monsters.filter(extra);
    assert.ok(additions.length>0,name+' additional native residents');
    assert.equal(new Set(monsters.map(e=>e.wildSpawnKey)).size,monsters.length);
    for(const e of additions){
      assert.equal(wildLandsSurfaceAt(voided.t.design,e.homeX,e.homeY),'grass');
      assert.equal(wildLandsGround(voided.t.design,e.homeX,e.homeY),e.wildSpawnBiome);
      assert.equal(wildBiomeSafe(voided.t,e.homeX,e.homeY,e.wildSpawnKey),false);
      assert.ok(Math.hypot(e.homeX-x,e.homeY-y)>=490,name+' safe wake distance');
    }
  }
});
test('extra Void homes and creature identities replay deterministically for the same seeded exploration',()=>{
  const a=fixture(true),b=fixture(true);
  wake(a,6000,4800);wake(b,6000,4800);
  assert.deepEqual(snapshot(a.g),snapshot(b.g));
  assert.ok(active(a.g).some(extra),'must actually include extra resident homes');
  wake(a,4100,2600);wake(b,4100,2600);
  assert.deepEqual(snapshot(a.g),snapshot(b.g));
});
test('authored cavern habitat alternatives and shadow cells are denser only in the Void plane',()=>{
  for(const [room,x,y] of [['caverns',7500,5000],['shadow',7500,5000]]){
    const regular=fixture(false,room),ordinary=wake(regular,x,y,100);
    const voided=fixture(true,room),monsters=wake(voided,x,y,100);
    assert.ok(ordinary.length>0&&ordinary.length<=24);
    assert.ok(monsters.length>=ordinary.length*3,room+' '+ordinary.length+'→'+monsters.length);
    assert.ok(monsters.length<=96);
    assert.ok(monsters.some(extra)&&ordinary.every(e=>!extra(e)));
    assert.equal(new Set(monsters.map(e=>e.wildSpawnKey)).size,monsters.length);
    if(room==='caverns')assert.ok(monsters.every(e=>e.wildSpawnKey.startsWith('caverns:habitat:')));
  }
});
test('ordinary actors and Void defeat cooldown progress remain separate across layer switches and save/load',()=>{
  const f=fixture(),{g,p,t}=f;
  wake(f,6000,4800);
  const ordinary=snapshot(g);
  assert.ok(ordinary.length);
  p.twilightReality=true;focusExpeditionLayer(g);
  wake(f,6000,4800);
  const enemy=active(g).find(extra);assert.ok(enemy);
  const key=enemy.wildSpawnKey;
  recordWildBiomeDefeat(g,enemy);enemy.hp=0;
  wake(f,6000,4800,12);
  assert.ok(!active(g).some(e=>e.wildSpawnKey===key));
  const record=t.wildBiomeSpawns[key];assert.ok(record?.defeatedAt!=null);
  p.twilightReality=false;focusExpeditionLayer(g);
  assert.deepEqual(snapshot(g),ordinary);
  assert.equal(t.wildBiomeSpawns?.[key],undefined);
  p.twilightReality=true;focusExpeditionLayer(g);
  assert.deepEqual(t.wildBiomeSpawns[key],record);
  const saved=JSON.parse(JSON.stringify(saveSession(g)));
  const restored=restoreSession(saved);restored.persist=()=>{};
  assert.equal(restored.trainTest.activeTwilightReality,true);
  assert.equal(restored.trainTest.wildBiomeSpawns[key].defeatedAt,record.defeatedAt);
  assert.ok(active(restored).some(extra));
  const hero=restored.players[0];hero.twilightReality=false;focusExpeditionLayer(restored);
  assert.deepEqual(snapshot(restored),ordinary);
  assert.equal(restored.trainTest.wildBiomeSpawns?.[key],undefined);
});
test('multiple distant Void explorers share a bounded 96-actor live budget',()=>{
  const {g,p,t}=fixture(true),q=g.addPlayer('pad:0','Second Void QA');
  Object.assign(p,{x:6000,y:4800,ui:null});
  Object.assign(q,{x:4100,y:2600,twilightReality:true,wildLandsRoom:null,ui:null});
  for(let i=0;i<140;i++){t.time+=.36;tickWildBiomeSpawns(g);}
  const monsters=active(g);
  assert.ok(monsters.length>48&&monsters.length<=96);
  assert.ok(monsters.some(e=>Math.hypot(e.homeX-p.x,e.homeY-p.y)<940));
  assert.ok(monsters.some(e=>Math.hypot(e.homeX-q.x,e.homeY-q.y)<940));
  assert.equal(new Set(monsters.map(e=>e.wildSpawnKey)).size,monsters.length);
});
test('a populated Void graveyard runs real gameplay updates without invalid actor coordinates or exceeding cap',()=>{
  const f=fixture(true),{g,p,t}=f;
  g.onSound=()=>{};p.equipment.feet=MOONWALKER_SHOES;
  const residents=wake(f,4550,6600,100);
  assert.ok(residents.length>60&&residents.length<=96);
  for(let i=0;i<30;i++)g.update(.05,{keyboard:{}});
  assert.equal(t.activeTwilightReality,true);
  assert.ok(active(g).length>60&&active(g).length<=96);
  assert.ok(active(g).every(e=>Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.hp)));
});

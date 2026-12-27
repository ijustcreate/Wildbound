import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enableExpeditionLayers,focusExpeditionLayer} from '../src/expedition-player-layers.mjs';
import {MOONWALKER_SHOES} from '../src/wildbound-desktop-items.mjs';
import {useBroom} from '../src/broom-mount.mjs';
import {wildBiomePopulationLimits,wildBiomeSafe,wildBiomeTargets} from '../src/wild-biome-spawns.mjs';
import {wildLandsSurfaceAt,wildLandsGround} from '../src/wild-lands-world.mjs';

function fixture(twilight,mode){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Flight QA');
 g.persist=g.onSound=()=>{};
 assert.ok(enterWildLands(g,{persistent:true}).ok);
 const t=g.trainTest;t.preparing=false;t.streamDisabled=true;
 enableExpeditionLayers(g);p.twilightReality=twilight;focusExpeditionLayer(g);
 Object.assign(p,{x:4100,y:2600,ui:null,invuln:999});
 if(twilight)p.equipment.feet=MOONWALKER_SHOES;
 if(mode==='broom'){
  p.inventory=[{type:'flying_broom',qty:1}];assert.ok(useBroom(g,p,0));assert.ok(p.broomMount);
 }
 if(mode==='wings')p.equipment.shoulders='succubus_wings';
 return {g,p,t,mode};
}
const actors=g=>g.enemies.filter(e=>e.wildSpawnKey&&e.hp>0&&e.faction==='enemy');
const advance=({g,p,mode},frames,dx=0,dy=0)=>{for(let i=0;i<frames;i++)g.update(.05,{keyboard:{x:dx,y:dy,jump:mode==='wings'}});};
test('Twilight flight streams the normal fourfold ambient population and preserves valid ground homes, without attracting ground mobs',()=>{
 for(const mode of ['broom','wings']){
  const f=fixture(true,mode),{g,p,t}=f;
  advance(f,90);
  assert.ok(p.broomMount||p.wingHover,mode+' airborne');
  const first=actors(g);
  assert.ok(first.length>=8,mode+' first habitat count '+first.length);
  assert.ok(first.some(e=>e.wildSpawnKey.includes(':void-')));
  console.log(mode+' initial Twilight residents: '+first.length);
  // Walk this route through multiple native cells, while actually moving under Game input.
  const startX=p.x;
  advance(f,240,1,0);
  assert.ok(p.x>startX+150,mode+' actual flight movement '+(p.x-startX));
  // Sample another cold region with the real mounted/hovering actor intact;
  // the normal movement update must wake residents without a landing.
  Object.assign(p,{x:4550,y:6600});advance(f,120);
  assert.equal(t.activeTwilightReality,true);
  const next=actors(g);
  assert.ok(next.length>=8,mode+' streamed count '+next.length);
  console.log(mode+' newly reached Twilight habitat residents: '+next.length);
  assert.ok(next.some(e=>!first.includes(e)),mode+' new population while flying');
  assert.ok(next.length<=wildBiomePopulationLimits(t).maxLive);
  for(const e of next){
   assert.equal(wildLandsSurfaceAt(t.design,e.homeX,e.homeY),'grass');
   assert.equal(wildLandsGround(t.design,e.homeX,e.homeY),e.wildSpawnBiome);
   assert.equal(wildBiomeSafe(t,e.homeX,e.homeY,e.wildSpawnKey),false);
   assert.ok(!wildBiomeTargets(g,e,[p]).includes(p),mode+' ground mob cannot target flyer');
  }
  // Landing doesn't discard the already-wakened residents, or reset their spawn identities.
  if(mode==='broom')g.update(.05,{keyboard:{loot:true}});
  f.mode='landed';advance(f,30);
  assert.ok(!p.broomMount&&!p.wingHover,mode+' landed');
  assert.ok(actors(g).some(e=>next.includes(e)),mode+' population survives landing');
 }
});
test('ordinary realm flight does not alter its existing ambient spawn policy',()=>{
 for(const mode of ['broom','wings']){
  const f=fixture(false,mode);advance(f,90);advance(f,100,1);
  assert.equal(actors(f.g).length,0);
 }
});

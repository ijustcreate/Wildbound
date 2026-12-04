import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {Profiles} from '../src/profiles.mjs';
import {difficultyUnlocked,applyZombieBite,tickCharacterFates,resolveHardcoreDeath} from '../src/hardcore-characters.mjs';
import {givePickup} from '../src/inventory-containers.mjs';
import {equip} from '../src/items.mjs';
import {forsakenClips} from '../src/forsaken-motion-data.mjs';

function scene(){
 const game=new Game(()=>.5,{deferWorld:true}),hero=game.addPlayer('keyboard','Rowan');game.phase='play';game.persist=()=>{};
 return {game,hero};
}
test('bite totals and green status have independent clocks on all three difficulties',()=>{
 for(const [difficulty,total,seconds] of [['gentle',6,30],['adventure',15,3],['wild',30,30]]){
  const {game,hero}=scene();game.difficulty=difficulty;hero.hp=100;applyZombieBite(hero,difficulty);
  for(let i=0;i<seconds*20;i++)tickCharacterFates(game,.05,{});
  assert.equal(hero.hp,100-total);
  if(seconds===3)assert.ok(hero.zombieBite);
  for(let i=0;i<601;i++)tickCharacterFates(game,.05,{});
  assert.equal(hero.zombieBite,undefined);assert.equal(hero.hp,100-total);
 }
});
test('hardcore death selects one persistent form and a ghost can only rearrange its own gear',()=>{
 const {game,hero}=scene();hero.hardcore=true;hero.hp=0;
 assert.ok(resolveHardcoreDeath(game,hero));assert.equal(hero.fate,'ghost');
 assert.equal(game.attack(hero),false);assert.equal(givePickup(hero,{type:'potion'}),false);
 assert.equal(game.openInventory(hero,'shared'),false);
 hero.inventory=[{type:'phoenix_down_potion',qty:1}];hero.ui={panel:'pack',index:0};
 game.performInventoryAction(hero,'use');assert.equal(hero.fate,null);
 hero.equipment.gloves='gloves';hero.equipment.feet='boots';applyZombieBite(hero,'wild');hero.hp=0;
 assert.ok(resolveHardcoreDeath(game,hero));assert.equal(hero.fate,'zombie');
 assert.ok(!hero.equipment.feet&&!hero.equipment.gloves);assert.equal(hero.appearance.skin,'#7c975d');
 hero.inventory=[{type:'boots',qty:1}];assert.equal(equip(hero,0),false);
 const monster={kind:'zombie',hp:0,x:hero.x,y:hero.y};game.enemies=[monster];hero.hp=10;
 tickCharacterFates(game,.05,{keyboard:{interact:true}});assert.equal(hero.hp,28);assert.equal(monster.eaten,true);
 tickCharacterFates(game,.05,{keyboard:{interact:true}});assert.equal(hero.hp,28);
 for(const clip of Object.values(forsakenClips))assert.ok(clip.keys.length>=4&&clip.keys.every(k=>k.joints.head.every(Number.isFinite)));
});
test('the account unlocks Hard and Hardcore separately and an old checkpoint preserves the newer fate',()=>{
 const profiles=new Profiles();profiles.save=()=>{};assert.ok(difficultyUnlocked(profiles,'adventure'));assert.equal(difficultyUnlocked(profiles,'wild'),false);
 profiles.data.playtime={adventure:3600,wild:3599};assert.ok(difficultyUnlocked(profiles,'wild'));assert.equal(difficultyUnlocked(profiles,'hardcore'),false);
 profiles.data.playtime.wild++;const row=profiles.create('Rowan',null,true),{game,hero}=scene();profiles.assign(hero,row);
 assert.ok(hero.hardcore);hero.hp=0;resolveHardcoreDeath(game,hero);profiles.capture(game);
 hero.fate=null;hero.fateRevision=0;profiles.capture(game);assert.equal(hero.fate,'ghost');
});

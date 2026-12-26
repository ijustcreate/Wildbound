import test from 'node:test';
import assert from 'node:assert/strict';
import {markSkunkAttacked} from '../src/skunk-state.mjs';
import {tickSkunkActor,tickSkunkClouds} from '../src/skunk-behavior.mjs';
import {duringCrowd} from '../src/crowd-grid.mjs';

function arena(){
 const skunk={id:2,kind:'skunk',x:0,y:0,hp:40,speed:54,faceX:1,faceY:0};
 const player={id:1,x:40,y:0,hp:100};
 const game={time:0,players:[player],enemies:[skunk],effects:[],moveActor(a,dx,dy){a.x+=dx;a.y+=dy;return Math.hypot(dx,dy);}};
 return {game,skunk,player};
}
test('skunk flees players and even a direct hit never attacks or creates poison',()=>{
 const {game,player,skunk}=arena();
 assert.equal(tickSkunkActor(game,skunk,.1,[player]),true);
 assert.ok(skunk.x<0);assert.equal(skunk.animationAction,'scurry');
 skunk.x=0;markSkunkAttacked(game,skunk,player);
 tickSkunkActor(game,skunk,.1,[player]);
 assert.ok(skunk.x<0);assert.equal(skunk.state,'flee');
 assert.equal(skunk.faction,'neutral');assert.equal(skunk.damage,0);assert.equal(skunk.aggro,false);
 assert.equal(skunk.skunkCloud,undefined);assert.equal(game.effects.length,0);assert.equal(player.hp,100);
});
test('fox, wolf and spider variants are independently avoided, even without a nearby player',()=>{
 for(const kind of ['fox','forest_fox','fox_kit','arctic_fox','wolf','murk_wolf','werewolf','spider','baby_spider','jumping_spider','tarantula','den_spider']){
  const {game,skunk,player}=arena();player.x=500;
  game.enemies.push({kind,hp:50,x:0,y:75});
  tickSkunkActor(game,skunk,.1,[]);
  assert.ok(skunk.y<0,kind+' should trigger fleeing');
 }
});
test('the live crowd grid detects nearby predators without considering unrelated creatures, hidden tiers or vehicle passengers',()=>{
 const {game,skunk,player}=arena();player.trainRide={};
 game.enemies.push({kind:'boar',x:40,y:0,hp:80},{kind:'wolf',x:20,y:0,hp:30,redwoodTier:1});
 for(let i=0;i<30;i++)game.enemies.push({kind:'forest_fox',hp:30,x:500+i,y:0});
 duringCrowd(game,game.enemies,()=>8,()=>tickSkunkActor(game,skunk,.1,[]));
 assert.equal(skunk.animationAction,'freeze');assert.equal(skunk.x,0);
 const fox={kind:'forest_fox',hp:50,x:0,y:90};game.enemies.push(fox);
 duringCrowd(game,game.enemies,()=>8,()=>tickSkunkActor(game,skunk,.1,[]));
 assert.ok(skunk.y<0);assert.equal(skunk.animationAction,'scurry');
});
test('a blocked straight escape tries lateral paths; at exact overlap no NaN; old poison is retired harmlessly',()=>{
 const {game,skunk,player}=arena();let moves=0;
 game.moveActor=(a,dx,dy)=>{moves++;if(Math.abs(dy)>.1){a.x+=dx;a.y+=dy;}};
 tickSkunkActor(game,skunk,.1,[player]);assert.ok(moves>1);assert.ok(skunk.x<0);
 player.x=skunk.x;player.y=skunk.y;tickSkunkActor(game,skunk,.1,[player]);
 assert.ok(Number.isFinite(skunk.x)&&Number.isFinite(skunk.y));
 skunk.skunkCloud={age:0};game.effects=[{skunkCloud:true},{text:'keep'}];
 tickSkunkClouds(game,5,()=>{throw Error('no poison allowed');});
 assert.equal(skunk.skunkCloud,null);assert.deepEqual(game.effects,[{text:'keep'}]);assert.equal(player.hp,100);
});
test('bonded and controlled skunks keep their existing player-controlled companion route',()=>{
 for(const fields of [{faction:'ally'},{allyOwner:'test'},{controlledBy:1}]){
  const {game,skunk}=arena();Object.assign(skunk,fields);
  assert.equal(tickSkunkActor(game,skunk,.1),false);assert.equal(skunk.x,0);
 }
});

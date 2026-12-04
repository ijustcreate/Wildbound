import {separateActorBodies} from '../src/enemy-separation.mjs';
import {actorRadius} from '../src/navigation.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';

test('living enemies separate after overlapping and do not remain stacked',()=>{
  const game={players:[],enemies:[{id:1,kind:'wolf',x:100,y:100,hp:20},{id:2,kind:'wolf',x:100,y:100,hp:20}],moveActor(a,dx,dy){a.x+=dx;a.y+=dy;}};
  separateActorBodies(game,.1);
  assert.ok(Math.hypot(game.enemies[0].x-game.enemies[1].x,game.enemies[0].y-game.enemies[1].y)>=actorRadius(game.enemies[0])+actorRadius(game.enemies[1]));
});

test('enemy bodies make room around player bodies too',()=>{
  const player={id:1,kind:null,x:100,y:100,hp:100},enemy={id:2,kind:'wolf',x:100,y:100,hp:20};
  const game={players:[player],enemies:[enemy],moveActor(a,dx,dy){a.x+=dx;a.y+=dy;}};
  separateActorBodies(game,.1);
  assert.ok(Math.hypot(player.x-enemy.x,player.y-enemy.y)>0);
});

test('solid bodies stop a long movement and ghosts cross at ground height',async()=>{
  const {Game}=await import('../src/core.mjs');
  const game=new Game(()=>.5),p=game.addPlayer('keyboard');
  game.start();game.scenery=[];game.terrain.fill('grass');game.house=null;
  Object.assign(p,{x:400,y:400,hp:100});
  const enemy={id:'crypt-solid',kind:'skeleton',x:430,y:400,hp:20};
  game.enemies=[enemy];
  game.moveActor(p,60,0);
  assert.ok(p.x>400&&p.x<=414);
  enemy.kind='ghost';game.moveActor(p,60,0);
  assert.ok(p.x>enemy.x);
  enemy.kind='skeleton';enemy.x=p.x;enemy.y=p.y;
  separateActorBodies(game,.1);
  assert.ok(Number.isFinite(enemy.x)&&Math.hypot(p.x-enemy.x,p.y-enemy.y)>10);
});

test('co-op bodies share a floor, summoned spirits pass through, and physical guardians stay solid',async()=>{
  const {bodyStepClear,contactCandidates}=await import('../src/enemy-separation.mjs');
  const p={x:0,y:0,hp:20},other={x:15,y:0,hp:20},game={players:[p,other],enemies:[],ghosts:[]};
  const canMove=()=>bodyStepClear(contactCandidates(game,p,3,0),p,3,0);
  assert.equal(canMove(),false);
  game.players.pop();game.ghosts.push({...other,ghost:true,kind:'wolf'});
  assert.equal(canMove(),true);
  game.ghosts[0].wildTiger=true;assert.equal(canMove(),false);
  p.jumpHeight=40;assert.equal(canMove(),true);
});

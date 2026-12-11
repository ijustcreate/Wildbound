import test from 'node:test';
import assert from 'node:assert/strict';
import {LobbyFireplaceBall,LOBBY_BALL_SPAWN,LOBBY_FIREPLACE_GOAL} from '../src/lobby-fireplace-ball.mjs';
import {LobbyPractice} from '../src/lobby-practice.mjs';
import {damageEnemy} from '../src/enemy-damage.mjs';

function fixture(){
 const game=new LobbyPractice(),ball=new LobbyFireplaceBall(),player=game.addPlayer('keyboard');
 game.bindBallTarget(ball);
 Object.assign(player,{x:ball.x-52,y:ball.y,faceX:1,faceY:0});
 return {game,ball,player};
}

test('ordinary sword contact moves the ball and shows actual damage without killing or rewarding it',()=>{
 const {game,ball,player}=fixture();
 const health=ball.hp;
 player.equipment.hand1='sword';
 game.attack(player,0);
 for(let step=0;step<20&&!ball.hits;step++)game.update(.02,{});
 assert.equal(ball.hits,1);
 assert.equal(ball.vx>0,true);
 assert.equal(ball.lastKicker,null);
 assert.equal(ball.lastTouch,player.id);
 assert.equal(ball.combatText[0].amount,ball.score);
 assert.equal(ball.combatText[0].type,'physical');
 ball.step(.08,(x,y,radius)=>game.blocked(x,y,radius));
 assert.ok(ball.x>LOBBY_BALL_SPAWN.x);
 damageEnemy(ball,1e12,'physical',{g:game,p:player});
 game.update(.02,{});
 assert.equal(ball.hp,health);
 assert.equal(game.loot.length,0);
 assert.equal(game.xpOrbs.length,0);
 assert.equal(ball.defeated,undefined);
 game.updateTargets(.52);
 assert.equal(ball.combatText.length,0);
});

test('ordinary wand bolts and low arrow arcs strike the moving-ball target at its physical height',()=>{
 const {game,ball,player}=fixture();
 player.equipment.hand1='wand';
 player.y+=43;
 game.attack(player,0);
 for(let step=0;step<20&&!ball.hits;step++)game.update(.02,{});
 assert.equal(ball.hits,1);
 assert.equal(ball.combatText[0].type,'magic');
 assert.ok(ball.vx>0);
 const arrow=(z)=>({x:ball.x-40,y:ball.y,vx:310,vy:0,vz:0,z,gravity:0,damage:13,owner:player.id});
 game.arrows=[arrow(30)];
 for(let step=0;step<14;step++)game.tickAdventure(.02,{});
 assert.equal(ball.hits,1,'An arrow visibly over the ball misses it.');
 game.arrows=[arrow(5)];
 for(let step=0;step<14;step++)game.tickAdventure(.02,{});
 assert.equal(ball.hits,2);
 assert.equal(ball.combatText[0].amount,13);
 assert.equal(game.arrows.length,0,'The ball does not carry an embedded arrow away.');
 assert.equal(game.loot.length,0);
});

test('ordinary kick still scores without damage and puts the ball back in play after the goal',()=>{
 const {game,ball,player}=fixture();
 assert.equal(ball.lit,false);
 Object.assign(player,{x:ball.x,y:ball.y+27,faceX:0,faceY:-1});
 assert.ok(ball.kick(player));
 assert.equal(ball.hits,0);
 assert.equal(ball.lastKicker,player.id);
 for(let step=0;step<50&&!ball.goalTime;step++)ball.step(.02,(x,y,radius)=>game.blocked(x,y,radius));
 assert.equal(ball.goals,1);
 assert.equal(ball.lit,true);
 assert.equal(ball.scorer,player.id);
 game.updateTargets(.02);
 assert.ok(!game.enemies.includes(ball));
 ball.step(1);
 assert.equal(ball.respawnAge,0);
 ball.step(.2);assert.equal(ball.respawnAge,.2);
 ball.step(.8);assert.equal(ball.respawnAge,null);
 game.updateTargets(.02);
 assert.equal(ball.lit,true);
 assert.equal(ball.y,LOBBY_BALL_SPAWN.y);
 assert.ok(game.enemies.includes(ball));
});

test('fireplace collision follows both stone jambs and leaves the recessed opening clear',()=>{
 const {game,ball,player}=fixture();
 const {x,y,halfWidth}=LOBBY_FIREPLACE_GOAL;
 for(const side of [-1,1]){
  const jambX=x+side*(halfWidth+6);
  assert.equal(game.blocked(jambX,y,4),true);
  assert.equal(game.blocked(jambX,y+8,4),false);
  Object.assign(player,{x:jambX,y:y+28});
  game.moveActor(player,0,-40);
  assert.ok(player.y>y,'The player stops at the front of the masonry');
 }
 assert.equal(game.blocked(x,y,ball.hitRadius),false,'The ball can reach the goal line');
 assert.equal(game.blocked(x,y-8,ball.hitRadius),true,'The back of the fireplace stays solid');
});

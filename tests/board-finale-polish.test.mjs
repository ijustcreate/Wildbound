import test from 'node:test';
import assert from 'node:assert/strict';
import {boardFinaleHoldLabel,finalePawnPose,BOARD_FINALE_EVENT} from '../src/board-finale-art.mjs';
test('finale call-out remains concise and supports actual device labels',()=>{
 const game={finale:{owner:1},players:[{id:1,device:'keyboard'}]};
 assert.equal(boardFinaleHoldLabel(game),'HOLD Y / E');
 assert.equal(boardFinaleHoldLabel(game,true),'HOLD INTERACT');
 game.players[0]={id:1,device:'pad:0',controllerFamily:'switch'};
 assert.equal(boardFinaleHoldLabel(game),'HOLD X');
 game.players[0].controllerFamily='playstation';assert.equal(boardFinaleHoldLabel(game),'HOLD TRIANGLE');
 assert.equal(BOARD_FINALE_EVENT.name,'Shout “WILDBOUND!”');
});
test('winning pawn bob stays within center, reduced-motion pose is static',()=>{
 for(let i=0;i<100;i++){const p=finalePawnPose({age:i*.1});assert.ok(Math.abs(p.x-1.4)<=1.301&&p.y>2.8&&p.y<4&&p.hop>=0&&p.hop<1);}
 assert.deepEqual(finalePawnPose({age:3},true),finalePawnPose({age:6},true));
});

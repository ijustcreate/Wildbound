import test from 'node:test';
import assert from 'node:assert/strict';
import {backyardBall,stepBackyardBall} from '../src/backyard-ball.mjs';

function setup(){
 const g={house:{name:'The Garden Villa',floors:[{x:0,y:0}],pools:[{x:100,y:-220,w:100,h:100}]},players:[],blocked:()=>false};
 const ball=backyardBall(g.house);Object.assign(ball,{x:190,y:-170,vx:0,vy:0});
 const p={id:1,x:174,y:-170,faceX:1,faceY:0,hp:100,swimming:true,moving:true,diveDepth:0};
 g.players.push(p);return {g,ball,p};
}
test('A surface swimmer pushes a floating ball out onto the pool bank',()=>{
 const {g,ball}=setup();
 for(let k=0;k<20;k++)stepBackyardBall(g,.05);
 assert.ok(ball.x>200);assert.equal(ball.floating,false);assert.equal(ball.lastTouch,1);
});
test('Resting, submerged and backward-facing swimmers do not launch the ball',()=>{
 for(const change of [{moving:false},{diveDepth:.5},{faceX:-1},{hp:0},{ui:{}}]){
  const {g,ball,p}=setup();Object.assign(p,change);stepBackyardBall(g,.05);
  assert.equal(ball.x,190);assert.equal(ball.vx,0);assert.equal(ball.floating,true);
 }
});
test('Pool motion still respects solid boundaries and settles',()=>{
 const {g,ball}=setup();g.players=[];g.blocked=x=>x>196;ball.vx=100;
 for(let k=0;k<200;k++)stepBackyardBall(g,.05);
 assert.ok(ball.x<=196);assert.equal(ball.vx,0);assert.equal(ball.vy,0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {whaleTide,whaleInflow,whaleCurrent,moveWhaleSwimmer,whaleFish,whaleFlowDistance,whaleBoatPose} from '../src/whale-fluid.mjs';
import {whaleBoatBlocked} from '../src/whale-layout.mjs';

test('inflow builds before the surge and drains after it',()=>{
 assert.equal(whaleInflow(21),0);assert.ok(whaleInflow(25)>0);assert.equal(whaleInflow(30),1);
 assert.ok(whaleInflow(36)>0);assert.equal(whaleInflow(38),0);assert.equal(whaleTide(31).strength,1);
 assert.ok(whaleFlowDistance(35)>whaleFlowDistance(27));
 assert.ok(Math.abs(whaleFlowDistance(38)-whaleFlowDistance(37.99))<.001);
});
test('surges carry swimmers around both sides of the hull to the rear',()=>{
 for(const start of [[140,260],[140,390],[180,350],[320,440],[330,180]]){
  let [x,y]=start;
  for(let t=27;t<35;t+=.02){const v=whaleCurrent(x,y,t);({x,y}=moveWhaleSwimmer(x,y,v.x*.02,v.y*.02));assert.equal(whaleBoatBlocked(x,y),false);}
  assert.ok(x>866,`${start} stopped at ${x},${y}`);
 }
});
test('fish advance with the surge and boat motion stays gentle',()=>{
 const idle=whaleFish(10),surge=whaleFish(31);assert.equal(idle.length,15);assert.ok(surge.some(f=>f.visible));
 assert.ok(Math.abs(whaleBoatPose(31).angle)<.06);assert.ok(Math.abs(whaleBoatPose(31).bob)<5);
});

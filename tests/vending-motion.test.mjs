import test from 'node:test';
import assert from 'node:assert/strict';
import {vendingPose,vendingBay,VEND_PUSH,VEND_CHUTE,VEND_TRAY,VEND_END} from '../src/vending-motion.mjs';
test('Every bay has a single coherent spring turn followed by a gravity drop and chute',()=>{
 for(let i=0;i<12;i++){
  const b=vendingBay(i),early=vendingPose(i,0),half=vendingPose(i,VEND_PUSH/2),release=vendingPose(i,VEND_PUSH);
  assert.equal(early.x,b.x);assert.equal(early.y,b.y);assert.equal(early.turn,0);assert.equal(half.turn,.5);
  assert.equal(release.stage,'fall');assert.equal(release.turn,1);assert.equal(release.y,b.y+9);
  const a=vendingPose(i,.82),c=vendingPose(i,1.06),d=vendingPose(i,1.2);
  assert.ok(a.y<c.y&&c.y<d.y);assert.equal(vendingPose(i,VEND_CHUTE).stage,'chute');
  assert.equal(vendingPose(i,VEND_TRAY).stage,'tray');assert.equal(vendingPose(i,VEND_END).x,155);
 }
});
